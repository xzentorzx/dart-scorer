import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { respondFriendRequestAction } from "@/features/friends/actions";
import { respondGameInviteAction } from "@/features/games/actions";
import { getInbox } from "@/features/inbox/queries";
import { requireUser } from "@/lib/auth/session";

export default async function InboxPage() {
  const me = await requireUser();
  const inbox = await getInbox(me.id);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Friend requests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {inbox.friendRequests.length === 0 && (
            <p className="text-sm text-muted-foreground">No pending friend requests.</p>
          )}
          {inbox.friendRequests.map((request) => (
            <div key={request.id} className="rounded border p-3">
              <p className="font-medium">{request.fromUser.displayName}</p>
              <p className="text-sm text-muted-foreground">@{request.fromUser.handle}</p>
              <div className="mt-2 flex gap-2">
                <form action={respondFriendRequestAction.bind(null, request.id, true)}>
                  <Button size="sm" type="submit">
                    Accept
                  </Button>
                </form>
                <form action={respondFriendRequestAction.bind(null, request.id, false)}>
                  <Button size="sm" variant="outline" type="submit">
                    Decline
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Game invites</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {inbox.gameInvites.length === 0 && (
            <p className="text-sm text-muted-foreground">No pending game invites.</p>
          )}
          {inbox.gameInvites.map((invite) => (
            <div key={invite.id} className="rounded border p-3">
              <div className="flex items-center gap-2">
                <p className="font-medium">{invite.fromUser.displayName}</p>
                <Badge>{invite.game.mode}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">@{invite.fromUser.handle}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                <Link href={`/games/${invite.game.id}`} className="underline">
                  Open game
                </Link>
              </p>
              <div className="mt-2 flex gap-2">
                <form action={respondGameInviteAction.bind(null, invite.id, true)}>
                  <Button size="sm" type="submit">
                    Accept
                  </Button>
                </form>
                <form action={respondGameInviteAction.bind(null, invite.id, false)}>
                  <Button size="sm" variant="outline" type="submit">
                    Decline
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
