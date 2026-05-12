export type UserRealtimeEvent = {
  type: "game_invite_received";
  userId: string;
  timestamp: number;
  payload?: Record<string, unknown>;
};

type Listener = (event: UserRealtimeEvent) => void;
type UserChannelMap = Map<string, Map<string, Listener>>;

const globalRef = globalThis as unknown as {
  __dartScorerUserChannels?: UserChannelMap;
};

const channels: UserChannelMap = globalRef.__dartScorerUserChannels ?? new Map();

if (!globalRef.__dartScorerUserChannels) {
  globalRef.__dartScorerUserChannels = channels;
}

export function subscribeToUser(userId: string, listener: Listener): () => void {
  const id = crypto.randomUUID();
  const byUser = channels.get(userId) ?? new Map<string, Listener>();
  byUser.set(id, listener);
  channels.set(userId, byUser);

  return () => {
    const current = channels.get(userId);
    if (!current) return;
    current.delete(id);
    if (current.size === 0) {
      channels.delete(userId);
    }
  };
}

export function publishUserEvent(event: UserRealtimeEvent): void {
  const listeners = channels.get(event.userId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners.values()) {
    try {
      listener(event);
    } catch {
      // no-op
    }
  }
}
