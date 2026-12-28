# Enlaces a las tiendas por canal

Cada canal lleva su campaña: `ct=` en App Store (con `pt=129370469`) y el `referrer` con `utm_*` en Google Play.

| Canal | Dónde | Estado |
|---|---|---|
| `instagram` | `/ig` (`ig.html`, `tools/enlaces/`) | Publicado 28 dic 2026 |
| `tiktok` | `/tiktok` (`tiktok.html`, `tools/enlaces/`) | Publicado 28 dic 2026 |
| `web` | Portada, `index.html` (dos botones), `utm_medium=referral`, `lanzamiento_140` | En la rama `precio-2027`, sale el 6 ene 2027 |
| `compartir` | `/l/` y `/s/` | **Pendiente**, ver abajo |

## Pendiente: canal "compartir" en /l/ y /s/

Todavía no se ha tocado nada.

**/l/ (invitación a una lista), `404.html` de este repo, botones `#appstore` y `#googleplay`:**
- App Store: se puede añadir `?pt=129370469&ct=compartir&mt=8` sin riesgo.
- Google Play: **cuidado.** El script cambia el `href` por `referrer=hl_invite=<lista>.<token>`, que es lo que abre la invitación después de instalar (enlace diferido). Si se cambia por un `utm_*`, deja de funcionar. Para tener los dos hace falta:
  1. Una versión de la app que lea `hl_invite` aunque el `referrer` traiga más campos, por ejemplo `hl_invite=…&utm_source=compartir&utm_medium=referral`.
  2. Cambiar el `referrer` aquí solo cuando la versión mínima (`config/app`) ya sea esa.

**/s/ (sitio compartido), repositorio de la app, `functions/src/place-share-page.ts:40-41` (`APP_STORE_URL`, `GOOGLE_PLAY_URL`):**
- Aquí no hay enlace diferido, así que basta con cambiar las dos constantes, con `ct=compartir` y `utm_source=compartir`.
- Hace falta desplegar la función `placePage`, no Hosting.

Campaña para las dos: por decidir, puede seguir siendo `lanzamiento_140` o ser una fija como `compartir`.
