#!/usr/bin/env bash
# Smoke test del catálogo. Uso: api/test/smoke.sh BASE_URL   (ej. http://127.0.0.1:8081)
set -uo pipefail

BASE="${1:-}"
[ -n "$BASE" ] || { echo "Uso: $0 BASE_URL" >&2; exit 2; }
BASE="${BASE%/}"
command -v jq >/dev/null || { echo "Falta jq" >&2; exit 2; }

FALLAS=0
ok()   { echo "OK    $1"; }
fail() { echo "FALLA $1"; FALLAS=$((FALLAS + 1)); }
status() { curl -sS -o /dev/null -w '%{http_code}' "$@" 2>/dev/null || echo 000; }

# 1. health
if curl -fsS "$BASE/api/health" | jq -e '.ok == true' >/dev/null 2>&1; then ok "/api/health"; else fail "/api/health no responde ok"; fi

# 2. catálogo: array
CAT="$(curl -fsS "$BASE/api/catalogo" 2>/dev/null || true)"
if echo "$CAT" | jq -e 'type == "array"' >/dev/null 2>&1; then
  ok "/api/catalogo devuelve array ($(echo "$CAT" | jq length) productos)"
else
  fail "/api/catalogo no devuelve un array JSON"; CAT='[]'
fi

# 3. sin claves sensibles (en el listado y en la ficha, a cualquier profundidad)
PROHIBIDAS='["precio","costo","proveedor","sku","stock"]'
claves_malas() { jq -r --argjson p "$PROHIBIDAS" '[.. | objects | keys[]] | unique | map(select(. as $k | $p | index($k))) | join(",")'; }
MALAS="$(echo "$CAT" | claves_malas)"
if [ -z "$MALAS" ]; then ok "listado sin claves sensibles"; else fail "listado expone claves prohibidas: $MALAS"; fi

# 4. id inválido
CODE="$(status "$BASE/api/catalogo/no-es-uuid")"
case "$CODE" in 400|404) ok "id inválido -> $CODE" ;; *) fail "id inválido dio $CODE (esperado 400/404)" ;; esac

# 5. ficha + imagen del primer producto
ID="$(echo "$CAT" | jq -r '.[0].id // empty')"
if [ -n "$ID" ]; then
  FICHA="$(curl -fsS "$BASE/api/catalogo/$ID" 2>/dev/null || true)"
  if echo "$FICHA" | jq -e 'type == "object"' >/dev/null 2>&1; then
    ok "ficha $ID responde 200"
    MALAS="$(echo "$FICHA" | claves_malas)"
    if [ -z "$MALAS" ]; then ok "ficha sin claves sensibles"; else fail "ficha expone claves prohibidas: $MALAS"; fi
    IMG="$(echo "$FICHA" | jq -r '.imagen // .imagenes[0] // empty')"
    if [ -n "$IMG" ]; then
      case "$IMG" in http*) URL="$IMG" ;; *) URL="$BASE$IMG" ;; esac
      HDR="$(curl -sS -o /dev/null -w '%{http_code} %{content_type}' "$URL" 2>/dev/null || echo '000 ')"
      if [ "${HDR%% *}" = "200" ] && [[ "${HDR#* }" == image/* ]]; then ok "imagen $IMG ($HDR)"; else fail "imagen $IMG -> $HDR"; fi
    else
      fail "la ficha no trae imagen"
    fi
  else
    fail "ficha $ID no responde 200 con JSON"
  fi
else
  echo "SKIP  sin productos publicados: ficha e imagen no verificadas"
fi

# 6. /uploads/ raíz no se publica
CODE="$(status "$BASE/uploads/")"
if [ "$CODE" != "200" ]; then ok "/uploads/ -> $CODE"; else fail "/uploads/ da 200"; fi

echo
if [ "$FALLAS" -eq 0 ]; then echo "Smoke OK"; else echo "Smoke: $FALLAS falla(s)"; exit 1; fi
