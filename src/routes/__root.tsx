import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { initVisionNetRef } from "../lib/visionnet-browser";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">Cette page n’existe pas ou a été déplacée.</p>
        <div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Retour à l’accueil</Link></div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-normal text-foreground">La page n’a pas pu se charger</h1>
        <p className="mt-2 text-sm text-muted-foreground">Vous pouvez réessayer ou revenir à l’accueil.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Réessayer</Button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Retour à l’accueil</a>
        </div>
      </div>
    </div>
  );
}

function RootPending() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F0F2F5] text-slate-400 text-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        <span className="font-medium text-slate-600">Chargement…</span>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => {
    const siteOrigin = (process.env["MARKETNET_SITE_URL"] || process.env["VITE_PUBLIC_URL"] || "https://appmarketnet.vercel.app").replace(/\/+$/, "");
    const shareImage = `${siteOrigin}/og-image.png`;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { name: "theme-color", content: "#4F46E5" },
        { title: "MarketNet" },
        { name: "description", content: "Votre boutique en ligne, vos commandes sur WhatsApp." },
        { name: "author", content: "MarketNet" },
        { property: "og:site_name", content: "MarketNet" },
        { property: "og:title", content: "MarketNet — Votre boutique en ligne, vos commandes sur WhatsApp" },
        { property: "og:description", content: "Créez facilement votre boutique en ligne et recevez vos commandes sur WhatsApp." },
        { property: "og:type", content: "website" },
        { property: "og:image", content: shareImage },
        { property: "og:image:secure_url", content: shareImage },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: "MarketNet — Votre boutique en ligne" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: shareImage },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "icon", href: "/favicon.png", type: "image/png" },
        { rel: "apple-touch-icon", href: "/favicon.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Figtree:wght@500;700&family=Playfair+Display:wght@600;700&display=swap" },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  pendingComponent: RootPending,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function isVisionNetExcludedPath(pathname: string): boolean {
  return (
    pathname === "/b" ||
    pathname.startsWith("/b/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

const VISIONNET_ALLOWED_HOSTNAMES = [
  "appmarketnet.vercel.app",
  "www.appmarketnet.vercel.app",
] as const;

const VISIONNET_LOADER_SCRIPT = `(function(){var h=window.location.hostname;if(${JSON.stringify(VISIONNET_ALLOWED_HOSTNAMES)}.indexOf(h)===-1)return;var s=document.createElement("script");s.async=true;s.src="https://vision243.vercel.app/tracker.js";s.setAttribute("data-site-id","mkt_bc7b6aca");s.setAttribute("data-key","pk_live_72d03ac7a1ef439188080595a7648e3f6ce54f31");document.head.appendChild(s);})();`;

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const includeVisionNet = !isVisionNetExcludedPath(pathname);

  return (
    <html lang="fr">
      <head>
        <HeadContent />
        {includeVisionNet && (
          <script dangerouslySetInnerHTML={{ __html: VISIONNET_LOADER_SCRIPT }} />
        )}
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Aller au contenu
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    // Persiste ?vn_ref= dès le premier chargement pour attribution fiable à l'inscription
    initVisionNetRef();

    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") { sessionStorage.removeItem("marketnet-auth-return"); queryClient.clear(); }
      if (event === "SIGNED_IN") {
        const authReturn = sessionStorage.getItem("marketnet-auth-return");
        sessionStorage.removeItem("marketnet-auth-return");
        if (window.location.pathname === "/" && authReturn) window.location.assign(authReturn);
      }
    });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => console.error("[PWA] Impossible d’enregistrer le service worker", error));
    }
    return () => data.subscription.unsubscribe();
  }, [queryClient]);
  return <QueryClientProvider client={queryClient}><Outlet /><Toaster position="top-center" /></QueryClientProvider>;
}
