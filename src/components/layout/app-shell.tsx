import Link from "next/link";

import { UserEventStream } from "@/components/layout/user-event-stream";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/layout/sign-out-button";

export function AppShell({
  children,
  current,
  inboxPendingCount = 0,
}: {
  children: React.ReactNode;
  current?: string;
  inboxPendingCount?: number;
}) {
  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/friends", label: "Friends" },
    { href: "/inbox", label: inboxPendingCount > 0 ? `Inbox (${inboxPendingCount})` : "Inbox" },
    { href: "/games/new", label: "New Game" },
    { href: "/history", label: "History" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 md:px-4">
          <Link href="/dashboard" className="mr-3 text-lg font-medium tracking-tight">
            Dart Scorer
          </Link>
          <nav className="flex flex-1 flex-wrap items-center gap-2">
            {links.map((link) => (
              <Button
                key={link.href}
                asChild
                size="sm"
                variant={current?.startsWith(link.href) ? "default" : "ghost"}
                className={current?.startsWith(link.href) ? "rounded-full px-4" : "rounded-full px-4"}
              >
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
          </nav>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-6 md:px-4 md:py-8">
        {children}
      </main>
      <UserEventStream />
    </div>
  );
}
