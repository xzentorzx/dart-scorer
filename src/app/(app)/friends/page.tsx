import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sendFriendRequestAction } from "@/features/friends/actions";
import { searchUsers } from "@/features/profiles/queries";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const me = await requireUser();
  const params = await searchParams;
  const query = (params.q || "").trim();

  const friendships = await db.friendship.findMany({
    where: {
      OR: [{ userAId: me.id }, { userBId: me.id }],
    },
    include: {
      userA: { select: { id: true, handle: true, displayName: true } },
      userB: { select: { id: true, handle: true, displayName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const friends = friendships.map((f) => (f.userAId === me.id ? f.userB : f.userA));
  const friendIdSet = new Set(friends.map((f) => f.id));

  const [sentPending, receivedPending] = await Promise.all([
    db.friendRequest.findMany({
      where: {
        fromUserId: me.id,
        status: "PENDING",
      },
      select: { toUserId: true },
    }),
    db.friendRequest.findMany({
      where: {
        toUserId: me.id,
        status: "PENDING",
      },
      select: { fromUserId: true },
    }),
  ]);

  const sentPendingSet = new Set(sentPending.map((r) => r.toUserId));
  const receivedPendingSet = new Set(receivedPending.map((r) => r.fromUserId));
  const users = query ? await searchUsers(query, me.id) : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <Card>
        <CardHeader>
          <CardTitle>Friends ({friends.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {friends.length === 0 && <p className="text-muted-foreground">No friends yet.</p>}
          {friends.map((friend) => (
            <div key={friend.id} className="flex items-center justify-between rounded border p-2">
              <div>
                <p className="font-medium">{friend.displayName}</p>
                <p className="text-muted-foreground">@{friend.handle}</p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href={`/profile/${friend.handle}`}>Profile</Link>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User search</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form className="flex gap-2" action="/friends" method="get">
            <input
              className="h-10 w-full rounded border px-3 text-sm"
              name="q"
              defaultValue={query}
              placeholder="Search by handle or display name"
            />
            <Button type="submit">Search</Button>
          </form>

          <div className="space-y-2">
            {query.length === 0 && <p className="text-sm text-muted-foreground">Enter a query to search users.</p>}
            {query.length > 0 && users.length === 0 && (
              <p className="text-sm text-muted-foreground">No users found.</p>
            )}
            {users.map((user) => (
              <div key={user.id} className="rounded border p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{user.displayName}</p>
                    <p className="text-sm text-muted-foreground">@{user.handle}</p>
                  </div>
                  {friendIdSet.has(user.id) ? (
                    <Button size="sm" type="button" variant="secondary" disabled>
                      Already friends
                    </Button>
                  ) : sentPendingSet.has(user.id) ? (
                    <Button size="sm" type="button" variant="secondary" disabled>
                      Request sent
                    </Button>
                  ) : receivedPendingSet.has(user.id) ? (
                    <Button size="sm" type="button" variant="secondary" disabled>
                      Requested you
                    </Button>
                  ) : (
                    <form action={sendFriendRequestAction.bind(null, user.id)}>
                      <Button size="sm" type="submit">
                        Send request
                      </Button>
                    </form>
                  )}
                </div>
                {user.profile?.bio && <p className="mt-2 text-sm text-muted-foreground">{user.profile.bio}</p>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
