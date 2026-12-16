window.addEventListener('DOMContentLoaded', () => {
  const { $, text, tabs } = window.OSC7UI;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode = 'conduction';
  let frame = 0;
  let lastTime = 0;
  let simTime = 0;

  // Deterministic PRNG for reproducible initial particle placement
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Smooth thermal colour ramp: 0 (cool blue) -> 0.5 (warm amber) -> 1 (hot red)
  function heatColour(temp) {
    const t = Math.max(0, Math.min(1, temp));
    let r, g, b;
    if (t < 0.5) {
      const k = t * 2;
      r = Math.round(52 + (225 - 52) * k);
      g = Math.round(130 + (148 - 130) * k);
      b = Math.round(196 + (45 - 196) * k);
    } else {
      const k = (t - 0.5) * 2;
      r = Math.round(225 + (198 - 225) * k);
      g = Math.round(148 + (40 - 148) * k);
      b = Math.round(45 + (40 - 45) * k);
    }
    return `rgb(${r},${g},${b})`;
  }

  function heatLabel(val) {
    if (val <= 0) return 'Off';
    if (val < 35) return 'Warm';
    if (val < 75) return 'Hot';
    return 'Very hot';
  }

  function warmthWord(temp) {
    if (temp < 0.18) return 'Cool';
    if (temp < 0.48) return 'Warming';
    if (temp < 0.76) return 'Warm';
    return 'Hot';
  }

  // --- CONDUCTION STATE ---
  const COLS = 11;
  const ROWS = 3;
  let condMetal = [];
  let condInsul = [];
  let freeElectrons = [];

  function initConduction() {
    const rand = mulberry32(7301);
    condMetal = Array.from({ length: COLS }, (_, c) => ({
      temp: c === 0 ? 0.12 : 0.04,
      phases: Array.from({ length: ROWS }, () => rand() * Math.PI * 2)
    }));
    condInsul = Array.from({ length: COLS }, (_, c) => ({
      temp: c === 0 ? 0.12 : 0.04,
      phases: Array.from({ length: ROWS }, () => rand() * Math.PI * 2)
    }));
    freeElectrons = Array.from({ length: 24 }, (_, i) => ({
      x: 0.06 + rand() * 0.88,
      y: 0.12 + rand() * 0.76,
      vx: (rand() < 0.5 ? -1 : 1) * (0.28 + rand() * 0.25),
      vy: (rand() - 0.5) * 0.35,
      energy: 0.15 + (i % 4) * 0.05
    }));
  }

  function stepConduction(dt, heatFrac) {
    // Boundary heat source at column 0
    const targetLeft = heatFrac;
    condMetal[0].temp += (targetLeft - condMetal[0].temp) * Math.min(1, dt * 3.2);
    condInsul[0].temp += (targetLeft - condInsul[0].temp) * Math.min(1, dt * 2.4);

    // Lattice diffusion: insulator relies only on slow neighbour vibrations
    const nextInsul = condInsul.map(c => c.temp);
    for (let i = 1; i < COLS; i++) {
      const left = condInsul[i - 1].temp;
      const right = i < COLS - 1 ? condInsul[i + 1].temp : condInsul[i].temp;
      const diff = (left + right - 2 * condInsul[i].temp) * 0.42;
      const cool = (0.04 - condInsul[i].temp) * 0.04;
      nextInsul[i] = Math.max(0.02, Math.min(1, condInsul[i].temp + (diff + cool) * dt));
    }
    for (let i = 1; i < COLS; i++) condInsul[i].temp = nextInsul[i];

    // Metal has lattice diffusion PLUS fast energy transport by free electrons
    const nextMetal = condMetal.map(c => c.temp);
    for (let i = 1; i < COLS; i++) {
      const left = condMetal[i - 1].temp;
      const right = i < COLS - 1 ? condMetal[i + 1].temp : condMetal[i].temp;
      const diff = (left + right - 2 * condMetal[i].temp) * 1.15;
      const cool = (0.04 - condMetal[i].temp) * 0.03;
      nextMetal[i] = Math.max(0.02, Math.min(1, condMetal[i].temp + (diff + cool) * dt));
    }
    for (let i = 1; i < COLS; i++) condMetal[i].temp = nextMetal[i];

    // Move free electrons and exchange kinetic energy with local metal ions
    const speedBoost = 0.75 + 1.1 * heatFrac;
    for (const e of freeElectrons) {
      e.x += e.vx * speedBoost * dt;
      e.y += e.vy * speedBoost * dt;
      if (e.x < 0.03) {
        e.x = 0.03;
        e.vx = Math.abs(e.vx);
      } else if (e.x > 0.97) {
        e.x = 0.97;
        e.vx = -Math.abs(e.vx);
      }
      if (e.y < 0.08) {
        e.y = 0.08;
        e.vy = Math.abs(e.vy);
      } else if (e.y > 0.92) {
        e.y = 0.92;
        e.vy = -Math.abs(e.vy);
      }
      const colIdx = Math.max(0, Math.min(COLS - 1, Math.floor(e.x * COLS)));
      const ionTemp = condMetal[colIdx].temp;
      const exchange = (ionTemp - e.energy) * Math.min(0.65, dt * 3.8);
      e.energy = Math.max(0.05, Math.min(1, e.energy + exchange));
      if (colIdx > 0) {
        condMetal[colIdx].temp = Math.max(0.02, Math.min(1, condMetal[colIdx].temp - exchange * 0.28));
      }
    }
  }

  // --- CONVECTION STATE ---
  let fluidParticles = [];

  function initConvection() {
    const rand = mulberry32(7302);
    fluidParticles = [];
    const cols = 12, rows = 6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        fluidParticles.push({
          x: 0.08 + (c + 0.3 + rand() * 0.4) * (0.84 / cols),
          y: 0.1 + (r + 0.3 + rand() * 0.4) * (0.8 / rows),
          vx: (rand() - 0.5) * 0.08,
          vy: (rand() - 0.5) * 0.08,
          temp: 0.08 + rand() * 0.05,
          seed: rand() * Math.PI * 2
        });
      }
    }
  }

  function stepConvection(dt, heatFrac, heaterPos) {
    for (const p of fluidParticles) {
      // Heat exchange at heater and cool boundary
      if (heaterPos === 'bottom') {
        if (p.y > 0.78 && Math.abs(p.x - 0.5) < 0.28) {
          p.temp += (heatFrac - p.temp) * Math.min(1, dt * 2.8);
        }
        if (p.y < 0.18) {
          p.temp += (0.06 - p.temp) * Math.min(1, dt * 1.4);
        }
      } else {
        if (p.y < 0.22 && Math.abs(p.x - 0.5) < 0.34) {
          p.temp += (heatFrac - p.temp) * Math.min(1, dt * 2.6);
        }
        if (p.y > 0.8) {
          p.temp += (0.06 - p.temp) * Math.min(1, dt * 0.8);
        }
      }

      // Gentle ambient relaxation
      p.temp += (0.08 - p.temp) * dt * 0.14;
      p.temp = Math.max(0.04, Math.min(1, p.temp));

      // Circulation field for bottom heating vs stratified stability for top heating
      const jitter = 0.06 + 0.12 * p.temp;
      const jx = Math.cos(simTime * 5 + p.seed) * jitter;
      const jy = Math.sin(simTime * 5.7 + p.seed * 1.3) * jitter;

      if (heaterPos === 'bottom' && heatFrac > 0.02) {
        // Two symmetric convection cells: rise in centre, spread at top, sink along sides, return at bottom
        const strength = heatFrac * 0.42;
        const dx = p.x - 0.5;
        const dy = p.y - 0.5;
        let flowX = 0;
        let flowY = 0;
        if (Math.abs(dx) < 0.22) {
          flowY = -strength * (0.45 + 0.85 * p.temp);
          flowX = dx * strength * (p.y < 0.32 ? 2.6 : -0.5);
        } else {
          flowY = strength * (0.35 + 0.65 * (1 - p.temp));
          flowX = p.y > 0.72 ? -Math.sign(dx) * strength * 0.95 : (p.y < 0.28 ? Math.sign(dx) * strength * 0.65 : 0);
        }
        if (p.y < 0.22) flowX = (dx >= 0 ? 1 : -1) * strength * 1.05;
        if (p.y > 0.78 && Math.abs(dx) > 0.12) flowX = -Math.sign(dx) * strength * 1.05;
        p.vx += (flowX + jx - p.vx) * Math.min(1, dt * 3.5);
        p.vy += (flowY + jy - p.vy) * Math.min(1, dt * 3.5);
      } else {
        // Top heating: warm fluid stays buoyant near top; cool fluid stays calm below
        const buoyY = heaterPos === 'top' && p.temp > 0.25 ? -0.18 * (p.temp - 0.2) : 0;
        p.vx += (jx * 0.85 - p.vx) * Math.min(1, dt * 3.2);
        p.vy += (jy * 0.65 + buoyY - p.vy) * Math.min(1, dt * 3.2);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 0.05) { p.x = 0.05; p.vx = Math.abs(p.vx); }
      if (p.x > 0.95) { p.x = 0.95; p.vx = -Math.abs(p.vx); }
      if (p.y < 0.07) { p.y = 0.07; p.vy = Math.abs(p.vy); }
      if (p.y > 0.93) { p.y = 0.93; p.vy = -Math.abs(p.vy); }
    }
  }

  // --- RADIATION STATE ---
  let radWaves = [];
  let radSpawnTimer = 0;
  let absorberTemp = 0.08;
  let radPhases = [];

  function initRadiation() {
    const rand = mulberry32(7303);
    radWaves = [
      { x: 55, y: 108, dir: 1, intensity: 0.85, reflected: false },
      { x: 135, y: 152, dir: 1, intensity: 0.85, reflected: false },
      { x: 215, y: 196, dir: 1, intensity: 0.85, reflected: false },
      { x: 285, y: 240, dir: 1, intensity: 0.85, reflected: false }
    ];
    radSpawnTimer = 0;
    absorberTemp = 0.16;
    radPhases = Array.from({ length: 24 }, () => rand() * Math.PI * 2);
  }

  function stepRadiation(dt, heatFrac, emitterFinish, absorberFinish) {
    const emitFactor = emitterFinish === 'black' ? 1.0 : 0.24;
    const absorbFactor = absorberFinish === 'black' ? 0.92 : 0.16;
    const rate = heatFrac * emitFactor * 3.4;

    radSpawnTimer += dt * rate;
    while (radSpawnTimer >= 1) {
      radSpawnTimer -= 1;
      const lane = (radWaves.length % 5);
      radWaves.push({
        x: 0,
        y: 88 + lane * 44 + ((simTime * 19) % 10 - 5),
        dir: 1,
        intensity: 0.35 + 0.65 * heatFrac * emitFactor,
        reflected: false
      });
    }

    let absorbedPulse = 0;
    const nextWaves = [];
    for (const w of radWaves) {
      w.x += w.dir * 220 * dt;
      if (w.dir === 1 && w.x >= 320) {
        if (absorberFinish === 'silver') {
          // Shiny silver reflects most waves back
          w.dir = -1;
          w.x = 320;
          w.reflected = true;
          w.intensity *= 0.82;
          absorbedPulse += 0.03 * w.intensity;
          nextWaves.push(w);
        } else {
          // Matt black absorbs wave energy
          absorbedPulse += 0.14 * w.intensity * absorbFactor;
        }
      } else if (w.dir === -1 && w.x <= 0) {
        // Reflected wave leaves vacuum gap
      } else {
        nextWaves.push(w);
      }
    }
    radWaves = nextWaves;

    const targetAbsorb = Math.min(0.95, 0.06 + heatFrac * emitFactor * absorbFactor * 0.88);
    absorberTemp += (targetAbsorb - absorberTemp) * Math.min(1, dt * 0.55) + absorbedPulse * 0.12;
    absorberTemp = Math.max(0.05, Math.min(0.96, absorberTemp));
  }

  // --- SVG RENDERING ---
  function renderConduction(heatFrac) {
    const matMode = $('material-mode').value;
    const svgParts = [];
    const leftX = 112;
    const rightX = 632;
    const barW = rightX - leftX;

    function drawBar(yTop, barH, colsData, isMetal, titleText) {
      const rightTemp = colsData[COLS - 1].temp;
      svgParts.push(
        `<text x="${leftX}" y="${yTop - 8}" font-size="13" font-weight="700" fill="#173b40">${titleText}</text>`,
        `<text x="${rightX}" y="${yTop - 8}" text-anchor="end" font-size="12" font-weight="600" fill="${heatColour(rightTemp)}">Far end: ${warmthWord(rightTemp)}</text>`,
        `<rect x="${leftX}" y="${yTop}" width="${barW}" height="${barH}" rx="10" fill="${isMetal ? '#eef4f7' : '#f7f4ee'}" stroke="${isMetal ? '#5c7c8a' : '#8c7a62'}" stroke-width="2"/>`
      );

      // Vibrating lattice atoms / ions
      const dx = barW / (COLS + 0.4);
      const dy = barH / (ROWS + 0.5);
      for (let c = 0; c < COLS; c++) {
        const temp = colsData[c].temp;
        const col = heatColour(temp);
        const amp = 0.8 + temp * 5.2;
        const freq = 5 + temp * 11;
        for (let r = 0; r < ROWS; r++) {
          const ph = colsData[c].phases[r];
          const cx = leftX + dx * (c + 0.7) + Math.sin(simTime * freq + ph) * amp;
          const cy = yTop + dy * (r + 0.75) + Math.cos(simTime * (freq * 1.13) + ph * 1.4) * amp;
          svgParts.push(
            `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isMetal ? 9.5 : 9}" fill="${col}" stroke="#1c3035" stroke-width="1.2"/>`
          );
          if (isMetal) {
            svgParts.push(
              `<text x="${cx.toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" style="fill:#fff">+</text>`
            );
          }
        }
      }

      // Free delocalised electrons inside metal conductor
      if (isMetal) {
        for (const e of freeElectrons) {
          const ex = leftX + 10 + e.x * (barW - 20);
          const ey = yTop + 10 + e.y * (barH - 20);
          const trailX = ex - e.vx * 18;
          const trailY = ey - e.vy * 14;
          svgParts.push(
            `<line x1="${trailX.toFixed(1)}" y1="${trailY.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#0ea5e9" stroke-width="2" stroke-opacity="0.55" stroke-linecap="round"/>`,
            `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.6" fill="#0284c7" stroke="#e0f2fe" stroke-width="1.3"/>`
          );
        }
      }
    }

    // Heat source block on the left
    const heaterCol = heatFrac > 0.02 ? heatColour(0.35 + heatFrac * 0.65) : '#8fa6ab';
    const heaterTop = matMode === 'compare' ? 54 : 88;
    const heaterH = matMode === 'compare' ? 246 : 168;
    svgParts.push(
      `<rect x="28" y="${heaterTop}" width="72" height="${heaterH}" rx="10" fill="${heaterCol}" stroke="#4a2518" stroke-width="2"/>`,
      `<text x="64" y="${heaterTop + heaterH / 2 - 6}" text-anchor="middle" font-size="12" font-weight="700" style="fill:#fff">Heat</text>`,
      `<text x="64" y="${heaterTop + heaterH / 2 + 12}" text-anchor="middle" font-size="12" font-weight="700" style="fill:#fff">source</text>`
    );

    if (matMode === 'compare') {
      drawBar(54, 106, condMetal, true, 'Metal conductor (vibrating ions + fast free electrons)');
      drawBar(194, 106, condInsul, false, 'Non-metal insulator (vibrating atoms only, no free electrons)');
    } else if (matMode === 'conductor') {
      drawBar(88, 168, condMetal, true, 'Metal conductor (vibrating positive ions + fast free electrons)');
    } else {
      drawBar(88, 168, condInsul, false, 'Non-metal insulator (bound vibrating atoms, no free electrons)');
    }

    svgParts.push(
      `<text x="350" y="340" text-anchor="middle" font-size="12" fill="#35555b">Same mobile free electrons carry thermal energy rapidly and allow metals to conduct electricity</text>`
    );

    $('transfer-scene').innerHTML = svgParts.join('');
    $('transfer-legend').innerHTML =
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cool atom / ion</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#c62828"></span>Hot vibrating atom / ion</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#0284c7;border:1.5px solid #0369a1"></span>Free electron (conductors only)</span>';

    const status = $('transfer-status');
    if (heatFrac <= 0.01) {
      status.textContent = 'Heat source is off. Increase the heat level to watch thermal energy travel along the solid.';
    } else if (matMode === 'compare') {
      status.textContent = `Conductor far end: ${warmthWord(condMetal[COLS - 1].temp)}. Insulator far end: ${warmthWord(condInsul[COLS - 1].temp)}. Free electrons speed up heat transfer in the metal.`;
    } else if (matMode === 'conductor') {
      status.textContent = `Metal conductor far end: ${warmthWord(condMetal[COLS - 1].temp)}. Free electrons carry energy rapidly between vibrating ions.`;
    } else {
      status.textContent = `Non-metal insulator far end: ${warmthWord(condInsul[COLS - 1].temp)}. Energy passes slowly from neighbour to neighbour by vibration alone.`;
    }
  }

  function renderConvection(heatFrac) {
    const heaterPos = $('heater-pos').value;
    const tankX = 110, tankY = 48, tankW = 480, tankH = 250;
    const svgParts = [
      `<text x="350" y="28" text-anchor="middle" font-size="13.5" font-weight="700" fill="#173b40">Fluid particles in a container (${heaterPos === 'bottom' ? 'heated from below' : 'heated from above'})</text>`,
      `<rect x="${tankX}" y="${tankY}" width="${tankW}" height="${tankH}" rx="12" fill="#eef6f9" stroke="#3c646d" stroke-width="2.5"/>`
    ];

    // Subtle convection circulation guide arrows when bottom heating is active
    if (heaterPos === 'bottom' && heatFrac > 0.05) {
      svgParts.push(
        `<path d="M 332 260 C 332 180 332 100 265 92 C 190 86 162 130 162 185 C 162 240 205 266 280 266" fill="none" stroke="#c97d2e" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.55"/>`,
        `<path d="M 368 260 C 368 180 368 100 435 92 C 510 86 538 130 538 185 C 538 240 495 266 420 266" fill="none" stroke="#c97d2e" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.55"/>`,
        `<text x="350" y="176" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9c4221" fill-opacity="0.85">Warm fluid rises</text>`,
        `<text x="165" y="180" text-anchor="middle" font-size="11" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cool sinks</text>`,
        `<text x="535" y="180" text-anchor="middle" font-size="11" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cool sinks</text>`
      );
    } else if (heaterPos === 'top' && heatFrac > 0.05) {
      svgParts.push(
        `<text x="350" y="128" text-anchor="middle" font-size="12" font-weight="700" fill="#9c4221" fill-opacity="0.85">Warm, less dense layer stays at the top</text>`,
        `<text x="350" y="232" text-anchor="middle" font-size="12" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cooler, denser fluid stays below (no convection current)</text>`
      );
    }

    // Fluid particles
    for (const p of fluidParticles) {
      const px = tankX + p.x * tankW;
      const py = tankY + p.y * tankH;
      const r = 6.2 + p.temp * 2.2;
      svgParts.push(
        `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}" fill="${heatColour(p.temp)}" fill-opacity="0.88" stroke="#1b343b" stroke-width="1"/>`
      );
    }

    // Heater bar at bottom or top
    const heaterCol = heatFrac > 0.02 ? heatColour(0.35 + heatFrac * 0.65) : '#8fa6ab';
    const hy = heaterPos === 'bottom' ? tankY + tankH + 6 : tankY - 14;
    svgParts.push(
      `<rect x="255" y="${hy}" width="190" height="20" rx="6" fill="${heaterCol}" stroke="#4a2518" stroke-width="1.8"/>`,
      `<text x="350" y="${hy + 14}" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:#fff">Heat source (${heaterPos})</text>`,
      `<text x="350" y="346" text-anchor="middle" font-size="12" fill="#35555b">Faster warm particles spread apart (lower density) and rise; cooler denser fluid sinks</text>`
    );

    $('transfer-scene').innerHTML = svgParts.join('');
    $('transfer-legend').innerHTML =
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cooler, denser fluid particles</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#c62828"></span>Warmer, faster, less dense fluid particles</span>';

    const status = $('transfer-status');
    if (heatFrac <= 0.01) {
      status.textContent = 'Heat source is off. Fluid particles move randomly with no convection current.';
    } else if (heaterPos === 'bottom') {
      status.textContent = 'Bottom heating active: warm, less dense fluid rises in the centre while cooler, denser fluid sinks at the sides.';
    } else {
      status.textContent = 'Top heating active: warm fluid stays at the top because it is already less dense, so no convection current circulates.';
    }
  }

  function renderRadiation(heatFrac) {
    const emitFin = $('emitter-finish').value;
    const absFin = $('absorber-finish').value;
    const emitX = 56, emitW = 112;
    const absX = 532, absW = 112;
    const slabY = 58, slabH = 236;

    const emitFill = emitFin === 'black' ? '#24292e' : '#dbe3e8';
    const absFill = absFin === 'black' ? '#24292e' : '#dbe3e8';
    const emitStroke = emitFin === 'black' ? '#0f1316' : '#7b8b96';
    const absStroke = absFin === 'black' ? '#0f1316' : '#7b8b96';

    const svgParts = [
      `<text x="350" y="28" text-anchor="middle" font-size="13.5" font-weight="700" fill="#173b40">Infrared electromagnetic waves travelling across empty space</text>`,
      `<rect x="${emitX + emitW}" y="${slabY}" width="${absX - (emitX + emitW)}" height="${slabH}" fill="#f6f9fb" stroke="#d5e1df" stroke-dasharray="5 4"/>`,
      `<text x="350" y="${slabY + 22}" text-anchor="middle" font-size="12" font-weight="600" fill="#456269">Vacuum (empty space, no particles needed)</text>`,
      `<rect x="${emitX}" y="${slabY}" width="${emitW}" height="${slabH}" rx="10" fill="${emitFill}" stroke="${emitStroke}" stroke-width="2.2"/>`,
      `<rect x="${absX}" y="${slabY}" width="${absW}" height="${slabH}" rx="10" fill="${absFill}" stroke="${absStroke}" stroke-width="2.2"/>`,
      `<text x="${emitX + emitW / 2}" y="${slabY - 8}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#173b40">Emitter (${emitFin === 'black' ? 'matt black' : 'shiny silver'})</text>`,
      `<text x="${absX + absW / 2}" y="${slabY - 8}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#173b40">Absorber (${absFin === 'black' ? 'matt black' : 'shiny silver'})</text>`,
      `<text x="${absX + absW / 2}" y="${slabY + slabH + 18}" text-anchor="middle" font-size="12" font-weight="600" fill="${heatColour(absorberTemp)}">Absorber: ${warmthWord(absorberTemp)}</text>`
    ];

    // Vibrating emitter atoms
    const emitAmp = 0.8 + heatFrac * 4.8;
    const absAmp = 0.7 + absorberTemp * 4.6;
    for (let i = 0; i < 12; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ph = radPhases[i];
      const ex = emitX + 34 + col * 44 + Math.sin(simTime * (6 + heatFrac * 10) + ph) * emitAmp;
      const ey = slabY + 26 + row * 37 + Math.cos(simTime * (7 + heatFrac * 10) + ph) * emitAmp;
      svgParts.push(`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="8" fill="${heatColour(0.08 + heatFrac * 0.9)}" stroke="#fff" stroke-width="1.1"/>`);

      const ph2 = radPhases[i + 12];
      const ax = absX + 34 + col * 44 + Math.sin(simTime * (5 + absorberTemp * 10) + ph2) * absAmp;
      const ay = slabY + 26 + row * 37 + Math.cos(simTime * (6 + absorberTemp * 10) + ph2) * absAmp;
      svgParts.push(`<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="8" fill="${heatColour(absorberTemp)}" stroke="#fff" stroke-width="1.1"/>`);
    }

    // Infrared wave packets across the vacuum
    for (const w of radWaves) {
      const startX = emitX + emitW + w.x;
      const len = 46;
      const amp = 4 + 5 * w.intensity;
      let d = '';
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        const wx = startX - w.dir * (len * (1 - t));
        if (wx < emitX + emitW || wx > absX) continue;
        const wy = w.y + Math.sin(t * Math.PI * 4) * amp;
        d += (d ? 'L' : 'M') + wx.toFixed(1) + ',' + wy.toFixed(1);
      }
      if (d) {
        const stroke = w.reflected ? '#64748b' : '#dc2626';
        svgParts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${(1.8 + w.intensity * 1.4).toFixed(1)}" stroke-linecap="round" stroke-opacity="${(0.45 + w.intensity * 0.5).toFixed(2)}"/>`);
        const tipX = Math.max(emitX + emitW + 4, Math.min(absX - 4, startX));
        const arr = w.dir === 1
          ? `M${(tipX - 6).toFixed(1)},${(w.y - 4).toFixed(1)} L${tipX.toFixed(1)},${w.y.toFixed(1)} L${(tipX - 6).toFixed(1)},${(w.y + 4).toFixed(1)}`
          : `M${(tipX + 6).toFixed(1)},${(w.y - 4).toFixed(1)} L${tipX.toFixed(1)},${w.y.toFixed(1)} L${(tipX + 6).toFixed(1)},${(w.y + 4).toFixed(1)}`;
        svgParts.push(`<path d="${arr}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }

    svgParts.push(
      `<text x="350" y="346" text-anchor="middle" font-size="12" fill="#35555b">Matt black surfaces emit and absorb infrared waves strongly; shiny silver reflects most waves</text>`
    );

    $('transfer-scene').innerHTML = svgParts.join('');
    $('transfer-legend').innerHTML =
      '<span class="tt-swatch"><span class="tt-dot" style="background:#dc2626"></span>Emitted infrared wave</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#64748b"></span>Reflected infrared wave</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cooler surface atoms</span>';

    const status = $('transfer-status');
    if (heatFrac <= 0.01) {
      status.textContent = 'Emitter is cool. Increase the heat level to emit infrared waves across the vacuum.';
    } else if (absFin === 'silver') {
      status.textContent = `Emitter (${emitFin}) sends infrared waves across the vacuum; shiny silver reflects most waves, keeping the absorber ${warmthWord(absorberTemp).toLowerCase()}.`;
    } else {
      status.textContent = `Emitter (${emitFin}) sends infrared waves across the vacuum; matt black absorbs them, making the absorber ${warmthWord(absorberTemp).toLowerCase()}.`;
    }
  }

  const challenges = {
    conduction: 'Compare the far end of the metal conductor and the non-metal insulator: free electrons carry kinetic energy across the metal much faster than lattice vibrations alone.',
    convection: 'Switch between heating from the bottom and heating from the top to see why convection currents only circulate when warm, less dense fluid starts underneath cooler fluid.',
    radiation: 'Switch the emitter and absorber between matt black and shiny silver to compare how strongly each surface emits, absorbs or reflects infrared waves across empty space.'
  };

  function updateExplanation() {
    const tpl = $('explain-' + mode);
    const body = $('science-body');
    if (tpl && body) body.replaceChildren(tpl.content.cloneNode(true));
  }

  function render() {
    const heatVal = Number($('heat-level').value);
    const heatFrac = heatVal / 100;
    text('heat-level-label', heatLabel(heatVal));
    text('transfer-challenge', challenges[mode]);

    $('ctrl-conduction').hidden = mode !== 'conduction';
    $('ctrl-convection').hidden = mode !== 'convection';
    $('ctrl-radiation').hidden = mode !== 'radiation';

    if (mode === 'conduction') renderConduction(heatFrac);
    else if (mode === 'convection') renderConvection(heatFrac);
    else renderRadiation(heatFrac);
  }

  function advance(dt) {
    const heatFrac = Number($('heat-level').value) / 100;
    simTime += dt;
    if (mode === 'conduction') stepConduction(dt, heatFrac);
    else if (mode === 'convection') stepConvection(dt, heatFrac, $('heater-pos').value);
    else stepRadiation(dt, heatFrac, $('emitter-finish').value, $('absorber-finish').value);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    text('play', 'Play');
    $('play').setAttribute('aria-pressed', 'false');
  }

  function animate(now) {
    const rawDt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    const speed = Number($('playback').value) || 1;
    advance(rawDt * speed);
    render();
    frame = requestAnimationFrame(animate);
  }

  function play() {
    if (frame) return;
    text('play', 'Pause');
    $('play').setAttribute('aria-pressed', 'true');
    lastTime = 0;
    frame = requestAnimationFrame(animate);
  }

  function resetCurrent() {
    simTime = 0;
    if (mode === 'conduction') initConduction();
    else if (mode === 'convection') initConvection();
    else initRadiation();
    // Advance slightly so initial frame shows clear active state
    for (let i = 0; i < 6; i++) advance(0.05);
    render();
  }

  tabs(nextMode => {
    mode = nextMode;
    updateExplanation();
    resetCurrent();
  });

  $('play').onclick = () => (frame ? pause() : play());
  $('step').onclick = () => {
    pause();
    for (let i = 0; i < 6; i++) advance(0.04);
    render();
  };
  $('reset-sim').onclick = () => {
    resetCurrent();
  };

  for (const id of ['heat-level', 'material-mode', 'heater-pos', 'emitter-finish', 'absorber-finish']) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', () => {
      if (id === 'heater-pos' || id === 'emitter-finish' || id === 'absorber-finish') {
        resetCurrent();
      } else {
        render();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  initConduction();
  initConvection();
  initRadiation();
  updateExplanation();
  for (let i = 0; i < 6; i++) advance(0.05);
  render();
  if (!reducedMotion) play();
});
