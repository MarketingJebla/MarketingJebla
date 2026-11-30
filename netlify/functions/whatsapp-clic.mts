// POST /api/whatsapp-clic — registra cada clic a WhatsApp con su folio (W-XXXXXX) y su atribución
// (gclid / gbraid / wbraid / fbclid / UTM). Lo llama src/assets/site.js con navigator.sendBeacon.
// El folio llega al asesor al final del mensaje: "(Ref. W-XXXXXX)". Con él, el CRM marca cita/venta
// (POST /api/crm/whatsapp/:ref/estado) y esa venta se sube a Google Ads (GET /api/crm/google-ads-offline).
import type { Config, Context } from "@netlify/functions";
import { db } from "../lib/leads.mts";

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const val = (v: unknown, max = 300) => str(v, max) || null;

export default async (req: Request, _context: Context) => {
  let b: any;
  try {
    const text = await req.text();
    if (text.length > 8000) return new Response(null, { status: 413 });
    b = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const ref = str(b?.ref, 20);
  if (!/^W-[A-Z0-9]{6}$/.test(ref)) return new Response(null, { status: 422 });
  const u = b.utm && typeof b.utm === "object" ? b.utm : {};
  const ua = (req.headers.get("user-agent") || "").slice(0, 300) || null;
  const prueba = str(u.utm_source, 40).toLowerCase() === "prueba";

  await db.sql`
    INSERT INTO whatsapp_clics (ref, cta, pagina, modelo, referrer, landing, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
      gclid, gbraid, wbraid, fbclid, fbp, fbc, user_agent, es_prueba)
    VALUES (${ref}, ${val(b.cta, 60)}, ${val(b.pagina, 200)}, ${val(b.modelo, 80)}, ${val(b.referrer)}, ${val(u.landing, 200)},
      ${val(u.utm_source, 120)}, ${val(u.utm_medium, 120)}, ${val(u.utm_campaign, 200)}, ${val(u.utm_content, 200)}, ${val(u.utm_term, 200)},
      ${val(u.gclid)}, ${val(u.gbraid)}, ${val(u.wbraid)}, ${val(u.fbclid)}, ${val(b.fbp, 120)}, ${val(b.fbc)}, ${ua}, ${prueba})
    ON CONFLICT (ref) DO NOTHING`;
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
};

export const config: Config = {
  path: "/api/whatsapp-clic",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
