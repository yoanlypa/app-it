#!/bin/sh
# Crea el acceso con las variables de Coolify. Sin ellas la web no arranca.
set -eu
if [ -z "${PREIT_USUARIO:-}" ] || [ -z "${PREIT_CLAVE:-}" ]; then
  echo "Faltan las variables PREIT_USUARIO y PREIT_CLAVE" >&2
  exit 1
fi
printf '%s:%s\n' "$PREIT_USUARIO" "$(printf '%s' "$PREIT_CLAVE" | openssl passwd -apr1 -stdin)" > /etc/nginx/acceso
chown root:nginx /etc/nginx/acceso
chmod 640 /etc/nginx/acceso
