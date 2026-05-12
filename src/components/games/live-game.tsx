"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { revertLastDartAction, submitTurnAction } from "@/features/games/actions";

type DartInput = { value: number; multiplier: 1 | 2 | 3 };

type LiveGameProps = {
  gameId: string;
  mode: "X01" | "CRICKET" | "AROUND_THE_CLOCK";
  meId: string;
  hostId: string;
  newGameHref?: string;
  playType: "LOCAL" | "REMOTE";
  participants: { userId: string; name: string; status: "PENDING" | "ACCEPTED" | "DECLINED" }[];
  state: Record<string, unknown>;
  gameStatus: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
};

type X01State = {
  settings: { outRule: "SINGLE_OUT" | "DOUBLE_OUT" };
  players: { playerId: string; remaining: number }[];
  currentPlayerIndex: number;
  winnerId?: string;
  turnHistory?: { playerId: string; darts: DartInput[] }[];
};

type CricketState = {
  players: {
    playerId: string;
    points: number;
    marks: Record<string, number>;
  }[];
  currentPlayerIndex: number;
  winnerId?: string;
  turnHistory?: { playerId: string; darts: DartInput[] }[];
};

type AroundClockState = {
  settings?: { bullFinish?: boolean };
  players: { playerId: string; progress: number }[];
  currentPlayerIndex: number;
  winnerId?: string;
  turnHistory?: { playerId: string; darts: DartInput[] }[];
};

type Segment = {
  value: number;
  multiplier: 1 | 2 | 3;
  score: number;
  label: string;
};

const values = [0, ...Array.from({ length: 20 }, (_, i) => i + 1), 25];

function scoreDart(dart: DartInput): number {
  if (dart.value === 0) return 0;
  if (dart.value === 25) return dart.multiplier === 2 ? 50 : 25;
  return dart.value * dart.multiplier;
}

function dartLabel(dart: DartInput): string {
  if (dart.multiplier === 1) {
    return String(dart.value);
  }
  return `${dart.multiplier === 2 ? "D" : "T"}${dart.value}`;
}

function segmentLabel(value: number, multiplier: 1 | 2 | 3): string {
  if (value === 25 && multiplier === 2) return "D25 (Bull)";
  if (multiplier === 1) return String(value);
  return `${multiplier === 2 ? "D" : "T"}${value}`;
}

function formatDarts(darts: DartInput[]): string {
  if (darts.length === 0) return "—";
  return darts.map((dart) => dartLabel(dart)).join(" ");
}

function serializeDarts(darts: DartInput[]): string {
  return darts.map((d) => `${d.value}x${d.multiplier}`).join(",");
}

function buildCheckoutSegments(): Segment[] {
  const out: Segment[] = [];

  for (let value = 1; value <= 20; value += 1) {
    out.push({ value, multiplier: 1, score: value, label: segmentLabel(value, 1) });
    out.push({ value, multiplier: 2, score: value * 2, label: segmentLabel(value, 2) });
    out.push({ value, multiplier: 3, score: value * 3, label: segmentLabel(value, 3) });
  }

  out.push({ value: 25, multiplier: 1, score: 25, label: segmentLabel(25, 1) });
  out.push({ value: 25, multiplier: 2, score: 50, label: segmentLabel(25, 2) });

  return out.sort((a, b) => b.score - a.score);
}

const checkoutSegments = buildCheckoutSegments();

function canFinishInRemainingDarts(
  remaining: number,
  dartsLeft: number,
  outRule: "SINGLE_OUT" | "DOUBLE_OUT",
): string[] {
  if (dartsLeft <= 0 || remaining <= 0) return [];

  const maxPossible = dartsLeft * 60;
  if (remaining > maxPossible) return [];

  const results: string[] = [];

  function dfs(totalLeft: number, depth: number, path: Segment[]) {
    if (results.length >= 8) return;

    if (totalLeft === 0 && path.length > 0) {
      const final = path[path.length - 1];
      if (!final) return;

      if (outRule === "DOUBLE_OUT" && final.multiplier !== 2) {
        return;
      }

      results.push(path.map((p) => p.label).join("  /  "));
      return;
    }

    if (depth === 0 || totalLeft < 0) return;

    for (const segment of checkoutSegments) {
      if (segment.score > totalLeft) continue;

      const nextLeft = totalLeft - segment.score;
      if (nextLeft === 1 && outRule === "DOUBLE_OUT") continue;

      dfs(nextLeft, depth - 1, [...path, segment]);

      if (results.length >= 8) return;
    }
  }

  dfs(remaining, dartsLeft, []);

  return Array.from(new Set(results));
}

export function LiveGame({
  gameId,
  mode,
  meId,
  hostId,
  newGameHref,
  playType,
  participants,
  state,
  gameStatus,
}: LiveGameProps) {
  const [pending, startTransition] = useTransition();
  const [turn, setTurn] = useState<DartInput[]>([]);
  const [nextMultiplier, setNextMultiplier] = useState<2 | 3 | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [remoteDrafts, setRemoteDrafts] = useState<Record<string, DartInput[]>>({});
  const lastDraftSent = useRef<string>("");

  const currentPlayerId = useMemo(() => {
    if (mode === "X01") {
      const s = state as X01State;
      return s.players[s.currentPlayerIndex]?.playerId;
    }

    if (mode === "CRICKET") {
      const s = state as CricketState;
      return s.players[s.currentPlayerIndex]?.playerId;
    }

    const s = state as AroundClockState;
    return s.players[s.currentPlayerIndex]?.playerId;
  }, [mode, state]);

  const isHost = meId === hostId;
  const canPlay =
    gameStatus === "ACTIVE" &&
    (playType === "LOCAL" ? isHost : currentPlayerId === meId);
  const isRemoteSpectator = playType === "REMOTE" && !canPlay;
  const winnerId = useMemo(() => {
    if (mode === "X01") {
      return (state as X01State).winnerId;
    }
    if (mode === "CRICKET") {
      return (state as CricketState).winnerId;
    }
    return (state as AroundClockState).winnerId;
  }, [mode, state]);

  useEffect(() => {
    const source = new EventSource(`/api/games/${gameId}/events`);

    const onDraftUpdate = (evt: Event) => {
      const messageEvt = evt as MessageEvent<string>;
      const data = JSON.parse(messageEvt.data) as {
        payload?: { playerId?: string; darts?: DartInput[] };
      };

      const playerId = data.payload?.playerId;
      const darts = data.payload?.darts;
      if (!playerId || !Array.isArray(darts)) return;

      setRemoteDrafts((prev) => ({ ...prev, [playerId]: darts }));
    };

    const clearDraftOnTurnCommit = (evt: Event) => {
      const messageEvt = evt as MessageEvent<string>;
      const data = JSON.parse(messageEvt.data) as {
        payload?: { playerId?: string };
      };

      const playerId = data.payload?.playerId;
      if (!playerId) return;

      setRemoteDrafts((prev) => ({ ...prev, [playerId]: [] }));
    };

    source.addEventListener("draft_update", onDraftUpdate);
    source.addEventListener("turn_submitted", clearDraftOnTurnCommit);
    source.addEventListener("turn_undone", clearDraftOnTurnCommit);
    source.addEventListener("game_finished", () => setRemoteDrafts({}));

    return () => {
      source.removeEventListener("draft_update", onDraftUpdate);
      source.removeEventListener("turn_submitted", clearDraftOnTurnCommit);
      source.removeEventListener("turn_undone", clearDraftOnTurnCommit);
      source.close();
    };
  }, [gameId]);

  useEffect(() => {
    if (playType !== "REMOTE") return;
    if (gameStatus !== "ACTIVE") return;
    if (currentPlayerId !== meId) return;

    const signature = serializeDarts(turn);
    if (signature === lastDraftSent.current) return;
    lastDraftSent.current = signature;

    void fetch(`/api/games/${gameId}/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ darts: turn }),
    });
  }, [turn, playType, gameStatus, currentPlayerId, meId, gameId]);

  const lastHitsByPlayer = useMemo(() => {
    const map = new Map<string, DartInput[]>();
    let history: { playerId: string; darts: DartInput[] }[] = [];

    if (mode === "X01") {
      history = (state as X01State).turnHistory ?? [];
    } else if (mode === "CRICKET") {
      history = (state as CricketState).turnHistory ?? [];
    } else {
      history = (state as AroundClockState).turnHistory ?? [];
    }

    for (const turnEntry of history) {
      map.set(turnEntry.playerId, turnEntry.darts);
    }

    return map;
  }, [mode, state]);

  const x01Info = useMemo(() => {
    if (mode !== "X01") return null;

    const s = state as X01State;
    const current = s.players[s.currentPlayerIndex];
    if (!current) return null;

    const currentRemaining = current.remaining;
    const enteredScore = turn.reduce((sum, dart) => sum + scoreDart(dart), 0);
    const projectedRemaining = currentRemaining - enteredScore;
    const dartsLeft = 3 - turn.length;

    const hints =
      projectedRemaining > 1 && projectedRemaining <= 170
        ? canFinishInRemainingDarts(projectedRemaining, dartsLeft, s.settings.outRule)
        : [];

    return {
      outRule: s.settings.outRule,
      currentRemaining,
      projectedRemaining,
      dartsLeft,
      hints,
    };
  }, [mode, state, turn]);

  const currentScoreDisplay = useMemo(() => {
    if (mode === "X01") {
      const s = state as X01State;
      const current = s.players[s.currentPlayerIndex];
      return {
        label: "Remaining",
        value: current ? String(current.remaining) : "—",
      };
    }

    if (mode === "CRICKET") {
      const s = state as CricketState;
      const current = s.players[s.currentPlayerIndex];
      return {
        label: "Points",
        value: current ? String(current.points) : "—",
      };
    }

    const s = state as AroundClockState;
    const current = s.players[s.currentPlayerIndex];
    const max = s.settings?.bullFinish ? 21 : 20;
    return {
      label: "Progress",
      value: current ? `${current.progress}/${max}` : "—",
    };
  }, [mode, state]);

  const activeDraft = currentPlayerId ? (remoteDrafts[currentPlayerId] ?? []) : [];
  const activeDraftTotal = activeDraft.reduce((sum, dart) => sum + scoreDart(dart), 0);
  const activePlayerName =
    participants.find((participant) => participant.userId === currentPlayerId)?.name ?? "Current player";

  const addDart = (value: number) => {
    if (!canPlay || turn.length >= 3 || pending) {
      return;
    }

    const multiplier = nextMultiplier ?? 1;

    if (value === 25 && multiplier === 3) {
      setMessage("Triple bull is invalid.");
      return;
    }

    setTurn((prev) => [...prev, { value, multiplier }]);
    setNextMultiplier(null);
    setMessage(null);
  };

  const commitTurn = useCallback((darts: DartInput[]) => {
    if (darts.length === 0) {
      return;
    }

    startTransition(async () => {
      const result = await submitTurnAction({ gameId, darts });
      if (result?.error) {
        setMessage(result.error);
        return;
      }
      setMessage(result?.message ?? "Turn recorded.");
      setTurn([]);
    });
  }, [gameId]);

  const submit = useCallback(() => {
    commitTurn(turn);
  }, [commitTurn, turn]);

  const revertLastThrow = useCallback(() => {
    startTransition(async () => {
      const result = await revertLastDartAction(gameId);
      if (result?.error) {
        setMessage(result.error);
        return;
      }
      if (playType === "LOCAL" && Array.isArray(result?.preservedDarts)) {
        setTurn(result.preservedDarts);
      } else {
        setTurn([]);
      }
      setMessage("Last throw reverted.");
      setNextMultiplier(null);
    });
  }, [gameId, playType]);

  useEffect(() => {
    if (playType !== "LOCAL") return;
    if (!canPlay) return;
    if (pending) return;
    if (turn.length !== 3) return;

    commitTurn(turn);
  }, [turn, playType, canPlay, pending, commitTurn]);

  return (
    <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
      <Card className="rounded-2xl border border-black/10 shadow-none">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-2xl font-normal tracking-[-0.02em]">Live Scoring</CardTitle>
            {gameStatus === "COMPLETED" && newGameHref && (
              <Button asChild size="sm" className="rounded-full px-4">
                <Link href={newGameHref}>New game</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="outline" className="rounded-full border-black/15 bg-white px-3 py-1">
              Mode: {mode}
            </Badge>
            <Badge variant="outline" className="rounded-full border-black/15 bg-white px-3 py-1">
              Play: {playType}
            </Badge>
            <Badge className="rounded-full px-3 py-1">{gameStatus}</Badge>
            <Badge variant={canPlay ? "default" : "secondary"} className="rounded-full px-3 py-1">
              {canPlay ? (playType === "LOCAL" ? "Host entry" : "Your turn") : "Waiting"}
            </Badge>
          </div>

          <div className="rounded-2xl border border-black/10 bg-[#f6f6f4] p-5 text-center">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{currentScoreDisplay.label}</p>
            <p className="text-7xl font-semibold leading-none tracking-[-0.02em] sm:text-8xl">{currentScoreDisplay.value}</p>
          </div>

          {x01Info && (playType === "LOCAL" || canPlay) && (
            <div className="space-y-2 rounded-xl border border-black/10 bg-[#eeece7] p-3 text-sm">
              <div className="grid gap-2 md:grid-cols-4">
                <p>Out: {x01Info.outRule === "DOUBLE_OUT" ? "Double" : "Single"}</p>
                <p>Current: {x01Info.currentRemaining}</p>
                <p>Projected: {x01Info.projectedRemaining}</p>
                <p>Darts left: {x01Info.dartsLeft}</p>
              </div>

              {x01Info.hints.length > 0 && (
                <div className="space-y-1">
                  <p className="font-medium">Checkout hints</p>
                  {x01Info.hints.map((hint) => (
                    <p key={hint} className="text-muted-foreground">
                      {hint}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {isRemoteSpectator ? (
            <div className="rounded-xl border border-black/10 bg-white p-4 text-center">
              <p className="text-sm text-muted-foreground">Now throwing</p>
              <p className="text-2xl font-semibold">{activePlayerName}</p>

              <p className="mt-4 text-sm text-muted-foreground">Current throws</p>
              <p className="mt-1 text-4xl font-bold tracking-wide">
                {activeDraft.length > 0 ? formatDarts(activeDraft) : "—"}
              </p>
              <p className="mt-2 text-lg text-muted-foreground">Turn total: {activeDraftTotal}</p>

              {mode === "X01" && (() => {
                const s = state as X01State;
                const current = s.players[s.currentPlayerIndex];
                const projectedRemaining = current ? current.remaining - activeDraftTotal : null;
                return (
                  <p className="mt-1 text-lg text-muted-foreground">
                    Remaining after darts: {projectedRemaining ?? "—"}
                  </p>
                );
              })()}
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <p className="text-sm font-medium">Current turn darts ({turn.length}/3)</p>
                <div className="flex flex-wrap gap-2">
                  {turn.map((dart, idx) => (
                    <Badge key={`${dart.value}-${dart.multiplier}-${idx}`} variant="secondary" className="rounded-full px-3 py-1">
                      {dartLabel(dart)}
                    </Badge>
                  ))}
                  {turn.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setTurn((prev) => prev.slice(0, -1))}
                    >
                      Undo last dart
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  Next dart: {nextMultiplier === 2 ? "Double" : nextMultiplier === 3 ? "Triple" : "Single"}
                </p>
                <Button
                  variant={nextMultiplier === 2 ? "default" : "outline"}
                  className="rounded-full px-5"
                  onClick={() => setNextMultiplier((prev) => (prev === 2 ? null : 2))}
                >
                  Double
                </Button>
                <Button
                  variant={nextMultiplier === 3 ? "default" : "outline"}
                  className="rounded-full px-5"
                  onClick={() => setNextMultiplier((prev) => (prev === 3 ? null : 3))}
                >
                  Triple
                </Button>
              </div>

              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {values.map((value) => (
                  <Button
                    key={value}
                    variant="outline"
                    className="h-12 rounded-xl border-black/15 bg-white text-base hover:bg-[#eeece7]"
                    onClick={() => addDart(value)}
                  >
                    {value}
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {playType === "REMOTE" && (
                  <Button onClick={submit} disabled={!canPlay || turn.length === 0 || pending} className="rounded-full px-6">
                    Submit turn
                  </Button>
                )}
                {playType === "LOCAL" && (
                  <Button variant="destructive" onClick={revertLastThrow} disabled={!isHost || pending} className="rounded-full px-6">
                    Undo last throw
                  </Button>
                )}
              </div>
            </>
          )}

          {message && (
            <Alert>
              <AlertTitle>Game update</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-black/10 shadow-none">
        <CardHeader>
          <CardTitle className="text-2xl font-normal tracking-[-0.02em]">Players</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {participants.map((participant) => {
            let detail = "";

            if (mode === "X01") {
              const s = state as X01State;
              const p = s.players.find((player) => player.playerId === participant.userId);
              detail = p ? `Remaining: ${p.remaining}` : "Remaining: -";
            } else if (mode === "CRICKET") {
              const s = state as CricketState;
              const p = s.players.find((player) => player.playerId === participant.userId);
              detail = p
                ? `Points: ${p.points} | Marks: ${Object.values(p.marks).reduce((a, b) => a + b, 0)}`
                : "Points: -";
            } else {
              const s = state as AroundClockState;
              const p = s.players.find((player) => player.playerId === participant.userId);
              const max = s.settings?.bullFinish ? 21 : 20;
              const nextTarget = p
                ? p.progress >= 20 && s.settings?.bullFinish
                  ? "Bull"
                  : String(p.progress + 1)
                : "-";
              detail = p ? `Progress: ${p.progress}/${max} | Next: ${nextTarget}` : "Progress: -";
            }

            return (
              <div
                key={participant.userId}
                className={`rounded-xl border p-3 text-sm ${
                  participant.userId === currentPlayerId
                    ? "border-[#003c33]/40 bg-[#edfce9]"
                    : "border-black/10 bg-white"
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <p className="font-medium">{participant.name}</p>
                  {participant.userId === currentPlayerId && (
                    <Badge variant="outline" className="rounded-full border-[#003c33]/35 bg-[#edfce9] text-[#003c33]">
                      active
                    </Badge>
                  )}
                  {gameStatus === "COMPLETED" && winnerId === participant.userId && (
                    <Badge className="rounded-full bg-[#17171c] text-white">winner</Badge>
                  )}
                </div>
                <p className="text-muted-foreground">{detail}</p>
                <p className="text-xs text-muted-foreground">
                  {participant.userId === currentPlayerId &&
                  ((playType === "LOCAL" && turn.length > 0) ||
                    (playType === "REMOTE" && (remoteDrafts[participant.userId]?.length ?? 0) > 0))
                    ? `Current throws: ${
                        playType === "LOCAL"
                          ? `${formatDarts(turn)} (current)`
                          : `${formatDarts(remoteDrafts[participant.userId] ?? [])} (live)`
                      }`
                    : `Last hits: ${formatDarts(lastHitsByPlayer.get(participant.userId) ?? [])}`}
                </p>
                {(gameStatus === "PENDING" || participant.status !== "ACCEPTED") && (
                  <p className="text-xs text-muted-foreground">Status: {participant.status}</p>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
