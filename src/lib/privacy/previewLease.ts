/** Translate the trusted HTTP server clock into a conservative local display deadline. */
export function normalizePreviewLease(value: unknown, serverDate: string | null, startedAt: number, now = Date.now()): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isFinite(startedAt) || startedAt > now || startedAt + 30000 <= now) return null;
  const parsed = serverDate ? Date.parse(serverDate) : NaN;
  const hasServerClock = Number.isFinite(parsed);
  const remaining = value - (hasServerClock ? parsed : now);
  // HTTP Date has one-second precision. Never accept a longer issued lease.
  if (remaining <= 0 || remaining > 31000) return null;
  const deadline = Math.min(startedAt + 30000, now + remaining - (hasServerClock ? 1000 : 0));
  return deadline > now ? deadline : null;
}
