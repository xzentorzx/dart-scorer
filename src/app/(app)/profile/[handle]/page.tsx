import { notFound } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sendFriendRequestAction } from "@/features/friends/actions";
import { getProfileByHandle } from "@/features/profiles/queries";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const me = await requireUser();
  const { handle } = await params;

  const profile = await getProfileByHandle(handle);
  if (!profile) {
    notFound();
  }

  const isOwn = profile.user.id === me.id;
  const [userAId, userBId] = me.id < profile.user.id ? [me.id, profile.user.id] : [profile.user.id, me.id];
  const friendship = isOwn
    ? null
    : await db.friendship.findUnique({
        where: {
          userAId_userBId: {
            userAId,
            userBId,
          },
        },
      });
  const isFriend = Boolean(friendship);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{profile.user.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p>{profile.user.displayName}</p>
              <p className="text-sm text-muted-foreground">@{profile.user.handle}</p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">{profile.user.profile?.bio || "No bio yet."}</p>
          {!isOwn && !isFriend && (
            <form action={sendFriendRequestAction.bind(null, profile.user.id)}>
              <Button type="submit" size="sm">
                Send friend request
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stats summary</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Badge>Games: {profile.stats.gamesPlayed}</Badge>
          <Badge>Wins: {profile.stats.wins}</Badge>
          <Badge>Losses: {profile.stats.losses}</Badge>
          <Badge>Win rate: {profile.stats.winRate}%</Badge>
          <Badge>3-dart avg: {profile.stats.threeDartAverage}</Badge>
          <Badge>First-9 avg: {profile.stats.firstNineAverage}</Badge>
          <Badge>Doubles hit %: {profile.stats.doublesHitPct}</Badge>
          <Badge>Triples hit %: {profile.stats.triplesHitPct}</Badge>
          <Badge>Bull hit %: {profile.stats.bullHitPct}</Badge>
          <Badge>Checkout %: {profile.stats.checkoutPct}</Badge>
          <Badge>Highest finish: {profile.stats.highestFinish}</Badge>
          <Badge>180 count: {profile.stats.oneEightyCount}</Badge>
          <Badge>Cricket marks/round: {profile.stats.cricketMarksPerRound}</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent games</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {profile.stats.recentMatches.length === 0 && (
            <p className="text-muted-foreground">No completed games yet.</p>
          )}
          {profile.stats.recentMatches.map((match) => (
            <div key={match.gameId} className="rounded border p-2">
              <p className="font-medium">
                {match.mode} - {match.won ? "Won" : "Lost"}
              </p>
              <p className="text-muted-foreground">{new Date(match.completedAt).toLocaleString()}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
