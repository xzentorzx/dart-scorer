import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CreateGameForm } from "@/components/games/create-game-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NewGamePage() {
  const me = await requireUser();

  const friendships = await db.friendship.findMany({
    where: {
      OR: [{ userAId: me.id }, { userBId: me.id }],
    },
    include: {
      userA: { select: { id: true, handle: true, displayName: true } },
      userB: { select: { id: true, handle: true, displayName: true } },
    },
  });

  const friends = friendships.map((f) => (f.userAId === me.id ? f.userB : f.userA));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create game</CardTitle>
      </CardHeader>
      <CardContent>
        <CreateGameForm
          me={{
            id: me.id,
            name: me.displayName,
            handle: me.handle,
          }}
          friends={friends.map((friend) => ({
            id: friend.id,
            name: friend.displayName,
            handle: friend.handle,
          }))}
        />
      </CardContent>
    </Card>
  );
}
