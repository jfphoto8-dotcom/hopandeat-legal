# hopandeat-legal: la web de hopandeat.app

Portada, privacidad, términos, borrar cuenta, "Cómo comprobamos" (reviews), bases del sorteo, la página de invitación (`404.html`) y los archivos de App Links / Universal Links (`.well-known/`).

## Dónde se publica

- **`https://hopandeat.app`** → **Firebase Hosting**, proyecto `hopandeat-bd237` (sitio `hopandeat-bd237`, también en `https://hopandeat-bd237.web.app`), desde la migración de diciembre de 2026. Guía y vuelta atrás: `docs/migracion-firebase-hosting.md`.
- GitHub Pages sigue publicando `main` en `jfphoto8-dotcom.github.io` mientras sea la vuelta atrás. **Fusionar en `main` ya no cambia `hopandeat.app`**: solo lo cambia un deploy de Firebase.

Qué se publica: todos los archivos del commit menos `CNAME`, `_config.yml`, `firebase.json`, `.firebaserc`, `tools/`, `docs/` y **cualquier `.md`** (este README incluido), según el `ignore` de `firebase.json`. `tools/deploy-hosting.sh` comprueba la lista real de subida y para si se colara alguno. (GitHub Pages sí servía `/README.md`; en Firebase da 404.) Además:
- `/l/**` y `/og/l/**` → función `invitePage` (página y tarjeta de invitación con el nombre de la lista).
- `/s/**` → función `placePage` (1.4.1): el enlace propio de un sitio compartido, `/s/{placeId}`. Página ligera en 19 idiomas (según Accept-Language) con el nombre, tipo y zona pedidos a Google en cada visita, sin guardarlos (`Cache-Control: no-store`), y el crédito "Google Maps"; sin nota de Google. Si el sitio tiene bastantes opiniones de HopAndEat (datos nuestros), van en una caja aparte con enlace a `/reviews.html`. Botón principal "Abrir en HopAndEat" (la app, o la tienda si no está instalada) y secundario "Abrir en Google Maps". La imagen de la vista previa es `og-place.png` (logo y Pincho), estática y sin texto que traducir; se genera con `scripts/render-og-place.mjs` del repo de la app. Detalles: `docs/compartir-sitio.md` del repo de la app.
- `/soporte`: ayuda y contacto (correo, Instagram; botón de WhatsApp preparado y oculto hasta tener número, `WHATSAPP_NUMBER` en `tools/soporte/build.mjs`). Un solo archivo en los 19 idiomas de la app: `?lang=` (lo pone la app) o el idioma del navegador. Se genera con `node tools/soporte/build.mjs` desde `tools/soporte/texts.mjs`; los nombres de botones salen de la app con `tools/soporte/labels-from-app.mjs`. Comprobar: `node --test tools/soporte/soporte.test.mjs`.
- `/privacy`, `/terms`, `/delete-account`, `/reviews`, `/sorteo`, `/soporte`, `/index` y `/404` sirven su `.html`, sin redirección, igual que hacía GitHub Pages. **Una página nueva solo tiene URL sin `.html` si se añade aquí** (y a la lista de `tools/check-site.sh`).
- El AASA abre en la app `/l/*`. `/s/*` llega con la rama `aasa-rutas-s`, que se fusiona cuando la 1.4.1 esté en el App Store (las apps anteriores no tienen esa ruta); hasta entonces `/s/` abre la página web también en iPhone. `assetlinks.json` no lleva rutas: en Android las rutas están en el `intentFilters` de `app.json` (una build).
- `.well-known/assetlinks.json` y `.well-known/apple-app-site-association` salen como `application/json`, con 200 y sin redirección. No se renombran ni se mueven nunca: de ellos dependen los enlaces `/l/` de las apps.
- Cualquier ruta que no existe sirve `404.html` con estado 404.

## Cómo se publica un cambio

Nunca desde la carpeta de trabajo: puede tener archivos privados (`dashboard.html`) que no están en git. El script publica siempre un commit de GitHub.

1. Rama desde `origin/main`, cambios, commit, push y **PR a `main`** en GitHub. Revisar el diff y fusionar. (El `main` local no se sube nunca.)
2. Publicar lo fusionado:
   ```bash
   cd ~/hopandeat-legal
   tools/deploy-hosting.sh            # = origin/main
   ```
   Baja `origin/main` a una carpeta temporal (`git archive`), saca la lista exacta de subida con el propio listador del CLI de Firebase, para si incluye algún `.md`, `dashboard.html`, el PDF, la configuración, `tools/` o `docs/` (o si falta `index.html` o un `.well-known`), te la enseña y pregunta antes de `firebase deploy --only hosting --project hopandeat-bd237`. Solo toca Hosting: ninguna función, regla ni índice.
3. Comprobar:
   ```bash
   tools/check-site.sh https://hopandeat.app https://hopandeat-bd237.web.app   # ninguna línea con !!
   ```
   y abrir en el navegador las páginas que cambian. La CDN de Firebase se invalida en cada deploy.

**Si un deploy sale mal:** consola de Firebase → Hosting → historial de versiones → la anterior → **Revertir**. Es inmediato y no hace falta tocar git.

**Ver una rama antes de publicarla** (URL temporal, `hopandeat.app` no cambia):
```bash
D=$(mktemp -d) && git -C ~/hopandeat-legal fetch origin && git -C ~/hopandeat-legal archive origin/<rama> | tar -x -C "$D" \
  && cd "$D" && firebase hosting:channel:deploy <rama> --expires 7d --project hopandeat-bd237
```
La rama tiene que llevar ya `firebase.json` (fusiona antes `origin/main` en ella).

### Ejemplo: precio 2027 (6 ene 2027)

La rama `precio-2027` (14,99 € anual desde el 6 ene, términos 2.3.1) sale de antes de que `main` tuviera `firebase.json`, y toca el `README.md` viejo (la copia en HTML de la portada que había aquí):
1. Con `firebase-hosting` ya fusionada en `main`, actualiza la rama y quédate con el README de `main`:
   ```bash
   cd ~/hopandeat-legal && git fetch origin
   git checkout precio-2027 && git merge origin/main     # conflicto solo en README.md
   git checkout origin/main -- README.md && git commit --no-edit && git push
   ```
2. GitHub → PR `precio-2027` → `main`. El diff: `index.html` y `terms.html` (y nada de `firebase.json`, `.well-known` ni `README.md`). Fusionar el 6 ene.
3. `tools/deploy-hosting.sh` y `tools/check-site.sh https://hopandeat.app https://hopandeat-bd237.web.app`.
4. Mirar `https://hopandeat.app/` (precio) y `https://hopandeat.app/terms.html` (2.3.1).

## Reglas

- `dashboard.html` y `declaration-cryptologie-france.pdf` no se suben nunca a git. `firebase.json` los ignora igualmente, por si acaso.
- Un archivo nuevo de punto o una carpeta nueva que no deba publicarse va al `ignore` de `firebase.json` y al `exclude` de `_config.yml`.
- `404.html` es también la plantilla de `invitePage`: tiene que seguir teniendo `og:title`.
- Desplegar es decisión de Jonatan: nadie despliega sin que lo diga.
