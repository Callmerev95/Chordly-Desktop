export interface SenderLike {
  origin?: string;
  url?: string;
  id?: string;
}

export function originOf(sender: SenderLike): string | null {
  if (sender.origin) return sender.origin;
  try {
    return sender.url ? new URL(sender.url).origin : null;
  } catch {
    return null;
  }
}

export function createOriginGuard(allowedOrigins: Iterable<string>, ownOrigin: string, extensionId: string) {
  const allowed = new Set(allowedOrigins);
  return (sender: SenderLike): boolean => {
    const origin = originOf(sender);
    return !!origin && (allowed.has(origin) || (origin === ownOrigin && sender.id === extensionId));
  };
}
