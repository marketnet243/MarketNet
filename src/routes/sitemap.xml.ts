import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/lib/imported-database.server";

const staticPaths = ["/", "/terms", "/privacy", "/data-deletion", "/blog"];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeLastmod(value?: string | null): string {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export const Route = createFileRoute("/sitemap/xml")({
  server: {
    handlers: {
      GET: async () => {
        const siteUrl = (
          process.env["MARKETNET_SITE_URL"] ||
          process.env["VITE_PUBLIC_URL"] ||
          "https://appmarketnet.vercel.app"
        ).replace(/\/+$/, "");

        const { data: shops } = await supabaseAdmin
          .from("shops")
          .select("id, slug, updated_at")
          .eq("is_published", true)
          .eq("is_suspended", false)
          .order("updated_at", { ascending: false });

        const shopRows = shops ?? [];
        const shopIds = shopRows.map((shop) => shop.id);
        const [{ data: products }, { data: promotions }] = shopIds.length
          ? await Promise.all([
              supabaseAdmin.from("products").select("id, shop_id, updated_at").in("shop_id", shopIds),
              supabaseAdmin
                .from("promotions")
                .select("id, shop_id, updated_at, status, is_hidden")
                .in("shop_id", shopIds)
                .eq("status", "published")
                .eq("is_hidden", false),
            ])
          : [{ data: [] }, { data: [] }];

        const urls = [
          ...staticPaths.map((path) => ({
            loc: new URL(path, siteUrl).toString(),
            lastmod: normalizeLastmod(),
          })),
          ...shopRows.flatMap((shop) => [
            {
              loc: new URL(`/b/${encodeURIComponent(shop.slug)}`, siteUrl).toString(),
              lastmod: normalizeLastmod(shop.updated_at),
            },
            {
              loc: new URL(`/b/${encodeURIComponent(shop.slug)}/produits`, siteUrl).toString(),
              lastmod: normalizeLastmod(shop.updated_at),
            },
          ]),
          ...(products ?? []).flatMap((product) => {
            const shop = shopRows.find((candidate) => candidate.id === product.shop_id);
            return shop
              ? [{
                  loc: new URL(`/b/${encodeURIComponent(shop.slug)}/p/${product.id}`, siteUrl).toString(),
                  lastmod: normalizeLastmod(product.updated_at),
                }]
              : [];
          }),
          ...(promotions ?? []).flatMap((promotion) => {
            const shop = shopRows.find((candidate) => candidate.id === promotion.shop_id);
            return shop
              ? [{
                  loc: new URL(`/b/${encodeURIComponent(shop.slug)}/promo/${promotion.id}`, siteUrl).toString(),
                  lastmod: normalizeLastmod(promotion.updated_at),
                }]
              : [];
          }),
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
  </url>`
  )
  .join("\n")}
</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
          },
        });
      },
    },
  },
});
