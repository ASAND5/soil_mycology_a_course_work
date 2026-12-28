/* ========== 1. Settings ========== */
const YT_ID = 'https://youtu.be/fjWBEOILA0I'; // paste your YouTube video ID here

/* ========== 2. Data: Table 2, as [zone, Low, Very Low] ========== */
const ZONES = [
  [1, 'P K S Mg Mo', 'Ca N B'],
  [2, 'P K S Ca Mg Zn Mo', 'N'],
  [3, 'P K S Ca Mg Zn B Mo', 'N'],
  [4, 'S Zn', 'N P K B'],
  [5, 'P K S Zn', 'N P S'],
  [6, 'P', 'N'],
  [7, 'P K S Zn B', 'N'],
  [8, 'P K Zn', 'N S B'],
  [9, 'K S Zn B', 'N P'],
  [10, 'K S Zn', 'N P B'],
  [11, 'K S B', 'N P Zn'],
  [12, 'K Zn B', 'N P'],
  [13, 'K Zn B', 'N P'],
  [14, 'N P S Zn B', 'S Zn B'],
  [15, 'P K B', 'N'],
  [16, 'P K S Zn B', 'N'],
  [17, 'P K S B', 'N'],
  [18, 'P K S Ca Zn B', 'N'],
  [19, 'P K S Zn B', 'N'],
  [20, 'P K S Ca B', 'N'],
  [21, 'P K Zn', 'N'],
  [22, 'K S Zn B Mo', 'N P'],
  [23, 'K S Zn B Ca', 'N P'],
  [24, 'K S Zn', 'N P'],
  [25, 'K S Ca Mg Zn B Mo', 'N P'],
  [26, 'S Ca Mg Zn B Mo', 'N P K'],
  [27, 'P K S Zn B Mo', 'N'],
  [28, 'P K Zn Mo', 'N'],
  [29, 'P K S Zn B Mo Cu Ca', 'N P'],
  [30, 'P K S Ca Mg Zn B Mo', 'N']
].map(([n, low, veryLow]) => [n, low.split(' '), veryLow.split(' ')]);
const UNVERIFIED = [5, 14];

/* ========== 3. Helpers ========== */
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

// White lines with a thin black edge
const outlined = d => `
  <g fill="none" stroke-linecap="round">
    <path d="${d}" stroke="#000" stroke-width="4.5"/>
    <path d="${d}" stroke="#fff" stroke-width="3"/>
  </g>`;

/* ========== 4. Video preview ========== */
function setupVideo() {
  if (!YT_ID) return;
  const box = $('#yt');
  box.innerHTML = `
    <img src="https://i.ytimg.com/vi/${YT_ID}/hqdefault.jpg" alt="Video preview">
    <button aria-label="Play video">▶</button>`;
  box.querySelector('button').onclick = () => {
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${YT_ID}?autoplay=1"
      allow="autoplay; fullscreen" title="Video presentation"></iframe>`;
  };
}

/* ========== 5. Contents menu and collapsing ========== */
function setupNavigation() {
  $('#menu').onclick = () => $('nav').classList.toggle('on');

  // Open a section (and its parents) when its link is clicked
  $$('nav a').forEach(link => link.onclick = () => {
    for (let el = $(link.hash); el; el = el.parentElement) {
      if (el.tagName === 'DETAILS') el.open = true;
    }
    $('nav').classList.remove('on');
  });

  $('#tog').onclick = event => {
    const open = event.target.textContent.startsWith('Expand');
    $$('details').forEach(d => d.open = open);
    event.target.textContent = open ? 'Collapse all' : 'Expand all';
  };
}

/* ========== 6. Sortable tables and reference search ========== */
function cellValue(table, row, column) {
  const cell = row.cells[column];
  const custom = cell.querySelector('[data-v]');
  if (custom) return Number(custom.dataset.v);

  const text = cell.textContent.trim();
  if (table.id === 't2' && column > 0) return text.split(',').length; // count nutrients

  const number = parseFloat(text.replace(/AEZ |,|\+/g, ''));
  return Number.isNaN(number) ? text : number;
}

function sortTable(table, header, column) {
  const direction = header.ariaSort === 'ascending' ? -1 : 1;
  table.querySelectorAll('th').forEach(th => th.ariaSort = null);
  header.ariaSort = direction > 0 ? 'ascending' : 'descending';

  const body = table.tBodies[0];
  const rows = [...body.rows].sort((a, b) => {
    const x = cellValue(table, a, column);
    const y = cellValue(table, b, column);
    const bothNumbers = typeof x === 'number' && typeof y === 'number';
    return direction * (bothNumbers ? x - y : String(x).localeCompare(y));
  });
  body.append(...rows);
}

function setupTables() {
  $$('table.s').forEach(table =>
    table.querySelectorAll('th').forEach((header, column) =>
      header.onclick = () => sortTable(table, header, column)));

  $('#q').oninput = event => {
    const query = event.target.value.toLowerCase();
    $$('#refs li').forEach(li => li.hidden = !li.textContent.toLowerCase().includes(query));
  };
}

/* ========== 7. AM / ECM root diagram (redesigned) ========== */
function drawRoot(mode = 'am') {
  const host = document.querySelector('#root');
  if (!host) return;

  const CX = 210;
  const CY = 165;
  const TAU = Math.PI * 2;
  const safeOutline = (d) =>
    typeof outlined === 'function'
      ? outlined(d)
      : `<path d="${d}" fill="none" stroke="#183629" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`;

  const pt = (r, angle, cx = CX, cy = CY) => [
    cx + r * Math.cos(angle),
    cy + r * Math.sin(angle),
  ];

  // Deterministic pseudo-random helper so SVG stays crisp across re-renders
  const seeded = (seed) => {
    const x = Math.sin(seed * 91.3458) * 47453.5453;
    return x - Math.floor(x);
  };

  // Recursive tree-like arbuscule generator (replaces 6 straight lines)
  const buildArbuscule = (x, y, angle, len, depth, maxDepth = 4) => {
    if (depth > maxDepth || len < 2.2) return '';
    const nx = x + len * Math.cos(angle);
    const ny = y + len * Math.sin(angle);
    const spread = 0.52 - depth * 0.06;
    const w = Math.max(0.7, 2.4 - depth * 0.45);
    let seg = `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#2B6CB0" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`;
    seg += buildArbuscule(nx, ny, angle - spread, len * 0.68, depth + 1, maxDepth);
    seg += buildArbuscule(nx, ny, angle + spread, len * 0.68, depth + 1, maxDepth);
    return seg;
  };

  const defs = `
    <defs>
      <radialGradient id="haloGrad" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#DCEFD9" stop-opacity="0.9"/>
        <stop offset="72%" stop-color="#EEF6EA" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#2B6CB0" stop-opacity="0.08"/>
      </radialGradient>
      <radialGradient id="steleGrad" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="75%" stop-color="#E7F1E5"/>
        <stop offset="100%" stop-color="#BDD7B8"/>
      </radialGradient>
      <linearGradient id="mantleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#C88A4B"/>
        <stop offset="55%" stop-color="#9A5B2B"/>
        <stop offset="100%" stop-color="#5E3518"/>
      </linearGradient>
      <clipPath id="rootClip">
        <circle cx="${CX}" cy="${CY}" r="114"/>
      </clipPath>
    </defs>
  `;

  // Swiss hairline frame & mycorrhizosphere halo
  let svg = `
    ${defs}
    <rect x="8" y="8" width="584" height="324" rx="4" fill="#FFFFFF" stroke="#D5E2D4" stroke-width="1"/>
    <line x1="428" y1="8" x2="428" y2="332" stroke="#DCE7DB" stroke-width="1"/>
    <circle cx="${CX}" cy="${CY}" r="${mode === 'am' ? 146 : 134}" fill="url(#haloGrad)"/>
  `;

  // Extraradical hyphae & exudate cues (stronger in AM rhizosphere)
  let hyphaePaths = '';
  let accents = '';
  const outerCount = 14;

  for (let k = 0; k < outerCount; k++) {
    const a = ((k + 0.5) / outerCount) * TAU;
    const [x0, y0] = pt(114, a);
    const [xm, ym] = pt(136, a + 0.09);
    const [x1, y1] = pt(mode === 'am' ? 156 : 144, a - 0.07);
    hyphaePaths += `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${xm.toFixed(1)} ${ym.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;

    if (mode === 'am' && k % 3 === 0) {
      const [sx, sy] = pt(158, a - 0.07);
      accents += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.5" fill="#C97A2B" stroke="#183629" stroke-width="1.2"/>`;
      for (let e = 0; e < 4; e++) {
        const [ex, ey] = pt(138 + e * 5, a + 0.16 + e * 0.03);
        accents += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="1.4" fill="#2B6CB0" opacity="0.7"/>`;
      }
    }
  }

  // Cortex cells (outer & inner rings) + vascular stele
  const rings = [
    { radius: 88, count: 14, rCell: 16.5, fill: '#D5E8C2' },
    { radius: 54, count: 9, rCell: 15.5, fill: '#B8D6A4' },
  ];

  let cellsMarkup = '';
  const cellCoords = [];

  for (const ring of rings) {
    for (let k = 0; k < ring.count; k++) {
      const a = (k / ring.count) * TAU;
      const [x, y] = pt(ring.radius, a);
      cellCoords.push({ x, y, a, radius: ring.radius, rCell: ring.rCell });
      cellsMarkup += `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${ring.rCell}"
          fill="${ring.fill}" stroke="#3F6E43" stroke-width="1.6"/>
      `;
    }
  }

  let symbiontMarkup = '';

  if (mode === 'am') {
    // AM: hyphopodia, intracellular arbuscules, and lipid-rich vesicles
    for (let k = 0; k < 14; k += 2) {
      const a = (k / 14) * TAU;
      const [hx, hy] = pt(114, a);
      const [ox, oy] = pt(88, a);
      const [ix, iy] = pt(54, a);

      symbiontMarkup += `
        <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="6" ry="3.5"
          transform="rotate(${((a * 180) / Math.PI).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)})"
          fill="#9A5B2B" stroke="#183629" stroke-width="1.1"/>
        <path d="M${hx.toFixed(1)} ${hy.toFixed(1)} Q${((hx + ox) / 2 + 6).toFixed(1)} ${((hy + oy) / 2 - 5).toFixed(1)} ${ox.toFixed(1)} ${oy.toFixed(1)}"
          fill="none" stroke="#2B6CB0" stroke-width="2.1" stroke-linecap="round"/>
      `;
      symbiontMarkup += buildArbuscule(ox, oy, a + Math.PI, 10.5, 1, 4);

      if (k % 4 === 0) {
        symbiontMarkup += `
          <ellipse cx="${ix.toFixed(1)}" cy="${iy.toFixed(1)}" rx="5.2" ry="3.6"
            transform="rotate(${(((a + 0.4) * 180) / Math.PI).toFixed(1)} ${ix.toFixed(1)} ${iy.toFixed(1)})"
            fill="#E39B38" fill-opacity="0.88" stroke="#183629" stroke-width="1.1"/>
        `;
      }
    }
  } else {
    // ECM: woven mantle sheath + intercellular Hartig net between cortical cells
    let mantleWeave = '';
    for (let strand = 0; strand < 3; strand++) {
      const baseR = 111 + strand * 5.5;
      let dStrand = '';
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * TAU;
        const wave = Math.sin(a * 14 + strand * 2.1) * 3.2;
        const [mx, my] = pt(baseR + wave, a);
        dStrand += `${s === 0 ? 'M' : 'L'}${mx.toFixed(1)} ${my.toFixed(1)}`;
      }
      mantleWeave += `
        <path d="${dStrand}Z" fill="none" stroke="url(#mantleGrad)"
          stroke-width="${3.4 - strand * 0.5}" stroke-opacity="${0.92 - strand * 0.14}"/>
      `;
    }

    // Hartig net webs running around (not through) outer cortex cells
    let hartigD = '';
    const outerCells = cellCoords.slice(0, 14);
    for (let i = 0; i < outerCells.length; i++) {
      const c1 = outerCells[i];
      const c2 = outerCells[(i + 1) % outerCells.length];
      const midAngle = (c1.a + c2.a) / 2 + (i === outerCells.length - 1 ? Math.PI : 0);
      const [rx, ry] = pt(106, midAngle);
      const [ix, iy] = pt(71, midAngle);
      hartigD += `M${rx.toFixed(1)} ${ry.toFixed(1)}L${ix.toFixed(1)} ${iy.toFixed(1)}`;
      hartigD += `M${((c1.x + c2.x) / 2).toFixed(1)} ${((c1.y + c2.y) / 2).toFixed(1)}L${ix.toFixed(1)} ${iy.toFixed(1)}`;
    }

    symbiontMarkup += `
      <path d="${hartigD}" fill="none" stroke="#9A5B2B" stroke-width="2.2" stroke-linecap="round"/>
      ${mantleWeave}
    `;
  }

  // Central stele (xylem/phloem core)
  const stele = `
    <circle cx="${CX}" cy="${CY}" r="28" fill="url(#steleGrad)" stroke="#234734" stroke-width="2"/>
    <circle cx="${CX}" cy="${CY}" r="11" fill="#DCEBD8" stroke="#4F7D4A" stroke-width="1.2"/>
  `;

  // Right-hand Swiss callout panel (longitudinal ECM mantle / AM colonization summary)
  let mantleFibers = '';
  for (let i = 0; i < 18; i++) {
    const y = 96 + i * 7.5;
    const j1 = (seeded(i + 1) - 0.5) * 14;
    const j2 = (seeded(i + 41) - 0.5) * 14;
    mantleFibers += `
      <path d="M448 ${y.toFixed(1)} C485 ${(y + j1).toFixed(1)}, 525 ${(y + j2).toFixed(1)}, 572 ${y.toFixed(1)}"
        fill="none" stroke="${mode === 'ecm' ? '#9A5B2B' : '#4F7D4A'}"
        stroke-width="${mode === 'ecm' ? 2.1 : 1.3}" stroke-opacity="${mode === 'ecm' ? 0.85 : 0.45}"/>
    `;
  }

  const panel = `
    <text x="448" y="42" font-size="11" font-weight="700" letter-spacing="0.08em" fill="#1F4E3D">
      ${mode === 'am' ? 'AM INTERFACE' : 'ECM INTERFACE'}
    </text>
    <text x="448" y="62" font-size="10.5" fill="#4B5D52">
      ${mode === 'am' ? 'Intracellular arbuscules' : 'Woven mantle & Hartig net'}
    </text>
    <rect x="448" y="84" width="124" height="148" rx="4" fill="#F5F9F4" stroke="#C9D9C7"/>
    ${mantleFibers}
    <text x="448" y="256" font-size="10" fill="#2B6CB0" font-weight="600">
      ${mode === 'am' ? 'P / C exchange in cortex' : 'Ap Plastic sheath (no entry)'}
    </text>
    <text x="448" y="274" font-size="10" fill="#4B5D52">
      ${mode === 'am' ? 'Spores + vesicles active' : 'Longitudinal root mantle'}
    </text>
  `;

  svg += `
    <g clip-path="url(#rootClip)">
      <circle cx="${CX}" cy="${CY}" r="114" fill="#EEF6EA" stroke="#4F7D4A" stroke-width="2"/>
      ${cellsMarkup}
      ${symbiontMarkup}
      ${stele}
    </g>
    ${safeOutline(hyphaePaths)}
    ${accents}
    ${panel}
  `;

  host.setAttribute('viewBox', '0 0 600 340');
  host.innerHTML = svg;

  const caption = document.querySelector('#rt');
  if (caption) {
    caption.textContent = mode === 'am'
      ? 'AM: extraradical hyphae and spores feed cortical cells with branched arbuscules and vesicles.'
      : 'ECM: a multi-strand fungal mantle wraps the root while the Hartig net weaves between cortical cells.';
  }

  document.querySelectorAll('[data-m]').forEach((button) => {
    button.ariaPressed = button.dataset.m === mode;
  });
}

function setupRootDiagram() {
  document.querySelectorAll('[data-m]').forEach((button) => {
    button.onclick = () => drawRoot(button.dataset.m);
  });
  drawRoot('am');
}

/* ========== 8. Side hyphae ========== */
function drawHyphae() {
  const main = $('main');
  const width = main.offsetWidth;
  const height = main.offsetHeight;
  let d = '';
  for (let y = 0; y < height; y += 240) {
    d += `M12 ${y}C34 ${y + 70} 2 ${y + 160} 12 ${y + 240}M14 ${y + 90}q18 8 22 34`;
    d += `M${width - 12} ${y}c-22 80 14 150 0 240M${width - 13} ${y + 150}q-18 6-22 32`;
  }
  $('#hy').setAttribute('viewBox', `0 0 ${width} ${height}`);
  $('#hy').innerHTML = outlined(d);
}

/* ========== 9. 3D zones ========== */
const COLOURS = { veryLow: '#b3261e', low: '#f59e32', none: '#cfd8c8' };
const polygons = feature => feature.geometry.type === 'Polygon'
  ? [feature.geometry.coordinates]
  : feature.geometry.coordinates;

const geo = await fetch('assets/bd_aez.geojson')
  .then(response => response.json());
function mapZones(geo) {
  const points = geo.features.flatMap(f => polygons(f).flatMap(p => p[0]));
  const range = i => points.reduce(([lo, hi], p) =>
    [Math.min(lo, p[i]), Math.max(hi, p[i])], [Infinity, -Infinity]);
  const [west, east] = range(0);
  const [south, north] = range(1);
  const scale = 9 / (north - south);
  const project = ring => ring.map(([x, y]) => new THREE.Vector2(
    (x - (west + east) / 2) * scale * 0.92,
    (y - (south + north) / 2) * scale));

  return geo.features.filter(f => ZONES[f.properties.AEZ_NO - 1]).map(f => {
    const shapes = polygons(f).map(([outer, ...holes]) => {
      const shape = new THREE.Shape(project(outer));
      shape.holes = holes.map(h => new THREE.Path(project(h)));
      return shape;
    });
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial());
    mesh.userData.zone = Number(f.properties.AEZ_NO);
    return mesh;
  });
}

function numberLabel(number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(number, 32, 46);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), depthTest: false }));
  sprite.scale.set(0.6, 0.6, 1);
  return sprite;
}

// the map file has been added
function mapZones(geo).forEach(mesh => group.add(mesh));
  });
}

// Set each bar's target height and colour, then let it rise
function raise(bars) {
  const nutrient = $('#nut').value;
  bars.forEach(bar => {
    const [, low, veryLow] = ZONES[bar.userData.zone - 1];
    let height, colour;
    if (nutrient) {
      const level = veryLow.includes(nutrient) ? 'veryLow' : low.includes(nutrient) ? 'low' : 'none';
      height = { veryLow: 3, low: 1.8, none: 0.15 }[level];
      colour = COLOURS[level];
    } else {
      height = new Set([...low, ...veryLow]).size * 0.35;
      colour = veryLow.length > 2 ? COLOURS.veryLow : COLOURS.low;
    }
    bar.userData.target = height;
    bar.userData.height = 0.01;
    bar.material.color.set(colour);
  });
}

function showZone(n) {
  const [, low, veryLow] = ZONES[n - 1];
  $('#card').innerHTML = `<b>AEZ ${n}</b><br>Very Low: ${veryLow.join(', ')}<br>Low: ${low.join(', ')}`
    + (UNVERIFIED.includes(n) ? '<br>⚠ This entry needs verification.' : '');
}

function filterZoneTable() {
  const nutrient = $('#nut').value;
  $$('#t2 tbody tr').forEach(row => {
    const listed = `${row.cells[1].textContent},${row.cells[2].textContent}`.split(',').map(s => s.trim());
    row.hidden = Boolean(nutrient) && !listed.includes(nutrient);
  });
}

function build3D(geo) {
  const box = $('#v3');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const group = new THREE.Group();
  const light = new THREE.DirectionalLight(0xffffff, 0.5);
  light.position.set(3, 8, 5);
  camera.position.set(0, 10, 10);
  camera.lookAt(0, 0, 0);
  scene.add(group, new THREE.AmbientLight(0xffffff, 0.65), light);
  box.append(renderer.domElement);

  const bars = geo ? mapZones(geo) : gridZones(group);
  group.add(...bars);
  $('#note').textContent = geo
    ? 'Height shows nutrient status; see the key.'
    : 'Schematic grid of zones 1–30, not geographic. Add bd_aez.geojson to see the real map.';

  // Controls
  $('#nut').onchange = () => { raise(bars); filterZoneTable(); };
  $('#all').onclick = () => raise(bars);
  raise(bars);

  // Drag to rotate, click to pick a zone
  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  let lastX = null;
  let moved = 0;
  canvas.onpointerdown = e => { lastX = e.clientX; moved = 0; };
  addEventListener('pointerup', () => lastX = null);
  canvas.onpointermove = e => {
    if (lastX === null) return;
    group.rotation.y += (e.clientX - lastX) * 0.01;
    moved += Math.abs(e.clientX - lastX);
    lastX = e.clientX;
  };
  canvas.onclick = e => {
    if (moved > 5) return; // it was a drag
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({
      x: (e.clientX - r.left) / r.width * 2 - 1,
      y: 1 - (e.clientY - r.top) / r.height * 2
    }, camera);
    const hit = ray.intersectObjects(bars)[0];
    if (!hit) return;
    const n = hit.object.userData.zone;
    raise(bars.filter(b => b.userData.zone === n));
    showZone(n);
  };

  new ResizeObserver(() => {
    const width = box.clientWidth;
    if (!width) return;
    renderer.setSize(width, 440);
    camera.aspect = width / 440;
    camera.zoom = Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
  }).observe(box);

  (function animate() {
    bars.forEach(bar => {
      const u = bar.userData;
      u.height += (u.target - u.height) * 0.08;
      bar.scale.y = Math.max(u.height, 0.01);
      if (u.label) u.label.position.y = u.height + 0.35;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  })();
}

function setup3D() {
  const names = new Set(ZONES.flatMap(([, low, veryLow]) => [...low, ...veryLow]));
  names.forEach(name => $('#nut').add(new Option(name)));

  fetch('bd_aez.geojson')
    .then(response => response.ok ? response.json() : null)
    .catch(() => null)
    .then(geo => {
      try { build3D(geo); }
      catch (error) {
        console.error(error);
        $('#v3').textContent = '3D view is unavailable here. Table 2 below holds the same data.';
      }
    });
}

/* ========== 10. Start ========== */
setupVideo();
setupNavigation();
setupTables();
setupRootDiagram();
new ResizeObserver(drawHyphae).observe($('main'));
setup3D();
