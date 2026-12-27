# Migración de hopandeat.app de GitHub Pages a Firebase Hosting

Guía preparada el 22 dic 2026 a partir de lo que se veía ese día: los registros públicos en `dns1.registrar-servers.com`, la web en GitHub Pages y el Hosting en `hopandeat-bd237.web.app`. Sustituye a los pasos de DNS de `docs/plan-1.3.3.md` (sección 5) del repo de la app.

Esta carpeta (`docs/`) no se publica: está excluida en `firebase.json` y en `_config.yml`.

## Lo que hay hoy (22 dic)

| Host | Tipo | Valor | Para qué | En la migración |
|---|---|---|---|---|
| `@` | A ×4 | 185.199.108.153, .109.153, .110.153, .111.153 | GitHub Pages | Se cambian por el de Firebase (paso 4) |
| `@` | CNAME | `jfphoto8-dotcom.github.io.` | Nada útil, y molesta: ver abajo | Se borra antes de todo (paso 1) |
| `www` | — | (nada) | `www.hopandeat.app` no existe | Se añade (paso 5) |
| `@` | MX ×5 | `eforward1…5.registrar-servers.com` | Email Forwarding de Namecheap | **No se toca nunca** |
| `@` | TXT | `v=spf1 include:spf.efwd.registrar-servers.com ~all` | SPF del reenvío | **No se toca nunca** |

El URL Redirect de `@` (192.64.119.127) que había el 3 dic ya no está.

**Por qué el CNAME de `@` molesta:** convive con los A, cosa que el DNS no permite. Namecheap lo resuelve así: a las preguntas A contesta con los A, y a las demás (AAAA, CAA) con el CNAME. El resultado:
- **IPv6:** `hopandeat.app` AAAA sale de `github.io` (2606:50c0:800x::153). Cualquiera con IPv6 seguiría yendo a GitHub Pages aunque cambies los A.
- **CAA:** el de `github.io` solo deja emitir certificados a DigiCert, Let's Encrypt y Sectigo. Firebase usa Let's Encrypt o Google Trust Services (`pki.goog`). Si le toca el segundo, el certificado no saldría.

Quitarlo es seguro hoy mismo: IPv4 sigue yendo a Pages por los A, y quien tiene IPv6 vuelve a IPv4 (lo he comprobado: sin AAAA, la web carga igual por IPv4).

---

## Paso 0. Captura, y TTL bajo (30 min antes como mínimo)

1. Namecheap → Domain List → `hopandeat.app` → **Manage → Advanced DNS**. Pulsa "Show more" si sale, y haz una **captura de Host Records entero** y otra de **Mail Settings** (tiene que decir "Email Forwarding").
2. Namecheap → Domain → **Redirect Email**: captura de los reenvíos (`hello@`, y `support@` si está, porque `delete-account.html` lo usa).
3. Lo que ve el mundo, en un archivo:
   ```bash
   for t in A AAAA CNAME MX TXT CAA; do echo "== $t"; dig hopandeat.app $t +noall +answer @dns1.registrar-servers.com; done > ~/dns-hopandeat-antes.txt
   dig www.hopandeat.app A +noall +answer @dns1.registrar-servers.com >> ~/dns-hopandeat-antes.txt
   cat ~/dns-hopandeat-antes.txt
   ```
4. En los **4 registros A** de `@`, cambia el TTL de "Automatic" a **5 min**. El TTL de ahora es de 30 min (1799 s), así que **espera 30 min** antes del paso 4, para que no queden cachés viejas de media hora.

## Paso 1. Borrar el CNAME de `@` (Namecheap)

1. Advanced DNS → la fila **CNAME Record, Host `@`, `jfphoto8-dotcom.github.io.`** → papelera. Ninguna otra.
2. Comprueba (en 1-5 min):
   ```bash
   dig +short hopandeat.app AAAA @dns1.registrar-servers.com   # vacío
   dig +short hopandeat.app CAA  @dns1.registrar-servers.com   # vacío
   dig +short hopandeat.app A    @dns1.registrar-servers.com   # los 4 de GitHub
   curl -sI https://hopandeat.app/ | grep -i -E '^HTTP|^server'  # 200, server: GitHub.com
   ```

## Paso 2. Desplegar el Hosting con la web de hoy (`.web.app`)

`hopandeat-bd237.web.app` tiene aún la versión del 3 dic (privacidad y términos viejos, sin `reviews.html` y sin las URL sin `.html`). Despliega la rama `firebase-hosting`:
```bash
cd ~/hopandeat-legal
tools/deploy-hosting.sh origin/firebase-hosting
```
El script baja la rama de GitHub a una carpeta temporal (`git archive`), saca la lista exacta de subida con el listador del CLI de Firebase, para si incluye algún `.md`, `dashboard.html`, el PDF, la configuración, `tools/` o `docs/`, te enseña la lista y pregunta antes de ejecutar `firebase deploy --only hosting --project hopandeat-bd237`. No sube nada de tu carpeta de trabajo.

Comprueba que `.web.app` es idéntico a lo publicado:
```bash
tools/check-site.sh https://hopandeat.app https://hopandeat-bd237.web.app
```
Solo deben salir con `!!` tres líneas: `apple-app-site-association` (`application/json` en Firebase, mejor que el `octet-stream` de Pages), `/README.md` (Pages lo sirve; Firebase no publica ningún `.md`, a propósito) y `/l/check-site?t=x` (404 en Pages, 200 de `invitePage` en Firebase). Si sale cualquier otra, para.

## Paso 3. Añadir el dominio en Firebase, con el certificado antes que el tráfico

1. Consola de Firebase → proyecto **hopandeat-bd237** → **Hosting** → sitio `hopandeat-bd237` → **Añadir dominio personalizado**.
2. Dominio: `hopandeat.app`. **No** marques "Redirigir a un dominio existente".
3. Si ofrece elegir, coge la **configuración avanzada** (verificar la propiedad y preparar el certificado **antes** de mover el tráfico). Así `https://hopandeat.app` nunca se queda sin certificado.
4. Firebase te dará estos registros. Ponlos en Namecheap como registros **nuevos** (Add New Record), sin editar ninguno de los que hay:
   - **TXT**, Host `@`, valor `hosting-site=hopandeat-bd237` (copia el de la consola). Convive con el SPF: quedan **dos** TXT en `@`. **El del SPF no se edita.**
   - **Certificado (ACME)**: Host `_acme-challenge` (en Namecheap sin `.hopandeat.app`), del tipo (TXT o CNAME) y con el valor que diga Firebase.
   - Firebase también enseñará el **A** final (normalmente `199.36.158.100`) y quizá una lista de registros a quitar (los 4 A de GitHub). **No cambies aún los A**: eso es el paso 4.
5. Pulsa **Verificar**. Tarda de minutos a unas horas (el máximo habitual es 24 h). Espera a que el certificado diga que está listo (el dominio pasa de "Necesita configuración" a "Pendiente" y luego a certificado listo), sin que la web se haya movido de GitHub.
6. Comprueba:
   ```bash
   dig +short hopandeat.app TXT @dns1.registrar-servers.com                  # SPF + hosting-site
   dig +short _acme-challenge.hopandeat.app TXT @dns1.registrar-servers.com  # (o CNAME, según te lo diera)
   dig +short hopandeat.app MX @dns1.registrar-servers.com                   # los 5 eforward, igual
   ```

## Paso 4. Mover la web: los A de `@` (Namecheap)

Solo cuando Firebase diga que el certificado está listo.
1. **Añade** el A que da Firebase: Host `@`, valor el de la consola (p. ej. `199.36.158.100`), TTL 5 min.
2. **Borra** los 4 A de GitHub (185.199.108.153, .109.153, .110.153, .111.153).
3. **No añadas AAAA** si Firebase no los pide.
4. **No toques nunca:** los MX, el TXT del SPF, la pestaña **Mail Settings** (tiene que seguir en "Email Forwarding") ni **Redirect Email**.

Al acabar, en `@` quedan: el A de Firebase, el TXT `hosting-site`, el TXT del SPF y los 5 MX. En `_acme-challenge`, el registro del certificado, que **no se borra nunca** (Firebase lo usa para renovar).

Si en Firebase el dominio queda "Pendiente" un rato después de cambiar el A, es normal: confirma el A y pasa a "Conectado".

## Paso 5. `www` (puede ser esta noche o otro día)

Hoy no existe y nada lo usa: ni la app ni los App Links (solo `hopandeat.app`).
1. Firebase → Hosting → **Añadir dominio personalizado** → `www.hopandeat.app` → marca **"Redirigir a un dominio existente"** → `hopandeat.app`.
2. Pon en Namecheap, con Host `www`, lo que dé Firebase: suele ser un **CNAME a `hopandeat-bd237.web.app.`** o un **A** con la misma IP, y a veces un TXT de propiedad y un `_acme-challenge.www`.
3. Cuando esté conectado: `curl -sI https://www.hopandeat.app/` → `301`, `location: https://hopandeat.app/`.

## Paso 6. Comprobaciones

**DNS (en 5-10 min con el TTL bajo; en el resto del mundo, hasta 30 min por cachés viejas):**
```bash
dig +short hopandeat.app A @dns1.registrar-servers.com   # solo la IP de Firebase
dig +short hopandeat.app A                               # lo mismo, desde tu red
dig +short hopandeat.app A @8.8.8.8; dig +short hopandeat.app A @1.1.1.1
curl -sI https://hopandeat.app/ | grep -i -E '^HTTP|^server|^x-served-by|^x-cache'
# 200 y sin "server: GitHub.com"
```

**Toda la web, URL a URL** (Firebase con dominio contra `.web.app`: no debe salir ninguna `!!`):
```bash
cd ~/hopandeat-legal && tools/check-site.sh https://hopandeat.app https://hopandeat-bd237.web.app
```

**`.well-known`:**
```bash
curl -sI https://hopandeat.app/.well-known/assetlinks.json              # 200, application/json, sin location
curl -sI https://hopandeat.app/.well-known/apple-app-site-association   # 200, application/json, sin location
diff <(curl -s https://hopandeat.app/.well-known/assetlinks.json) .well-known/assetlinks.json && echo igual
diff <(curl -s https://hopandeat.app/.well-known/apple-app-site-association) .well-known/apple-app-site-association && echo igual
```
- Android (API de Google; debe salir `com.hopandeat.app` con la huella `DB:C4:94:…:73:01` y ningún `debugString` de error):
  ```bash
  curl -s "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://hopandeat.app&relation=delegate_permission/common.handle_all_urls"
  ```
- iOS (CDN de Apple; puede tardar de horas a 1-2 días en refrescarse, pero el contenido no cambia, así que no corre prisa):
  ```bash
  curl -s https://app-site-association.cdn-apple.com/a/v1/hopandeat.app
  ```

**Una invitación `/l/`:** crea con tu cuenta una lista de prueba ("Prueba tarjeta", 2-3 sitios, sin nadie más), comparte el enlace y:
```bash
curl -s "https://hopandeat.app/l/<id>?t=<token>" | grep -o '<meta property="og:[a-z:]*" content="[^"]*"'
# og:title con el nombre de la lista, og:image en https://hopandeat.app/og/l/...
curl -sI "<la URL de og:image>"     # 200, image/png
```
- Mándatelo por WhatsApp e iMessage: tarjeta con el nombre y la imagen. Si quieres ver una tarjeta nueva, añade `&v=2` al enlace (WhatsApp guarda la vista previa por URL).
- Con la app instalada: Android (reinstala la de prueba interna para que verifique, y mira Ajustes → Aplicaciones → HopAndEat → Abrir de forma predeterminada) y iPhone (pega el enlace en Notas, mantén pulsado → "Abrir en HopAndEat"). Debe abrirse la app.
- Borra la lista al acabar.

**Correo:**
```bash
dig +short hopandeat.app MX    # los 5 eforward*.registrar-servers.com
dig +short hopandeat.app TXT   # SPF (+ hosting-site)
```
- Manda un correo a `hello@hopandeat.app` (y a `support@` si existe) **desde otra cuenta**, no desde tu Gmail: Gmail no te enseña en la bandeja un correo tuyo que vuelve reenviado. Tiene que llegar en pocos minutos.
- En Gmail → ⋮ → **Mostrar original**: `SPF: PASS` o `NEUTRAL` está bien. `FAIL` querría decir que se tocó el TXT.
- Repite la prueba al día siguiente.

**Tiempos:**
| Qué | Cuánto |
|---|---|
| Namecheap aplica un cambio en sus servidores | 1-5 min (Namecheap dice hasta 30) |
| Cachés de los resolvedores | el TTL viejo: 30 min sin el paso 0.4, 5 min con él |
| Verificación de Firebase y certificado | minutos a unas horas; hasta 24 h |
| Play Console → Enlaces profundos | hasta 1 día en refrescarse |
| CDN de Apple para el AASA | horas a 1-2 días (el contenido es el mismo) |

## Vuelta atrás (si algo falla)

Con la captura del paso 0 delante, en Namecheap → Advanced DNS:
1. Borra el A de Firebase en `@`.
2. Vuelve a poner los **4 A de GitHub Pages**: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (TTL 5 min).
3. **No** repongas el CNAME de `@`: no servía y rompía el IPv6 y el CAA.
4. Deja los registros `hosting-site` y `_acme-challenge`: no afectan a la web y la próxima vez te ahorran la verificación.
5. Los MX y el SPF no se tocaron: el correo no necesita vuelta atrás.
6. En 5-10 min: `curl -sI https://hopandeat.app/ | grep -i server` → `server: GitHub.com`.
7. GitHub Pages sigue configurado (archivo `CNAME` en el repo), así que vuelve a servir la web tal cual. Si GitHub → `hopandeat-legal` → Settings → Pages hubiera perdido el dominio, escribe otra vez `hopandeat.app` y marca "Enforce HTTPS" cuando lo deje.
8. Si `www` estaba ya puesto, bórralo también (ni antes existía).

GitHub solo puede renovar su certificado de `hopandeat.app` mientras el DNS apunta a Pages. Una vuelta atrás en las primeras semanas es inmediata. Más tarde, puede que "Enforce HTTPS" tarde un rato (hasta ~1 h) mientras GitHub saca un certificado nuevo.

## Después de migrar

- La web se publica con `tools/deploy-hosting.sh` (ver `README.md`). Fusionar en `main` ya **no** publica `hopandeat.app`; solo actualiza la copia de GitHub Pages, que sigue siendo la vuelta atrás.
- Fusiona `firebase-hosting` en `main` (PR en GitHub) en cuanto la migración esté bien, para que `main` tenga `firebase.json` y las ramas nuevas lo lleven.
- Pasada una semana sin incidencias, vuelve a poner el TTL del A a "Automatic".
- Pasadas unas semanas, GitHub → Settings → Pages → quita el dominio o apaga Pages. Hasta entonces es la vuelta atrás.
