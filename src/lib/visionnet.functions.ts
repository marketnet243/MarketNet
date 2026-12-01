import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/lib/imported-database.server";
import { emitVisionNetEvent } from "@/lib/visionnet.server";

const attributionSchema = z.object({
  vnRef: z.string().trim().max(128).nullable().optional(),
  visitorId: z.string().trim().max(128).nullable().optional(),
  isExplicitSignup: z.boolean().optional(),
  authMethod: z.enum(["email", "google"]).optional(),
});

/**
 * Sauvegarde l'attribution VisionNet (première référence) sur le profil utilisateur
 * et émet l'événement `signup` de manière idempotente (une seule fois par utilisateur).
 */
export const syncVisionNetAttributionAndSignup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => attributionSchema.parse(d))
  .handler(async ({ data, context }) => {
    const sb = supabaseAdmin;
    const userId = context.userId;

    const { data: profile } = await sb
      .from("profiles")
      .select("id, created_at, full_name, vn_ref, vn_vid, vn_signup_sent_at")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) {
      return { ok: false };
    }

    const incomingRef = data.vnRef?.trim() || null;
    const incomingVid = data.visitorId?.trim() || null;

    const nextRef = profile.vn_ref || incomingRef;
    const nextVid = profile.vn_vid || incomingVid;

    if ((!profile.vn_ref && incomingRef) || (!profile.vn_vid && incomingVid)) {
      await sb
        .from("profiles")
        .update({
          vn_ref: nextRef,
          vn_vid: nextVid,
          vn_attributed_at: new Date().toISOString(),
        })
        .eq("id", userId);
    }

    // Pour OAuth Google, on ne déclenche `signup` que si le profil vient d'être créé (<= 15 min)
    // et n'a pas encore envoyé l'événement `signup`.
    const createdAtMs = Date.parse(profile.created_at);
    const isRecentlyCreated =
      !Number.isNaN(createdAtMs) && Date.now() - createdAtMs <= 15 * 60 * 1000;

    const shouldSendSignup =
      !profile.vn_signup_sent_at && (data.isExplicitSignup === true || isRecentlyCreated);

    if (shouldSendSignup) {
      // Verrou atomique pour éviter les doublons en cas d'appels concurrents
      const { data: claimed } = await sb
        .from("profiles")
        .update({ vn_signup_sent_at: new Date().toISOString() })
        .eq("id", userId)
        .is("vn_signup_sent_at", null)
        .select("id")
        .maybeSingle();

      if (claimed) {
        const userName = profile.full_name?.trim() || null;
        await emitVisionNetEvent({
          eventType: "signup",
          externalUserId: userId,
          vnRef: nextRef,
          visitorId: nextVid,
          metadata: {
            auth_method: data.authMethod ?? (data.isExplicitSignup ? "email" : "google"),
            ...(userName ? { name: userName } : {}),
          },
        });
      }
    }

    return { ok: true };
  });

export const trackVisionNetOnboardingStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        step: z.string().trim().min(1).max(100),
        stepNumber: z.number().int().min(0).max(20).optional(),
      })
      .parse(d)
  )
  .handler(async ({ data, context }) => {
    await emitVisionNetEvent({
      eventType: "onboarding_step",
      externalUserId: context.userId,
      step: data.step,
      metadata: data.stepNumber !== undefined ? { step_number: data.stepNumber } : {},
    });

    return { ok: true };
  });

export const trackVisionNetActivation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        shopName: z.string().trim().max(120).optional(),
        shopSlug: z.string().trim().max(120).optional(),
      })
      .parse(d)
  )
  .handler(async ({ data, context }) => {
    await emitVisionNetEvent({
      eventType: "activation",
      externalUserId: context.userId,
      metadata: {
        action: "shop_created",
        ...(data.shopName ? { shop_name: data.shopName } : {}),
        ...(data.shopSlug ? { shop_slug: data.shopSlug } : {}),
      },
    });

    return { ok: true };
  });
