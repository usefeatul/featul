import { db } from "@featul/db";
import { publishScheduledChangelogEntries } from "@featul/api/changelog/schedule";

const DEV_SCHEDULER_KEY = Symbol.for("featul.devScheduler");

function isNetworkError(error: unknown): boolean {
  for (let current = error, depth = 0; current && depth < 5; depth++) {
    const message = current instanceof Error ? current.message : String(current);
    if (/fetch failed|Error connecting to database|ECONNRESET|ETIMEDOUT|ENOTFOUND/i.test(message)) return true;
    const next = current as { cause?: unknown; sourceError?: unknown };
    current = next.sourceError ?? next.cause;
  }
  return false;
}

/**
 * Vercel Cron only runs on deployments, so `next dev` would never publish scheduled changelog
 * entries. Locally we tick the same job every minute; the global flag keeps hot reloads from
 * starting a second timer. Node only: loaded from instrumentation's nodejs branch.
 */
export function startDevScheduler() {
  const store = globalThis as Record<symbol, unknown>;
  if (store[DEV_SCHEDULER_KEY]) return;
  store[DEV_SCHEDULER_KEY] = true;

  const tick = async () => {
    try {
      const result = await publishScheduledChangelogEntries(db);
      if (result.published) console.warn(`[dev scheduler] Published ${result.published} scheduled changelog entries`);
    } catch (error) {
      // A dropped connection (wifi blip, laptop waking up) is retried on the next tick: keep it to one line.
      if (isNetworkError(error)) {
        console.warn("[dev scheduler] Database unreachable, retrying in a minute");
        return;
      }
      console.error("[dev scheduler] Scheduled changelog publish failed", error);
    }
  };

  void tick();
  setInterval(tick, 60_000);
}
