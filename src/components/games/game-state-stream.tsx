"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function GameStateStream({ gameId, enabled }: { gameId: string; enabled: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;

    const source = new EventSource(`/api/games/${gameId}/events`);

    const refresh = () => {
      router.refresh();
    };

    source.addEventListener("invite_response", refresh);
    source.addEventListener("game_started", refresh);
    source.addEventListener("turn_submitted", refresh);
    source.addEventListener("turn_undone", refresh);
    source.addEventListener("game_finished", refresh);

    source.onerror = () => {
      // EventSource auto-reconnects.
    };

    return () => {
      source.removeEventListener("invite_response", refresh);
      source.removeEventListener("game_started", refresh);
      source.removeEventListener("turn_submitted", refresh);
      source.removeEventListener("turn_undone", refresh);
      source.removeEventListener("game_finished", refresh);
      source.close();
    };
  }, [enabled, gameId, router]);

  return null;
}
