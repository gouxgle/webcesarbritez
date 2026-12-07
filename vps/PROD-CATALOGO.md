# Activar el catálogo online en prod

Pasos manuales, una sola vez, en el VPS (`/opt/docker/cesarbritez`). **No se ejecutan hasta que
el catálogo esté probado en test** (`vps/test/docker-compose.yml`, puerto 127.0.0.1:8082; probarlo
con `api/test/smoke.sh http://127.0.0.1:8082`).

La plantilla del stack es `vps/docker-compose.yml`. Lo que cambia respecto del compose real:

- `web` monta **solo** `/var/lib/docker-data/aberturas/uploads/productos` en `:ro` (nunca `uploads`
  entero: ahí hay comprobantes y remitos).
- Servicio nuevo `web-api` (`container_name: cesarbritez-api`), que lee la vista `catalogo_web`
  de la base `postgres` con el rol `web_catalogo`. Sin puertos publicados.

## a) Backup del compose y de la base

```bash
cd /opt/docker/cesarbritez
cp docker-compose.yml docker-compose.yml.bak-$(date +%Y%m%d)
cp .env .env.bak-$(date +%Y%m%d)
# backup de la base como siempre antes de tocar prod
```

## b) Habilitar el rol y guardar el secreto

```bash
SECRETO=$(openssl rand -hex 24)
docker exec aberturas-db psql -U postgres -c "ALTER ROLE web_catalogo LOGIN PASSWORD '$SECRETO'"
echo "WEB_CATALOGO_DB_PASS=$SECRETO" >> /opt/docker/cesarbritez/.env
chmod 600 /opt/docker/cesarbritez/.env
unset SECRETO
```

(La vista `catalogo_web` y el rol vienen de las migraciones de aberturas; verificar con
`docker exec aberturas-db psql -U postgres -c "\dv catalogo_web"`.)

## c) Agregar `web-api` y el volumen al compose real

Editar `/opt/docker/cesarbritez/docker-compose.yml` copiando de `vps/docker-compose.yml`:

1. En el servicio `web`, agregar:
   ```yaml
   volumes:
     - /var/lib/docker-data/aberturas/uploads/productos:/usr/share/nginx/html/uploads/productos:ro
   ```
2. Agregar el servicio `web-api` completo (build `./web/api`, `container_name: cesarbritez-api`,
   `DATABASE_URL: postgres://web_catalogo:${WEB_CATALOGO_DB_PASS}@aberturas-db:5432/postgres`,
   `depends_on: aberturas-db` healthy).
3. Validar: `docker compose config -q`.

## d) Traer el código

```bash
git config --global --add safe.directory /opt/docker/cesarbritez/web   # evita "dubious ownership"
git -C /opt/docker/cesarbritez/web pull
```

## e) Construir y levantar

```bash
cd /opt/docker/cesarbritez
docker compose build web web-api
docker compose up -d web web-api
docker compose ps web web-api
```

## f) Verificación

```bash
curl -fsS https://cesarbritez.com.ar/api/health                 # {"ok":true}
curl -fsS https://cesarbritez.com.ar/api/catalogo | head -c 400
ID=$(curl -fsS https://cesarbritez.com.ar/api/catalogo | jq -r '.[0].id')
IMG=$(curl -fsS https://cesarbritez.com.ar/api/catalogo/$ID | jq -r '.imagen')
curl -sSI "https://cesarbritez.com.ar$IMG" | head -5            # 200, image/webp
curl -sS -o /dev/null -w '%{http_code}\n' https://cesarbritez.com.ar/uploads/   # 404
bash /opt/docker/cesarbritez/web/api/test/smoke.sh https://cesarbritez.com.ar
```

Si el catálogo está vacío, falta marcar productos como "Publicar en catálogo online" en el CRM
(deben estar activos y con imagen). El rate limit usa la IP real del visitante (X-Real-IP).

## g) Rollback

```bash
cd /opt/docker/cesarbritez
docker compose stop web-api && docker compose rm -f web-api
cp docker-compose.yml.bak-<fecha> docker-compose.yml
git -C web checkout <commit-anterior>      # commit que estaba antes del pull (ver git -C web reflog)
docker compose build web && docker compose up -d web
# opcional: cerrar el rol
docker exec aberturas-db psql -U postgres -c "ALTER ROLE web_catalogo NOLOGIN"
```
