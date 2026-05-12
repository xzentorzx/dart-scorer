"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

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
  const [mobileOpen, setMobileOpen] = useState(false);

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
        <div className="mx-auto max-w-6xl px-3 py-3 md:px-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="text-lg font-medium tracking-tight">
              Dart Scorer
            </Link>
            <div className="md:hidden">
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                onClick={() => setMobileOpen((open) => !open)}
              >
                {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </Button>
            </div>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <nav className="flex flex-1 flex-wrap gap-2">
              {links.map((link) => (
                <Button
                  key={link.href}
                  asChild
                  size="sm"
                  variant={current?.startsWith(link.href) ? "default" : "ghost"}
                  className="rounded-full px-4 whitespace-nowrap"
                >
                  <Link href={link.href}>{link.label}</Link>
                </Button>
              ))}
            </nav>
            <SignOutButton />
          </div>

          {mobileOpen && (
            <div className="mt-3 rounded-xl border border-black/10 bg-white p-2 md:hidden">
              <nav className="flex flex-col gap-1">
                {links.map((link) => (
                  <Button
                    key={link.href}
                    asChild
                    size="sm"
                    variant={current?.startsWith(link.href) ? "default" : "ghost"}
                    className="justify-start rounded-lg"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link href={link.href}>{link.label}</Link>
                  </Button>
                ))}
              </nav>
              <div className="mt-2 border-t border-black/10 pt-2">
                <SignOutButton />
              </div>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-6 md:px-4 md:py-8">
        {children}
      </main>
      <UserEventStream />
    </div>
  );
}
