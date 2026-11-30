-- Medición Google Ads (dic 2026):
-- 1) IDs de clic de Google en iPhone (gbraid / wbraid) para los leads del formulario.
-- 2) Bitácora de clics a WhatsApp con folio (W-XXXXXX) y su atribución, para subir citas/ventas a Google Ads y Meta.
ALTER TABLE leads ADD COLUMN gbraid TEXT;
ALTER TABLE leads ADD COLUMN wbraid TEXT;

CREATE TABLE whatsapp_clics (
  id            BIGSERIAL PRIMARY KEY,
  ref           TEXT NOT NULL UNIQUE,              -- W-XXXXXX (va al final del mensaje de WhatsApp)
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cta           TEXT,                              -- botón que tocó (hero_whatsapp, dock_whatsapp, …)
  pagina        TEXT,
  modelo        TEXT,
  referrer      TEXT,
  landing       TEXT,                              -- primera página de la visita que trajo el anuncio
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  utm_content   TEXT,
  utm_term      TEXT,
  gclid         TEXT,
  gbraid        TEXT,
  wbraid        TEXT,
  fbclid        TEXT,
  fbp           TEXT,
  fbc           TEXT,
  user_agent    TEXT,
  es_prueba     BOOLEAN NOT NULL DEFAULT FALSE,
  -- Seguimiento comercial (lo actualiza el CRM o el asesor con el folio del mensaje)
  estado        TEXT NOT NULL DEFAULT 'nuevo',     -- nuevo, contactado, cita, visita, venta, perdido
  estado_en     TIMESTAMPTZ,
  valor_venta   NUMERIC(12,2),
  asesor        TEXT,
  folio_lead    TEXT                               -- si después también llenó el formulario (JV-…)
);

CREATE INDEX whatsapp_clics_creado_en_idx ON whatsapp_clics (creado_en DESC);
CREATE INDEX whatsapp_clics_estado_idx ON whatsapp_clics (estado);
