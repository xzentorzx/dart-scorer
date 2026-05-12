import Link from "next/link";

import { getSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function HomePage() {
  const session = await getSession();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,#1f2937_0%,#111827_35%,#030712_100%)] p-4 text-white md:p-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Social Darts Scorer</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
            Live scoring, invites, history, and honest measurable stats.
          </h1>
          <p className="max-w-2xl text-base text-zinc-300 md:text-lg">
            MVP supports X01, Cricket, and Around the Clock with dart-by-dart input, friend invites, inbox workflows, and profile stats.
          </p>
          <div className="flex flex-wrap gap-2">
            {session?.user ? (
              <Button asChild>
                <Link href="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild>
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/sign-up">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </header>

        <section className="grid gap-3 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>X01 presets</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              301/501 Single Out and Double Out quick start, bust handling, exact checkout.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Cricket + Around Clock</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Standard and No-Score Cricket, plus Around the Clock with optional bull finish.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Social + history</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Friends, unified inbox, game invites, profile cards, and recent match tracking.
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
