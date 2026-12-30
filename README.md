# Calcetón: la gran colada

**Juega aquí: https://calceton.nomatch.dev**

Party game 3D para navegador, en solitario o en línea con salas. El servidor es Bun 1.5 sin dependencias.

## Probar en tu ordenador

```
bun start
```

Abre http://localhost:3000. Otro móvil u ordenador de tu red entra con `http://IP-de-tu-equipo:3000`.
Las pruebas se lanzan con `bun test`.

## Ejecutable AOT

`bun run build` compila el servidor a código máquina en un solo archivo, `calceton`, con el juego dentro. Gasta menos CPU que `bun start` y algo más de memoria.
Compílalo en el mismo sistema donde va a correr. Para probarlo: `CALCETON_BIN=./calceton bun test`.

El AOT de Bun 1.5 es experimental. Si falla, `bun server/index.js` hace lo mismo sin compilar; `compose.yaml` y `deploy/calceton.service` traen esa línea comentada.

## Subirlo al VPS

Antes de nada, apunta un dominio o subdominio (registro A) a la IP del VPS y abre los puertos 80 y 443.
El HTTPS hace falta para que funcionen compartir y copiar el enlace de la sala.

### Opción A: Docker

Copia la carpeta al VPS y, dentro de ella:

```
DOMINIO=juego.tudominio.com docker compose up -d --build
```

Arranca el juego y Caddy, que saca el certificado solo. Si ya tienes un Caddy o nginx en los puertos 80 y 443, usa `docker compose -f compose.vps.yaml up -d --build` y añade el bloque de `deploy/Caddyfile` al tuyo.

### Opción B: sin Docker (systemd)

En el VPS (Debian o Ubuntu), con la carpeta copiada en `/opt/calceton`:

```
curl -fsSL https://bun.sh/install | sudo BUN_INSTALL=/usr/local bash -s "bun-v1.5.0"
cd /opt/calceton && sudo bun run build
sudo useradd --system --no-create-home calceton
sudo cp /opt/calceton/deploy/calceton.service /etc/systemd/system/
sudo systemctl enable --now calceton
```

Instala [Caddy](https://caddyserver.com/docs/install), añade el bloque de `deploy/Caddyfile` a `/etc/caddy/Caddyfile` con tu dominio y ejecuta `sudo systemctl reload caddy`.

Con nginx, el `location /` necesita conservar el host y permitir WebSocket:

```
proxy_pass http://127.0.0.1:3000;
proxy_http_version 1.1;
proxy_set_header Host $http_host;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_read_timeout 1h;
```

### Comprobar y actualizar

`https://tu-dominio/salud` responde con las salas y los jugadores conectados.
Para actualizar, copia los archivos nuevos y reinicia (`docker compose up -d --build`, o `sudo systemctl stop calceton`, `sudo bun run build` y `sudo systemctl start calceton`).
Reiniciar corta las partidas en marcha: las salas viven en memoria y no se guardan.

## Ajustes (variables de entorno)

| Variable | Por defecto | Qué hace |
|---|---|---|
| `PORT`, `HOST` | `3000`, `0.0.0.0` | Dónde escucha |
| `MAX_SALAS` | `40` | Salas a la vez |
| `MAX_JUGADORES` | `16` | Personas por sala (24 como mucho) |
| `MAX_POR_IP` | `24` | Conexiones desde una misma IP |
| `ESPERA_RECONEXION` | `30` | Segundos que se guarda el sitio de quien se cae |
| `TRUST_PROXY` | `0` | Ponlo a `1` solo detrás de Caddy o nginx, para leer la IP real |

## Cómo funciona

- `server/index.js` sirve el juego y lleva las salas. Cada partida corre en su propio hilo (`server/partida.js`).
- El servidor manda: simula a 60 pasos por segundo con el mismo código que el navegador (`js/sim.js`, `js/levels.js`) y envía 20 fotos por segundo (`js/state.js`).
- `js/net.js` adelanta la partida en tu pantalla para que no notes el retardo y se corrige con cada foto.
- Abierto sin servidor, el juego funciona igual en solitario y el botón «Jugar con amigos» no aparece.
- Sin rivales y con dos o más personas, el programa completo son cuatro rondas por puntos: ganar suma tantos puntos como jugadores haya y nadie queda eliminado. Las reglas están en `seats` y `score` (`js/levels.js`).

## Licencia

[MIT](LICENSE)
