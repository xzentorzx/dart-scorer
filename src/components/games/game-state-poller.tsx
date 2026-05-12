"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function GameStatePoller({ enabled }: { enabled: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;

    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [enabled, router]);

  return null;
}
