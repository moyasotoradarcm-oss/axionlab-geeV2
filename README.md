# Axionlab · Monitor Cuenca San Francisco – Mapocho – Maipo – Costa Norte (V3.1)

Proyecto de monitoreo geoespacial para la ruta completa:
**Faena Los Bronces / Río San Francisco (Lo Barnechea) → Río Mapocho (urbano y riego) → Confluencia El Monte / Río Maipo → Desembocadura / Santuario Humedal Río Maipo y Ojos de Mar → Borde costero norte** (`Lon -72.00° a -70.18°`).

## Enlaces en vivo

- **Datos satelitales reales (Google Earth Engine App):** https://axionlabcrm.projects.earthengine.app/view/axionlab-cuenca-maipo
- **Visor web interactivo (GitHub Pages):** https://moyasotoradarcm-oss.github.io/axionlab-geeV2/

## Archivos del proyecto

| Archivo | Lenguaje | Para qué sirve |
|---|---|---|
| `index.html` | HTML5 + CSS3 + JavaScript (Leaflet) | **Web interactiva lista para abrir en cualquier navegador o publicar en GitHub Pages**, con 3 visiones reales (**Mapa**, **Relieve** y **Satelital**), capas temáticas simuladas, 12 puntos clave y línea de tiempo pre/post evento. |
| `main.js` | JavaScript (Google Earth Engine API) | **Script satelital real** para ejecutar en [code.earthengine.google.com](https://code.earthengine.google.com/) con Sentinel-2 SR, Cloud Score+, JRC Global Surface Water, Dynamic World, SRTM, HydroSHEDS y FAO GAUL. |
| `README.md` | Markdown | Guía de uso, publicación y distribución segura. |

## Cómo publicar y compartir

### 1. Publicar la web interactiva en GitHub Pages (Recomendado)
1. Crea un repositorio en GitHub (ej. `axionlab-geeV2`) y sube `index.html`, `main.js` y `README.md`.
2. Ve a **Settings → Pages → Branch: `main` / `(root)` → Save**.
3. En ~1 minuto tendrás un enlace público seguro `https://TU-USUARIO.github.io/axionlab-geeV2/` listo para compartir por correo, WhatsApp o redes sin riesgo de spam.

### 2. Publicar el mapa con datos satelitales reales en Google Earth Engine
1. Abre [https://code.earthengine.google.com/](https://code.earthengine.google.com/).
2. Crea un nuevo script, pega el contenido de `main.js` y pulsa **Run**.
3. Para compartirlo con personas sin cuenta de GEE, pulsa **Apps → New App** y comparte el enlace `https://...earthengine.app/view/...`.

### 3. Compartir por Google Drive
- Sirve para entregar el **código fuente o carpeta `.zip`**, pero **Google Drive no ejecuta `index.html` como página interactiva** al hacer clic (solo muestra el código o obliga a descargar).
- Para compartir una vista interactiva que se abra con un clic, usa **GitHub Pages** o **GEE Apps**.
