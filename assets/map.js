/* ============================================================
   ЭкоНорма BY — 3D-карта плотности целевой аудитории МСБ/ИП
   Адаптировано из подхода WorkDoCustDev (deck.gl HexagonLayer).
   ============================================================ */
(function () {
  'use strict';

  const DATA = window.ECO_MAP_DATA;
  if (!DATA) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fmtMoney = (n) => {
    if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 2) + ' млн BYN';
    if (n >= 1000) return fmt(n) + ' BYN';
    return fmt(n) + ' BYN';
  };

  // Eco palette (emerald / lime / dark green / amber for high risk)
  const RELIEF_COLORS = [
    [20, 83, 58],    // deep green
    [52, 148, 96],   // emerald
    [163, 214, 120], // lime
    [245, 216, 122], // warm light
    [240, 173, 84],  // amber
    [224, 107, 72],  // risk red-amber
  ];
  const DOT_COLORS = RELIEF_COLORS;

  const MAP_HOME = { center: [27.95, 53.75], zoom: 5.8, pitch: 40.5, bearing: -27 };
  const EXAMPLE_RADIUS = 1800;
  const EXAMPLE_ELEVATION_SCALE = 45;

  function hashNoise(a, b) {
    const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  // Simplified Belarus territory polygon sampling (bounding box + rough mask).
  // A lightweight point-in-polygon for mainland Belarus outline.
  const BY_POLY = [
    [23.18,52.28],[23.55,52.05],[23.93,51.55],[24.4,51.5],[25.2,51.9],[25.8,51.95],[26.4,51.8],[27.2,51.6],
    [28.0,51.55],[28.8,51.5],[29.4,51.5],[30.4,51.45],[30.9,51.65],[31.3,52.1],[31.8,52.1],[32.1,52.35],
    [31.6,52.8],[31.4,53.1],[31.0,53.3],[30.8,53.8],[30.9,54.3],[30.6,54.8],[30.2,55.1],[29.9,55.4],
    [29.0,55.6],[28.3,55.85],[27.8,56.1],[27.2,55.95],[26.7,55.75],[26.2,55.7],[25.7,55.2],[25.3,54.95],
    [24.8,54.9],[24.4,54.6],[24.0,54.35],[23.9,54.0],[23.5,53.95],[23.6,53.5],[23.3,53.0],[23.18,52.28]
  ];

  function pointInPoly(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > lat) !== (yj > lat)) && (lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function inBelarus(lon, lat) { return pointInPoly(lon, lat, BY_POLY); }

  function buildTerritoryPoints() {
    const pts = [];
    // Sparse sampling over Belarus bbox
    for (let lon = 23.2; lon <= 32.2; lon += 0.12) {
      for (let lat = 51.4; lat <= 56.2; lat += 0.08) {
        if (!inBelarus(lon, lat)) continue;
        const n = hashNoise(lon * 13.7, lat * 9.3);
        if (n > 0.22) continue; // keep sparse
        const colorIdx = n > 0.18 ? 2 : n > 0.12 ? 1 : 0;
        pts.push([lon + (hashNoise(lat, lon) - 0.5) * 0.03, lat + (hashNoise(lon, lat) - 0.5) * 0.02, colorIdx]);
      }
    }
    return pts;
  }

  function buildBorderPoints() {
    const pts = [];
    for (let i = 0; i < BY_POLY.length - 1; i++) {
      const [x1, y1] = BY_POLY[i];
      const [x2, y2] = BY_POLY[i + 1];
      const steps = Math.max(8, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 0.08));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const lon = x1 + (x2 - x1) * t;
        const lat = y1 + (y2 - y1) * t;
        if (hashNoise(lon * 7.1, lat * 3.9) > 0.65) continue;
        pts.push([lon, lat, 2]);
      }
    }
    return pts;
  }

  function stampCluster(points, lon, lat, scale, weight, colorBias) {
    // organic cluster around a city
    const count = Math.floor(30 * scale);
    for (let i = 0; i < count; i++) {
      const angle = hashNoise(i + lon * 17, lat * 3.3) * Math.PI * 2;
      const dist = Math.pow(hashNoise(i * 3.1, lat + lon + 7), 1.5) * 0.18 * scale;
      const w = weight * (1 - dist / (0.2 * scale + 0.001));
      points.push([lon + Math.cos(angle) * dist, lat + Math.sin(angle) * dist * 0.65, Math.max(0.3, w)]);
    }
    // dense core
    const core = Math.floor(18 * scale);
    for (let i = 0; i < core; i++) {
      const angle = hashNoise(i + lat * 11, lon * 5.7) * Math.PI * 2;
      const dist = Math.pow(hashNoise(i * 5.3, lon - lat + 2), 2) * 0.06 * scale;
      points.push([lon + Math.cos(angle) * dist, lat + Math.sin(angle) * dist * 0.65, weight * 1.4]);
    }
  }

  function buildHeatData() {
    const points = [];
    // base territory dots as low-weight heat points
    buildTerritoryPoints().forEach((d) => {
      points.push([d[0], d[1], 0.6]);
      if (hashNoise(d[0], d[1]) < 0.2) points.push([d[0] + 0.02, d[1] + 0.01, 0.4]);
    });
    buildBorderPoints().forEach((d) => {
      if (hashNoise(d[1] + 2.2, d[0] + 5.5) < 0.5) points.push([d[0], d[1], 0.5]);
    });

    // city clusters scaled by target audience (waste-accounting orgs)
    const maxTarget = Math.max(...DATA.cities.map((c) => c.target));
    DATA.cities.forEach((city) => {
      const scale = 0.6 + (city.target / maxTarget) * 2.2;
      const weight = 0.8 + (city.target / maxTarget) * 2.2;
      stampCluster(points, city.lon, city.lat, scale, weight, 0);
      // extra amber/risk glow for high-risk/pilot by adding slightly offset hot points
      if (city.risk === 'high' || city.risk === 'amber' || city.pilot) {
        const extra = city.pilot ? 40 : 18;
        for (let i = 0; i < extra; i++) {
          const angle = hashNoise(i + 99, city.lat) * Math.PI * 2;
          const dist = Math.pow(hashNoise(i * 2.2, city.lon + 1), 1.8) * 0.12 * scale;
          points.push([city.lon + Math.cos(angle) * dist, city.lat + Math.sin(angle) * dist * 0.65, weight * 1.8]);
        }
      }
    });
    return points;
  }

  function basemapStyle() {
    const label = (id, cls, size, color) => ({
      id, type: 'symbol', source: 'openmaptiles', 'source-layer': 'place',
      filter: ['all', ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false], ['==', ['get', 'class'], cls]],
      layout: {
        'text-field': ['coalesce', ['get', 'name:ru'], ['get', 'name:en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'], 'text-size': size,
      },
      paint: { 'text-color': color, 'text-halo-color': '#0a1f18', 'text-halo-width': 1.2 },
    });
    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/backup_planet' } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#091a14' } },
        { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': '#0d2420', 'fill-opacity': 0.9 } },
        { id: 'country', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 2],
          paint: { 'line-color': '#5ea37a', 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 7, 2.2] } },
        { id: 'region', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 4],
          paint: { 'line-color': '#3f7a5c', 'line-opacity': 0.35, 'line-dasharray': [2, 3], 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.4, 7, 1.2] } },
        label('country-labels', 'country', 11, '#9fc7ab'),
        label('city-labels', 'city', 10, '#cfe6d6'),
      ],
    };
  }

  function buildLighting(deck) {
    const { AmbientLight, PointLight, LightingEffect } = deck;
    return new LightingEffect({
      ambientLight: new AmbientLight({ color: [255, 255, 255], intensity: 1.0 }),
      pointLight1: new PointLight({ color: [255, 255, 255], intensity: 0.8, position: [27.56, 53.9, 80000] }),
      pointLight2: new PointLight({ color: [190, 255, 210], intensity: 0.6, position: [30.2, 55.2, 8000] }),
    });
  }

  function makeLayers(deck, mode, heat) {
    const { ScatterplotLayer, TextLayer, HexagonLayer } = deck;
    const layers = [];
    const territory = buildTerritoryPoints();
    const border = buildBorderPoints();

    if (mode === 'dots') {
      layers.push(new ScatterplotLayer({
        id: 'eco-territory', data: territory, getPosition: d => [d[0], d[1]],
        getFillColor: d => DOT_COLORS[Math.min(d[2], DOT_COLORS.length - 1)],
        getRadius: 1.6, radiusUnits: 'pixels', opacity: 0.75, pickable: false,
      }));
      layers.push(new ScatterplotLayer({
        id: 'eco-border', data: border, getPosition: d => [d[0], d[1]],
        getFillColor: [163, 214, 120], getRadius: 1.8, radiusUnits: 'pixels', opacity: 0.9, pickable: false,
      }));
    }

    if (mode === 'relief') {
      layers.push(new HexagonLayer({
        id: 'eco-relief', data: heat, getPosition: d => [d[0], d[1]],
        getColorWeight: d => d[2], colorAggregation: 'SUM',
        getElevationWeight: d => d[2], elevationAggregation: 'SUM',
        elevationRange: [0, 3000], elevationScale: EXAMPLE_ELEVATION_SCALE,
        radius: EXAMPLE_RADIUS, coverage: 0.78, upperPercentile: 100,
        colorRange: RELIEF_COLORS, extruded: true, pickable: true,
        gpuAggregation: false,
        material: { ambient: 0.64, diffuse: 0.6, shininess: 32, specularColor: [51, 51, 51] },
        transitions: { elevationScale: 1500 },
      }));
    }

    const cityPoints = DATA.cities.map(c => ({ ...c, position: [c.lon, c.lat] }));
    const mainCities = cityPoints.filter(c => c.target >= 1000 || c.pilot);
    const smallCities = cityPoints.filter(c => c.target < 1000 && !c.pilot);

    layers.push(new ScatterplotLayer({
      id: 'eco-halo', data: mainCities, getPosition: d => d.position,
      getFillColor: d => d.pilot ? [245, 196, 94, 60] : [163, 214, 120, 45],
      getLineColor: d => d.pilot ? [245, 196, 94, 180] : [163, 214, 120, 140],
      getRadius: d => d.pilot ? 22 : 14, radiusUnits: 'pixels', stroked: true,
      lineWidthUnits: 'pixels', getLineWidth: 1.5, pickable: false,
    }));
    layers.push(new ScatterplotLayer({
      id: 'eco-cities', data: cityPoints, getPosition: d => d.position,
      getFillColor: d => d.pilot ? [245, 196, 94] : (d.risk === 'amber' || d.risk === 'high') ? [240, 173, 84] : [163, 214, 120],
      getLineColor: [10, 31, 24, 230],
      getRadius: d => d.pilot ? 8 : (d.target >= 1000 ? 6 : 4.5),
      radiusUnits: 'pixels', stroked: true, lineWidthUnits: 'pixels', getLineWidth: 1.5,
      pickable: true, autoHighlight: true, highlightColor: [255, 255, 255, 90],
    }));
    layers.push(new TextLayer({
      id: 'eco-labels', data: mainCities, getPosition: d => d.position, getText: d => d.name,
      getSize: 12, sizeUnits: 'pixels', getColor: [236, 248, 240, 235],
      getTextAnchor: 'middle', getAlignmentBaseline: 'top', getPixelOffset: [0, 14],
      fontFamily: 'Manrope, Arial, sans-serif', fontWeight: 700,
      background: true, getBackgroundColor: d => d.pilot ? [120, 85, 20, 210] : [12, 42, 34, 200],
      backgroundPadding: [5, 3, 5, 3], pickable: false,
      characterSet: Array.from(new Set('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя -')),
    }));
    return layers;
  }

  function tooltip(info) {
    const o = info.object;
    if (!o) return null;
    const style = { background: '#10352a', color: '#f4fbf7', border: '1px solid rgba(255,255,255,.16)', borderRadius: '12px', padding: '10px 12px', boxShadow: '0 12px 32px rgba(0,0,0,.35)', maxWidth: '280px', fontFamily: 'Manrope, sans-serif', fontSize: '12px', lineHeight: '1.5' };
    if (o.count !== undefined && o.position) {
      const [lon, lat] = o.position;
      return { html: `<b style="font-size:13px">Зона плотности МСБ</b><br>Сигнал плотности: <b>${fmt(o.count)}</b><br><span style="opacity:.7">${lat.toFixed(2)}° с.ш. · ${lon.toFixed(2)}° в.д.</span><br><span style="opacity:.7">Оценочная визуализация</span>`, style };
    }
    if (!o.name) return null;
    const sam = o.target * DATA.meta.avgCheck;
    const som = Math.round(o.target * DATA.meta.somRate) * DATA.meta.avgCheck;
    const somClients = Math.round(o.target * DATA.meta.somRate);
    return { html: `<b style="font-size:13px">${o.name}</b>${o.pilot ? ' <span style="color:#f5c45e">(пилот)</span>' : ''}<br><span style="opacity:.75">${o.region}</span><br>МСБ (оценка): <b>${fmt(o.msb)}</b> · ИП: <b>${fmt(o.ip)}</b><br>Целевые с отходами: <b>${fmt(o.target)}</b><br>SAM: <b>${fmtMoney(sam)}</b> / год<br>SOM (3%): <b>${somClients}</b> клиентов · <b>${fmtMoney(som)}</b>`, style };
  }

  function renderCards(focusCb) {
    const grid = $('#ecoCityGrid');
    if (!grid) return;
    const max = Math.max(...DATA.cities.map(c => c.target));
    const sorted = DATA.cities.slice().sort((a, b) => b.target - a.target);
    let showAll = false;
    const render = () => {
      const list = showAll ? sorted : sorted.slice(0, 8);
      grid.innerHTML = `
        <div class="city-rank">
          <div class="city-rank__head"><span>Город / регион</span><span>Потенциал (оценка)</span></div>
          <div class="city-filters" role="group" aria-label="Фильтр городов">
            <button class="city-filter is-active" data-filter="all" type="button">Все</button>
            <button class="city-filter" data-filter="regional" type="button">Областные центры</button>
            <button class="city-filter" data-filter="district" type="button">Районные</button>
            <button class="city-filter" data-filter="pilot" type="button">Пилот</button>
          </div>
          ${list.map((c, idx) => {
            const sam = c.target * DATA.meta.avgCheck;
            const somClients = Math.round(c.target * DATA.meta.somRate);
            const som = somClients * DATA.meta.avgCheck;
            const pct = Math.max(6, (c.target / max) * 100);
            const tag = c.pilot ? 'Пилот' : (c.risk === 'high' ? 'Высокий спрос' : c.risk === 'amber' ? 'Пром. зона' : 'Рост');
            return `
            <button class="city-rank__row ${c.pilot ? 'is-pilot' : ''}" data-city-id="${c.id}" type="button">
              <div class="city-rank__main">
                <div class="city-rank__name"><span class="city-rank__num">${idx+1}</span><span class="city-rank__title">${c.name}</span><span class="city-rank__region">${c.region}</span><span class="city-rank__tag">${tag}</span></div>
                <div class="city-rank__bar"><i style="width:${pct.toFixed(1)}%"></i></div>
              </div>
              <div class="city-rank__meta">
                <div class="city-rank__metric"><strong>${fmt(c.target)}</strong><span>целей</span></div>
                <div class="city-rank__metric"><strong>${fmtMoney(sam)}</strong><span>SAM/год</span></div>
                <div class="city-rank__metric city-rank__metric--accent"><strong>${somClients} · ${fmtMoney(som)}</strong><span>SOM 3%</span></div>
              </div>
            </button>`;
          }).join('')}
        </div>
        <button class="eco-city-more" id="ecoCityMore" type="button">${showAll ? 'Свернуть список' : `Показать все ${sorted.length} городов`}</button>`;

      let activeFilter = 'all';
      const applyFilter = (f) => {
        activeFilter = f;
        $$('.city-filter', grid).forEach(b => b.classList.toggle('is-active', b.dataset.filter === f));
        $$('.city-rank__row', grid).forEach(row => {
          const city = DATA.cities.find(x => x.id === row.dataset.cityId);
          const regional = city && city.target >= 1000;
          const visible = f === 'all' || (f === 'regional' && regional) || (f === 'district' && !regional) || (f === 'pilot' && city && city.pilot);
          row.style.display = visible ? '' : 'none';
        });
      };
      $$('.city-filter', grid).forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
      applyFilter(activeFilter);

      $$('.city-rank__row', grid).forEach(btn => {
        btn.addEventListener('click', () => {
          const city = DATA.cities.find(x => x.id === btn.dataset.cityId);
          $$('.city-rank__row', grid).forEach(b => b.classList.toggle('is-active', b === btn));
          if (city && focusCb) focusCb(city);
        });
      });
      const more = $('#ecoCityMore');
      if (more) more.addEventListener('click', () => { showAll = !showAll; render(); const el = grid.querySelector('.city-rank'); if(el) el.scrollIntoView({behavior:'smooth', block:'nearest'}); });
    };
    render();
  }

  function init() {
    const canvas = $('#ecoMap');
    const fallback = $('#ecoMapFallback');
    if (!canvas) return;

    const meta = DATA.meta;
    const desc = $('#ecoMapDescription');
    if (desc) {
      desc.textContent = `3D-карта плотности целевой аудитории: ${fmt(meta.totalMSB)} организаций МСБ и ${fmt(meta.totalIP)} ИП по Беларуси. Высота столбцов отражает оценочную плотность предприятий с учётными отходами. Акцент — пилотный Витебск и областные центры.`;
    }

    const hasDeck = window.deck && window.deck.HexagonLayer && window.deck.ScatterplotLayer && window.deck.TextLayer && window.deck.MapboxOverlay && window.deck.AmbientLight && window.deck.PointLight && window.deck.LightingEffect;
    const hasWebGL = !!window.WebGLRenderingContext;
    if (!window.maplibregl || !hasDeck || !hasWebGL) {
      if (fallback) {
        fallback.hidden = false;
        fallback.innerHTML = '<b>Интерактивная 3D-карта недоступна</b><span>WebGL или библиотеки карты не загрузились. Показатели по городам и регионам доступны в карточках ниже.</span>';
      }
      canvas.classList.add('is-fallback');
      renderCards(null);
      return;
    }

    let map;
    try {
      map = new window.maplibregl.Map({
        container: canvas,
        style: basemapStyle(),
        center: MAP_HOME.center,
        zoom: MAP_HOME.zoom,
        pitch: MAP_HOME.pitch,
        bearing: MAP_HOME.bearing,
        maxPitch: 60,
        minZoom: 4.5,
        maxZoom: 10,
        maxBounds: [[20.5, 50.5], [33.5, 57.5]],
        attributionControl: true,
        cooperativeGestures: true,
      });
    } catch (e) {
      if (fallback) { fallback.hidden = false; fallback.innerHTML = '<b>Не удалось инициализировать карту</b><span>' + (e && e.message ? e.message : 'ошибка WebGL') + '. Используйте карточки ниже.</span>'; }
      canvas.classList.add('is-fallback');
      renderCards(null);
      return;
    }

    let mode = 'relief';
    const heat = buildHeatData();
    let overlay;

    const refresh = () => { if (overlay) overlay.setProps({ layers: makeLayers(window.deck, mode, heat) }); };

    const focusCity = (city) => {
      if (!map || !city) return;
      mode = 'relief';
      $$('#ecoMapMetric button').forEach(b => b.classList.toggle('is-active', b.dataset.metric === 'relief'));
      map.flyTo({ center: [city.lon, city.lat], zoom: 7.2, pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing, duration: 900 });
      refresh();
      const card = document.querySelector('.eco-city-card[data-city-id="' + city.id + '"]');
      if (card) { $$('.eco-city-card').forEach(b => b.classList.toggle('is-active', b === card)); card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); }
    };

    map.once('load', () => {
      canvas.classList.add('is-ready');
      try {
        overlay = new window.deck.MapboxOverlay({
          interleaved: false,
          layers: makeLayers(window.deck, mode, heat),
          getTooltip: tooltip,
          onClick: (info) => { if (info && info.object && info.object.id) focusCity(info.object); },
          effects: [buildLighting(window.deck)],
        });
        map.addControl(overlay);
      } catch (e) {
        console.error('deck overlay error', e);
        if (fallback) { fallback.hidden = false; fallback.innerHTML = '<b>Ошибка слоя 3D</b><span>Карта доступна частично. Карточки городов работают ниже.</span>'; }
      }
    });

    map.on('error', (e) => {
      console.warn('map error', e && e.error);
    });

    $$('#ecoMapMetric button').forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.metric || 'relief';
        $$('#ecoMapMetric button').forEach(b => b.classList.toggle('is-active', b === btn));
        refresh();
      });
    });

    const zin = $('#ecoMapZoomIn');
    const zout = $('#ecoMapZoomOut');
    const rst = $('#ecoMapReset');
    if (zin) zin.addEventListener('click', () => map.zoomIn({ duration: 300 }));
    if (zout) zout.addEventListener('click', () => map.zoomOut({ duration: 300 }));
    if (rst) rst.addEventListener('click', () => { map.jumpTo({ center: MAP_HOME.center, zoom: MAP_HOME.zoom, pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing }); refresh(); });

    renderCards(focusCity);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
