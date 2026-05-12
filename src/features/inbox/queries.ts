import { db } from "@/lib/db";

export async function getInbox(userId: string) {
  const [friendRequests, gameInvites] = await Promise.all([
    db.friendRequest.findMany({
      where: { toUserId: userId, status: "PENDING" },
      include: {
        fromUser: {
          select: {
            id: true,
            handle: true,
            displayName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.gameInvite.findMany({
      where: { toUserId: userId, status: "PENDING" },
      include: {
        fromUser: {
          select: {
            id: true,
            handle: true,
            displayName: true,
          },
        },
        game: {
          select: {
            id: true,
            mode: true,
            settingsJson: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    friendRequests,
    gameInvites,
  };
}
