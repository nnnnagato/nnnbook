# Montar tu propio servidor

nnnbook es un solo programa que guarda todo en una carpeta. Para instalarlo en celulares hace falta que la dirección tenga https.

## Gratis: Render y Backblaze B2

Render ejecuta la web y la duerme tras 15 minutos sin visitas; la siguiente tarda cerca de un minuto. Como al dormirse borra el disco, los datos se guardan en Backblaze B2 (10 GB gratis). **No registres tarjeta en ninguno de los dos**: así, al agotar el plan gratis el servicio se detiene en vez de cobrar.

1. En [Backblaze](https://www.backblaze.com/cloud-storage) crea la cuenta en la región *US East* y un bucket **privado**. En *Lifecycle Settings* elige *Keep only the last version of the file*. Anota su *Endpoint* (`s3.us-east-005.backblazeb2.com` o parecido).
2. En *Application Keys*, crea una clave solo para ese bucket con permiso *Read and Write*. La clave se muestra una única vez.
3. En [Render](https://render.com), *New > Blueprint*, conecta este repositorio. Leerá `render.yaml` y te pedirá cuatro datos: `NNNBOOK_S3_ENDPOINT`, `NNNBOOK_S3_BUCKET`, `NNNBOOK_S3_KEY_ID` y `NNNBOOK_S3_KEY`.

La base se copia unos 3 segundos después de cada cambio y al cerrarse; los libros, antes de confirmar la subida. Si no puede recuperar los datos, el servidor no arranca, para no empezar vacío encima de ellos. En `copias/` hay además una copia por día de la semana: es `nnnbook.db` comprimida con gzip. Usa el bucket con un solo servidor a la vez.

## De pago o en tu propia máquina

**Con Fly.io**, usando el `fly.toml` incluido (cambia `app` por un nombre libre):

```sh
fly launch --copy-config --no-deploy
fly volumes create nnnbook --size 1
fly deploy
```

**En cualquier máquina con Docker**: `docker compose up -d`, detrás de un proxy con https como Caddy.

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `PORT` | `4317` | Puerto |
| `NNNBOOK_HOST` | `0.0.0.0` | Interfaz de red |
| `NNNBOOK_DATA` | `data` | Carpeta con la base de datos y los libros. **Es lo que debes respaldar** |
| `NNNBOOK_INVITE` | sin valor | Código necesario para crear cuentas |
| `NNNBOOK_MAX_FILE_MB` | `200` | Tamaño máximo por archivo |
| `NNNBOOK_QUOTA_MB` | `4096` | Espacio por persona |
| `NNNBOOK_TOTAL_MB` | sin límite | Espacio entre todas las personas |
| `NNNBOOK_SIGNUPS_PER_HOUR` | sin límite | Cuentas nuevas por hora desde una misma conexión |
| `NNNBOOK_S3_ENDPOINT`, `_BUCKET`, `_KEY_ID`, `_KEY` | sin valor | Copia permanente en un almacén compatible con S3 |

No hay recuperación de contraseña por correo.

## App de escritorio

```sh
npm --prefix web ci
./web/node_modules/.bin/tauri build
```

Con la variable `VITE_NNNBOOK_SERVER=https://tu-servidor` la app sale con la dirección ya puesta.
