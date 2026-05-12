import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const inboxPendingCount = await db.gameInvite.count({
    where: {
      toUserId: me.id,
      status: "PENDING",
    },
  });

  return <AppShell inboxPendingCount={inboxPendingCount}>{children}</AppShell>;
}
