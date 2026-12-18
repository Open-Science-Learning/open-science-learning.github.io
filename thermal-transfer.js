window.addEventListener('DOMContentLoaded', () => {
  const { $, text, tabs } = window.OSC7UI;
  const model = window.OSCStage7CModels;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const T_AMBIENT = 300;
  const T_MAX = 700;
  const T_SPAN = T_MAX - T_AMBIENT;

  let mode = 'conduction';
  let frame = 0;
  let lastTime = 0;
  let simTime = 0;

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

  function tempToFrac(tempK) {
    return Math.max(0, Math.min(1, (tempK - T_AMBIENT) / T_SPAN));
  }

  function heatColour(tempK) {
    const t = tempToFrac(tempK);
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

  function sourceTempK() {
    return Number($('heat-temp').value);
  }

  // --- CONDUCTION STATE (genuine Kelvin temperatures driven by Fourier's law in stage7c-models.js) ---
  const COLS = 11;
  const ROWS = 3;
  const BAR_AREA = 0.01;       // m^2
  const SLICE_LEN = 0.02;      // m per discrete slice
  const K_METAL = 380;         // W/(m*K) copper-like conductor
  const K_INSUL = 18;          // W/(m*K) scaled classroom contrast (slower lattice-only conduction)
  const SLICE_CAP = 320;       // J/K effective slice heat capacity for visible timescale
  let condMetal = [];
  let condInsul = [];
  let freeElectrons = [];

  function initConduction() {
    const rand = mulberry32(7301);
    condMetal = Array.from({ length: COLS }, () => ({
      tempK: T_AMBIENT,
      phases: Array.from({ length: ROWS }, () => rand() * Math.PI * 2)
    }));
    condInsul = Array.from({ length: COLS }, () => ({
      tempK: T_AMBIENT,
      phases: Array.from({ length: ROWS }, () => rand() * Math.PI * 2)
    }));
    freeElectrons = Array.from({ length: 24 }, () => ({
      x: 0.06 + rand() * 0.88,
      y: 0.12 + rand() * 0.76,
      vx: (rand() < 0.5 ? -1 : 1) * (0.11 + rand() * 0.1),
      vy: (rand() - 0.5) * 0.14,
      tempK: T_AMBIENT
    }));
  }

  function clampK(t) {
    return Math.max(T_AMBIENT, Math.min(T_MAX, t));
  }

  function stepBarConduction(bar, kVal, targetK, dt, lossCoeff) {
    const next = bar.map(c => c.tempK);
    // Contact boundary at x = 0 driven by Fourier conduction from heat source
    const qSource = model.conduction(kVal, BAR_AREA, SLICE_LEN, targetK, bar[0].tempK).heatRate;
    next[0] = clampK(bar[0].tempK + (qSource / SLICE_CAP) * dt);

    for (let i = 1; i < COLS; i++) {
      const qLeft = model.conduction(kVal, BAR_AREA, SLICE_LEN, bar[i - 1].tempK, bar[i].tempK).heatRate;
      const qRight = i < COLS - 1
        ? model.conduction(kVal, BAR_AREA, SLICE_LEN, bar[i].tempK, bar[i + 1].tempK).heatRate
        : 0;
      const qLoss = lossCoeff * (bar[i].tempK - T_AMBIENT);
      next[i] = clampK(bar[i].tempK + ((qLeft - qRight - qLoss) / SLICE_CAP) * dt);
    }
    for (let i = 0; i < COLS; i++) bar[i].tempK = next[i];
  }

  function stepConduction(dt, targetK) {
    const cdt = dt * 0.65;
    stepBarConduction(condInsul, K_INSUL, targetK, cdt, 1.5);
    stepBarConduction(condMetal, K_METAL, targetK, cdt, 1.2);

    // Move free electrons gently so students can track individual collisions
    const heatFrac = tempToFrac(targetK);
    const speedBoost = 0.55 + 0.65 * heatFrac;
    for (const e of freeElectrons) {
      e.x += e.vx * speedBoost * cdt;
      e.y += e.vy * speedBoost * cdt;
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
      const ionK = condMetal[colIdx].tempK;
      const deltaK = (ionK - e.tempK) * Math.min(0.45, cdt * 2.5);
      e.tempK = clampK(e.tempK + deltaK);
      if (colIdx > 0) {
        condMetal[colIdx].tempK = clampK(condMetal[colIdx].tempK - deltaK * 0.12);
      }
    }
  }

  // --- CONVECTION STATE (simplified buoyancy particle model driven by stage7c-models.js convection) ---
  const PARTICLE_RADIUS = 6.5;
  let fluidParticles = [];
  let lastConvectionState = { circulation: 'none', heatRateAtTime: 0, fluidTempAtTime: T_AMBIENT };

  function initConvection() {
    const rand = mulberry32(7302);
    fluidParticles = [];
    const cols = 12, rows = 6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        fluidParticles.push({
          x: 0.08 + (c + 0.3 + rand() * 0.4) * (0.84 / cols),
          y: 0.1 + (r + 0.3 + rand() * 0.4) * (0.8 / rows),
          vx: (rand() - 0.5) * 0.06,
          vy: (rand() - 0.5) * 0.06,
          tempK: T_AMBIENT,
          seed: rand() * Math.PI * 2
        });
      }
    }
    lastConvectionState = { circulation: 'none', heatRateAtTime: 0, fluidTempAtTime: T_AMBIENT };
  }

  function meanFluidTempK() {
    if (!fluidParticles.length) return T_AMBIENT;
    let sum = 0;
    for (const p of fluidParticles) sum += p.tempK;
    return sum / fluidParticles.length;
  }

  function stepConvection(dt, targetK, heaterPos) {
    const meanK = meanFluidTempK();
    const conv = model.convection(45, 0.08, targetK, clampK(meanK), 800, dt, heaterPos);
    lastConvectionState = conv;
    const isCirculating = conv.circulation === 'circulating';
    const deltaSource = targetK - T_AMBIENT;
    const strength = Math.max(0, Math.min(1, deltaSource / T_SPAN)) * 0.42;

    for (const p of fluidParticles) {
      if (heaterPos === 'bottom') {
        if (p.y > 0.78 && Math.abs(p.x - 0.5) < 0.28) {
          p.tempK += (targetK - p.tempK) * Math.min(1, dt * 2.4);
        }
        if (p.y < 0.18) {
          p.tempK += (T_AMBIENT - p.tempK) * Math.min(1, dt * 1.2);
        }
      } else {
        if (p.y < 0.22 && Math.abs(p.x - 0.5) < 0.34) {
          p.tempK += (targetK - p.tempK) * Math.min(1, dt * 2.2);
        }
        if (p.y > 0.8) {
          p.tempK += (T_AMBIENT - p.tempK) * Math.min(1, dt * 0.7);
        }
      }

      p.tempK += (T_AMBIENT - p.tempK) * dt * 0.12;
      p.tempK = clampK(p.tempK);

      const pFrac = tempToFrac(p.tempK);
      const jitter = 0.05 + 0.11 * pFrac;
      const jx = Math.cos(simTime * 5 + p.seed) * jitter;
      const jy = Math.sin(simTime * 5.7 + p.seed * 1.3) * jitter;
      const buoyDelta = (p.tempK - meanK) / T_SPAN;

      if (isCirculating && Math.abs(deltaSource) > 0.5) {
        const dx = p.x - 0.5;
        let flowX = 0;
        let flowY = -buoyDelta * 0.55;
        if (Math.abs(dx) < 0.22) {
          flowY -= strength * (0.35 + 0.65 * pFrac);
          flowX = dx * strength * (p.y < 0.32 ? 2.5 : -0.45);
        } else {
          flowY += strength * (0.28 + 0.52 * (1 - pFrac));
          flowX = p.y > 0.72 ? -Math.sign(dx) * strength * 0.9 : (p.y < 0.28 ? Math.sign(dx) * strength * 0.6 : 0);
        }
        if (p.y < 0.22) flowX = (dx >= 0 ? 1 : -1) * strength * 1.0;
        if (p.y > 0.78 && Math.abs(dx) > 0.12) flowX = -Math.sign(dx) * strength * 1.0;
        p.vx += (flowX + jx - p.vx) * Math.min(1, dt * 3.5);
        p.vy += (flowY + jy - p.vy) * Math.min(1, dt * 3.5);
      } else {
        const buoyY = -buoyDelta * 0.32;
        p.vx += (jx * 0.8 - p.vx) * Math.min(1, dt * 3.2);
        p.vy += (jy * 0.6 + buoyY - p.vy) * Math.min(1, dt * 3.2);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 0.05) { p.x = 0.05; p.vx = Math.abs(p.vx); }
      if (p.x > 0.95) { p.x = 0.95; p.vx = -Math.abs(p.vx); }
      if (p.y < 0.07) { p.y = 0.07; p.vy = Math.abs(p.vy); }
      if (p.y > 0.93) { p.y = 0.93; p.vy = -Math.abs(p.vy); }
    }
  }

  // --- RADIATION STATE (Stefan-Boltzmann T^4 model in stage7c-models.js) ---
  const RAD_AREA = 0.05;        // m^2
  const ABS_HEAT_CAP = 120;     // J/K effective absorber plate heat capacity
  const VIEW_FACTOR = 0.55;     // geometric view factor across vacuum gap
  let radWaves = [];
  let radSpawnTimer = 0;
  let absorberTempK = T_AMBIENT;
  let radPhases = [];
  let lastRadNetW = 0;

  function emissivityOf(finish) {
    return finish === 'black' ? 0.95 : 0.12;
  }

  function initRadiation() {
    const rand = mulberry32(7303);
    radWaves = [];
    radSpawnTimer = 0;
    absorberTempK = T_AMBIENT;
    lastRadNetW = 0;
    radPhases = Array.from({ length: 24 }, () => rand() * Math.PI * 2);
  }

  function stepRadiation(dt, targetK, emitterFinish, absorberFinish) {
    const emitEps = emissivityOf(emitterFinish);
    const absEps = emissivityOf(absorberFinish);

    const emitRad = model.radiation(emitEps, RAD_AREA, targetK, T_AMBIENT);
    const absLoss = model.radiation(absEps, RAD_AREA, absorberTempK, T_AMBIENT);
    lastRadNetW = emitRad.netHeatRate;

    // Reference max net emission (black surface at 700 K) for visual wave cadence
    const maxRefW = model.radiation(0.95, RAD_AREA, T_MAX, T_AMBIENT).netHeatRate;
    const normFlux = maxRefW > 0 ? Math.max(0, emitRad.netHeatRate / maxRefW) : 0;

    if (emitRad.netHeatRate > 0) {
      const rate = 0.4 + normFlux * 3.4;
      radSpawnTimer += dt * rate;
      while (radSpawnTimer >= 1) {
        radSpawnTimer -= 1;
        const lane = radWaves.length % 5;
        radWaves.push({
          x: 0,
          y: 88 + lane * 44 + ((simTime * 19) % 10 - 5),
          dir: 1,
          intensity: 0.3 + 0.7 * normFlux,
          reflected: false
        });
      }
    } else {
      radSpawnTimer = 0;
    }

    const nextWaves = [];
    for (const w of radWaves) {
      w.x += w.dir * 220 * dt;
      if (w.dir === 1 && w.x >= 320) {
        if (absorberFinish === 'silver') {
          w.dir = -1;
          w.x = 320;
          w.reflected = true;
          w.intensity *= 0.82;
          nextWaves.push(w);
        }
      } else if (w.dir === -1 && w.x <= 0) {
        // Reflected wave leaves vacuum gap
      } else {
        nextWaves.push(w);
      }
    }
    radWaves = nextWaves;

    // Genuine energy balance on absorber: absorbed fraction of emitter net flux minus radiative cooling to surroundings
    const absorbedW = emitRad.netHeatRate * VIEW_FACTOR * absEps;
    const netAbsorberW = absorbedW - absLoss.netHeatRate;
    absorberTempK = clampK(absorberTempK + (netAbsorberW / ABS_HEAT_CAP) * dt * 8);
  }

  // --- SVG RENDERING ---
  function renderConduction(tempK) {
    const matMode = $('material-mode').value;
    const heatFrac = tempToFrac(tempK);
    const svgParts = [];
    const leftX = 112;
    const rightX = 632;
    const barW = rightX - leftX;

    function drawBar(yTop, barH, colsData, isMetal, titleText) {
      const rightTempK = colsData[COLS - 1].tempK;
      const rightK = Math.round(rightTempK);
      svgParts.push(
        `<text x="${leftX}" y="${yTop - 8}" font-size="13" font-weight="700" fill="#173b40">${titleText}</text>`,
        `<text x="${rightX}" y="${yTop - 8}" text-anchor="end" font-size="12" font-weight="600" fill="${heatColour(rightTempK)}">Far end: ${rightK} K</text>`,
        `<rect x="${leftX}" y="${yTop}" width="${barW}" height="${barH}" rx="10" fill="${isMetal ? '#eef4f7' : '#f7f4ee'}" stroke="${isMetal ? '#5c7c8a' : '#8c7a62'}" stroke-width="2"/>`
      );

      const dx = barW / (COLS + 0.4);
      const dy = barH / (ROWS + 0.5);
      for (let c = 0; c < COLS; c++) {
        const tk = colsData[c].tempK;
        const tf = tempToFrac(tk);
        const col = heatColour(tk);
        const amp = 0.7 + tf * 4.6;
        const freq = 2.0 + tf * 4.2;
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

      if (isMetal) {
        for (const e of freeElectrons) {
          const ex = leftX + 10 + e.x * (barW - 20);
          const ey = yTop + 10 + e.y * (barH - 20);
          const trailX = ex - e.vx * 24;
          const trailY = ey - e.vy * 18;
          svgParts.push(
            `<line x1="${trailX.toFixed(1)}" y1="${trailY.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#0ea5e9" stroke-width="2" stroke-opacity="0.55" stroke-linecap="round"/>`,
            `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.6" fill="#0284c7" stroke="#e0f2fe" stroke-width="1.3"/>`
          );
        }
      }
    }

    const heaterCol = heatFrac > 0.01 ? heatColour(T_AMBIENT + (0.35 + heatFrac * 0.65) * T_SPAN) : '#8fa6ab';
    const heaterTop = matMode === 'compare' ? 54 : 88;
    const heaterH = matMode === 'compare' ? 246 : 168;
    svgParts.push(
      `<rect x="24" y="${heaterTop}" width="78" height="${heaterH}" rx="10" fill="${heaterCol}" stroke="#4a2518" stroke-width="2"/>`,
      `<text x="63" y="${heaterTop + heaterH / 2 - 14}" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:#fff">Heat</text>`,
      `<text x="63" y="${heaterTop + heaterH / 2 + 2}" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:#fff">source</text>`,
      `<text x="63" y="${heaterTop + heaterH / 2 + 20}" text-anchor="middle" font-size="12.5" font-weight="700" style="fill:#fff">${tempK} K</text>`
    );

    if (matMode === 'compare') {
      drawBar(54, 106, condMetal, true, 'Metal conductor (vibrating ions + fast free electrons)');
      drawBar(194, 106, condInsul, false, 'Non-metal insulator (bound vibrating atoms only)');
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
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cooler atom / ion (300 K)</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#c62828"></span>Hotter vibrating atom / ion (up to 700 K)</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#0284c7;border:1.5px solid #0369a1"></span>Free electron (conductors only)</span>';

    const status = $('transfer-status');
    const metalK = Math.round(condMetal[COLS - 1].tempK);
    const insulK = Math.round(condInsul[COLS - 1].tempK);
    if (tempK <= T_AMBIENT) {
      status.textContent = `Heat source is at ${tempK} K (thermal equilibrium with surroundings). Raise the temperature to drive conduction along the solid.`;
    } else if (matMode === 'compare') {
      status.textContent = `Heat source at ${tempK} K. Conductor far end: ${metalK} K. Insulator far end: ${insulK} K. Free electrons speed up heat transfer in the metal.`;
    } else if (matMode === 'conductor') {
      status.textContent = `Heat source at ${tempK} K. Metal conductor far end: ${metalK} K. Free electrons carry energy rapidly between vibrating ions.`;
    } else {
      status.textContent = `Heat source at ${tempK} K. Non-metal insulator far end: ${insulK} K. Energy passes slowly from neighbour to neighbour by vibration alone.`;
    }
  }

  function renderConvection(tempK) {
    const heaterPos = $('heater-pos').value;
    const heatFrac = tempToFrac(tempK);
    const tankX = 110, tankY = 48, tankW = 480, tankH = 250;
    const svgParts = [
      `<text x="350" y="28" text-anchor="middle" font-size="13.5" font-weight="700" fill="#173b40">Simplified buoyancy model (${heaterPos === 'bottom' ? 'heated from below' : 'heated from above'})</text>`,
      `<rect x="${tankX}" y="${tankY}" width="${tankW}" height="${tankH}" rx="12" fill="#eef6f9" stroke="#3c646d" stroke-width="2.5"/>`
    ];

    if (heaterPos === 'bottom' && tempK > T_AMBIENT) {
      svgParts.push(
        `<path d="M 332 260 C 332 180 332 100 265 92 C 190 86 162 130 162 185 C 162 240 205 266 280 266" fill="none" stroke="#c97d2e" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.55"/>`,
        `<path d="M 368 260 C 368 180 368 100 435 92 C 510 86 538 130 538 185 C 538 240 495 266 420 266" fill="none" stroke="#c97d2e" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.55"/>`,
        `<text x="350" y="176" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9c4221" fill-opacity="0.85">Warm fluid rises</text>`,
        `<text x="165" y="180" text-anchor="middle" font-size="11" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cool sinks</text>`,
        `<text x="535" y="180" text-anchor="middle" font-size="11" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cool sinks</text>`
      );
    } else if (heaterPos === 'top' && tempK > T_AMBIENT) {
      svgParts.push(
        `<text x="350" y="128" text-anchor="middle" font-size="12" font-weight="700" fill="#9c4221" fill-opacity="0.85">Warm, less dense layer stays at the top</text>`,
        `<text x="350" y="232" text-anchor="middle" font-size="12" font-weight="600" fill="#2b5b84" fill-opacity="0.85">Cooler, denser fluid stays below (no convection current)</text>`
      );
    }

    for (const p of fluidParticles) {
      const px = tankX + p.x * tankW;
      const py = tankY + p.y * tankH;
      svgParts.push(
        `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${PARTICLE_RADIUS.toFixed(1)}" fill="${heatColour(p.tempK)}" fill-opacity="0.88" stroke="#1b343b" stroke-width="1"/>`
      );
    }

    const heaterCol = heatFrac > 0.01 ? heatColour(T_AMBIENT + (0.35 + heatFrac * 0.65) * T_SPAN) : '#8fa6ab';
    const hy = heaterPos === 'bottom' ? tankY + tankH + 6 : tankY - 14;
    svgParts.push(
      `<rect x="235" y="${hy}" width="230" height="22" rx="6" fill="${heaterCol}" stroke="#4a2518" stroke-width="1.8"/>`,
      `<text x="350" y="${hy + 15}" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:#fff">Heat source (${heaterPos}, ${tempK} K)</text>`,
      `<text x="350" y="346" text-anchor="middle" font-size="12" fill="#35555b">Constant-size particles: warm fluid spreads apart (lower density) and rises; cool sinks</text>`
    );

    $('transfer-scene').innerHTML = svgParts.join('');
    $('transfer-legend').innerHTML =
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cooler, denser fluid particles (300 K)</span>' +
      '<span class="tt-swatch"><span class="tt-dot" style="background:#c62828"></span>Warmer, faster, less dense fluid particles</span>';

    const status = $('transfer-status');
    const meanK = Math.round(meanFluidTempK());
    if (tempK <= T_AMBIENT) {
      status.textContent = `Heat source is at ${tempK} K (thermal equilibrium with the ${meanK} K fluid). Raise the temperature to drive a convection current.`;
    } else if (heaterPos === 'bottom') {
      status.textContent = `Bottom heating at ${tempK} K (mean fluid ${meanK} K): simplified buoyancy model shows warm, less dense fluid rising in the centre while cooler fluid sinks at the sides.`;
    } else {
      status.textContent = `Top heating at ${tempK} K (mean fluid ${meanK} K): warm fluid stays stratified at the top because it is already less dense, so no convection current circulates.`;
    }
  }

  function renderRadiation(tempK) {
    const emitFin = $('emitter-finish').value;
    const absFin = $('absorber-finish').value;
    const heatFrac = tempToFrac(tempK);
    const absFrac = tempToFrac(absorberTempK);
    const emitX = 56, emitW = 112;
    const absX = 532, absW = 112;
    const slabY = 58, slabH = 236;
    const absK = Math.round(absorberTempK);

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
      `<text x="${emitX + emitW / 2}" y="${slabY - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#173b40">Emitter (${emitFin === 'black' ? 'matt black' : 'shiny silver'})</text>`,
      `<text x="${emitX + emitW / 2}" y="${slabY + slabH + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="${heatColour(tempK)}">Emitter: ${tempK} K</text>`,
      `<text x="${absX + absW / 2}" y="${slabY - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#173b40">Absorber (${absFin === 'black' ? 'matt black' : 'shiny silver'})</text>`,
      `<text x="${absX + absW / 2}" y="${slabY + slabH + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="${heatColour(absorberTempK)}">Absorber: ${absK} K</text>`
    ];

    const emitAmp = 0.7 + heatFrac * 4.2;
    const absAmp = 0.7 + absFrac * 4.0;
    for (let i = 0; i < 12; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ph = radPhases[i];
      const ex = emitX + 34 + col * 44 + Math.sin(simTime * (4 + heatFrac * 7) + ph) * emitAmp;
      const ey = slabY + 26 + row * 37 + Math.cos(simTime * (4.8 + heatFrac * 7) + ph) * emitAmp;
      svgParts.push(`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="8" fill="${heatColour(tempK)}" stroke="#fff" stroke-width="1.1"/>`);

      const ph2 = radPhases[i + 12];
      const ax = absX + 34 + col * 44 + Math.sin(simTime * (3.5 + absFrac * 7) + ph2) * absAmp;
      const ay = slabY + 26 + row * 37 + Math.cos(simTime * (4.2 + absFrac * 7) + ph2) * absAmp;
      svgParts.push(`<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="8" fill="${heatColour(absorberTempK)}" stroke="#fff" stroke-width="1.1"/>`);
    }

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
      '<span class="tt-swatch"><span class="tt-dot" style="background:#3482c4"></span>Cooler surface atoms (300 K)</span>';

    const status = $('transfer-status');
    const netW = Math.round(lastRadNetW);
    if (tempK <= T_AMBIENT) {
      status.textContent = `Emitter is at ${tempK} K (thermal equilibrium with 300 K surroundings; net radiative transfer is 0 W). Raise the emitter temperature to send net infrared radiation across the vacuum.`;
    } else if (absFin === 'silver') {
      status.textContent = `Emitter at ${tempK} K (${emitFin}, net ${netW} W) sends infrared waves across the vacuum; shiny silver reflects most waves, keeping the absorber near ${absK} K.`;
    } else {
      status.textContent = `Emitter at ${tempK} K (${emitFin}, net ${netW} W) sends infrared waves across the vacuum; matt black absorbs them, warming the absorber to ${absK} K.`;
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
    const tempK = sourceTempK();
    text('heat-temp-label', `${tempK} K`);
    text('transfer-challenge', challenges[mode]);

    $('ctrl-conduction').hidden = mode !== 'conduction';
    $('ctrl-convection').hidden = mode !== 'convection';
    $('ctrl-radiation').hidden = mode !== 'radiation';

    if (mode === 'conduction') renderConduction(tempK);
    else if (mode === 'convection') renderConvection(tempK);
    else renderRadiation(tempK);
  }

  function advance(dt) {
    const tempK = sourceTempK();
    simTime += dt;
    if (mode === 'conduction') stepConduction(dt, tempK);
    else if (mode === 'convection') stepConvection(dt, tempK, $('heater-pos').value);
    else stepRadiation(dt, tempK, $('emitter-finish').value, $('absorber-finish').value);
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
    const speed = Number($('playback').value) || 0.5;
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

  for (const id of ['heat-temp', 'material-mode', 'heater-pos', 'emitter-finish', 'absorber-finish']) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  }

  initConduction();
  initConvection();
  initRadiation();
  updateExplanation();
  render();
  if (!reducedMotion) play();
});
