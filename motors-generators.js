(() => {
  'use strict';
  const { $, number, fmt, text, tabs, line, label, marker } = OSC7UI;
  const model = window.OSCElectromagnetism;
  const renderer = window.OSCMotorsGenerators3D;
  const COL_POS = '#c62828';
  const COL_FIELD = '#147d78';

  const DEFAULT_YAW = renderer.PRESETS.iso.yaw;
  const DEFAULT_PITCH = renderer.PRESETS.iso.pitch;
  const DEFAULT_TARGET = renderer.PRESETS.iso.target || [0, 0, 0];

  let mode = 'motor';
  let viewMode = '3d';
  let activePreset = 'iso';
  let frame = 0;
  let previous = 0;
  let angle = number('angle');
  let motorSpeed = 0;
  let motorStalled = false;
  let curvesKey = '';
  let camYaw = DEFAULT_YAW;
  let camPitch = DEFAULT_PITCH;
  let camTarget = [...DEFAULT_TARGET];
  let cachedState = null;

  const captions = {
    motor: 'DC motor: red (+) and black (−) show the DC supply polarity; the split-ring commutator swaps coil halves A and B between the stationary brushes every half turn. Reversing DC supply polarity swaps the supply brushes.',
    ac: 'AC generator: stationary left (−, black) and right (+, red) brushes are fixed reference terminals on separate coaxial slip rings. Instantaneous terminal EMF alternates positive and negative while the reference brush colours stay fixed (open-circuit, no load current).',
    dc: 'DC generator: stationary left (+, red) and right (−, black) brushes are fixed reference terminals on the split-ring commutator. For positive shaft speed ω, terminal EMF stays positive (+); reversing ω reverses the induced EMF to negative (−) while the reference brushes stay fixed (open-circuit, no load current).'
  };

  const challenges = {
    motor: 'Drag the 3D view 360° or switch to 2D end-on view, then turn the coil past 180° to see side A and side B swap between the stationary red (+) and black (−) brushes. Set angle to 0° or 180° and press Play to test the zero-torque dead point.',
    ac: 'Orbit behind the apparatus to see coil end A stay on the rear slip ring (red + brush) while coil end B passes coaxially to the front slip ring (black − brush), letting the coil spin freely without twisting the external leads.',
    dc: 'Watch the split-ring halves swap between the stationary red (+) and black (−) brushes every half turn so each coil side reverses polarity while the external leads stay fixed.'
  };

  function getPolarity() {
    return Number($('polarity').value) < 0 ? -1 : 1;
  }

  function effectiveOmega() {
    return mode === 'motor' ? getPolarity() : number('omega');
  }

  function updateExplanation() {
    const tpl = $('explain-' + mode);
    const body = $('science-body');
    if (tpl && body) body.replaceChildren(tpl.content.cloneNode(true));
  }

  const ringsEl = $('rings');
  const view3dBtn = $('view3d');
  const view2dBtn = $('view2d');
  const camGroup = $('mg3dCamGroup');
  const camIsoBtn = $('camIso');
  const camEndBtn = $('camEnd');
  const camTopBtn = $('camTop');
  const camContactsBtn = $('camContacts');
  const kbHint = $('rings-kb-hint');

  function syncViewUI() {
    const is3d = viewMode === '3d';
    view3dBtn.setAttribute('aria-pressed', is3d ? 'true' : 'false');
    view2dBtn.setAttribute('aria-pressed', is3d ? 'false' : 'true');
    camGroup.hidden = !is3d;
    kbHint.hidden = !is3d;

    camIsoBtn.setAttribute('aria-pressed', activePreset === 'iso' ? 'true' : 'false');
    camEndBtn.setAttribute('aria-pressed', activePreset === 'end' ? 'true' : 'false');
    camTopBtn.setAttribute('aria-pressed', activePreset === 'top' ? 'true' : 'false');
    if (camContactsBtn) camContactsBtn.setAttribute('aria-pressed', activePreset === 'contacts' ? 'true' : 'false');

    if (is3d) {
      ringsEl.classList.add('s7-3d-active');
      ringsEl.setAttribute('role', 'group');
      ringsEl.setAttribute('aria-roledescription', 'interactive 3D view');
      ringsEl.setAttribute('tabindex', '0');
      ringsEl.setAttribute('aria-describedby', 'rings-kb-hint');
      ringsEl.setAttribute(
        'aria-label',
        'Interactive 3D view of rotating coil between N and S magnets connected to rotating rings, stationary positive and negative brushes and external terminals'
      );
    } else {
      ringsEl.classList.remove('s7-3d-active', 's7-orbiting');
      ringsEl.setAttribute('role', 'img');
      ringsEl.removeAttribute('tabindex');
      ringsEl.removeAttribute('aria-roledescription');
      ringsEl.removeAttribute('aria-describedby');
      ringsEl.setAttribute(
        'aria-label',
        '2D end-on cross-section of coil sides A and B in a uniform magnetic field from N to S with brushes and external terminals'
      );
    }
  }

  /* Pure apparatus re-render from cached model state:
     NEVER calls model.machine, NEVER touches #waveforms, NEVER writes #machine-status,
     and NEVER mutates playback state or schedules rAF. */
  function renderApparatusOnly() {
    if (!cachedState) return;
    if (viewMode === '3d') {
      renderer.render3D(ringsEl, cachedState, {
        preset: activePreset,
        yaw: camYaw,
        pitch: camPitch,
        target: camTarget
      });
    } else {
      renderer.render2D(ringsEl, cachedState);
    }
  }

  function plot(config, phase) {
    const [field, turns, area, current, omega] = config;
    const isMotor = mode === 'motor';
    const topPeak = isMotor ? Math.abs(current) : field * turns * area;
    const bottomPeak = field * turns * area * Math.abs(isMotor ? current : omega);
    const key = [mode, ...config].join('/');
    const x = theta => 69 + theta / 360 * 321;
    const yTop = value => 63 - 31 * value / (topPeak || 1);
    const yBottom = value => 167 - 31 * value / (bottomPeak || 1);
    const readings = theta => model.machine(mode, theta, ...config);

    if (key !== curvesKey) {
      curvesKey = key;
      const topLabel = isMotor ? 'Coil current in side A (A)' : 'Flux linkage (Wb-turn)';
      const bottomLabel = isMotor ? 'Magnetic torque (N·m)' : 'Terminal EMF (V)';

      const segment = (thetas, getter, yFn, colour) => `<polyline points="${thetas.map(theta =>
        x(theta) + ',' + yFn(getter(readings(theta)))).join(' ')}" stroke="${colour}" fill="none" stroke-width="2.5"/>`;

      let topCurve = '';
      let bottomCurve = '';
      if (isMotor) {
        const half1 = [0.5, 10, 90, 170, 179.5];
        const half2 = [180.5, 190, 270, 350, 359.5];
        topCurve = segment(half1, s => s.coilCurrent, yTop, COL_POS) +
          segment(half2, s => s.coilCurrent, yTop, COL_POS);
        const torqueAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        bottomCurve = segment(torqueAngles, s => s.torque, yBottom, '#2f6da8');
      } else {
        const allAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        topCurve = segment(allAngles, s => s.flux, yTop, COL_FIELD);
        if (mode === 'dc') {
          const half1 = Array.from({ length: 37 }, (_, i) => i === 0 ? 0.5 : i === 36 ? 179.5 : i * 5);
          const half2 = Array.from({ length: 37 }, (_, i) => i === 0 ? 180.5 : i === 36 ? 359.5 : 180 + i * 5);
          bottomCurve = segment(half1, s => s.terminal, yBottom, '#2f6da8') +
            segment(half2, s => s.terminal, yBottom, '#2f6da8');
        } else {
          bottomCurve = segment(allAngles, s => s.terminal, yBottom, '#2f6da8');
        }
      }

      const curves = label(26, 17, topLabel) + label(26, 121, bottomLabel) +
        label(63, 36, fmt(topPeak), 'end') + label(63, 140, fmt(bottomPeak), 'end') +
        label(63, 67, '0', 'end') + label(63, 171, '0', 'end') +
        label(63, 98, fmt(-topPeak), 'end') + label(63, 202, fmt(-bottomPeak), 'end') +
        line(69, 31, 69, 94) + line(69, 136, 69, 198) +
        line(69, 63, 390, 63, '#aabfbb') + line(69, 167, 390, 167, '#aabfbb') +
        [0, 90, 180, 270, 360].map(theta => label(x(theta), 228, theta + '°', 'middle')).join('') +
        topCurve + bottomCurve;
      $('waveforms').innerHTML = curves + '<g id="waveform-cursors"></g>';
    }

    const state = readings(phase);
    const topVal = isMotor ? state.coilCurrent : state.flux;
    const bottomVal = isMotor ? state.torque : (state.contact ? state.terminal : 0);
    $('waveform-cursors').innerHTML = line(x(phase), 26, x(phase), 202, '#a35617', 2, 'stroke-dasharray="4 3"') +
      marker(x(phase), yTop(topVal)) + marker(x(phase), yBottom(bottomVal));
  }

  function render() {
    const field = number('field');
    const turns = number('turns');
    const area = number('coil-area');
    const current = number('current');
    const polarity = getPolarity();
    const omega = effectiveOmega();
    const config = [field, turns, area, current, omega];
    const state = model.machine(mode, angle, ...config);

    cachedState = {
      mode,
      state,
      field,
      turns,
      area,
      phase: angle,
      currentVal: current,
      polarity,
      omega
    };

    const isMotor = mode === 'motor';
    $('current').disabled = !isMotor;
    $('omega').disabled = isMotor;
    $('motor-polarity-group').hidden = !isMotor;
    $('nudge').hidden = false;

    for (const id of ['angle', 'field', 'turns', 'coil-area', 'current']) text(id + '-value', $(id).value);
    text('omega-value', isMotor ? 'driven by torque' : $('omega').value);
    text('machine-challenge', challenges[mode]);
    text('rings-caption', captions[mode]);

    ringsEl.dataset.torque = fmt(state.torque, 4);
    ringsEl.dataset.terminalEmf = state.contact && state.terminal !== null ? fmt(state.terminal, 4) : '0.0000';
    ringsEl.dataset.coilCurrent = fmt(state.coilCurrent, 3);

    renderApparatusOnly();
    plot(config, angle);

    const statusEl = $('machine-status');
    const atDeadPoint = isMotor && state.contact === 0;
    const zeroDrive = isMotor && (current === 0 || field === 0);
    if (isMotor) {
      if (zeroDrive) {
        statusEl.dataset.state = 'stalled';
        statusEl.textContent = 'Supply current or magnetic field is zero, so no magnetic torque is produced.';
      } else if (atDeadPoint && Math.abs(motorSpeed) < 1e-6) {
        statusEl.dataset.state = 'stalled';
        statusEl.textContent = motorStalled
          ? 'Stalled at a zero-torque dead point (0° or 180°). Use Nudge +15° or drag the angle slider to start.'
          : 'Zero-torque dead point at 0° or 180°. Cannot self-start from rest; use Nudge +15° or drag the coil.';
      } else {
        statusEl.dataset.state = 'ready';
        statusEl.textContent = frame
          ? 'Torque drives the rotor across the commutator gaps using rotational inertia.'
          : 'Press Play to let magnetic torque accelerate the rotor from this angle.';
      }
    } else {
      statusEl.dataset.state = 'ready';
      if (state.contact === 0) {
        statusEl.textContent = 'At 0° or 180°, brushes cross the commutator gaps and coil sides move parallel to B (0 V).';
      } else if (Math.abs(state.emf) <= 1e-9) {
        statusEl.textContent = 'Induced EMF is 0 V because field B, angular speed, or sin θ is zero.';
      } else {
        const signText = state.terminal >= 0 ? 'positive (+)' : 'negative (−)';
        statusEl.textContent = `Induced EMF arrows follow Fleming's right-hand rule; terminal EMF is ${signText}.`;
      }
    }
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (mode === 'motor') motorSpeed = 0;
    text('play', 'Play');
    $('play').setAttribute('aria-pressed', 'false');
  }

  function animate(now) {
    const elapsed = previous ? Math.min(0.05, (now - previous) / 1000) : 0.016;
    previous = now;
    const scale = Number($('playback').value);
    if (mode === 'motor') {
      const step = model.motorStep(
        angle, motorSpeed, number('field'), number('turns'),
        number('coil-area'), number('current'), getPolarity(), elapsed * scale
      );
      angle = step.degrees;
      motorSpeed = step.speed;
      motorStalled = step.stalled;
      $('angle').value = String(Math.round(angle * 10) / 10);
      render();
      if (step.stalled) {
        pause();
        render();
        return;
      }
    } else {
      angle = (angle + elapsed * number('omega') * scale * 180 / Math.PI + 360) % 360;
      $('angle').value = String(angle);
      render();
    }
    frame = requestAnimationFrame(animate);
  }

  /* Pointer Events ONLY for 3D camera orbit (Stage 14A shared controller, preserves pinch-to-zoom) */
  let orbitBaseYaw = camYaw;
  let orbitBasePitch = camPitch;
  const mgOrbit = window.OSC3D && typeof window.OSC3D.attachOrbitController === 'function'
    ? window.OSC3D.attachOrbitController(ringsEl, {
        isEnabled: () => viewMode === '3d',
        orbitingClass: 's7-orbiting',
        onOrbitStart: () => {
          orbitBaseYaw = camYaw;
          orbitBasePitch = camPitch;
        },
        onOrbitMove: (_dx, _dy, _e, st) => {
          camYaw = renderer.wrapYaw(orbitBaseYaw + st.totalDx * 0.009);
          const nextPitch = orbitBasePitch + st.totalDy * 0.008;
          camPitch = Math.max(-1.25, Math.min(Math.PI / 2, nextPitch));
          activePreset = 'custom';
          camIsoBtn.setAttribute('aria-pressed', 'false');
          camEndBtn.setAttribute('aria-pressed', 'false');
          camTopBtn.setAttribute('aria-pressed', 'false');
          if (camContactsBtn) camContactsBtn.setAttribute('aria-pressed', 'false');
          renderApparatusOnly();
        }
      })
    : null;

  function endOrbit() {
    if (mgOrbit) mgOrbit.cancel();
  }

  /* Keyboard orbit on focused 3D canvas (never intercepts Tab) */
  ringsEl.addEventListener('keydown', e => {
    if (viewMode !== '3d') return;
    const yawStep = 0.14;
    const pitchStep = 0.10;
    let handled = true;
    if (e.key === 'ArrowLeft') {
      camYaw = renderer.wrapYaw(camYaw - yawStep);
      activePreset = 'custom';
    } else if (e.key === 'ArrowRight') {
      camYaw = renderer.wrapYaw(camYaw + yawStep);
      activePreset = 'custom';
    } else if (e.key === 'ArrowUp') {
      camPitch = Math.min(Math.PI / 2, camPitch + pitchStep);
      activePreset = 'custom';
    } else if (e.key === 'ArrowDown') {
      camPitch = Math.max(-1.25, camPitch - pitchStep);
      activePreset = 'custom';
    } else if (e.key === 'Home') {
      camYaw = DEFAULT_YAW;
      camPitch = DEFAULT_PITCH;
      camTarget = [...DEFAULT_TARGET];
      activePreset = 'iso';
    } else {
      handled = false;
    }
    if (handled) {
      e.preventDefault();
      endOrbit();
      syncViewUI();
      renderApparatusOnly();
    }
  });

  function applyPreset(presetKey) {
    endOrbit();
    const p = renderer.PRESETS[presetKey] || renderer.PRESETS.iso;
    activePreset = presetKey in renderer.PRESETS ? presetKey : 'iso';
    camYaw = p.yaw;
    camPitch = p.pitch;
    camTarget = [...(p.target || DEFAULT_TARGET)];
    viewMode = '3d';
    syncViewUI();
    renderApparatusOnly();
  }

  view3dBtn.onclick = () => {
    endOrbit();
    viewMode = '3d';
    syncViewUI();
    renderApparatusOnly();
  };

  view2dBtn.onclick = () => {
    endOrbit();
    viewMode = '2d';
    syncViewUI();
    renderApparatusOnly();
  };

  camIsoBtn.onclick = () => applyPreset('iso');
  camEndBtn.onclick = () => applyPreset('end');
  camTopBtn.onclick = () => applyPreset('top');
  if (camContactsBtn) camContactsBtn.onclick = () => applyPreset('contacts');
  $('reset-view').onclick = () => applyPreset('iso');

  $('play').onclick = () => {
    if (frame) {
      pause();
      render();
      return;
    }
    motorStalled = false;
    if (mode === 'motor') {
      const check = model.motorStep(
        angle, motorSpeed, number('field'), number('turns'),
        number('coil-area'), number('current'), getPolarity(), 0.016
      );
      if (check.stalled) {
        motorStalled = true;
        render();
        return;
      }
    }
    text('play', 'Pause');
    $('play').setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(animate);
  };

  $('nudge').onclick = () => {
    pause();
    motorStalled = false;
    angle = (angle + 15) % 360;
    $('angle').value = String(Math.round(angle * 10) / 10);
    render();
  };

  $('angle').oninput = () => { pause(); motorStalled = false; angle = number('angle'); render(); };
  for (const id of ['field', 'turns', 'coil-area', 'current', 'omega']) {
    $(id).oninput = () => { motorStalled = false; render(); };
  }
  $('polarity').onchange = () => { motorStalled = false; render(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); render(); } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => { if (matches) { pause(); render(); } });
  tabs(selected => { pause(); motorStalled = false; mode = selected; updateExplanation(); render(); });

  syncViewUI();
  updateExplanation();
  render();
})();
