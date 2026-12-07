# cesarbritez.com.ar — sitio web

Sitio institucional + **catálogo online** de productos (sin precios; cada producto se consulta
por WhatsApp).

```
navegador → nginx (cesarbritez-web)
              ├─ /                     estático (public/)
              ├─ /uploads/productos/*  imágenes del CRM de aberturas, volumen montado :ro
              └─ /api/*                → cesarbritez-api (Node + Hono + pg)
```

- `public/catalogo.html` — grilla con búsqueda y filtros por tipo/material.
- `public/producto.html?id=<uuid>` — ficha estilo marketplace: galería, variantes de color,
  caja de consulta por WhatsApp, ficha técnica y relacionados.
- La portada muestra hasta 4 "destacados" (productos con etiqueta Más vendido / Recomendado /
  Nuevo) si la API responde; si no, el bloque queda oculto y el resto del sitio anda igual.
- **Número de WhatsApp**: único lugar, `public/js/config.js` (`WA_NUMBER`).

## De dónde salen los productos

La API lee **solo** la vista `catalogo_web` de la base de aberturas, con el rol `web_catalogo`
(sin permisos sobre ninguna tabla). Aparece en el catálogo todo producto marcado
"Publicar en catálogo online" en el CRM, activo y con imagen. Publicar / despublicar se ve
en el sitio al instante (hay 60 s de cache en el navegador). Contrato completo de la vista:
`aberturas/docs/catalogo-web.md`.

Endpoints: `GET /api/catalogo` (`?tipo=&material=&q=&destacados=1&excluir=<id>&limite=`),
`GET /api/catalogo/filtros`, `GET /api/catalogo/:id`, `GET /api/health`.

## Local

```bash
# una vez: habilitar el rol en la DB local de aberturas y poner la password en .env
docker exec aberturas-db psql -U postgres -c "ALTER ROLE web_catalogo LOGIN PASSWORD '<pass>'"
cp .env.example .env   # PROXY_NETWORK/DB_NETWORK=aberturas_default, WEB_CATALOGO_DB_PASS=<pass>
docker compose up -d --build     # http://localhost:8080
```

API nativa con recarga: `cd api && npm run dev` (lee `api/.env` con `DATABASE_URL` a
`127.0.0.1:5434` y `PORT=3002`).

## Test (VPS)

`vps/test/docker-compose.yml` (+ `.env.example`): sitio y API contra la base `aberturas_test`, en
`127.0.0.1:8081`, en `/opt/docker/cesarbritez-web-test/` con el repo clonado en `./repo`.
Verificar con `api/test/smoke.sh http://127.0.0.1:8081`.

## Prod (179.43.120.103, `/opt/docker/cesarbritez`)

El compose real vive en el host, fuera del repo (plantilla: `vps/docker-compose.yml`).
Pasos exactos para activar el catálogo (una sola vez), con rollback: **`vps/PROD-CATALOGO.md`**.

Deploys siguientes: `git -C web pull && docker compose build web web-api && docker compose up -d web web-api`,
y `api/test/smoke.sh https://cesarbritez.com.ar`.
