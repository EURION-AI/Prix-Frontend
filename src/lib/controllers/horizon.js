/* Migrated verbatim from PRIX static frontend src/scripts/horizon.js */
export function initHorizon() {
  if (typeof window === 'undefined') return;
  const key = '__prix_initHorizon';
  if (window[key]) return;
  window[key] = true;
(() => {
  const horizon = document.querySelector(".horizon");
  const skySvg = document.querySelector(".horizon-sky");
  const liveSvg = document.querySelector(".horizon-live");
  if (!horizon || !skySvg || !liveSvg) return;

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent = null) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  };

  // Deterministic PRNG so clouds, lights, and ripples match the painted poster.
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  // -------------------------------------------------------------------------
  // 1. SKY LAYER (under waterfront.svg): Seamless drifting sunset cloud bands
  // -------------------------------------------------------------------------
  function buildCloudTile(parent, bands) {
    const palette = ["#ffc295", "#ffbf9d", "#fb996c", "#fff4c6"];
    for (const [x, y, w, count, opacity, soft] of bands) {
      const g = el("g", { opacity }, parent);
      if (soft) {
        // Painted soft wispy base puff beneath the streaks.
        el("path", {
          d: `M${x} ${y + 10}Q${x + w * 0.22} ${y - 6} ${x + w * 0.48} ${y + 3}T${x + w} ${y + 9}Q${x + w * 0.65} ${y + 18} ${x + w * 0.3} ${y + 15}Z`,
          fill: pick(["#ffdfc0", "#ffd0ac", "#ffc4a2"]),
          opacity: "0.42"
        }, g);
      }
      for (let i = 0; i < count; i++) {
        const u = rand();
        const xx = x + Math.round(w * u);
        const yy = y + Math.round(u * 6 + rand() * rand() * 18);
        const len = 18 + Math.round(rand() * 88);
        const tail = 34 + Math.round(rand() * 96);
        const dy = Math.round(rand() * 4);
        el("path", {
          d: `M${xx} ${yy}l${len} 1-${tail} ${dy}Z`,
          fill: pick(palette)
        }, g);
      }
    }
  }

  const cloudLayers = [
    ["slow", [[60, 56, 440, 26, 0.34, true], [680, 44, 390, 22, 0.28, true], [1290, 62, 430, 26, 0.33, true]]],
    ["mid", [[20, 102, 520, 34, 0.36, true], [560, 118, 360, 24, 0.26, false], [1080, 96, 510, 34, 0.35, true]]],
    ["fast", [[170, 152, 420, 28, 0.32, true], [890, 174, 480, 30, 0.27, true], [1410, 146, 360, 24, 0.31, false]]]
  ];

  for (const [speed, bands] of cloudLayers) {
    const track = el("g", { class: `hz-cloud-track ${speed}` }, skySvg);
    const t1 = el("g", {}, track);
    buildCloudTile(t1, bands);
    const t2 = el("g", { transform: "translate(1800 0)" }, track);
    t2.innerHTML = t1.innerHTML;
  }

  // Distant high bird flock cruising across the sun behind the towers.
  function addBird(parent, x, y, scale, fdur, fdel, bdur, bdel, color = "#5a486b") {
    const pos = el("g", { transform: `translate(${x} ${y}) scale(${scale})` }, parent);
    const bob = el("g", {
      class: "hz-bird-bob",
      style: `--bdur:${bdur}s;--bdel:${bdel}s`
    }, pos);
    el("path", {
      class: "hz-wing-l",
      style: `--fdur:${fdur}s;--fdel:${fdel}s`,
      d: "M0 0Q-6 -7 -16 -5Q-9 -1 0 2Z",
      fill: color
    }, bob);
    el("path", {
      class: "hz-wing-r",
      style: `--fdur:${fdur}s;--fdel:${fdel}s`,
      d: "M0 0Q6 -7 16 -5Q9 -1 0 2Z",
      fill: color
    }, bob);
    el("ellipse", { cx: "0", cy: "1", rx: "2.2", ry: "1.1", fill: color }, bob);
  }

  const highFlock = el("g", { class: "hz-flock f3", opacity: "0.72" }, skySvg);
  addBird(highFlock, 0, 74, 0.72, 0.92, -0.1, 4.1, -0.4, "#6f5375");
  addBird(highFlock, -24, 65, 0.62, 0.88, -0.35, 3.8, -1.1, "#6f5375");
  addBird(highFlock, -46, 82, 0.66, 0.96, -0.58, 4.4, -0.8, "#6f5375");
  addBird(highFlock, -68, 70, 0.54, 0.84, -0.22, 3.6, -1.7, "#6f5375");

  // -------------------------------------------------------------------------
  // 2. FOREGROUND LIVE LAYER (over waterfront.svg)
  // -------------------------------------------------------------------------
  const layerLights = el("g", { class: "hz-layer-lights" }, liveSvg);
  const layerWater = el("g", { class: "hz-layer-water" }, liveSvg);
  const layerBoats = el("g", { class: "hz-layer-boats" }, liveSvg);
  const layerDucks = el("g", { class: "hz-layer-ducks" }, liveSvg);
  const layerBirds = el("g", { class: "hz-layer-birds" }, liveSvg);
  const layerPier = el("g", { class: "hz-layer-pier" }, liveSvg);
  const layerMotes = el("g", { class: "hz-layer-motes" }, liveSvg);

  // --- 2a. City spire aviation beacons (exact coords from waterfront.svg) ---
  const spires = [
    [723, 75, 2.7, 0],
    [1099, 169, 3.1, -1.1],
    [994, 180, 2.9, -0.5],
    [674, 183, 3.4, -1.9],
    [829, 204, 3.0, -2.4]
  ];
  for (const [cx, cy, kdur, kdel] of spires) {
    const g = el("g", { transform: `translate(${cx} ${cy})` }, layerLights);
    el("circle", {
      class: "hz-beacon-halo",
      r: "3.2",
      fill: "#ff9b70",
      style: `--kdur:${kdur}s;--kdel:${kdel}s`
    }, g);
    el("circle", {
      class: "hz-beacon",
      r: "1.9",
      fill: "#ffdfaa",
      style: `--kdur:${kdur}s;--kdel:${kdel}s`
    }, g);
  }

  // Twinkling warm windows strictly inside the 16 foreground towers.
  const towers = [
    [498, 26, 61], [542, 31, 96], [587, 36, 71], [649, 48, 124],
    [705, 34, 175], [759, 35, 81], [806, 44, 103], [863, 23, 92],
    [934, 27, 97], [975, 35, 121], [1024, 39, 88], [1080, 35, 136],
    [1135, 27, 61], [1190, 34, 87], [1266, 35, 58], [1321, 22, 42]
  ];
  for (const [tx, tw, th] of towers) {
    const count = th > 100 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const wx = tx + 4 + Math.round(rand() * (tw - 10));
      const wy = 333 - th + 10 + Math.round(rand() * (th - 32));
      el("rect", {
        class: "hz-win",
        x: wx,
        y: wy,
        width: "2.4",
        height: "3.6",
        fill: pick(["#ffefc4", "#ffd596", "#fff6d8"]),
        style: `--wdur:${(3.4 + rand() * 4.2).toFixed(2)}s;--wdel:${(-rand() * 6).toFixed(2)}s`
      }, layerLights);
    }
  }

  // --- 2b. Water shimmer streaks & expanding fish ripple rings ---
  for (let i = 0; i < 16; i++) {
    const y = 342 + i * 9.6;
    const spread = 90 + i * 14;
    const cx = 900 + Math.round((rand() - 0.5) * spread * 1.4);
    const w = 28 + Math.round(rand() * (64 + i * 4));
    el("rect", {
      class: "hz-shimmer",
      x: cx - Math.round(w / 2),
      y: y.toFixed(1),
      width: w,
      height: (1.2 + (i > 8 ? 0.9 : 0.2)).toFixed(1),
      rx: "1",
      fill: pick(["#fff6d4", "#ffe4ab", "#ffc99c"]),
      style: `--sdur:${(3.6 + rand() * 3.8).toFixed(2)}s;--sdel:${(-rand() * 6).toFixed(2)}s`
    }, layerWater);
  }
  // Gentle side-bay water glints.
  for (const [x, y, w] of [[120, 368, 72], [260, 412, 92], [190, 466, 108], [1420, 372, 78], [1560, 418, 96], [1480, 470, 110]]) {
    el("rect", {
      class: "hz-shimmer",
      x, y, width: w, height: "1.6", rx: "1",
      fill: pick(["#ffe6c2", "#f6b7a4", "#fff3d1"]),
      style: `--sdur:${(5.2 + rand() * 4.4).toFixed(2)}s;--sdel:${(-rand() * 8).toFixed(2)}s`
    }, layerWater);
  }
  // Expanding ripple rings on calm water (fish jumping / breeze).
  for (const [x, y, rx, rdur, rdel] of [
    [292, 434, 24, 6.8, -1.2],
    [146, 392, 16, 8.4, -4.5],
    [1510, 438, 26, 7.2, -2.6],
    [1642, 396, 18, 8.9, -5.8],
    [392, 476, 19, 7.8, -0.4],
    [1398, 462, 22, 6.4, -3.7]
  ]) {
    const g = el("g", { transform: `translate(${x} ${y})` }, layerWater);
    el("ellipse", {
      class: "hz-ripple-ring",
      cx: "0", cy: "0", rx, ry: Math.round(rx * 0.24),
      fill: "none",
      stroke: "#fff2ce",
      "stroke-width": "1.3",
      style: `--rdur:${rdur}s;--rdel:${rdel}s`
    }, g);
  }

  // --- 2c. Distant sailboats gliding peacefully across the bay ---
  function addSailboat(cls, y, scale, flip, rkdur) {
    const move = el("g", { class: `hz-boat ${cls}` }, layerBoats);
    const pos = el("g", { transform: `translate(0 ${y}) scale(${scale * flip} ${scale})` }, move);
    const rock = el("g", { class: "hz-boat-rock", style: `--rkdur:${rkdur}s` }, pos);
    // Soft water wake behind stern.
    el("path", {
      class: "hz-wake",
      d: "M-16 3L-58 6L-20 1Z",
      fill: "#fff0cf",
      opacity: "0.45"
    }, rock);
    // Inverted faint reflection below waterline.
    el("path", {
      d: "M-18 4H22L16 11H-12ZM0 6V28L12 12Z",
      fill: "#6a4c78",
      opacity: "0.24"
    }, rock);
    // Hull.
    el("path", { d: "M-20 -1H24L18 4H-14Z", fill: "#3e3563" }, rock);
    el("path", { d: "M2 -1H24L18 4H6Z", fill: "#b86b7a", opacity: "0.55" }, rock);
    // Mast + jib + warm sunlit main sail.
    el("rect", { x: "-1", y: "-46", width: "2", height: "45", fill: "#3e3563" }, rock);
    el("path", { d: "M1 -44L22 -6L1 -6Z", fill: "#fff0d2", opacity: "0.94" }, rock);
    el("path", { d: "M-1 -38L-15 -6L-1 -6Z", fill: "#d9918b", opacity: "0.88" }, rock);
  }
  addSailboat("b1", 352, 0.88, 1, 5.4);
  addSailboat("b2", 348, 0.66, -1, 6.1);

  // --- 2d. Swimming ducks/swans (mama + duckling right bay, solo left bay) ---
  function addDuck(parent, x, y, scale, flip, ddel) {
    const g = el("g", { transform: `translate(${x} ${y}) scale(${scale * flip} ${scale})` }, parent);
    const bob = el("g", { class: "hz-duck-bob" }, g);
    // Gentle V-wake behind duck.
    el("path", {
      class: "hz-wake",
      d: "M-11 2L-36 7M-11 1L-32 -2",
      fill: "none",
      stroke: "#fff1d0",
      "stroke-width": "1.3",
      "stroke-linecap": "round",
      opacity: "0.52"
    }, bob);
    // Soft reflection.
    el("ellipse", { cx: "0", cy: "5", rx: "11", ry: "2.4", fill: "#5a426e", opacity: "0.28" }, bob);
    // Body + sunlit wing rim.
    el("path", {
      d: "M-13 0Q-12 -6 -4 -5Q4 -6 10 -1L13 2H-11Z",
      fill: "#3b3054"
    }, bob);
    el("path", {
      d: "M-5 -4Q2 -5 8 -1Q1 -2 -5 -1Z",
      fill: "#f5a87d",
      opacity: "0.65"
    }, bob);
    // Articulated neck & head dipping gently to skim water.
    const neck = el("g", { transform: "translate(8 -1)" }, bob);
    const head = el("g", { class: "hz-duck-head", style: `--ddel:${ddel}s` }, neck);
    el("path", {
      d: "M-2 0Q1 -8 3 -12Q6 -15 9 -12Q10 -9 6 -7Q4 -4 3 1Z",
      fill: "#3b3054"
    }, head);
    el("path", { d: "M9 -11L13 -10L9 -9Z", fill: "#f29d6a" }, head);
  }

  const duckRight = el("g", { class: "hz-duck d1" }, layerDucks);
  addDuck(duckRight, 0, 404, 1.15, -1, -0.8);
  addDuck(duckRight, 34, 412, 0.72, -1, -2.9);
  addDuck(duckRight, 58, 408, 0.64, -1, -4.1);

  const duckLeft = el("g", { class: "hz-duck d2" }, layerDucks);
  addDuck(duckLeft, 0, 424, 1.05, 1, -1.7);

  // --- 2e. Foreground bird flocks soaring above the towers ---
  const flock1 = el("g", { class: "hz-flock f1" }, layerBirds);
  addBird(flock1, 0, 142, 1.15, 0.74, -0.1, 3.2, -0.2);
  addBird(flock1, -34, 128, 0.94, 0.68, -0.35, 3.6, -1.0);
  addBird(flock1, -68, 150, 0.86, 0.82, -0.5, 3.1, -1.7);
  addBird(flock1, -94, 134, 0.72, 0.76, -0.2, 3.9, -0.6);

  const flock2 = el("g", { class: "hz-flock f2" }, layerBirds);
  addBird(flock2, 0, 118, 1.06, 0.79, -0.25, 3.4, -0.5);
  addBird(flock2, 32, 132, 0.88, 0.71, -0.6, 2.9, -1.4);
  addBird(flock2, 62, 110, 0.78, 0.85, -0.1, 3.8, -2.0);

  const gullPair = el("g", { class: "hz-flock f4" }, layerBirds);
  addBird(gullPair, 0, 176, 1.24, 0.96, -0.4, 3.5, -0.3, "#49395a");
  addBird(gullPair, 44, 166, 0.96, 0.88, -0.15, 3.1, -1.2, "#49395a");

  // --- 2f. Articulated walkers receding along exact pier perspective rays ---
  // Pier vanishing point (900, 332); bottom edge spans x=454..1347 at y=505.
  function projectPier(u, t) {
    return {
      x: (900 + u * 446.5 * t).toFixed(1),
      y: (332 + 173 * t).toFixed(1),
      s: (0.08 + 1.05 * t).toFixed(3)
    };
  }

  function addWalker({ u, dur, delay, dir, shirt, coat, step, withDog = false }) {
    const start = projectPier(u, 1.38);
    const end = projectPier(u, 0.16);
    const g = el("g", {
      class: "hz-walker",
      style: `--x0:${start.x}px;--y0:${start.y}px;--s0:${start.s};--x1:${end.x}px;--y1:${end.y}px;--s1:${end.s};--dur:${dur}s;--delay:${delay}s;--dir:${dir};--step:${step}s`
    }, layerPier);

    // Soft cast shadow on pier surface, gently swaying with the walk.
    const sh = el("g", { class: "hz-w-shadow" }, g);
    el("path", {
      d: "M-8 -3H4L-27 68H-53ZM5 -8H12L5 39H-14Z",
      fill: "#795077",
      opacity: "0.34"
    }, sh);

    // Left leg pivoted at hip (-6, -40).
    const hipL = el("g", { transform: "translate(-6 -40)" }, g);
    const legL = el("g", { class: "hz-leg-l" }, hipL);
    el("path", { d: "M-7 -2L6 -1L3 20L2 38L-4 39L-4 17Z", fill: "#332f50" }, legL);
    el("path", { d: "M-5 37L3 36L4 40H-6Z", fill: "#251e34" }, legL);

    // Right leg pivoted at hip (6, -40).
    const hipR = el("g", { transform: "translate(6 -40)" }, g);
    const legR = el("g", { class: "hz-leg-r" }, hipR);
    el("path", { d: "M-6 -1L7 -2L6 16L9 31L4 32L-3 14Z", fill: "#332f50" }, legR);
    el("path", { d: "M4 30L9 29L10 35H4Z", fill: "#251e34" }, legR);

    // Upper body bobbing gently twice per full stride.
    const bob = el("g", { class: "hz-w-bob" }, g);

    // Left arm pivoted at shoulder (-13, -76).
    const shL = el("g", { transform: "translate(-13 -76)" }, bob);
    const armL = el("g", { class: "hz-arm-l" }, shL);
    el("path", { d: "M-2 -4L4 0L-2 29L-7 28L-6 10Z", fill: coat }, armL);

    // Right arm pivoted at shoulder (13, -76), catching sunset light.
    const shR = el("g", { transform: "translate(13 -76)" }, bob);
    const armR = el("g", { class: "hz-arm-r" }, shR);
    el("path", { d: "M-4 0L2 -4L7 12L12 31L8 33L1 22Z", fill: shirt }, armR);
    el("path", { d: "M-1 -4L3 -2L8 21L1 9Z", fill: "#ffad77" }, armR);

    // Torso, collar, head, hair, backpack + warm rim highlight.
    el("path", { d: "M-12 -43L-14 -76L-7 -86H7L14 -76L12 -43Z", fill: shirt }, bob);
    el("path", { d: "M-7 -86L-12 -74L-13 -45L-2 -43L-14 -42L-14 -75Z", fill: coat }, bob);
    el("path", { d: "M-8 -79L-7 -88Q-13 -92 -9 -101Q-5 -109 4 -107Q14 -105 10 -94L7 -88L9 -78Z", fill: "#4c304e" }, bob);
    el("path", { d: "M-6 -109Q3 -113 9 -106L12 -99L10 -91L3 -87L-8 -91L-11 -99Z", fill: "#292344" }, bob);
    el("path", { d: "M-9 -77Q-1 -83 7 -77L9 -56Q1 -52 -9 -56Z", fill: coat }, bob);
    el("path", { d: "M-8 -66H6", fill: "none", stroke: "#f4a074", "stroke-width": "1.3", opacity: "0.72" }, bob);

    // Optional friendly trotting dog right beside this walker!
    if (withDog) {
      const dg = el("g", { transform: "translate(36 2) scale(0.95)" }, g);
      // Dog shadow.
      el("ellipse", { cx: "-8", cy: "4", rx: "18", ry: "5", fill: "#795077", opacity: "0.34" }, dg);
      // Back-left & front-left trotting legs.
      const dL1 = el("g", { transform: "translate(-7 -18)" }, dg);
      el("path", { class: "hz-dog-leg-a", d: "M-3 0H3L1 19H-4Z", fill: "#2e2442" }, dL1);
      const dL2 = el("g", { transform: "translate(6 -18)" }, dg);
      el("path", { class: "hz-dog-leg-b", d: "M-3 0H3L2 18H-3Z", fill: "#2e2442" }, dL2);
      // Slightly raised outer legs for clear silhouette.
      const dR1 = el("g", { transform: "translate(-2 -17)" }, dg);
      el("path", { class: "hz-dog-leg-b", d: "M-2 0H3L2 16H-2Z", fill: "#46365e" }, dR1);
      const dR2 = el("g", { transform: "translate(10 -17)" }, dg);
      el("path", { class: "hz-dog-leg-a", d: "M-2 0H3L3 16H-2Z", fill: "#46365e" }, dR2);
      // Bobbing torso, head, pointed ears, sunlit edge + wagging tail.
      const dbob = el("g", { class: "hz-dog-bob" }, dg);
      el("path", { d: "M-11 -26Q-11 -35 0 -36Q11 -35 12 -24L10 -15Q0 -12 -10 -16Z", fill: "#3b2d52" }, dbob);
      el("path", { d: "M6 -33Q11 -30 12 -22L8 -19Q8 -27 6 -33Z", fill: "#ffad77", opacity: "0.78" }, dbob);
      // Head & ears (facing forward toward the sunset city).
      el("path", { d: "M-7 -35Q-8 -46 0 -47Q8 -46 8 -35Z", fill: "#352849" }, dbob);
      el("path", { d: "M-7 -43L-11 -53L-3 -46ZM6 -43L10 -53L2 -46Z", fill: "#2b203c" }, dbob);
      // Happy wagging tail!
      const tp = el("g", { transform: "translate(0 -30)" }, dbob);
      el("path", {
        class: "hz-dog-tail",
        d: "M-1 2Q-7 -8 -3 -20Q1 -23 3 -19Q-1 -9 2 2Z",
        fill: "#4a3861"
      }, tp);
    }
  }

  // Distribute 5 walkers cleanly across the pier right on frame 0 via negative delays.
  addWalker({ u: -0.05, dur: 46, delay: -38, dir: -1, shirt: "#6f5687", coat: "#364374", step: 0.64 });
  addWalker({ u: 0.24, dur: 42, delay: -28, dir: 1, shirt: "#414d7f", coat: "#845378", step: 0.59 });
  addWalker({ u: -0.34, dur: 38, delay: -19, dir: -1, shirt: "#4c5f99", coat: "#343361", step: 0.55 });
  addWalker({ u: 0.42, dur: 36, delay: -9, dir: -1, shirt: "#b65865", coat: "#744367", step: 0.58, withDog: true });
  addWalker({ u: -0.56, dur: 34, delay: -3, dir: 1, shirt: "#4c5881", coat: "#312b58", step: 0.52 });

  // --- 2g. Strolling cat along left pier parapet + sitting cat on right edge ---
  const walkCat = el("g", { class: "hz-cat-walk" }, layerPier);
  el("ellipse", { cx: "0", cy: "2", rx: "16", ry: "3", fill: "#5a3d66", opacity: "0.35" }, walkCat);
  const cL1 = el("g", { transform: "translate(-10 -12)" }, walkCat);
  el("path", { class: "hz-cat-step-a", d: "M-2 0H2L1 13H-2Z", fill: "#2c223d" }, cL1);
  const cL2 = el("g", { transform: "translate(9 -12)" }, walkCat);
  el("path", { class: "hz-cat-step-b", d: "M-2 0H2L3 13H0Z", fill: "#2c223d" }, cL2);
  const cR1 = el("g", { transform: "translate(-5 -11)" }, walkCat);
  el("path", { class: "hz-cat-step-b", d: "M-2 0H2L2 12H-1Z", fill: "#3e3054" }, cR1);
  const cR2 = el("g", { transform: "translate(13 -11)" }, walkCat);
  el("path", { class: "hz-cat-step-a", d: "M-2 0H2L2 12H-1Z", fill: "#3e3054" }, cR2);
  el("path", { d: "M-15 -14Q-13 -24 -1 -22Q10 -24 16 -16Q15 -9 7 -10H-10Q-15 -10 -15 -14Z", fill: "#312543" }, walkCat);
  el("path", { d: "M12 -20Q16 -28 22 -24Q25 -19 19 -14Z", fill: "#312543" }, walkCat);
  el("path", { d: "M15 -25L15 -31L19 -26ZM20 -25L23 -30L23 -24Z", fill: "#2a203b" }, walkCat);
  el("path", { d: "M-12 -19Q-2 -23 11 -18", fill: "none", stroke: "#ffad77", "stroke-width": "1.2", opacity: "0.7" }, walkCat);
  const ctPivot = el("g", { transform: "translate(-14 -16)" }, walkCat);
  el("path", { class: "hz-cat-tail", d: "M0 0Q-9 -8 -5 -22Q-3 -27 -1 -24Q-4 -12 3 -2Z", fill: "#352849" }, ctPivot);

  // Sitting cat watching the sunset ducks from the right stone ledge (1276, 466).
  const sitCat = el("g", { transform: "translate(1274 467) scale(0.92)" }, layerPier);
  el("ellipse", { cx: "2", cy: "2", rx: "16", ry: "4", fill: "#5a3d66", opacity: "0.35" }, sitCat);
  const scTail = el("g", { transform: "translate(10 -4)" }, sitCat);
  el("path", {
    class: "hz-cat-sit-tail",
    d: "M0 0Q14 2 18 -10Q20 -18 14 -19Q10 -18 12 -13Q13 -7 2 -4Z",
    fill: "#2e233e"
  }, scTail);
  const scBody = el("g", { class: "hz-cat-breathe" }, sitCat);
  el("path", { d: "M-12 0Q-14 -16 -6 -26Q0 -30 6 -24Q13 -12 10 1Z", fill: "#332645" }, scBody);
  el("path", { d: "M-9 -2Q-11 -15 -5 -23", fill: "none", stroke: "#ffad77", "stroke-width": "1.4", opacity: "0.72" }, scBody);
  // Head & twitching ear.
  el("path", { d: "M-10 -31Q-11 -40 -2 -41Q6 -40 7 -31Q5 -24 -3 -24Q-9 -25 -10 -31Z", fill: "#2e233e" }, scBody);
  el("path", { d: "M-9 -38L-10 -46L-3 -40Z", fill: "#2b203b" }, scBody);
  const scEar = el("g", { transform: "translate(4 -39)" }, scBody);
  el("path", { class: "hz-cat-ear", d: "M-2 0L4 -7L3 2Z", fill: "#2b203b" }, scEar);

  // --- 2h. Delicate sunlit golden dust motes floating above the pier ---
  for (let i = 0; i < 14; i++) {
    const mx = 520 + Math.round(rand() * 760);
    const my = 320 + Math.round(rand() * 145);
    const mr = (1.1 + rand() * 1.4).toFixed(2);
    el("circle", {
      class: "hz-mote",
      cx: mx, cy: my, r: mr,
      fill: pick(["#fff6d1", "#ffdba8", "#ffe8bf"]),
      style: `--mdur:${(7.5 + rand() * 6.5).toFixed(2)}s;--mdel:${(-rand() * 9).toFixed(2)}s;--mx:${Math.round((rand() - 0.5) * 44)}px`
    }, layerMotes);
  }

  // Activate animations smoothly once visible (and immediately if already near viewport).
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) horizon.classList.toggle("in-view", entry.isIntersecting);
    }, { rootMargin: "120px 0px" });
    io.observe(horizon);
  } else {
    horizon.classList.add("in-view");
  }
})();

}
