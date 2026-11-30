declare global {
  interface Window {
    VisionNet?: {
      getRef?: () => string | null | undefined;
      getVisitorId?: () => string | null | undefined;
    };
  }
}

export interface VisionNetAttribution {
  vnRef: string | null;
  visitorId: string | null;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const raw = trimmed.slice(prefix.length);
      try {
        const decoded = decodeURIComponent(raw).trim();
        return decoded || null;
      } catch {
        return raw.trim() || null;
      }
    }
  }
  return null;
}

function readQueryRef(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = new URLSearchParams(window.location.search).get("vn_ref")?.trim();
    return val || null;
  } catch {
    return null;
  }
}

function normalizeValue(val: string | null | undefined): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Récupère les identifiants d'attribution VisionNet côté navigateur
 * via l'API globale window.VisionNet, avec repli sur les cookies HTTP et ?vn_ref=.
 */
export function getVisionNetAttribution(): VisionNetAttribution {
  if (typeof window === "undefined") {
    return { vnRef: null, visitorId: null };
  }

  const vnRef =
    normalizeValue(window.VisionNet?.getRef?.()) ??
    readCookie("vn_ref") ??
    readQueryRef();

  const visitorId =
    normalizeValue(window.VisionNet?.getVisitorId?.()) ??
    readCookie("vn_vid");

  return { vnRef, visitorId };
}
