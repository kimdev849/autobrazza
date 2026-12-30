const VISITOR_KEY = "ab_vid";
const SESSION_KEY = "ab_sid";

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "v-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getStorage(storage: Storage, key: string): string {
  try {
    let v = storage.getItem(key);
    if (!v) {
      v = uuid();
      storage.setItem(key, v);
    }
    return v;
  } catch {
    return uuid();
  }
}

export function getVisitorId(): string {
  return getStorage(localStorage, VISITOR_KEY);
}

export function getSessionId(): string {
  return getStorage(sessionStorage, SESSION_KEY);
}

export async function trackEvent(
  type: string,
  payload: { path?: string; vehicleId?: number; source?: string; metadata?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    if (window.location.pathname.startsWith("/admin")) return;
    const { apiPost } = await import("./api");
    await apiPost("/api/analytics/event", {
      type,
      path: payload.path ?? window.location.pathname,
      vehicleId: payload.vehicleId,
      source: payload.source,
      metadata: payload.metadata,
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
    });
  } catch {
    // Analytics ne doit jamais bloquer l'interface.
  }
}