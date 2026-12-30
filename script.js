/* ========== 1. Settings ========== */
const YT_ID = 'fjWBEOILA0I'; // paste your YouTube video ID here
 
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
 
// Real map shapes from bd_aez.geojson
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
 
// Numbered grid, used until the map file is added
function gridZones(group) {
  return ZONES.map(([n], i) => {
    const geometry = new THREE.BoxGeometry(0.85, 1, 0.85);
    geometry.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial());
    mesh.position.set((i % 6 - 2.5) * 1.2, 0, (Math.floor(i / 6) - 2) * 1.2);
    const label = numberLabel(n);
    label.position.set(mesh.position.x, 0.1, mesh.position.z);
    group.add(label);
    mesh.userData = { zone: n, label };
    return mesh;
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
  $('#card').innerHTML = `<b>AEZ ${n}</b><br>Very Low: ${veryLow.join(', ')}<br>Low: ${low.join(', ')}`;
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
    renderer.setSize(width, 550);
    camera.aspect = width / 550;
    camera.zoom = Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
  }).observe(box);
 
  (function animate() {
    bars.forEach(bar => {
      const u = bar.userData;
      u.height += (u.target - u.height) * 0.08;
      const shown = u.height * 0.15; // bar height scale
      bar.scale.y = Math.max(shown, 0.01);
      if (u.label) u.label.position.y = shown + 0.35;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  })();
}
 
function setup3D() {
  const names = new Set(ZONES.flatMap(([, low, veryLow]) => [...low, ...veryLow]));
  names.forEach(name => $('#nut').add(new Option(name)));
 
  fetch('assets/bd_aez.geojson')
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
 
/* AM / ECM image switch */
function setupRootImages() {
  $$('[data-img]').forEach(button => button.onclick = () => {
    $('#rootImg').src = button.dataset.img;
    $('#rootImg').alt = `${button.textContent} root colonization`;
    $$('[data-img]').forEach(b => b.ariaPressed = b === button);
  });
}
 
/* ========== 10. Start ========== */
setupVideo();
setupNavigation();
setupTables();
setupRootImages();
new ResizeObserver(drawHyphae).observe($('main'));
setup3D();
 /* ========== 1. Settings ========== */
const YT_ID = 'fjWBEOILA0I'; // video ID only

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
  $('#card').innerHTML = `<b>AEZ ${n}</b><br>Very Low: ${veryLow.join(', ')}<br>Low: ${low.join(', ')}`;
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
    renderer.setSize(width, 550);
    camera.aspect = width / 550;
    camera.zoom = Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
  }).observe(box);

  (function animate() {
    bars.forEach(bar => {
      const u = bar.userData;
      u.height += (u.target - u.height) * 0.08;
      const shown = u.height * 0.15; // 0.1 = 90% shorter
        bar.scale.y = Math.max(shown, 0.01);
        if (u.label) u.label.position.y = shown + 0.35;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  })();
}

function setup3D() {
  const names = new Set(ZONES.flatMap(([, low, veryLow]) => [...low, ...veryLow]));
  names.forEach(name => $('#nut').add(new Option(name)));

  fetch('assets/bd_aez.geojson')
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

// Numbered grid, used when the map file doesn't load
function gridZones(group) {
  return ZONES.map(([n], i) => {
    const geometry = new THREE.BoxGeometry(0.85, 1, 0.85);
    geometry.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial());
    mesh.position.set((i % 6 - 2.5) * 1.2, 0, (Math.floor(i / 6) - 2) * 1.2);
    const label = numberLabel(n);
    label.position.set(mesh.position.x, 0.1, mesh.position.z);
    group.add(label);
    mesh.userData = { zone: n, label };
    return mesh;
  });
}

/* AM / ECM image switch */
$$('[data-img]').forEach(button => button.onclick = () => {
  $('#rootImg').src = button.dataset.img;
  $('#rootImg').alt = `${button.textContent} root colonization`;
  $$('[data-img]').forEach(b => b.ariaPressed = b === button);
});

/* ========== 10. Start ========== */
setupVideo();
setupNavigation();
setupTables();
new ResizeObserver(drawHyphae).observe($('main'));
setup3D();
