FROM nginx:1.27-alpine
RUN apk add --no-cache openssl
COPY docker/default.conf /etc/nginx/conf.d/default.conf
COPY docker/10-acceso.sh /docker-entrypoint.d/10-acceso.sh
RUN chmod +x /docker-entrypoint.d/10-acceso.sh
COPY web /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/salud || exit 1
