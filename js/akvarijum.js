// ======= Interaktivni akvarijum =======
const canvas = document.getElementById("tank");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const SAND_TOP = H - 70;
const STORAGE_KEY = "ipiAkvarijum";

const statusEl = document.getElementById("status");
const fishSelect = document.getElementById("fishSelect");
const decorSelect = document.getElementById("decorSelect");
const waterColor = document.getElementById("waterColor");
const zonesToggle = document.getElementById("zonesToggle");

// ----- Zone stanista (y raspon unutar vode) -----
const ZONE = {
  površina: [28, 150],
  sredina: [150, 300],
  dno: [300, SAND_TOP - 8]
};

// ----- Vrste riba (svaka pripada jednoj zoni) -----
const SPECIES = {
  zlatna: { naziv: "Zlatna ribica", zona: "površina", boja: "#f2a900", rep: "#ff8c00", duzina: 54, visina: 34, brzina: 0.8 },
  tetra:  { naziv: "Neon tetra", zona: "površina", boja: "#3a6cff", boja2: "#ff3b3b", pruge: "hor", rep: "#8fb0ff", duzina: 38, visina: 16, brzina: 1.3 },
  klaun:  { naziv: "Riba klaun", zona: "sredina", boja: "#ff7a1a", boja2: "#ffffff", pruge: "vert", rep: "#ff7a1a", duzina: 56, visina: 34, brzina: 0.9 },
  tang:   { naziv: "Plavi tang", zona: "sredina", boja: "#1f6fe5", rep: "#ffd400", peraja: "#ffd400", duzina: 60, visina: 38, brzina: 1.0 },
  skalar: { naziv: "Skalar", zona: "sredina", boja: "#d9d9d9", boja2: "#4a4a4a", pruge: "tamne", rep: "#bcbcbc", peraja: "#bcbcbc", duzina: 40, visina: 54, brzina: 0.6 },
  som:    { naziv: "Som", zona: "dno", boja: "#8a6a4a", rep: "#6f533a", duzina: 62, visina: 24, brzina: 0.5, brkovi: true },
  puffer: { naziv: "Žuta napuhača", zona: "dno", boja: "#f4d03f", boja2: "#b8860b", rep: "#e0b82e", duzina: 44, visina: 40, brzina: 0.5, bodlje: true }
};

// ----- Dekoracije (x,y je tacka na dnu elementa) -----
const DECOR = {
  trava:  { naziv: "Trava", w: 44, h: 70 },
  alga:   { naziv: "Alga", w: 40, h: 130 },
  koral:  { naziv: "Koral", w: 64, h: 74 },
  kamen:  { naziv: "Kamenčić", w: 58, h: 34 },
  skoljka:{ naziv: "Školjka", w: 40, h: 32 }
};

let items = [];
let food = [];
let bubbles = [];
let ripples = [];
const RIPPLE_TIME = 1.2;   // trajanje krugova (s)
const SCARE_RADIUS = 230;  // koliko daleko od kucanja ribe se uplase (px)
const SCARE_TIME = 1.6;    // koliko dugo riba bjezi (s) // krugovi na vodi nakon kucanja po staklu
let selected = null;
let drag = null;
let waterBase = "#2a8fd6";
let eatenTotal = 0;
let time = 0;
let bubbleTimer = 0;

// Pozicije zrnaca pijeska (fiksne da se ne mijenjaju svaki frame)
const sandDots = Array.from({ length: 140 }, () => ({
  x: Math.random() * W, y: SAND_TOP + 10 + Math.random() * 58, r: 1 + Math.random() * 1.8, d: Math.random() < 0.5
}));

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function setStatus(msg) { statusEl.textContent = msg; }

// ===== Boje vode =====
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
const rgb = a => "rgb(" + a.join(",") + ")";

// ===== Dodavanje i uklanjanje =====
function zoneRange(f) {
  const sp = SPECIES[f.vrsta], z = ZONE[sp.zona];
  return [z[0] + sp.visina / 2, z[1] - sp.visina / 2];
}

function addFish(vrsta, x, y) {
  const sp = SPECIES[vrsta];
  const [lo, hi] = [ZONE[sp.zona][0] + sp.visina / 2, ZONE[sp.zona][1] - sp.visina / 2];
  const f = { tip: "riba", vrsta, x: x ?? rand(60, W - 60), y: y ?? rand(lo, hi), dir: Math.random() < 0.5 ? -1 : 1, ty: 0, timer: 0, pojedeno: 0 };
  f.ty = f.y;
  items.push(f);
  return f;
}

function addDecor(vrsta, x, y) {
  const d = { tip: "dekor", vrsta, x: x ?? rand(50, W - 50), y: y ?? rand(SAND_TOP + 12, H - 12), dir: 1 };
  items.push(d);
  return d;
}

function removeSelected() {
  if (!selected) { setStatus("Prvo označite element klikom."); return; }
  const name = selected.tip === "riba" ? SPECIES[selected.vrsta].naziv : DECOR[selected.vrsta].naziv;
  items = items.filter(i => i !== selected);
  selected = null;
  save();
  setStatus("Uklonjeno: " + name + ".");
}

// ===== Crtanje =====
function drawWater(showUI) {
  const base = hexToRgb(waterBase);
  const g = ctx.createLinearGradient(0, 0, 0, SAND_TOP);
  g.addColorStop(0, rgb(mix(base, [255, 255, 255], 0.5)));
  g.addColorStop(1, rgb(mix(base, [0, 0, 0], 0.45)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // svjetlosne zrake
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 210 + Math.sin(time * 0.4 + i) * 25;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 20 - 60, SAND_TOP); ctx.lineTo(x - 60, SAND_TOP);
    ctx.closePath();
    ctx.fill();
  }

  if (showUI && zonesToggle.checked) {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 12px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "left";
    [["površina", ZONE.površina], ["sredina", ZONE.sredina], ["dno", ZONE.dno]].forEach(([n, z]) => {
      ctx.beginPath(); ctx.moveTo(0, z[0]); ctx.lineTo(W, z[0]); ctx.stroke();
      ctx.fillText("Zona: " + n, 8, z[0] + 15);
    });
    ctx.restore();
  }
}

function drawSand() {
  ctx.fillStyle = "#e4cb94";
  ctx.beginPath();
  ctx.moveTo(0, SAND_TOP + 8);
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, SAND_TOP + 4 + Math.sin(x * 0.03) * 5);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fill();
  sandDots.forEach(d => {
    ctx.fillStyle = d.d ? "#c9ad6e" : "#f3e2b8";
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  });
}

function drawDecor(d) {
  const x = d.x, y = d.y;
  ctx.save();
  ctx.lineCap = "round";
  if (d.vrsta === "trava") {
    ctx.strokeStyle = "#2e9d4f"; ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const bx = x + (i - 2) * 8, h = 45 + ((i * 17) % 26), sway = Math.sin(time * 1.6 + i + x * 0.02) * 6;
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx + sway * 0.4, y - h * 0.5, bx + sway, y - h); ctx.stroke();
    }
  } else if (d.vrsta === "alga") {
    ctx.strokeStyle = "#1f7a45"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 1; s <= 10; s++) ctx.lineTo(x + Math.sin(time * 1.2 + s * 0.6 + x * 0.01) * (s * 1.8), y - s * 13);
    ctx.stroke();
    ctx.fillStyle = "#2e9d4f";
    for (let s = 2; s <= 9; s += 2) {
      const lx = x + Math.sin(time * 1.2 + s * 0.6 + x * 0.01) * (s * 1.8), ly = y - s * 13;
      ctx.beginPath(); ctx.ellipse(lx + (s % 4 ? 10 : -10), ly, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (d.vrsta === "koral") {
    ctx.strokeStyle = "#ff6f91"; ctx.lineWidth = 6;
    const branch = (bx, by, len, ang, depth) => {
      const ex = bx + Math.sin(ang) * len, ey = by - Math.cos(ang) * len;
      ctx.lineWidth = 2 + depth * 1.6;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      if (depth > 0) { branch(ex, ey, len * 0.7, ang - 0.55, depth - 1); branch(ex, ey, len * 0.7, ang + 0.55, depth - 1); }
    };
    branch(x, y, 24, 0, 3);
  } else if (d.vrsta === "kamen") {
    ctx.fillStyle = "#8a8a8a";
    ctx.beginPath(); ctx.ellipse(x, y - 15, 29, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.ellipse(x - 9, y - 22, 12, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (d.vrsta === "skoljka") {
    ctx.fillStyle = "#f3c4a0"; ctx.strokeStyle = "#c98f66"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 30, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * 1.15 + (Math.PI * 0.7 * i) / 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFish(f) {
  const sp = SPECIES[f.vrsta];
  const rx = sp.duzina / 2, ry = sp.visina / 2;
  const wag = Math.sin(time * (f.strah > 0 ? 18 : 7) + f.x * 0.05) * 0.2;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);

  // rep
  ctx.save();
  ctx.translate(-rx * 0.8, 0); ctx.rotate(wag);
  ctx.fillStyle = sp.rep || sp.boja;
  ctx.beginPath(); ctx.moveTo(rx * 0.2, 0); ctx.lineTo(-rx * 0.5, -ry * 0.85); ctx.quadraticCurveTo(-rx * 0.25, 0, -rx * 0.5, ry * 0.85); ctx.closePath(); ctx.fill();
  ctx.restore();

  // peraje
  ctx.fillStyle = sp.peraja || sp.rep || sp.boja;
  ctx.beginPath(); ctx.moveTo(-rx * 0.35, -ry * 0.75); ctx.quadraticCurveTo(0, -ry * 1.55, rx * 0.35, -ry * 0.75); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-rx * 0.2, ry * 0.75); ctx.quadraticCurveTo(0, ry * 1.35, rx * 0.2, ry * 0.75); ctx.fill();

  // tijelo
  ctx.fillStyle = sp.boja;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();

  // uzorci unutar tijela
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (sp.pruge === "vert") {
    ctx.fillStyle = sp.boja2;
    [-0.4, 0.05, 0.55].forEach(p => ctx.fillRect(rx * p, -ry, rx * 0.16, ry * 2));
  } else if (sp.pruge === "hor") {
    ctx.fillStyle = sp.boja2; ctx.fillRect(-rx, ry * 0.1, rx * 2, ry * 0.45);
  } else if (sp.pruge === "tamne") {
    ctx.fillStyle = sp.boja2;
    [-0.3, 0.15].forEach(p => ctx.fillRect(rx * p, -ry, rx * 0.12, ry * 2));
  }
  if (sp.bodlje) {
    ctx.fillStyle = sp.boja2;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-rx * 0.6 + (i % 3) * rx * 0.55, -ry * 0.5 + Math.floor(i / 3) * ry * 0.5, 1.8, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath(); ctx.ellipse(0, ry * 0.4, rx * 0.8, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (sp.brkovi) {
    ctx.strokeStyle = sp.boja; ctx.lineWidth = 2;
    [-6, 6].forEach(dy => { ctx.beginPath(); ctx.moveTo(rx * 0.85, dy * 0.5); ctx.lineTo(rx * 1.15, dy); ctx.stroke(); });
  }

  // oko
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(rx * 0.55, -ry * 0.2, Math.max(3.5, ry * 0.26), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(rx * 0.6, -ry * 0.2, Math.max(1.8, ry * 0.13), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function bounds(it) {
  if (it.tip === "riba") { const sp = SPECIES[it.vrsta]; return { x: it.x - sp.duzina / 2 - 6, y: it.y - sp.visina / 2 - 8, w: sp.duzina + 12, h: sp.visina + 16 }; }
  const d = DECOR[it.vrsta]; return { x: it.x - d.w / 2, y: it.y - d.h, w: d.w, h: d.h };
}

function drawScene(showUI) {
  drawWater(showUI);
  drawSand();
  items.filter(i => i.tip === "dekor").forEach(drawDecor);
  items.filter(i => i.tip === "riba").forEach(drawFish);

  food.forEach(fd => { ctx.fillStyle = "#b5651d"; ctx.beginPath(); ctx.arc(fd.x, fd.y, 3.2, 0, Math.PI * 2); ctx.fill(); });
  bubbles.forEach(b => {
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  ripples.forEach(r => {
    const a = 1 - r.age / RIPPLE_TIME;
    ctx.lineWidth = 3;
    [0, 22].forEach(lag => {
      const rad = (r.age * 150) - lag;
      if (rad <= 0) return;
      ctx.strokeStyle = "rgba(255,255,255," + (a * 0.8).toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke();
    });
  });

  if (showUI && selected) {
    const b = bounds(selected);
    ctx.save();
    ctx.setLineDash([5, 4]); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.restore();
  }
}

// ===== Logika (animacija) =====
function update(dt) {
  time += dt;

  items.forEach(it => {
    if (it.tip !== "riba" || (drag && drag.item === it)) return;
    const sp = SPECIES[it.vrsta];
    const [lo, hi] = zoneRange(it);

    // trazi najblizu hranu unutar svoje zone
    let target = null, best = Infinity;
    food.forEach(fd => {
      if (fd.y >= lo - 20 && fd.y <= hi + 20) {
        const d = Math.hypot(fd.x - it.x, fd.y - it.y);
        if (d < best) { best = d; target = fd; }
      }
    });

    if (it.strah > 0) {
      // uplasena riba bjezi od mjesta kucanja i ne mari za hranu
      it.strah -= dt;
      it.dir = it.bijeg;
      it.x = clamp(it.x + it.bijeg * sp.brzina * 240 * dt, sp.duzina / 2 + 4, W - sp.duzina / 2 - 4);
    } else if (target) {
      const dx = target.x - it.x;
      if (Math.abs(dx) > 3) it.dir = dx > 0 ? 1 : -1;
      it.x += Math.sign(dx) * Math.min(Math.abs(dx), sp.brzina * 110 * dt);
      it.ty = clamp(target.y, lo, hi);
      if (best < 14) {
        food = food.filter(fd => fd !== target);
        it.pojedeno++; eatenTotal++;
        setStatus(sp.naziv + " je pojela hranu. Ukupno pojedeno: " + eatenTotal + ".");
      }
    } else {
      it.x += it.dir * sp.brzina * 45 * dt;
      if (it.x < sp.duzina / 2 + 4) { it.x = sp.duzina / 2 + 4; it.dir = 1; }
      if (it.x > W - sp.duzina / 2 - 4) { it.x = W - sp.duzina / 2 - 4; it.dir = -1; }
      it.timer -= dt;
      if (it.timer <= 0) { it.ty = rand(lo, hi); it.timer = rand(2, 6); if (Math.random() < 0.3) it.dir *= -1; }
    }
    it.y += (clamp(it.ty, lo, hi) - it.y) * Math.min(1, dt * 1.4);
  });

  // hrana tone, a na pijesku nestaje nakon nekog vremena
  food.forEach(fd => {
    if (fd.y < SAND_TOP + 6) { fd.y += 28 * dt; fd.x += Math.sin(time * 3 + fd.ph) * 0.25; }
    else fd.age += dt;
  });
  food = food.filter(fd => fd.age < 12);

  // mjehurici
  bubbleTimer -= dt;
  if (bubbleTimer <= 0) {
    bubbleTimer = rand(0.25, 0.7);
    bubbles.push({ x: rand(20, W - 20), y: SAND_TOP + 5, r: rand(2, 6), vy: rand(30, 70), ph: rand(0, 6) });
  }
  bubbles.forEach(b => { b.y -= b.vy * dt; b.x += Math.sin(time * 3 + b.ph) * 0.3; });
  bubbles = bubbles.filter(b => b.y > -10);

  ripples.forEach(r => { r.age += dt; });
  ripples = ripples.filter(r => r.age < RIPPLE_TIME);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(true);
  requestAnimationFrame(loop);
}

// ===== Povlacenje =====
function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

function hitTest(p) {
  // ribe su iscrtane iznad dekoracija pa se prvo traze one
  const order = [...items.filter(i => i.tip === "riba"), ...items.filter(i => i.tip === "dekor")].reverse();
  return order.find(it => { const b = bounds(it); return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }) || null;
}

canvas.addEventListener("pointerdown", e => {
  const p = pointerPos(e);
  const hit = hitTest(p);
  selected = hit;
  if (!hit) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { item: hit, dx: hit.x - p.x, dy: hit.y - p.y };
  canvas.style.cursor = "grabbing";
  items = items.filter(i => i !== hit).concat(hit); // izvuci na vrh
});

canvas.addEventListener("pointermove", e => {
  const p = pointerPos(e);
  if (drag) {
    drag.item.x = clamp(p.x + drag.dx, 10, W - 10);
    drag.item.y = clamp(p.y + drag.dy, 10, H - 6);
  } else {
    canvas.style.cursor = hitTest(p) ? "grab" : "default";
  }
});

function endDrag() {
  if (!drag) return;
  const it = drag.item;
  if (it.tip === "riba") {
    // riba se vraca u zonu kojoj pripada
    const sp = SPECIES[it.vrsta];
    const [lo, hi] = zoneRange(it);
    const corrected = it.y < lo || it.y > hi;
    it.y = clamp(it.y, lo, hi);
    it.ty = it.y;
    if (corrected) setStatus(sp.naziv + " živi u zoni „" + sp.zona + "“ pa je vraćena u nju.");
    else setStatus(sp.naziv + " (zona: " + sp.zona + ").");
  } else {
    // dekoracija se spusta na pijesak
    it.y = clamp(it.y, SAND_TOP + 12, H - 10);
    setStatus(DECOR[it.vrsta].naziv + " je postavljen/a na pijesak.");
  }
  drag = null;
  canvas.style.cursor = "grab";
  save();
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

document.addEventListener("keydown", e => {
  if ((e.key === "Delete" || e.key === "Backspace") && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) {
    e.preventDefault();
    removeSelected();
  }
});

// ===== Kucanje po staklu: dvoklik na praznu vodu =====
canvas.addEventListener("dblclick", e => {
  const p = pointerPos(e);
  if (hitTest(p)) return; // dvoklik na ribu ili dekoraciju se ne racuna
  ripples.push({ x: p.x, y: p.y, age: 0 });

  let scared = 0;
  items.forEach(it => {
    if (it.tip !== "riba") return;
    if (Math.hypot(it.x - p.x, it.y - p.y) < SCARE_RADIUS) {
      it.strah = SCARE_TIME;
      it.bijeg = it.x >= p.x ? 1 : -1;   // pliva od mjesta kucanja
      const [lo, hi] = zoneRange(it);
      it.ty = rand(lo, hi);               // usput promijeni dubinu u svojoj zoni
      scared++;
    }
  });
  setStatus(scared ? "Kucnuli ste po staklu. Uplašeno riba: " + scared + "." : "Kucnuli ste po staklu, ali nijedna riba nije blizu.");
});

// ===== Toolbar =====
Object.entries(SPECIES).forEach(([k, v]) => fishSelect.add(new Option(v.naziv + " (" + v.zona + ")", k)));
Object.entries(DECOR).forEach(([k, v]) => decorSelect.add(new Option(v.naziv, k)));

document.getElementById("addFishBtn").addEventListener("click", () => {
  const f = addFish(fishSelect.value);
  selected = f; save();
  setStatus("Dodana: " + SPECIES[f.vrsta].naziv + " (zona: " + SPECIES[f.vrsta].zona + ").");
});
document.getElementById("addDecorBtn").addEventListener("click", () => {
  const d = addDecor(decorSelect.value);
  selected = d; save();
  setStatus("Dodano: " + DECOR[d.vrsta].naziv + ".");
});
document.getElementById("removeBtn").addEventListener("click", removeSelected);
document.getElementById("clearBtn").addEventListener("click", () => {
  if (confirm("Očistiti cijeli akvarijum?")) { items = []; food = []; selected = null; save(); setStatus("Akvarijum je prazan."); }
});

document.getElementById("feedBtn").addEventListener("click", () => {
  for (let i = 0; i < 10; i++) food.push({ x: rand(60, W - 60), y: rand(4, 20), ph: rand(0, 6), age: 0 });
  setStatus("Hrana je pala u vodu.");
});

function setWater(hex) { waterBase = hex; waterColor.value = hex; save(); }
waterColor.addEventListener("input", () => setWater(waterColor.value));
document.querySelectorAll(".swatch").forEach(b => b.addEventListener("click", () => setWater(b.dataset.color)));

// ===== Spremanje u localStorage =====
function save() {
  const data = { boja: waterBase, items: items.map(({ tip, vrsta, x, y, dir }) => ({ tip, vrsta, x, y, dir })) };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.items)) {
      waterBase = data.boja || waterBase;
      waterColor.value = waterBase;
      data.items.forEach(i => {
        if (i.tip === "riba" && SPECIES[i.vrsta]) { const f = addFish(i.vrsta, i.x, i.y); f.dir = i.dir; }
        else if (i.tip === "dekor" && DECOR[i.vrsta]) addDecor(i.vrsta, i.x, i.y);
      });
      return;
    }
  } catch (e) { /* neispravni podaci, pocinjemo s osnovnim sadrzajem */ }
  ["zlatna", "tetra", "klaun", "tang", "som"].forEach(v => addFish(v));
  ["trava", "trava", "alga", "koral", "kamen", "skoljka"].forEach(v => addDecor(v));
}

// ===== Izvoz =====
function exportCanvas() {
  drawScene(false); // bez oznake odabranog elementa i linija zona
  return canvas;
}
function refresh() { drawScene(true); }

document.getElementById("pngBtn").addEventListener("click", () => { IPI.png(exportCanvas(), "akvarijum.png"); refresh(); });
document.getElementById("pdfBtn").addEventListener("click", () => { IPI.pdf(exportCanvas(), "akvarijum.pdf", "IPI Akademija - Akvarijum"); refresh(); });
document.getElementById("mailBtn").addEventListener("click", () => {
  const count = {};
  items.forEach(i => { const n = i.tip === "riba" ? SPECIES[i.vrsta].naziv : DECOR[i.vrsta].naziv; count[n] = (count[n] || 0) + 1; });
  const lines = Object.entries(count).map(([n, c]) => "- " + n + ": " + c);
  IPI.mail({
    subject: "Moj akvarijum",
    body: "Pozdrav,\n\nnapravio sam akvarijum na IPI Akademiji. Sadržaj:\n\n" + (lines.length ? lines.join("\n") : "(prazan)") + "\n\nPojedeno hrane: " + eatenTotal + "\n",
    note: "Slika se ne može automatski priložiti. Snimite akvarijum kao PNG ili PDF i priložite fajl u poruci."
  });
});

load();
requestAnimationFrame(loop);
