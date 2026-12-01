import { createHmac } from "node:crypto";
import { supabaseAdmin } from "@/lib/imported-database.server";

export const VISIONNET_INGEST_URL = "https://vision243.vercel.app/api/public/ingest-event";
export const VISIONNET_TIMEOUT_MS = 5000;
export const VISIONNET_MAX_RETRY_ATTEMPTS = 6;

const RETRY_DELAYS_SECONDS = [60, 300, 900, 3600, 14400, 43200] as const;

export type VisionNetEventType =
  | "signup"
  | "onboarding_step"
  | "activation"
  | "subscription_activated"
  | "subscription_cancelled";

export interface VisionNetEventInput {
  eventType: VisionNetEventType;
  externalUserId: string;
  vnRef?: string | null;
  visitorId?: string | null;
  step?: string | null;
  metadata?: Record<string, unknown>;
}

export interface VisionNetRequestBody {
  event_type: VisionNetEventType;
  external_user_id: string;
  vn_ref: string | null;
  visitor_id: string | null;
  step?: string;
  metadata: Record<string, unknown>;
}

export interface VisionNetSendResult {
  ok: boolean;
  retryable: boolean;
  status?: number;
  retryAfterHeader?: string | null;
  error?: string;
}

/**
 * Signe le corps JSON brut selon la règle VisionNet :
 * HMAC-SHA256(secret, `${timestamp}.${rawBody}`) au format `sha256=<hex_minuscule>`.
 */
export function signVisionNetPayload(
  rawBody: string,
  secret: string,
  timestamp: string = String(Date.now())
): { timestamp: string; signature: string } {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  return {
    timestamp,
    signature: `sha256=${digest}`,
  };
}

export function buildVisionNetBody(input: VisionNetEventInput): VisionNetRequestBody {
  const rawMetadata = input.metadata ?? {};
  const metadata: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(rawMetadata)) {
    if (key === "email" || value === undefined) continue;
    if (key === "name") {
      if (typeof value === "string" && value.trim().length > 0) {
        metadata["name"] = value.trim();
      }
      continue;
    }
    metadata[key] = value;
  }

  const body: VisionNetRequestBody = {
    event_type: input.eventType,
    external_user_id: input.externalUserId,
    vn_ref: input.vnRef ?? null,
    visitor_id: input.visitorId ?? null,
    metadata,
  };

  if (input.step) {
    body.step = input.step;
  }

  return body;
}

export function computeNextRetryDate(
  attempts: number,
  retryAfterHeader?: string | null,
  now: Date = new Date()
): Date {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (Number.isFinite(seconds) && seconds > 0) {
      const clampedSeconds = Math.min(Math.max(Math.ceil(seconds), 30), 86400);
      return new Date(now.getTime() + clampedSeconds * 1000);
    }
    const parsedDate = Date.parse(retryAfterHeader);
    if (!Number.isNaN(parsedDate) && parsedDate > now.getTime()) {
      const diffMs = Math.min(Math.max(parsedDate - now.getTime(), 30_000), 86_400_000);
      return new Date(now.getTime() + diffMs);
    }
  }

  const idx = Math.min(Math.max(attempts - 1, 0), RETRY_DELAYS_SECONDS.length - 1);
  const delaySeconds = RETRY_DELAYS_SECONDS[idx];
  return new Date(now.getTime() + delaySeconds * 1000);
}

export async function sendVisionNetHttp(
  body: VisionNetRequestBody,
  config: { siteId: string; webhookSecret: string; url?: string; timeoutMs?: number }
): Promise<VisionNetSendResult> {
  const rawBody = JSON.stringify(body);
  const { timestamp, signature } = signVisionNetPayload(rawBody, config.webhookSecret);

  try {
    const response = await fetch(config.url ?? VISIONNET_INGEST_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-site-id": config.siteId,
        "x-timestamp": timestamp,
        "x-signature": signature,
      },
      body: rawBody,
      signal: AbortSignal.timeout(config.timeoutMs ?? VISIONNET_TIMEOUT_MS),
    });

    if (response.ok) {
      return { ok: true, retryable: false, status: response.status };
    }

    const errorText = await response.text().catch(() => "");
    const retryable =
      response.status === 429 || response.status === 408 || response.status >= 500;

    return {
      ok: false,
      retryable,
      status: response.status,
      retryAfterHeader: response.headers.get("retry-after"),
      error: `HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 250)}` : ""}`,
    };
  } catch (err) {
    return {
      ok: false,
      retryable: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function isVisionNetProductionEnvironment(): boolean {
  if (process.env["VN_ALLOW_NON_PROD"] === "true") {
    return true;
  }
  const vercelEnv = process.env["VERCEL_ENV"]?.trim();
  if (vercelEnv) {
    return vercelEnv === "production";
  }
  return false;
}

function getVisionNetServerConfig(): { siteId: string; webhookSecret: string } | null {
  if (!isVisionNetProductionEnvironment()) {
    return null;
  }
  const siteId = process.env["VN_SITE_ID"]?.trim();
  const webhookSecret = process.env["VN_WEBHOOK_SECRET"]?.trim();
  if (!siteId || !webhookSecret) return null;
  return { siteId, webhookSecret };
}

async function getUserVisionNetProfile(
  userId: string
): Promise<{ vnRef: string | null; visitorId: string | null; fullName: string | null }> {
  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("vn_ref, vn_vid, full_name")
      .eq("id", userId)
      .maybeSingle();

    const trimmedName = data?.full_name?.trim() || null;

    return {
      vnRef: data?.vn_ref ?? null,
      visitorId: data?.vn_vid ?? null,
      fullName: trimmedName,
    };
  } catch {
    return { vnRef: null, visitorId: null, fullName: null };
  }
}

export async function getUserVisionNetAttribution(
  userId: string
): Promise<{ vnRef: string | null; visitorId: string | null }> {
  const profile = await getUserVisionNetProfile(userId);
  return { vnRef: profile.vnRef, visitorId: profile.visitorId };
}

/**
 * Enregistre l'événement dans la file d'attente Supabase et tente un envoi immédiat
 * (timeout 5s, non-bloquant, sans jamais lever d'exception vers l'appelant).
 */
export async function emitVisionNetEvent(input: VisionNetEventInput): Promise<void> {
  const config = getVisionNetServerConfig();
  if (!config) {
    return;
  }

  try {
    let vnRef = input.vnRef ?? null;
    let visitorId = input.visitorId ?? null;
    const providedName =
      typeof input.metadata?.["name"] === "string" && input.metadata["name"].trim().length > 0
        ? input.metadata["name"].trim()
        : null;

    let resolvedName = providedName;

    if ((vnRef === null && visitorId === null) || resolvedName === null) {
      const stored = await getUserVisionNetProfile(input.externalUserId);
      if (vnRef === null && visitorId === null) {
        vnRef = stored.vnRef;
        visitorId = stored.visitorId;
      }
      if (resolvedName === null) {
        resolvedName = stored.fullName;
      }
    }

    const enrichedMetadata: Record<string, unknown> = {
      ...(input.metadata ?? {}),
      ...(resolvedName ? { name: resolvedName } : {}),
    };

    const body = buildVisionNetBody({
      ...input,
      vnRef,
      visitorId,
      metadata: enrichedMetadata,
    });

    const { data: queued, error: queueErr } = await (supabaseAdmin as any)
      .from("visionnet_event_queue")
      .insert({
        event_type: input.eventType,
        external_user_id: input.externalUserId,
        vn_ref: vnRef,
        visitor_id: visitorId,
        step: input.step ?? null,
        metadata: body.metadata,
        status: "pending",
        attempts: 0,
        next_retry_at: new Date().toISOString(),
      })
      .select("id")
      .maybeSingle();

    if (queueErr) {
      console.warn("[VisionNet] Erreur insertion file d'attente:", queueErr.message);
    }

    const result = await sendVisionNetHttp(body, config);

    if (queued?.id) {
      if (result.ok) {
        await (supabaseAdmin as any)
          .from("visionnet_event_queue")
          .update({
            status: "sent",
            attempts: 1,
            sent_at: new Date().toISOString(),
            last_error: null,
          })
          .eq("id", queued.id);
      } else {
        const nextStatus = result.retryable ? "pending" : "failed";
        const nextRetryAt = result.retryable
          ? computeNextRetryDate(1, result.retryAfterHeader).toISOString()
          : new Date().toISOString();

        await (supabaseAdmin as any)
          .from("visionnet_event_queue")
          .update({
            status: nextStatus,
            attempts: 1,
            next_retry_at: nextRetryAt,
            last_error: result.error ?? "Erreur inconnue",
          })
          .eq("id", queued.id);
      }
    }
  } catch (err) {
    console.warn("[VisionNet] Erreur non-bloquante lors de l'envoi d'événement:", err);
  }
}

/**
 * Dépile les événements en attente dans `visionnet_event_queue` (appelé par cron).
 */
export async function processVisionNetRetryQueue(limit = 50): Promise<{
  processed: number;
  sent: number;
  failed: number;
  rescheduled: number;
}> {
  const config = getVisionNetServerConfig();
  if (!config) {
    return { processed: 0, sent: 0, failed: 0, rescheduled: 0 };
  }

  const nowIso = new Date().toISOString();
  const { data: rows, error } = await (supabaseAdmin as any)
    .from("visionnet_event_queue")
    .select("*")
    .eq("status", "pending")
    .lte("next_retry_at", nowIso)
    .order("next_retry_at", { ascending: true })
    .limit(limit);

  if (error || !rows?.length) {
    return { processed: 0, sent: 0, failed: 0, rescheduled: 0 };
  }

  let sent = 0;
  let failed = 0;
  let rescheduled = 0;

  for (const row of rows) {
    const nextAttempts = Number(row.attempts ?? 0) + 1;
    const body = buildVisionNetBody({
      eventType: row.event_type,
      externalUserId: row.external_user_id,
      vnRef: row.vn_ref,
      visitorId: row.visitor_id,
      step: row.step,
      metadata: row.metadata ?? {},
    });

    const result = await sendVisionNetHttp(body, config);

    if (result.ok) {
      await (supabaseAdmin as any)
        .from("visionnet_event_queue")
        .update({
          status: "sent",
          attempts: nextAttempts,
          sent_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", row.id);
      sent++;
    } else if (!result.retryable || nextAttempts >= VISIONNET_MAX_RETRY_ATTEMPTS) {
      await (supabaseAdmin as any)
        .from("visionnet_event_queue")
        .update({
          status: "failed",
          attempts: nextAttempts,
          last_error: result.error ?? "Nombre maximal de tentatives atteint",
        })
        .eq("id", row.id);
      failed++;
    } else {
      await (supabaseAdmin as any)
        .from("visionnet_event_queue")
        .update({
          status: "pending",
          attempts: nextAttempts,
          next_retry_at: computeNextRetryDate(nextAttempts, result.retryAfterHeader).toISOString(),
          last_error: result.error ?? "Erreur temporaire",
        })
        .eq("id", row.id);
      rescheduled++;
    }
  }

  return { processed: rows.length, sent, failed, rescheduled };
}
