/**
 * visionnet-browser.ts — Attribution VisionNet côté navigateur uniquement.
 *
 * Ordre de priorité pour visitor_id :
 *   1. window.__vn_visitor_id  (global injecté par tracker.js)
 *   2. window.VisionNet?.getVisitorId()
 *   3. localStorage("_vn_vid_cache") — cache interne sauvegardé dès le chargement de tracker.js
 *   4. localStorage("vn_vid")  — clé écrite par tracker.js lui-même
 *   5. cookie "__vn_id"        (cookie posé par tracker.js)
 *   6. cookie "vn_vid"         (alias legacy / spec originale)
 *
 * Ordre de priorité pour vn_ref :
 *   1. window.__vn_ref         (global injecté par tracker.js)
 *   2. window.VisionNet?.getRef()
 *   3. localStorage("_vn_ref_cache") — clé interne persistée dès l'arrivée sur la page
 *   4. localStorage("vn_ref")  — clé écrite par tracker.js lui-même
 *   5. cookie "vn_ref"
 *   6. paramètre ?vn_ref= de l'URL courante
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

// Clés internes isolées pour ne pas entrer en conflit avec tracker.js
const CACHE_REF_KEY = "_vn_ref_cache";
const CACHE_VID_KEY = "_vn_vid_cache";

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

function writeLocalStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch { /* storage plein ou bloqué */ }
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

/**
 * Tente de lire le visitor_id depuis toutes les sources disponibles à l'instant T.
 * Appelé immédiatement ET une fois que tracker.js est chargé.
 */
function snapshotVisitorId(): string | null {
  return (
    normalizeValue(window.__vn_visitor_id) ??
    normalizeValue(window.VisionNet?.getVisitorId?.()) ??
    readLocalStorage("vn_vid") ??   // clé native tracker.js
    readCookie("__vn_id") ??
    readCookie("vn_vid")
  );
}

/**
 * Tente de lire vn_ref depuis toutes les sources disponibles à l'instant T.
 */
function snapshotVnRef(): string | null {
  return (
    normalizeValue(window.__vn_ref) ??
    normalizeValue(window.VisionNet?.getRef?.()) ??
    readLocalStorage("vn_ref") ??   // clé native tracker.js
    readCookie("vn_ref") ??
    readQueryParam("vn_ref")
  );
}

/**
 * Persist les valeurs d'attribution dans notre cache localStorage interne
 * pour les rendre disponibles même si tracker.js n'est plus chargé
 * au moment de l'inscription.
 */
function persistAttributionCache(): void {
  const ref = snapshotVnRef();
  const vid = snapshotVisitorId();

  // Ne jamais écraser une valeur déjà présente (première référence = attribution)
  if (ref && !readLocalStorage(CACHE_REF_KEY)) {
    writeLocalStorage(CACHE_REF_KEY, ref);
  }
  if (vid && !readLocalStorage(CACHE_VID_KEY)) {
    writeLocalStorage(CACHE_VID_KEY, vid);
  }
}

/**
 * À appeler une seule fois au premier chargement de page (dans le useEffect racine).
 * 1. Persiste ?vn_ref= de l'URL immédiatement.
 * 2. Surveille le chargement de tracker.js pour capturer visitor_id et vn_ref dès
 *    qu'ils sont disponibles, même si le script charge lentement.
 */
export function initVisionNetRef(): void {
  if (typeof window === "undefined") return;

  // 1. Capturer ?vn_ref= de l'URL d'arrivée (avant toute navigation)
  const urlRef = readQueryParam("vn_ref");
  if (urlRef && !readLocalStorage(CACHE_REF_KEY)) {
    writeLocalStorage(CACHE_REF_KEY, urlRef);
    // Aussi persister dans sessionStorage pour compatibilité
    try { window.sessionStorage.setItem("vn_ref", urlRef); } catch { /* */ }
  }

  // 2. Snapshot immédiat si tracker.js a déjà chargé (page rechargée)
  persistAttributionCache();

  // 3. Écouter le chargement du script tracker.js injecté dynamiquement
  //    pour capturer visitor_id dès qu'il est posé
  const trackerScript = document.querySelector(
    "script[src*='vision243.vercel.app/tracker.js']"
  ) as HTMLScriptElement | null;

  if (trackerScript && !trackerScript.dataset["vnListening"]) {
    trackerScript.dataset["vnListening"] = "1";
    trackerScript.addEventListener("load", () => {
      // Petit délai pour laisser tracker.js écrire ses cookies/globals
      setTimeout(persistAttributionCache, 200);
    });
  }

  // 4. Fallback : vérifier périodiquement pendant 10 secondes si tracker.js
  //    pose visitor_id (utile si le script était déjà dans le DOM mais non encore exécuté)
  let attempts = 0;
  const poll = setInterval(() => {
    attempts++;
    persistAttributionCache();
    if (attempts >= 20 || readLocalStorage(CACHE_VID_KEY)) {
      clearInterval(poll);
    }
  }, 500);
}

function resolveVnRef(): string | null {
  return (
    normalizeValue(window.__vn_ref) ??
    normalizeValue(window.VisionNet?.getRef?.()) ??
    readLocalStorage(CACHE_REF_KEY) ??
    readLocalStorage("vn_ref") ??
    readCookie("vn_ref") ??
    readQueryParam("vn_ref")
  );
}

function resolveVisitorId(): string | null {
  return (
    normalizeValue(window.__vn_visitor_id) ??
    normalizeValue(window.VisionNet?.getVisitorId?.()) ??
    readLocalStorage(CACHE_VID_KEY) ??
    readLocalStorage("vn_vid") ??
    readCookie("__vn_id") ??
    readCookie("vn_vid")
  );
}

/**
 * Retourne les identifiants d'attribution VisionNet côté navigateur.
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
