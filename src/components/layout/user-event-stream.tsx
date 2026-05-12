"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function UserEventStream() {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const source = new EventSource("/api/me/events");

    const onInvite = (evt: Event) => {
      const messageEvt = evt as MessageEvent<string>;
      const data = JSON.parse(messageEvt.data) as {
        payload?: { inviterName?: string; mode?: string };
      };

      const inviterName = data.payload?.inviterName ?? "A friend";
      const mode = data.payload?.mode ?? "darts";
      setToast(`${inviterName} invited you to a ${mode} game.`);
      router.refresh();
    };

    source.addEventListener("game_invite_received", onInvite);
    source.onerror = () => {
      // EventSource auto-reconnects.
    };

    return () => {
      source.removeEventListener("game_invite_received", onInvite);
      source.close();
    };
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border border-black/10 bg-white px-4 py-3 text-sm shadow-lg">
      {toast}
    </div>
  );
}
