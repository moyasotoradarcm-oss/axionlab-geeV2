/**
 * Axionlab · Monitor Satelital Cuenca San Francisco → Mapocho → Maipo → Estuario y Costa Norte (V3.1)
 * Script oficial para Google Earth Engine Code Editor (https://code.earthengine.google.com/)
 *
 * Colecciones reales:
 * - Sentinel-2 SR Harmonized + Cloud Score+ (NDWI, NDTI, B4 sedimentos marinos)
 * - JRC Global Surface Water v1.4 (occurrence, max_extent)
 * - Google Dynamic World v1 (crops / riego, flooded_vegetation / humedales)
 * - USGS SRTM 30m (llanura aluvial pendiente < 5°)
 * - WWF HydroSHEDS (red hidrográfica)
 * - FAO GAUL ADM2 (límites provinciales, con soporte para comunas oficiales vía CONFIG.comunasAssetId)
 */

var CONFIG = {
  bounds: [-72.00, -34.00, -70.18, -32.92],
  baselineStart: '2026-09-01',
  baselineEnd: '2026-11-18',
  postStart: '2026-11-22',
  postEnd: '2026-12-28',
  cloudScoreMin: 0.60,
  // Opcional: pega aquí el Asset ID de comunas oficiales de Chile si lo subiste a GEE Assets
  comunasAssetId: ''
};

var AOI = ee.Geometry.Rectangle(CONFIG.bounds);

// ============================================================================
// 1. PUNTOS CLAVE Y GEOMETRÍA REFERENCIAL DE LA RUTA
// ============================================================================
var KEY_POINTS = [
  { id: 1,  name: '1. Faena Los Bronces',                 lon: -70.285, lat: -33.145, zoom: 13 },
  { id: 2,  name: '2. Río / Estero San Francisco',        lon: -70.355, lat: -33.245, zoom: 13 },
  { id: 3,  name: '3. Unión San Francisco + Molina',      lon: -70.445, lat: -33.368, zoom: 13 },
  { id: 4,  name: '4. Captación AP / Entrada Urbana',     lon: -70.515, lat: -33.372, zoom: 13 },
  { id: 5,  name: '5. Río Mapocho Urbano (Santiago)',     lon: -70.650, lat: -33.432, zoom: 12 },
  { id: 6,  name: '6. Canales de Riego / Agrícola',       lon: -70.825, lat: -33.585, zoom: 12 },
  { id: 7,  name: '7. Confluencia Mapocho–Maipo (El Monte)', lon: -70.985, lat: -33.695, zoom: 12 },
  { id: 8,  name: '8. Valle del Maipo (Melipilla)',       lon: -71.260, lat: -33.735, zoom: 12 },
  { id: 9,  name: '9. Desembocadura / Estuario Maipo',    lon: -71.630, lat: -33.628, zoom: 13 },
  { id: 10, name: '10. Santuario Humedal Río Maipo',      lon: -71.622, lat: -33.638, zoom: 14 },
  { id: 11, name: '11. Lagunas Llolleo / Ojos de Mar',    lon: -71.618, lat: -33.612, zoom: 14 },
  { id: 12, name: '12. Deriva Costa Norte (Pluma)',       lon: -71.685, lat: -33.465, zoom: 11 }
];

var TRAMOS = {
  'Ruta completa':               { lon: -71.09, lat: -33.48, zoom: 9 },
  '1. Faena / San Francisco':    { lon: -70.38, lat: -33.27, zoom: 12 },
  '2. Mapocho urbano / riego':   { lon: -70.71, lat: -33.48, zoom: 11 },
  '3. El Monte / Maipo':         { lon: -71.22, lat: -33.71, zoom: 11 },
  '4. Estuario / Ojos de Mar':   { lon: -71.62, lat: -33.625, zoom: 13 },
  '5. Costa norte':              { lon: -71.68, lat: -33.44, zoom: 11 }
};

var routeLine = ee.Geometry.LineString([
  [-70.285, -33.145], [-70.310, -33.190], [-70.355, -33.245], [-70.400, -33.310],
  [-70.445, -33.368], [-70.515, -33.372], [-70.580, -33.395], [-70.650, -33.432],
  [-70.740, -33.440], [-70.790, -33.505], [-70.825, -33.585], [-70.920, -33.662],
  [-70.985, -33.695], [-71.100, -33.710], [-71.210, -33.720], [-71.320, -33.745],
  [-71.430, -33.730], [-71.530, -33.685], [-71.622, -33.635], [-71.632, -33.628]
]);

var coastalDriftLine = ee.Geometry.LineString([
  [-71.645, -33.625], [-71.685, -33.585], [-71.715, -33.525],
  [-71.745, -33.455], [-71.765, -33.375], [-71.770, -33.285], [-71.755, -33.190]
]);

var pointsFC = ee.FeatureCollection(KEY_POINTS.map(function (p) {
  return ee.Feature(ee.Geometry.Point([p.lon, p.lat]), { id: p.id, name: p.name });
}));

// ============================================================================
// 2. PROCESAMIENTO SATELITAL REAL (SENTINEL-2, JRC, DYNAMIC WORLD, SRTM)
// ============================================================================
function getS2Composite(startDate, endDate) {
  var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(AOI)
    .filterDate(startDate, endDate);
  var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED')
    .filterBounds(AOI)
    .filterDate(startDate, endDate);

  return s2.linkCollection(csPlus, ['cs_cdf'])
    .map(function (img) {
      var clear = img.select('cs_cdf').gte(CONFIG.cloudScoreMin);
      return img.updateMask(clear).divide(10000);
    })
    .median()
    .clip(AOI);
}

var preImg = getS2Composite(CONFIG.baselineStart, CONFIG.baselineEnd);
var postImg = getS2Composite(CONFIG.postStart, CONFIG.postEnd);

// Índices de agua (NDWI) y turbidez (NDTI = (Red - Green) / (Red + Green))
var ndwiPre = preImg.normalizedDifference(['B3', 'B8']).rename('NDWI');
var ndwiPost = postImg.normalizedDifference(['B3', 'B8']).rename('NDWI');
var waterMask = ndwiPost.gt(0.05);

var ndtiPre = preImg.normalizedDifference(['B4', 'B3']).rename('NDTI');
var ndtiPost = postImg.normalizedDifference(['B4', 'B3']).rename('NDTI');
var ndtiAnomaly = ndtiPost.subtract(ndtiPre).updateMask(waterMask).rename('NDTI_ANOM');

// Sedimentos marinos / estuario (B4 reflectancia en agua)
var marineSediments = postImg.select('B4').updateMask(waterMask).rename('B4_SED');

// Agua histórica e inundaciones (JRC Global Surface Water + llanura aluvial SRTM < 5°)
var gsw = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').clip(AOI);
var waterOccurrence = gsw.select('occurrence').selfMask();
var maxFloodExtent = gsw.select('max_extent').selfMask();

var srtm = ee.Image('USGS/SRTMGL1_003').clip(AOI);
var slope = ee.Terrain.slope(srtm);
var alluvialPlain = slope.lt(5).and(srtm.lt(900)).selfMask();

// Dynamic World v1: Suelos agrícolas / riego (crops) y humedales (flooded_vegetation)
var dw = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
  .filterBounds(AOI)
  .filterDate(CONFIG.baselineStart, CONFIG.postEnd)
  .mean()
  .clip(AOI);
var cropsProb = dw.select('crops').updateMask(dw.select('crops').gt(0.30));
var wetlandsProb = dw.select('flooded_vegetation').updateMask(dw.select('flooded_vegetation').gt(0.20));

// Red hidrográfica HydroSHEDS y límites administrativos
var hydro = ee.FeatureCollection('WWF/HydroSHEDS/v1/FreeFlowingRivers').filterBounds(AOI);
var admin = CONFIG.comunasAssetId
  ? ee.FeatureCollection(CONFIG.comunasAssetId).filterBounds(AOI)
  : ee.FeatureCollection('FAO/GAUL/2015/level2').filterBounds(AOI);

// ============================================================================
// 3. INTERFAZ DE USUARIO (3 VISIONES: MAPA, RELIEVE, SATELITAL)
// ============================================================================
ui.root.clear();
var map = ui.Map();
map.setOptions('HYBRID'); // Satelital + etiquetas por defecto
map.setControlVisibility({
  all: false,
  layerList: true,
  scaleControl: true,
  fullscreenControl: true,
  mapTypeControl: false,
  zoomControl: false
});
map.setCenter(-71.09, -33.48, 9);

function zoomSeguro(delta) {
  var z = map.getZoom();
  if (typeof z !== 'number' || isNaN(z)) z = 9;
  map.setZoom(Math.max(6, Math.min(16, z + delta)));
}

// Capas reales sobre el mapa
map.addLayer(postImg, { bands: ['B4', 'B3', 'B2'], min: 0.02, max: 0.30 }, 'Sentinel-2 RGB Post-evento', false);
map.addLayer(cropsProb, { min: 0.3, max: 0.9, palette: ['#bef264', '#65a30d', '#3f6212'] }, 'Suelos agrícolas / riego (DW crops)', true, 0.55);
map.addLayer(alluvialPlain, { palette: ['#818cf8'] }, 'Llanura aluvial (SRTM < 5°)', false, 0.28);
map.addLayer(maxFloodExtent, { palette: ['#4f46e5'] }, 'Inundaciones / extensión máxima (JRC)', true, 0.45);
map.addLayer(waterOccurrence, { min: 10, max: 100, palette: ['#93c5fd', '#2563eb', '#1e3a8a'] }, 'Agua histórica (JRC occurrence)', true, 0.70);
map.addLayer(ndwiPost.updateMask(waterMask), { min: 0.05, max: 0.6, palette: ['#38bdf8', '#0284c7'] }, 'Agua superficial (NDWI)', true, 0.85);
map.addLayer(wetlandsProb, { min: 0.2, max: 0.8, palette: ['#6ee7b7', '#10b981', '#047857'] }, 'Humedales / veg. inundable (DW)', true, 0.75);
map.addLayer(marineSediments, { min: 0.02, max: 0.22, palette: ['#0e7490', '#22d3ee', '#facc15', '#ef4444'] }, 'Sedimentos marinos / estuario (B4)', true, 0.80);
map.addLayer(ndtiAnomaly, { min: -0.05, max: 0.25, palette: ['#38bdf8', '#fef08a', '#f97316', '#dc2626'] }, 'Anomalía NDTI vs línea base', true, 0.88);
map.addLayer(hydro.style({ color: '#60a5fa', width: 1.5 }), {}, 'Red hidrográfica (HydroSHEDS)', false);
map.addLayer(admin.style({ color: '#cbd5e1', width: 1, fillColor: '00000000' }), {}, 'Límites provinciales (GAUL ADM2)', true);
map.addLayer(ee.FeatureCollection([ee.Feature(coastalDriftLine)]).style({ color: '#38bdf8', width: 3 }), {}, 'Deriva costera norte (guía ref.)', true);
map.addLayer(ee.FeatureCollection([ee.Feature(routeLine)]).style({ color: '#e11d48', width: 3 }), {}, 'Ruta del evento (guía ref.)', true);
map.addLayer(pointsFC.style({ color: '#ffffff', fillColor: '#e11d48', pointSize: 6, width: 2 }), {}, '12 Puntos clave de la ruta', true);

// Panel lateral
var panel = ui.Panel({ style: { width: '340px', padding: '12px' } });
panel.add(ui.Label('Axionlab · Cuenca San Francisco → Costa Norte (V3.1)', { fontWeight: 'bold', fontSize: '15px' }));
panel.add(ui.Label('Base pre-evento: ' + CONFIG.baselineStart + ' a ' + CONFIG.baselineEnd + ' · Post-evento: ' + CONFIG.postStart + ' a ' + CONFIG.postEnd, { fontSize: '11px', color: '#475569' }));

// Selector de 3 visiones: Mapa, Relieve, Satelital
panel.add(ui.Label('Visión del mapa base:', { fontWeight: 'bold', margin: '10px 0 4px 0', fontSize: '12px' }));
var viewRow = ui.Panel({ layout: ui.Panel.Layout.flow('horizontal') });
viewRow.add(ui.Button('Mapa', function () { map.setOptions('ROADMAP'); }));
viewRow.add(ui.Button('Relieve', function () { map.setOptions('TERRAIN'); }));
viewRow.add(ui.Button('Satelital', function () { map.setOptions('HYBRID'); }));
panel.add(viewRow);

// Controles de zoom en panel (sin botones flotantes invasivos sobre el mapa)
panel.add(ui.Label('Zoom y encuadre:', { fontWeight: 'bold', margin: '10px 0 4px 0', fontSize: '12px' }));
var zoomRow = ui.Panel({ layout: ui.Panel.Layout.flow('horizontal') });
zoomRow.add(ui.Button('Acercar (+)', function () { zoomSeguro(1); }));
zoomRow.add(ui.Button('Alejar (-)', function () { zoomSeguro(-1); }));
zoomRow.add(ui.Button('Ruta completa', function () { map.setCenter(-71.09, -33.48, 9); }));
panel.add(zoomRow);

// Selector de tramos
panel.add(ui.Label('Saltar por tramo:', { fontWeight: 'bold', margin: '10px 0 4px 0', fontSize: '12px' }));
panel.add(ui.Select({
  items: Object.keys(TRAMOS),
  value: 'Ruta completa',
  style: { stretch: 'horizontal' },
  onChange: function (key) {
    var t = TRAMOS[key];
    if (t) map.setCenter(t.lon, t.lat, t.zoom);
  }
}));

// Selector de 12 puntos clave
panel.add(ui.Label('Ir a punto clave:', { fontWeight: 'bold', margin: '8px 0 4px 0', fontSize: '12px' }));
panel.add(ui.Select({
  items: KEY_POINTS.map(function (p) { return p.name; }),
  placeholder: 'Selecciona un punto de la ruta...',
  style: { stretch: 'horizontal' },
  onChange: function (name) {
    var found = KEY_POINTS.filter(function (p) { return p.name === name; })[0];
    if (found) map.setCenter(found.lon, found.lat, found.zoom);
  }
}));

// Bloque explícito de incertidumbre
var warnBox = ui.Panel({
  style: {
    margin: '12px 0 0 0',
    padding: '10px',
    backgroundColor: '#fffbeb',
    border: '1px solid #f59e0b'
  }
});
warnBox.add(ui.Label('⚠ Dónde está la mayor incertidumbre ahora', { fontWeight: 'bold', fontSize: '12px', color: '#92400e', backgroundColor: '#fffbeb' }));
warnBox.add(ui.Label('• Napas y suelos de riego: parte del agua se deriva a canales de riego y puede infiltrarse o acumularse en suelos y sedimentos antes de llegar al mar.', { fontSize: '11px', backgroundColor: '#fffbeb' }));
warnBox.add(ui.Label('• Monitoreo marino: el alcance exacto en el estuario (Humedal Río Maipo / Ojos de Mar) y costa norte depende de muestreos oficiales pendientes en agua, sedimentos y fauna.', { fontSize: '11px', backgroundColor: '#fffbeb' }));
panel.add(warnBox);

ui.root.add(ui.SplitPanel({ firstPanel: panel, secondPanel: map }));
