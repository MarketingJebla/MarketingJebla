# Sitio Chevrolet Jebla Ciudad Victoria — instrucciones para Claude

Sitio estático de captación de leads para Chevrolet Jebla (Ciudad Victoria, Tamaulipas). El dueño no es programador: responde en español, claro y breve.

## Cómo está hecho
- `src/data.mjs`: datos editables (agencia, horarios, municipios, modelos, precios, colores, promociones). `PENDIENTE` = dato por confirmar.
- `build.mjs`: genera todas las páginas (inicio, catálogo, 7 modelos, gracias, 404) y el formulario (`leadForm`).
- `src/secciones.mjs`: promociones, financiamiento, auto a cuenta, servicio, prueba de manejo, contacto, aviso de privacidad.
- `src/assets/`: `styles.css`, `site.js` (formularios, validación, calculadora, colores, dataLayer), `icons.svg`.
- `public/`: salida generada. **No editar a mano**; se regenera.

## Flujo de trabajo
1. Editar archivos en `src/` o `build.mjs`.
2. Correr `node build.mjs` (sin dependencias).
3. Probar: abrir `public/` con un servidor local, revisar celular (320 y 390 px) y escritorio, sin desbordes horizontales ni errores de consola; probar el formulario completo hasta `/gracias/`.
4. Commit y push a `main`. Netlify publica la carpeta `public/` (ver `netlify.toml`).

## Reglas
- Mobile-first y enfocado en conversión: pocos campos, CTAs claros, WhatsApp y llamada siempre a la mano.
- Respetar la marca: colores y estilo del sitio oficial; no inventar precios, versiones ni promociones (usar "Pide tu precio" o marcar PENDIENTE).
- Los formularios envían a `/api/leads` (ver "Leads"); el navegador guarda además una copia en localStorage (`#leads`).
- Formularios de ventas (función `leadForm`): paso 1 = tiempo para estrenar + enganche estimado (y selector de modelo donde no se conoce); paso 2 = nombre completo, WhatsApp y correo. Opciones y puntos en `TIEMPOS`/`ENGANCHES` de `src/data.mjs`; cada lead lleva `calidad` caliente/tibio/frío. El formulario de servicio no lleva calificación.
- Mantener el aviso de privacidad en todo formulario (línea de texto con enlace bajo el botón).
- El sitio está en campañas: `SITE.preview` debe quedar en `false` (sin franja de prueba). `SITE.indexar=false` = noindex para buscadores, pero robots.txt deja entrar a los revisores de Google Ads y Meta; no los bloquees.

## Medición (GTM, GA4, Google Ads, Meta)
- IDs en `TRACKING` de `src/data.mjs`. El sitio solo carga GTM; GA4, Google Ads y el Pixel de Meta viven dentro del contenedor.
- `node tracking/gtm-container.mjs` genera `tracking/gtm-container.json` para importar en GTM (Combinar → Reemplazar conflictivos).
- Páginas de modelo empujan `view_item` (modelo, precio) → GA4 view_item y Meta ViewContent (audiencias por modelo).
- Meta API de Conversiones (servidor) en `sendMetaLead` (`netlify/lib/leads.mts`): se activa con `META_CAPI_TOKEN`; usa event_id = folio para deduplicar con el Pixel.
- Google Ads: IDs y etiquetas en `TRACKING` (`googleAds`, `adsLabelLead`, `adsLabelWhatsapp`, `adsLabelLlamada`, `adsLabelMaps`) y valores relativos en `adsValores`. Al llenarlos, correr `node tracking/gtm-container.mjs` e importar el JSON. El lead se valora por `calidad` y lleva conversiones mejoradas; "Cómo llegar" se mide con un activador de clic de enlace a Google Maps.
- Atribución: `site.js` guarda UTM y los IDs de clic (`gclid`, `gbraid`, `wbraid`, `fbclid`) 90 días en localStorage (`jebla_attr`).
- WhatsApp: cada clic agrega `(Ref. W-XXXXXX)` al mensaje y hace POST a `/api/whatsapp-clic` (tabla `whatsapp_clics`). El CRM marca el avance en `/api/crm/whatsapp/:ref/estado`, y `/api/crm/google-ads-offline` genera el CSV de citas y ventas para subir a Google Ads (docs/integracion-crm.md §9–10).
- `lead_submit` lleva `event_id` (= folio, para deduplicar con API de Conversiones/CRM) y `user_data` (solo Meta y Google Ads, nunca GA4).

## Leads (base de datos + Google Sheets)
- El formulario hace POST a `/api/leads` (`netlify/functions/leads.mts`): valida, descarta spam (campo trampa `empresa`) y guarda en **Netlify Database** (tabla `leads`, migraciones en `netlify/database/migrations/`). Esa tabla es la fuente de verdad para el CRM.
- Copia a Google Sheets: `netlify/lib/leads.mts` → Apps Script (`tracking/apps-script.gs`) cuya URL va en la variable de entorno `SHEETS_WEBHOOK_URL`. `leads.mts` reintenta al momento (2 y 5 s) y `sync-sheets.mts` recoge pendientes una vez al día (7:40 a. m.). No subir esa frecuencia: cada corrida despierta la base y gasta créditos de Netlify.
- Cambios de esquema: SIEMPRE con una migración nueva (nunca editar una ya aplicada).
- El navegador también guarda copia en localStorage (`#leads` para verla).

## CRM
- API para el CRM en `netlify/functions/crm-api.mts` (`/api/crm/*`, llave `CRM_API_KEY`). Contrato completo en `docs/integracion-crm.md`: cualquier cambio a campos o rutas se refleja ahí.
- Webhook opcional al CRM (`CRM_WEBHOOK_URL` + `CRM_WEBHOOK_SECRET`, firma HMAC); reintento en `sync-sheets.mts`.
- Leads de prueba (`nombre` "PRUEBA…" o `utm_source=prueba`) se marcan `es_prueba` y se excluyen de la API por defecto.
