/** error: it couldn't load. gone: deleted, merged or unpublished. denied: it's there, you can't see it. */
export type PeekStateReason = "error" | "gone" | "denied";

/** An HTTP failure, kept so a side peek can tell a missing page from one you can't open. */
export class PeekLoadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Which state a failed load is: 404 is gone, 401 and 403 are no access, anything else is an error. */
export function peekReason(error: unknown): PeekStateReason {
  const status = error instanceof PeekLoadError ? error.status : 0;
  if (status === 404) return "gone";
  if (status === 401 || status === 403) return "denied";
  return "error";
}
