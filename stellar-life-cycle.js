
(() => {
  'use strict';
  const M = window.OSCAstrophysics;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentMass = 1;
  let progress = 0; // continuous in [0, stages.length - 1]
  let playing = false;
  let rafId = null;
  let lastTime = 0;
  let ambientPhase = 0;
  let lastRenderedActiveIdx = -1;

  const STAGES_PER_SECOND = 0.28; // ~3.5s per transition for calm, readable viewing

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mixColor(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2), u = clamp(t, 0, 1);
    return 'rgb(' + Math.round(lerp(a[0], b[0], u)) + ',' + Math.round(lerp(a[1], b[1], u)) + ',' + Math.round(lerp(a[2], b[2], u)) + ')';
  }

  function svgEl(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addArrow(parent, x1, y1, x2, y2, color, opacity) {
    if (opacity <= 0.02) return;
    const g = svgEl('g', { opacity: opacity.toFixed(2) });
    g.appendChild(svgEl('line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1), stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }));
    const a = Math.atan2(y2 - y1, x2 - x1);
    const h = 9;
    const p1x = x2 - h * Math.cos(a - 0.5), p1y = y2 - h * Math.sin(a - 0.5);
    const p2x = x2 - h * Math.cos(a + 0.5), p2y = y2 - h * Math.sin(a + 0.5);
    g.appendChild(svgEl('polygon', {
      points: x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' + p1x.toFixed(1) + ',' + p1y.toFixed(1) + ' ' + p2x.toFixed(1) + ',' + p2y.toFixed(1),
      fill: color
    }));
    parent.appendChild(g);
  }

  function stopPlayback() {
    playing = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    const btn = $('playPause');
    btn.textContent = 'Play animation';
    btn.setAttribute('aria-pressed', 'false');
    btn.classList.remove('active');
    $('stageSvg').setAttribute('aria-pressed', 'false');
  }

  function startPlayback() {
    if (reducedMotion) return;
    const track = M.getTrack(currentMass);
    if (progress >= track.stages.length - 1 - 1e-4) {
      progress = 0;
    }
    playing = true;
    lastTime = performance.now();
    const btn = $('playPause');
    btn.textContent = 'Pause';
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('active');
    $('stageSvg').setAttribute('aria-pressed', 'true');
    if (rafId === null) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function togglePlayback() {
    if (reducedMotion) return;
    if (playing) stopPlayback();
    else startPlayback();
  }

  function tick(now) {
    if (!playing) { rafId = null; return; }
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    ambientPhase += dt;
    const maxP = M.getTrack(currentMass).stages.length - 1;
    progress += dt * STAGES_PER_SECOND;
    if (progress >= maxP) {
      progress = maxP;
      renderFrame();
      stopPlayback();
      return;
    }
    renderFrame();
    rafId = window.requestAnimationFrame(tick);
  }

  function stageWeight(sample, kind) {
    let w = 0;
    const u = smoothstep(sample.frac);
    if (sample.fromStage.kind === kind) w += (1 - u);
    if (sample.toStage.kind === kind) w += u;
    return clamp(w, 0, 1);
  }

  function drawAnimatedScene(sample) {
    const svg = $('stageSvg');
    svg.replaceChildren();
    const cx = 410;
    const cy = 152;
    const u = smoothstep(sample.frac);
    const a = sample.fromStage;
    const b = sample.toStage;

    // Deep-space background & subtle static stars
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: 820, height: 320, fill: '#0f1c24' }));
    for (let i = 0; i < 48; i++) {
      const sx = (i * 113 + 31) % 820;
      const sy = (i * 67 + 19) % 280;
      const sr = i % 4 === 0 ? 1.5 : 0.9;
      svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: sr, fill: '#d8e7ef', opacity: 0.28 + (i % 5) * 0.12 }));
    }

    const wNebula = stageWeight(sample, 'nebula');
    const wProto = stageWeight(sample, 'protostar');
    const wStable = stageWeight(sample, 'stable-star');
    const wRedGiant = stageWeight(sample, 'red-giant');
    const wRedSuper = stageWeight(sample, 'red-supergiant');
    const wGiant = clamp(wRedGiant + wRedSuper, 0, 1);
    const wPN = stageWeight(sample, 'planetary-nebula');
    const wWD = stageWeight(sample, 'white-dwarf');
    const wSN = stageWeight(sample, 'supernova');
    const wNS = stageWeight(sample, 'neutron-star');
    const wBH = stageWeight(sample, 'black-hole');
    const wNewSys = stageWeight(sample, 'new-stars-planets');

    // Continuous body radius & colour interpolation for stellar body phases
    const bodyWeight = clamp(wProto + wStable + wGiant + wWD, 0, 1);
    const bodyR = lerp(a.visualRadius, b.visualRadius, u);
    const bodyColor = mixColor(a.color, b.color, u);

    const defs = svgEl('defs');
    const glow = svgEl('radialGradient', { id: 'slcAnimGlow', cx: '50%', cy: '50%', r: '50%' });
    glow.appendChild(svgEl('stop', { offset: '0%', 'stop-color': bodyColor, 'stop-opacity': '0.92' }));
    glow.appendChild(svgEl('stop', { offset: '55%', 'stop-color': bodyColor, 'stop-opacity': '0.38' }));
    glow.appendChild(svgEl('stop', { offset: '100%', 'stop-color': bodyColor, 'stop-opacity': '0' }));
    defs.appendChild(glow);
    svg.appendChild(defs);

    // 1. Interstellar cloud -> contracting into Protostar
    const cloudOp = clamp(wNebula + wProto * 0.55, 0, 1);
    if (cloudOp > 0.02) {
      // Scale shrinks smoothly from 1.0 (nebula) down to 0.45 (protostar collapse)
      const scale = lerp(1.0, 0.45, clamp(wProto + (wStable > 0 ? 1 : 0), 0, 1));
      const puffs = [
        { dx: -56, dy: -12, rx: 82, ry: 50, fill: '#4e88ad', op: 0.46 },
        { dx: 50, dy: 10, rx: 86, ry: 54, fill: '#6c68a8', op: 0.42 },
        { dx: 0, dy: -22, rx: 74, ry: 44, fill: '#3ca39c', op: 0.38 },
        { dx: -14, dy: 20, rx: 66, ry: 40, fill: '#86b8d8', op: 0.36 }
      ];
      const g = svgEl('g', { opacity: cloudOp.toFixed(2) });
      for (const p of puffs) {
        g.appendChild(svgEl('ellipse', {
          cx: (cx + p.dx * scale).toFixed(1),
          cy: (cy + p.dy * scale).toFixed(1),
          rx: (p.rx * scale).toFixed(1),
          ry: (p.ry * scale).toFixed(1),
          fill: p.fill,
          opacity: p.op
        }));
      }
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + ambientPhase * 0.15;
        const dist = (22 + (i * 29) % 95) * scale;
        g.appendChild(svgEl('circle', {
          cx: (cx + Math.cos(ang) * dist).toFixed(1),
          cy: (cy + Math.sin(ang) * dist * 0.62).toFixed(1),
          r: 2.0,
          fill: '#e8f5ff',
          opacity: 0.7
        }));
      }
      svg.appendChild(g);
    }

    // 2. Main glowing stellar sphere (protostar, stable star, red giant/supergiant, white dwarf)
    if (bodyWeight > 0.02) {
      const g = svgEl('g', { opacity: bodyWeight.toFixed(2) });
      g.appendChild(svgEl('circle', { cx, cy, r: Math.min(142, bodyR * 1.55).toFixed(1), fill: 'url(#slcAnimGlow)' }));
      g.appendChild(svgEl('circle', { cx, cy, r: bodyR.toFixed(1), fill: bodyColor }));
      if (wWD > 0.3) {
        g.appendChild(svgEl('circle', { cx, cy, r: bodyR.toFixed(1), fill: 'none', stroke: '#90cdf4', 'stroke-width': 2.2, opacity: wWD.toFixed(2) }));
      }
      svg.appendChild(g);
    }

    // 3. Protostar inward gravity arrows
    if (wProto > 0.05) {
      const rOuter = bodyR + 54 - 8 * (ambientPhase % 1);
      const rInner = bodyR + 14;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.25;
        addArrow(svg, cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter, cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner, '#63b3ed', wProto);
      }
    }

    // 4. Stable star balanced inward gravity vs outward hot-centre force arrows
    if (wStable > 0.05) {
      for (const ang of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        addArrow(svg, cx + Math.cos(ang) * (bodyR + 54), cy + Math.sin(ang) * (bodyR + 54), cx + Math.cos(ang) * (bodyR + 12), cy + Math.sin(ang) * (bodyR + 12), '#63b3ed', wStable);
      }
      for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
        addArrow(svg, cx + Math.cos(ang) * 12, cy + Math.sin(ang) * 12, cx + Math.cos(ang) * Math.max(22, bodyR - 6), cy + Math.sin(ang) * Math.max(22, bodyR - 6), '#c05621', wStable);
      }
      const lbl = svgEl('g', { opacity: wStable.toFixed(2) });
      lbl.appendChild(svgEl('text', { x: 155, y: cy - 10, 'text-anchor': 'middle', fill: '#7cc4fa', 'font-size': 14, 'font-weight': 700 }, 'Inward gravity'));
      lbl.appendChild(svgEl('text', { x: 155, y: cy + 12, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 13 }, '(pulls star inward)'));
      lbl.appendChild(svgEl('text', { x: 665, y: cy - 10, 'text-anchor': 'middle', fill: '#f6ad55', 'font-size': 14, 'font-weight': 700 }, 'Outward force'));
      lbl.appendChild(svgEl('text', { x: 665, y: cy + 12, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 13 }, '(from hot centre)'));
      svg.appendChild(lbl);
    }

    // 5. Red giant / Red supergiant helium core + expansion arrows
    if (wGiant > 0.05) {
      const g = svgEl('g', { opacity: wGiant.toFixed(2) });
      g.appendChild(svgEl('circle', { cx, cy, r: 16, fill: '#fff1c1', opacity: 0.9 }));
      g.appendChild(svgEl('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', fill: '#5c2408', 'font-size': 11, 'font-weight': 700 }, 'He'));
      svg.appendChild(g);
      for (const ang of [0, Math.PI]) {
        addArrow(svg, cx + Math.cos(ang) * (bodyR - 22), cy, cx + Math.cos(ang) * (bodyR + 22), cy, '#fbd38d', wGiant);
      }
    }

    // 6. Planetary nebula expanding shell + central white dwarf
    if (wPN > 0.02) {
      const expand = (a.kind === 'red-giant' && b.kind === 'planetary-nebula') ? lerp(58, 98, u)
        : (a.kind === 'planetary-nebula' && b.kind === 'white-dwarf') ? lerp(98, 138, u)
        : 98;
      const g = svgEl('g', { opacity: wPN.toFixed(2) });
      g.appendChild(svgEl('circle', { cx, cy, r: expand.toFixed(1), fill: 'none', stroke: '#4fd1c5', 'stroke-width': 18, opacity: 0.46 }));
      g.appendChild(svgEl('circle', { cx, cy, r: (expand * 0.77).toFixed(1), fill: 'none', stroke: '#f6ad55', 'stroke-width': 8, opacity: 0.5 }));
      g.appendChild(svgEl('circle', { cx, cy, r: 12, fill: '#eef8ff', stroke: '#90cdf4', 'stroke-width': 2 }));
      g.appendChild(svgEl('text', { x: 650, y: cy - 34, 'text-anchor': 'middle', fill: '#81e6d9', 'font-size': 14, 'font-weight': 700 }, 'Expanding gas shell'));
      g.appendChild(svgEl('text', { x: 650, y: cy + 38, 'text-anchor': 'middle', fill: '#e2f1ff', 'font-size': 14, 'font-weight': 700 }, 'White dwarf at centre'));
      svg.appendChild(g);
    }

    // 7. Supernova explosion wave + starburst
    if (wSN > 0.02) {
      const shockR = (a.kind === 'red-supergiant' && b.kind === 'supernova') ? lerp(35, 118, u)
        : (a.kind === 'supernova') ? lerp(118, 150, u)
        : 118;
      const g = svgEl('g', { opacity: wSN.toFixed(2) });
      g.appendChild(svgEl('circle', { cx, cy, r: shockR.toFixed(1), fill: 'none', stroke: '#f6ad55', 'stroke-width': 12, opacity: 0.42 }));
      g.appendChild(svgEl('circle', { cx, cy, r: (shockR * 0.82).toFixed(1), fill: '#fff0b8', opacity: 0.28 }));
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + ambientPhase * 0.08;
        const len = (i % 2 === 0 ? 112 : 76) * (shockR / 118);
        g.appendChild(svgEl('line', {
          x1: (cx + Math.cos(ang) * 16).toFixed(1), y1: (cy + Math.sin(ang) * 16).toFixed(1),
          x2: (cx + Math.cos(ang) * len).toFixed(1), y2: (cy + Math.sin(ang) * len).toFixed(1),
          stroke: i % 2 === 0 ? '#fff3c4' : '#63b3ed',
          'stroke-width': i % 2 === 0 ? 3.2 : 2,
          opacity: 0.85
        }));
      }
      g.appendChild(svgEl('circle', { cx, cy, r: 24, fill: '#fffdf0' }));
      svg.appendChild(g);
    }

    // 8. Neutron star at centre
    if (wNS > 0.02) {
      const beamAng = -0.85 + Math.sin(ambientPhase * 1.4) * 0.12;
      const bx = Math.cos(beamAng) * 86;
      const by = Math.sin(beamAng) * 86;
      const g = svgEl('g', { opacity: wNS.toFixed(2) });
      g.appendChild(svgEl('line', { x1: (cx - bx).toFixed(1), y1: (cy - by).toFixed(1), x2: (cx + bx).toFixed(1), y2: (cy + by).toFixed(1), stroke: '#7dd3fc', 'stroke-width': 4, opacity: 0.8 }));
      g.appendChild(svgEl('circle', { cx, cy, r: 36, fill: '#a8e4ff', opacity: 0.25 }));
      g.appendChild(svgEl('circle', { cx, cy, r: 13, fill: '#e0f2fe', stroke: '#38bdf8', 'stroke-width': 2.5 }));
      svg.appendChild(g);
    }

    // 9. Black hole at centre
    if (wBH > 0.02) {
      const g = svgEl('g', { opacity: wBH.toFixed(2) });
      g.appendChild(svgEl('ellipse', { cx, cy, rx: 88, ry: 22, fill: 'none', stroke: '#f59e0b', 'stroke-width': 6, opacity: 0.88 }));
      g.appendChild(svgEl('circle', { cx, cy, r: 28, fill: '#04070a', stroke: '#fbd38d', 'stroke-width': 3 }));
      svg.appendChild(g);
    }

    // 10. New stars with orbiting planets formed from supernova nebula
    if (wNewSys > 0.02) {
      const g = svgEl('g', { opacity: wNewSys.toFixed(2) });
      g.appendChild(svgEl('ellipse', { cx, cy, rx: 192, ry: 82, fill: '#3ca39c', opacity: 0.18 }));
      const orbits = [
        { rx: 72, ry: 28, speed: 1.1, phase: 0.2, r: 5.5, fill: '#63b3ed' },
        { rx: 124, ry: 48, speed: 0.7, phase: 2.5, r: 8, fill: '#f6ad55' },
        { rx: 172, ry: 66, speed: 0.45, phase: 5.1, r: 6.5, fill: '#81e6d9' }
      ];
      for (const orb of orbits) {
        g.appendChild(svgEl('ellipse', { cx, cy, rx: orb.rx, ry: orb.ry, fill: 'none', stroke: '#9db8c4', 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }));
      }
      g.appendChild(svgEl('circle', { cx, cy, r: 42, fill: '#ffd97a', opacity: 0.28 }));
      g.appendChild(svgEl('circle', { cx, cy, r: 24, fill: '#ffe082' }));
      for (const orb of orbits) {
        const ang = orb.phase + ambientPhase * orb.speed;
        g.appendChild(svgEl('circle', {
          cx: (cx + Math.cos(ang) * orb.rx).toFixed(1),
          cy: (cy + Math.sin(ang) * orb.ry).toFixed(1),
          r: orb.r,
          fill: orb.fill
        }));
      }
      svg.appendChild(g);
    }

    // Top-left stage pill badge & bottom canvas label
    svg.appendChild(svgEl('rect', { x: 16, y: 14, width: 225, height: 30, rx: 15, fill: 'rgba(20,125,120,0.9)' }));
    svg.appendChild(svgEl('text', { x: 128, y: 34, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 700 }, sample.track.shortLabel + '  |  ' + sample.activeStage.label));
    svg.appendChild(svgEl('text', { x: cx, y: 294, 'text-anchor': 'middle', fill: '#d6ebf5', 'font-size': 15, 'font-weight': 700 }, sample.activeStage.label + '  (typical duration: ' + sample.activeStage.duration.toLowerCase() + ')'));
  }

  function rebuildTicks(track) {
    const host = $('stageTicks');
    host.replaceChildren();
    track.stages.forEach((st, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slc-tick';
      btn.setAttribute('data-stage-index', String(idx));
      btn.textContent = (idx + 1) + '. ' + st.label;
      btn.addEventListener('click', () => {
        stopPlayback();
        progress = idx;
        renderFrame();
      });
      host.appendChild(btn);
    });
  }

  function renderFrame() {
    const sample = M.sampleTrack(currentMass, progress);
    const st = sample.activeStage;
    const pct = sample.maxProgress > 0 ? (sample.progress / sample.maxProgress) * 100 : 0;

    $('scrubFill').style.width = pct.toFixed(2) + '%';
    $('scrubThumb').style.left = pct.toFixed(2) + '%';
    const scrubber = $('scrubber');
    scrubber.setAttribute('aria-valuemax', String(sample.maxProgress));
    scrubber.setAttribute('aria-valuenow', sample.progress.toFixed(2));
    scrubber.setAttribute('aria-valuetext', st.label + ', typical duration: ' + st.duration);

    if (lastRenderedActiveIdx !== sample.activeIndex) {
      lastRenderedActiveIdx = sample.activeIndex;
      const titleEl = $('stageTitle');
      titleEl.replaceChildren();
      titleEl.append(document.createTextNode(st.label));
      if (st.projectedFuture) {
        const badge = document.createElement('span');
        badge.className = 'slc-badge';
        badge.textContent = 'Projected future';
        titleEl.appendChild(badge);
      }
      $('stageDuration').textContent = 'Typical duration: ' + st.duration;
      $('stageSummary').textContent = st.summary;
      $('stageKey').textContent = 'Key idea: ' + st.keyIdea;
      $('result').textContent = sample.track.label + ' | ' + st.label + ' (Typical duration: ' + st.duration + ')';

      document.querySelectorAll('#stageTicks .slc-tick').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === sample.activeIndex);
      });
    }

    drawAnimatedScene(sample);
  }

  function setMass(newMass) {
    stopPlayback();
    currentMass = newMass;
    progress = 0;
    lastRenderedActiveIdx = -1;
    $('massSelect').value = String(currentMass);
    rebuildTicks(M.getTrack(currentMass));
    renderFrame();
  }

  $('massSelect').addEventListener('change', e => {
    setMass(parseFloat(e.target.value));
    if (!reducedMotion) startPlayback();
  });

  $('playPause').addEventListener('click', togglePlayback);

  $('stageSvg').addEventListener('click', togglePlayback);
  $('stageSvg').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if (e.repeat || reducedMotion) return;
      togglePlayback();
    }
  });

  $('restartBtn').addEventListener('click', () => {
    stopPlayback();
    progress = 0;
    lastRenderedActiveIdx = -1;
    renderFrame();
    if (!reducedMotion) startPlayback();
  });

  // Pointer scrubbing on timeline bar
  const scrubber = $('scrubber');
  let dragging = false;
  function scrubFromClientX(clientX) {
    const rect = scrubber.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const maxP = M.getTrack(currentMass).stages.length - 1;
    progress = ratio * maxP;
    renderFrame();
  }
  scrubber.addEventListener('pointerdown', e => {
    stopPlayback();
    dragging = true;
    scrubber.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });
  scrubber.addEventListener('pointermove', e => {
    if (dragging) scrubFromClientX(e.clientX);
  });
  scrubber.addEventListener('pointerup', () => { dragging = false; });
  scrubber.addEventListener('pointercancel', () => { dragging = false; });

  scrubber.addEventListener('keydown', e => {
    const maxP = M.getTrack(currentMass).stages.length - 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      stopPlayback();
      progress = clamp(progress + 0.25, 0, maxP);
      renderFrame();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      stopPlayback();
      progress = clamp(progress - 0.25, 0, maxP);
      renderFrame();
    } else if (e.key === 'Home') {
      e.preventDefault();
      stopPlayback();
      progress = 0;
      renderFrame();
    } else if (e.key === 'End') {
      e.preventDefault();
      stopPlayback();
      progress = maxP;
      renderFrame();
    }
  });

  if (reducedMotion) {
    $('playPause').disabled = true;
    $('playPause').title = 'Animation playback disabled under reduced-motion preference';
    $('stageSvg').setAttribute('aria-disabled', 'true');
  }

  window._slcTestState = () => ({ playing, rafId, progress, reducedMotion });

  // Initial setup
  setMass(1);
})();
