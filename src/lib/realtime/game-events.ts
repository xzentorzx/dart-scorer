export type GameRealtimeEvent = {
  type:
    | "invite_response"
    | "game_started"
    | "turn_submitted"
    | "turn_undone"
    | "game_finished"
    | "draft_update";
  gameId: string;
  timestamp: number;
  payload?: Record<string, unknown>;
};

type Listener = (event: GameRealtimeEvent) => void;

type GameChannelMap = Map<string, Map<string, Listener>>;

const globalRef = globalThis as unknown as {
  __dartScorerGameChannels?: GameChannelMap;
};

const channels: GameChannelMap = globalRef.__dartScorerGameChannels ?? new Map();

if (!globalRef.__dartScorerGameChannels) {
  globalRef.__dartScorerGameChannels = channels;
}

export function subscribeToGame(gameId: string, listener: Listener): () => void {
  const id = crypto.randomUUID();
  const byGame = channels.get(gameId) ?? new Map<string, Listener>();
  byGame.set(id, listener);
  channels.set(gameId, byGame);

  return () => {
    const current = channels.get(gameId);
    if (!current) return;
    current.delete(id);
    if (current.size === 0) {
      channels.delete(gameId);
    }
  };
}

export function publishGameEvent(event: GameRealtimeEvent): void {
  const listeners = channels.get(event.gameId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners.values()) {
    try {
      listener(event);
    } catch {
      // no-op
    }
  }
}
