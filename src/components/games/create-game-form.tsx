"use client";

import { useMemo, useState } from "react";

import { createGameAction } from "@/features/games/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Mode = "X01" | "CRICKET" | "AROUND_THE_CLOCK";
type PlayType = "LOCAL" | "REMOTE";
type OutRule = "SINGLE_OUT" | "DOUBLE_OUT";
type CricketVariant = "STANDARD" | "NO_SCORE" | "CUT_THROAT";
type Preset = "301_SINGLE" | "301_DOUBLE" | "501_SINGLE" | "501_DOUBLE" | "CUSTOM";

type PlayerOption = {
  id: string;
  name: string;
  handle: string;
};

const PRESET_MAP: Record<Exclude<Preset, "CUSTOM">, { startScore: "301" | "501"; outRule: OutRule }> = {
  "301_SINGLE": { startScore: "301", outRule: "SINGLE_OUT" },
  "301_DOUBLE": { startScore: "301", outRule: "DOUBLE_OUT" },
  "501_SINGLE": { startScore: "501", outRule: "SINGLE_OUT" },
  "501_DOUBLE": { startScore: "501", outRule: "DOUBLE_OUT" },
};

function derivePreset(mode: Mode, startScore: string, outRule: OutRule): Preset {
  if (mode !== "X01") return "CUSTOM";

  if (startScore === "301" && outRule === "SINGLE_OUT") return "301_SINGLE";
  if (startScore === "301" && outRule === "DOUBLE_OUT") return "301_DOUBLE";
  if (startScore === "501" && outRule === "SINGLE_OUT") return "501_SINGLE";
  if (startScore === "501" && outRule === "DOUBLE_OUT") return "501_DOUBLE";

  return "CUSTOM";
}

export function CreateGameForm({
  me,
  friends,
}: {
  me: PlayerOption;
  friends: PlayerOption[];
}) {
  const [mode, setMode] = useState<Mode>("X01");
  const [playType, setPlayType] = useState<PlayType>("LOCAL");
  const [startScore, setStartScore] = useState<"101" | "201" | "301" | "501" | "701" | "901" | "1001">("301");
  const [outRule, setOutRule] = useState<OutRule>("SINGLE_OUT");
  const [variant, setVariant] = useState<CricketVariant>("STANDARD");
  const [bullFinish, setBullFinish] = useState<"true" | "false">("false");

  const [selectedInvitees, setSelectedInvitees] = useState<string[]>([]);
  const [playerOrder, setPlayerOrder] = useState<string[]>([me.id]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const preset = useMemo(() => derivePreset(mode, startScore, outRule), [mode, startScore, outRule]);

  const playerMap = useMemo(() => {
    const entries = [me, ...friends].map((player) => [player.id, player] as const);
    return new Map(entries);
  }, [me, friends]);

  const orderedPlayers = playerOrder
    .map((id) => playerMap.get(id))
    .filter((p): p is PlayerOption => Boolean(p));

  const onToggleInvitee = (friendId: string, checked: boolean) => {
    if (checked) {
      setSelectedInvitees((prev) => (prev.includes(friendId) ? prev : [...prev, friendId]));
      setPlayerOrder((prev) => (prev.includes(friendId) ? prev : [...prev, friendId]));
      return;
    }

    setSelectedInvitees((prev) => prev.filter((id) => id !== friendId));
    setPlayerOrder((prev) => prev.filter((id) => id !== friendId));
  };

  const onSelectPreset = (value: Exclude<Preset, "CUSTOM">) => {
    const picked = PRESET_MAP[value];
    setMode("X01");
    setStartScore(picked.startScore);
    setOutRule(picked.outRule);
  };

  const onDropOn = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;

    setPlayerOrder((prev) => {
      const sourceIdx = prev.indexOf(draggingId);
      const targetIdx = prev.indexOf(targetId);
      if (sourceIdx < 0 || targetIdx < 0) return prev;

      const next = [...prev];
      const [moved] = next.splice(sourceIdx, 1);
      if (!moved) return prev;
      next.splice(targetIdx, 0, moved);
      return next;
    });

    setDraggingId(null);
  };

  return (
    <form action={createGameAction} className="space-y-6">
      <div className="rounded-2xl border border-black/10 bg-white p-4">
        <p className="mb-2 text-sm font-medium">Play category</p>
        <div className="grid gap-2 md:grid-cols-2">
          <label className="rounded-xl border border-black/10 p-3 text-sm">
            <input
              type="radio"
              name="playType"
              value="LOCAL"
              checked={playType === "LOCAL"}
              onChange={() => setPlayType("LOCAL")}
            />{" "}
            Local play
            <span className="mt-1 block text-xs text-muted-foreground">
              One device. Host enters scores for all players at same location.
            </span>
          </label>
          <label className="rounded-xl border border-black/10 p-3 text-sm">
            <input
              type="radio"
              name="playType"
              value="REMOTE"
              checked={playType === "REMOTE"}
              onChange={() => setPlayType("REMOTE")}
            />{" "}
            Remote play
            <span className="mt-1 block text-xs text-muted-foreground">
              Each player joins with invite and enters own scores on their device.
            </span>
          </label>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="mode">Mode</Label>
          <select
            id="mode"
            name="mode"
            className="h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
            value={mode}
            onChange={(event) => setMode(event.target.value as Mode)}
          >
            <option value="X01">X01</option>
            <option value="CRICKET">Cricket</option>
            <option value="AROUND_THE_CLOCK">Around the Clock</option>
          </select>
        </div>

        {mode === "X01" && (
          <div className="space-y-1">
            <Label htmlFor="startScore">X01 start score</Label>
            <select
              id="startScore"
              name="startScore"
              className="h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
              value={startScore}
              onChange={(event) =>
                setStartScore(
                  event.target.value as "101" | "201" | "301" | "501" | "701" | "901" | "1001",
                )
              }
            >
              <option value="101">101</option>
              <option value="201">201</option>
              <option value="301">301</option>
              <option value="501">501</option>
              <option value="701">701</option>
              <option value="901">901</option>
              <option value="1001">1001</option>
            </select>
          </div>
        )}

        {mode === "X01" && (
          <div className="space-y-1">
            <Label htmlFor="outRule">X01 out rule</Label>
            <select
              id="outRule"
              name="outRule"
              className="h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
              value={outRule}
              onChange={(event) => setOutRule(event.target.value as OutRule)}
            >
              <option value="SINGLE_OUT">Single Out</option>
              <option value="DOUBLE_OUT">Double Out</option>
            </select>
          </div>
        )}

        {mode === "CRICKET" && (
          <div className="space-y-1">
            <Label htmlFor="variant">Cricket variant</Label>
            <select
              id="variant"
              name="variant"
              className="h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
              value={variant}
              onChange={(event) => setVariant(event.target.value as CricketVariant)}
            >
              <option value="STANDARD">Standard</option>
              <option value="NO_SCORE">No-Score</option>
              <option value="CUT_THROAT">Cut-Throat</option>
            </select>
          </div>
        )}

        {mode === "AROUND_THE_CLOCK" && (
          <div className="space-y-1">
            <Label htmlFor="bullFinish">Around Clock bull finish</Label>
            <select
              id="bullFinish"
              name="bullFinish"
              className="h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
              value={bullFinish}
              onChange={(event) => setBullFinish(event.target.value as "true" | "false")}
            >
              <option value="false">No</option>
              <option value="true">Yes</option>
            </select>
          </div>
        )}
      </div>

      {mode === "X01" && (
        <div className="rounded-2xl border border-black/10 bg-[#eeece7] p-4">
          <p className="mb-2 text-sm font-medium">Quick presets</p>
          <div className="grid gap-2 md:grid-cols-4">
            <label className="rounded-xl border border-black/15 bg-white p-2 text-sm">
              <input
                type="radio"
                name="preset"
                checked={preset === "301_SINGLE"}
                onChange={() => onSelectPreset("301_SINGLE")}
              />{" "}
              301 Single Out
            </label>
            <label className="rounded-xl border border-black/15 bg-white p-2 text-sm">
              <input
                type="radio"
                name="preset"
                checked={preset === "301_DOUBLE"}
                onChange={() => onSelectPreset("301_DOUBLE")}
              />{" "}
              301 Double Out
            </label>
            <label className="rounded-xl border border-black/15 bg-white p-2 text-sm">
              <input
                type="radio"
                name="preset"
                checked={preset === "501_SINGLE"}
                onChange={() => onSelectPreset("501_SINGLE")}
              />{" "}
              501 Single Out
            </label>
            <label className="rounded-xl border border-black/15 bg-white p-2 text-sm">
              <input
                type="radio"
                name="preset"
                checked={preset === "501_DOUBLE"}
                onChange={() => onSelectPreset("501_DOUBLE")}
              />{" "}
              501 Double Out
            </label>
          </div>
          {preset === "CUSTOM" && (
            <p className="mt-2 text-xs text-muted-foreground">Custom X01 settings selected.</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label>Invite friends</Label>
        {friends.length === 0 && <p className="text-sm text-muted-foreground">Add friends first.</p>}
        {friends.map((friend) => {
          const checked = selectedInvitees.includes(friend.id);
          return (
            <label key={friend.id} className="flex items-center gap-2 rounded-xl border border-black/10 bg-white p-3 text-sm">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onToggleInvitee(friend.id, event.target.checked)}
              />
              {friend.name} @{friend.handle}
            </label>
          );
        })}
      </div>

      {selectedInvitees.map((id) => (
        <input key={id} type="hidden" name="invitee" value={id} />
      ))}

      <div className="space-y-2">
        <Label>Player order (drag and drop)</Label>
        <div className="space-y-2">
          {orderedPlayers.map((player) => (
            <div
              key={player.id}
              draggable
              onDragStart={() => setDraggingId(player.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => onDropOn(player.id)}
              className="cursor-move rounded-xl border border-black/10 bg-white p-3 text-sm"
            >
              {player.name} @{player.handle}
              {player.id === me.id ? " (you)" : ""}
            </div>
          ))}
        </div>
        <input type="hidden" name="playerOrder" value={playerOrder.join(",")} />
      </div>

      <div className="flex gap-2">
        <Button type="submit" className="rounded-full px-7">
          Create game
        </Button>
      </div>
    </form>
  );
}
