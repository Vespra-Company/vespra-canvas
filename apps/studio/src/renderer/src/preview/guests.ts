export type FrameGuestMessage =
  | { type: 'vespra-lab-hmr'; tokensCss: string; heroClasses: string }
  | { type: 'vespra-lab-force-state'; state: 'hover' | 'focus-visible' | 'active' | null };

type BroadcastMessage = Extract<FrameGuestMessage, { type: 'vespra-lab-hmr' }>;

const guests = new Map<string, Window>();
let lastBroadcast: BroadcastMessage | null = null;

/** A guest that attaches after a broadcast gets the latest one, so an edit made while it loaded still lands. */
export function attachFrameGuest(frameId: string, guest: Window): () => void {
  guests.set(frameId, guest);
  if (lastBroadcast !== null) guest.postMessage(lastBroadcast, '*');
  return () => {
    if (guests.get(frameId) === guest) guests.delete(frameId);
  };
}

export function broadcastToFrameGuests(message: BroadcastMessage): void {
  lastBroadcast = message;
  for (const guest of guests.values()) guest.postMessage(message, '*');
}

export function postToFrameGuest(frameId: string, message: FrameGuestMessage): void {
  guests.get(frameId)?.postMessage(message, '*');
}
