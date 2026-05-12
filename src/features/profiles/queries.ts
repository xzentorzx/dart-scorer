import { db } from "@/lib/db";
import { getProfileStats } from "@/lib/darts/stats/profile-stats";

export async function searchUsers(query: string, meId: string) {
  return db.user.findMany({
    where: {
      id: { not: meId },
      OR: [
        { handle: { contains: query, mode: "insensitive" } },
        { displayName: { contains: query, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      handle: true,
      displayName: true,
      profile: { select: { bio: true } },
    },
    orderBy: [{ displayName: "asc" }],
    take: 30,
  });
}

export async function getProfileByHandle(handle: string) {
  const user = await db.user.findUnique({
    where: { handle },
    include: {
      profile: true,
      gameParticipants: {
        where: { game: { status: "COMPLETED" } },
        include: {
          game: {
            select: {
              id: true,
              mode: true,
              completedAt: true,
              stateJson: true,
            },
          },
        },
        orderBy: { game: { completedAt: "desc" } },
        take: 10,
      },
    },
  });

  if (!user) {
    return null;
  }

  const stats = await getProfileStats(user.id);

  return {
    user,
    stats,
  };
}
