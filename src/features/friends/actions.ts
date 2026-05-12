"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

function normalizeFriendPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function sendFriendRequestAction(targetUserId: string) {
  const me = await requireUser();

  if (me.id === targetUserId) {
    return;
  }

  const [userAId, userBId] = normalizeFriendPair(me.id, targetUserId);

  const existingFriendship = await db.friendship.findUnique({
    where: {
      userAId_userBId: {
        userAId,
        userBId,
      },
    },
  });

  if (existingFriendship) {
    return;
  }

  const existingRequest = await db.friendRequest.findFirst({
    where: {
      OR: [
        { fromUserId: me.id, toUserId: targetUserId, status: "PENDING" },
        { fromUserId: targetUserId, toUserId: me.id, status: "PENDING" },
      ],
    },
  });

  if (existingRequest) {
    return;
  }

  await db.friendRequest.create({
    data: {
      fromUserId: me.id,
      toUserId: targetUserId,
      status: "PENDING",
    },
  });

  revalidatePath("/friends");
  revalidatePath("/inbox");
}

export async function respondFriendRequestAction(requestId: string, accept: boolean) {
  const me = await requireUser();

  await db.$transaction(async (tx) => {
    const request = await tx.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.toUserId !== me.id || request.status !== "PENDING") {
      throw new Error("Invalid friend request.");
    }

    await tx.friendRequest.update({
      where: { id: requestId },
      data: {
        status: accept ? "ACCEPTED" : "DECLINED",
        respondedAt: new Date(),
      },
    });

    if (accept) {
      const [userAId, userBId] = normalizeFriendPair(request.fromUserId, request.toUserId);
      await tx.friendship.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        create: { userAId, userBId },
        update: {},
      });
    }
  });

  revalidatePath("/friends");
  revalidatePath("/inbox");
}
