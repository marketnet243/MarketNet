import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { processVisionNetRetryQueue } from "@/lib/visionnet.server";

async function handleCron({ request }: { request: Request }) {
  const authError = await authenticateCronRequest(request);
  if (authError) return authError;

  const summary = await processVisionNetRetryQueue();
  return new Response(
    JSON.stringify({ success: true, ...summary, processedAt: new Date().toISOString() }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

export const Route = createFileRoute("/api/cron/visionnet-retries")({
  server: {
    handlers: {
      GET: handleCron,
      POST: handleCron,
    },
  },
});
