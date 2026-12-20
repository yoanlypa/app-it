# PRE-IT · prototipo

Web estática del prototipo móvil. Los textos sanitarios son **provisionales** y están pendientes de validación.

## Desplegar en Coolify
1. New Resource → repositorio de GitHub → `app-it`, rama `main`.
2. Build Pack: **Dockerfile**. Puerto: **80**.
3. No hace falta ninguna variable de entorno: la web es pública (sin contraseña).
4. Domains: `https://tu-subdominio` (con https, Coolify pide el certificado solo). En el DNS de Hostinger, registro **A** del subdominio a la IP del VPS.
5. Deploy. Health check: `/salud`.

## Cambiar el contenido
Sustituye `origen/Main.dc.html` por la versión nueva del diseño, ejecuta `node build.js` y sube los cambios.

## Límites
- La administración es una vista simulada.
- Los puntos se guardan solo en el navegador de cada persona.
