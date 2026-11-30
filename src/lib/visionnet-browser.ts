/**
 * visionnet-browser.ts — Attribution VisionNet côté navigateur uniquement.
 *
 * Ordre de priorité pour visitor_id :
 *   1. window.__vn_visitor_id  (global injecté par tracker.js)
 *   2. window.VisionNet?.getVisitorId()
 *   3. cookie "__vn_id"        (cookie posé par tracker.js)
 *   4. cookie "vn_vid"         (alias legacy)
 *
 * Ordre de priorité pour vn_ref :
 *   1. window.__vn_ref         (global injecté par tracker.js)
 *   2. window.VisionNet?.getRef()
 *   3. localStorage("vn_ref")  (persisté par initVisionNetRef() au premier chargement)
 *   4. cookie "vn_ref"
 *   5. paramètre ?vn_ref= de l'URL courante
 */

declare global {
  interface Window {
    __vn_visitor_id?: string | null;
    __vn_ref?: string | null;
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
  for (const part of document.cookie.split(";")) {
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

function readLocalStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(key)?.trim();
    return val || null;
  } catch {
    return null;
  }
}

function readQueryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = new URLSearchParams(window.location.search).get(name)?.trim();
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

const VN_REF_LS_KEY = "vn_ref";
const VN_REF_SS_KEY = "vn_ref";

/**
 * À appeler une seule fois au premier chargement de page (avant le formulaire d'inscription).
 * Lit ?vn_ref= dans l'URL et le persiste en localStorage + sessionStorage pour qu'il
 * soit disponible même après navigation ou rechargement.
 */
export function initVisionNetRef(): void {
  if (typeof window === "undefined") return;

  const urlRef = readQueryParam("vn_ref");
  if (urlRef) {
    try {
      window.localStorage.setItem(VN_REF_LS_KEY, urlRef);
    } catch { /* storage plein ou bloqué */ }
    try {
      window.sessionStorage.setItem(VN_REF_SS_KEY, urlRef);
    } catch { /* idem */ }
  }
}

/**
 * Lit la valeur de vn_ref depuis toutes les sources disponibles par ordre de priorité.
 */
function resolveVnRef(): string | null {
  return (
    normalizeValue(window.__vn_ref) ??
    normalizeValue(window.VisionNet?.getRef?.()) ??
    readLocalStorage(VN_REF_LS_KEY) ??
    readCookie("vn_ref") ??
    readQueryParam("vn_ref")
  );
}

/**
 * Lit le visitor_id depuis toutes les sources disponibles par ordre de priorité.
 */
function resolveVisitorId(): string | null {
  return (
    normalizeValue(window.__vn_visitor_id) ??
    normalizeValue(window.VisionNet?.getVisitorId?.()) ??
    readCookie("__vn_id") ??
    readCookie("vn_vid")
  );
}

/**
 * Retourne les identifiants d'attribution VisionNet côté navigateur.
 * Couvre tracker.js (globals + cookie __vn_id), l'API window.VisionNet,
 * le localStorage et le paramètre ?vn_ref= de l'URL.
 */
export function getVisionNetAttribution(): VisionNetAttribution {
  if (typeof window === "undefined") {
    return { vnRef: null, visitorId: null };
  }

  return {
    vnRef: resolveVnRef(),
    visitorId: resolveVisitorId(),
  };
}
