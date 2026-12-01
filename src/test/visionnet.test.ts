import { createHmac } from "node:crypto";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  signVisionNetPayload,
  buildVisionNetBody,
  computeNextRetryDate,
  sendVisionNetHttp,
  isVisionNetProductionEnvironment,
} from "@/lib/visionnet.server";
import { getVisionNetAttribution, initVisionNetRef } from "@/lib/visionnet-browser";

describe("VisionNet server signing & payload", () => {
  it("signe le corps brut avec HMAC-SHA256(timestamp + '.' + rawBody) en hex minuscule", () => {
    const rawBody = JSON.stringify({ event_type: "signup", external_user_id: "u1" });
    const secret = "whsec_test_secret_123";
    const ts = "1735689600000";

    const expectedHex = createHmac("sha256", secret)
      .update(`${ts}.${rawBody}`)
      .digest("hex");

    const signed = signVisionNetPayload(rawBody, secret, ts);
    expect(signed.timestamp).toBe(ts);
    expect(signed.signature).toBe(`sha256=${expectedHex}`);
    expect(signed.signature).toMatch(/^sha256=[0-9a-f]{64}$/);
  });

  it("construit le payload JSON conforme avec step optionnel", () => {
    const signupBody = buildVisionNetBody({
      eventType: "signup",
      externalUserId: "user-123",
    });
    expect(signupBody).toEqual({
      event_type: "signup",
      external_user_id: "user-123",
      vn_ref: null,
      visitor_id: null,
      metadata: {},
    });
    expect("step" in signupBody).toBe(false);

    const stepBody = buildVisionNetBody({
      eventType: "onboarding_step",
      externalUserId: "user-123",
      vnRef: "PARTNER1",
      visitorId: "vid_abc",
      step: "shop_name",
      metadata: { step_number: 1 },
    });
    expect(stepBody).toEqual({
      event_type: "onboarding_step",
      external_user_id: "user-123",
      vn_ref: "PARTNER1",
      visitor_id: "vid_abc",
      step: "shop_name",
      metadata: { step_number: 1 },
    });
  });

  it("inclut metadata.name s'il est fourni et exclut email ou nom vide", () => {
    const withName = buildVisionNetBody({
      eventType: "signup",
      externalUserId: "user-123",
      metadata: { name: "  Landry Ngoy  ", email: "landry@example.com" },
    });
    expect(withName.metadata).toEqual({ name: "Landry Ngoy" });
    expect("email" in withName.metadata).toBe(false);

    const withEmptyName = buildVisionNetBody({
      eventType: "signup",
      externalUserId: "user-123",
      metadata: { name: "   " },
    });
    expect(withEmptyName.metadata).toEqual({});
  });

  it("calcule un backoff progressif et respecte Retry-After", () => {
    const now = new Date("2026-11-30T00:00:00.000Z");
    expect(computeNextRetryDate(1, null, now).toISOString()).toBe("2026-11-30T00:01:00.000Z");
    expect(computeNextRetryDate(2, null, now).toISOString()).toBe("2026-11-30T00:05:00.000Z");
    expect(computeNextRetryDate(3, null, now).toISOString()).toBe("2026-11-30T00:15:00.000Z");
    expect(computeNextRetryDate(1, "120", now).toISOString()).toBe("2026-11-30T00:02:00.000Z");
  });
});

describe("VisionNet HTTP transport", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("envoie les en-têtes requis et retourne ok=true sur HTTP 200", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const body = buildVisionNetBody({
      eventType: "activation",
      externalUserId: "user-1",
      vnRef: "CODE1",
      visitorId: "vid-1",
    });

    const res = await sendVisionNetHttp(body, {
      siteId: "mkt_bc7b6aca",
      webhookSecret: "secret_123",
    });

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://vision243.vercel.app/api/public/ingest-event");
    expect(init.method).toBe("POST");
    expect(init.headers["content-type"]).toBe("application/json");
    expect(init.headers["x-site-id"]).toBe("mkt_bc7b6aca");
    expect(init.headers["x-timestamp"]).toMatch(/^\d+$/);
    expect(init.headers["x-signature"]).toMatch(/^sha256=[0-9a-f]{64}$/);
  });

  it("marque 429 et 503 comme retryable, mais 400 comme non-retryable", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("rate limited", { status: 429, headers: { "retry-after": "90" } })
    ) as unknown as typeof fetch;

    const body = buildVisionNetBody({ eventType: "signup", externalUserId: "u1" });
    const res429 = await sendVisionNetHttp(body, { siteId: "s", webhookSecret: "k" });
    expect(res429.ok).toBe(false);
    expect(res429.retryable).toBe(true);
    expect(res429.retryAfterHeader).toBe("90");

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("bad request", { status: 400 })
    ) as unknown as typeof fetch;

    const res400 = await sendVisionNetHttp(body, { siteId: "s", webhookSecret: "k" });
    expect(res400.ok).toBe(false);
    expect(res400.retryable).toBe(false);
  });
});

describe("VisionNet client attribution", () => {
  beforeEach(() => {
    delete window.VisionNet;
    delete window.__vn_visitor_id;
    delete window.__vn_ref;
    document.cookie = "vn_ref=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    document.cookie = "vn_vid=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    document.cookie = "__vn_id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    try {
      window.localStorage.removeItem("vn_ref");
      window.localStorage.removeItem("vn_vid");
      window.localStorage.removeItem("_vn_ref_cache");
      window.localStorage.removeItem("_vn_vid_cache");
    } catch {}
    window.history.replaceState({}, "", "/auth");
  });

  it("window.__vn_visitor_id et __vn_ref (tracker.js) ont la priorité maximale", () => {
    window.__vn_visitor_id = "VID_TRACKER";
    window.__vn_ref = "REF_TRACKER";
    expect(getVisionNetAttribution()).toEqual({ vnRef: "REF_TRACKER", visitorId: "VID_TRACKER" });
  });

  it("lit le cookie __vn_id pour le visitor_id (cookie tracker.js)", () => {
    document.cookie = "__vn_id=VID_COOKIE_VN; path=/";
    expect(getVisionNetAttribution().visitorId).toBe("VID_COOKIE_VN");
  });

  it("lit vn_ref depuis localStorage persisté par initVisionNetRef()", () => {
    window.history.replaceState({}, "", "/auth?vn_ref=REF_URL");
    initVisionNetRef();
    window.history.replaceState({}, "", "/onboarding"); // simulate navigation away
    expect(getVisionNetAttribution().vnRef).toBe("REF_URL");
  });

  it("lit prioritairement window.VisionNet puis localStorage puis cookies puis ?vn_ref=", () => {
    window.VisionNet = {
      getRef: () => "REF_API",
      getVisitorId: () => "VID_API",
    };
    expect(getVisionNetAttribution()).toEqual({ vnRef: "REF_API", visitorId: "VID_API" });

    delete window.VisionNet;
    document.cookie = "vn_ref=REF_COOKIE; path=/";
    document.cookie = "vn_vid=VID_COOKIE; path=/";
    expect(getVisionNetAttribution()).toEqual({ vnRef: "REF_COOKIE", visitorId: "VID_COOKIE" });

    document.cookie = "vn_ref=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    window.history.replaceState({}, "", "/auth?vn_ref=REF_QUERY");
    expect(getVisionNetAttribution()).toEqual({ vnRef: "REF_QUERY", visitorId: "VID_COOKIE" });
  });
});

describe("VisionNet production environment guard", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    Object.keys(process.env).forEach((k) => {
      if (!(k in originalEnv)) delete process.env[k];
    });
    Object.assign(process.env, originalEnv);
  });

  it("retourne false en l'absence de VERCEL_ENV", () => {
    delete process.env["VERCEL_ENV"];
    delete process.env["VN_ALLOW_NON_PROD"];
    expect(isVisionNetProductionEnvironment()).toBe(false);
  });

  it("retourne false quand VERCEL_ENV est 'preview'", () => {
    process.env["VERCEL_ENV"] = "preview";
    delete process.env["VN_ALLOW_NON_PROD"];
    expect(isVisionNetProductionEnvironment()).toBe(false);
  });

  it("retourne false quand VERCEL_ENV est 'development'", () => {
    process.env["VERCEL_ENV"] = "development";
    delete process.env["VN_ALLOW_NON_PROD"];
    expect(isVisionNetProductionEnvironment()).toBe(false);
  });

  it("retourne true quand VERCEL_ENV est 'production'", () => {
    process.env["VERCEL_ENV"] = "production";
    delete process.env["VN_ALLOW_NON_PROD"];
    expect(isVisionNetProductionEnvironment()).toBe(true);
  });

  it("retourne true quand VN_ALLOW_NON_PROD est 'true' (override local)", () => {
    delete process.env["VERCEL_ENV"];
    process.env["VN_ALLOW_NON_PROD"] = "true";
    expect(isVisionNetProductionEnvironment()).toBe(true);
  });
});
