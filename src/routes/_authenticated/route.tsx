import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

function AuthenticatedPending() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F0F2F5] text-slate-400 text-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        <span className="font-medium text-slate-600">Chargement de votre espace…</span>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated")({
  head: () => ({ meta: [{ title: 'Route — MarketNet' }, { name: "description", content: 'Consultez et gérez route sur MarketNet.' }, { property: "og:title", content: 'Route — MarketNet' }, { property: "og:description", content: 'Consultez et gérez route sur MarketNet.' }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  ssr: false,
  beforeLoad: async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.user) {
      return { user: sessionData.session.user };
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) throw redirect({ to: "/auth", search: { mode: "login" } });
    return { user: data.user };
  },
  pendingComponent: AuthenticatedPending,
  component: () => <Outlet />,
});
