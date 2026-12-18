// Red de seguridad diaria: copia al Google Sheet (y al webhook del CRM, si existe) los leads que fallaron al momento
// y en los reintentos inmediatos de leads.mts.
// Corre una vez al día, 13:40 UTC = 7:40 a. m. en Ciudad Victoria, antes de abrir.
// OJO con los créditos: cada corrida despierta la base de datos y Netlify cobra hasta que se vuelve a dormir (5 min).
// Cada 15 minutos costaba unos 4,400 créditos al mes; no subir la frecuencia. Si urge, "Run now" en el panel de Netlify.
import type { Config } from "@netlify/functions";
import { db, syncToSheet, syncToCrm, type Lead } from "../lib/leads.mts";

const LIMITE_MS = 16_000; // no inicia lotes nuevos después de esto (la función programada se corta a los 30 s)
const LOTE = 5;

async function enviarLotes(leads: Lead[], enviar: (l: Lead) => Promise<boolean>, inicio: number): Promise<number> {
  let ok = 0;
  for (let i = 0; i < leads.length && Date.now() - inicio < LIMITE_MS; i += LOTE)
    ok += (await Promise.all(leads.slice(i, i + LOTE).map(enviar))).filter(Boolean).length;
  return ok;
}

export default async () => {
  const inicio = Date.now();
  if (Netlify.env.get("CRM_WEBHOOK_URL")) {
    const crm = await db.sql`
      SELECT * FROM leads WHERE crm_sync_en IS NULL AND crm_intentos < 20 AND creado_en > NOW() - INTERVAL '14 days'
      ORDER BY creado_en ASC LIMIT 50`;
    const n = await enviarLotes(crm, syncToCrm, inicio);
    if (crm.length) console.log(`sync: ${n}/${crm.length} leads entregados al CRM`);
  }
  if (!Netlify.env.get("SHEETS_WEBHOOK_URL")) return;
  const pendientes = await db.sql`
    SELECT * FROM leads
    WHERE sheet_sync_en IS NULL AND sheet_intentos < 20 AND creado_en > NOW() - INTERVAL '14 days'
    ORDER BY creado_en ASC LIMIT 50`;
  const ok = await enviarLotes(pendientes, syncToSheet, inicio);
  console.log(`sync-sheets: ${ok}/${pendientes.length} leads copiados al Sheet`);
};

export const config: Config = { schedule: "40 13 * * *" };
