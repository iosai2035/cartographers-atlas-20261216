// The Cartographer's Atlas — game shell: atlas map, plate play, results.
// Ten plates, each drawn twice; panel B differs only by recorded edits.
import { SCENES } from './scenes.js';
import {
  DIFFICULTIES, MODES, SCORE, KIND_LABEL, SHEET_W, SHEET_H,
  expandParts, deriveB, editsFor, hitCircle, scoreRun, starsFor, dailyPick,
} from './model.js';
import { drawPlate } from './art.js';
import { sfxFind, sfxWrong, sfxHint, sfxPage, sfxClick, sfxWin, sfxLose, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const statusEl = document.getElementById('status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAVE_KEY = 'cartographers-atlas-v1';

const save = loadSave();
function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    return { unlocked: raw.unlocked ?? 1, best: raw.best || {}, stars: raw.stars || {}, muted: !!raw.muted };
  } catch { return { unlocked: 1, best: {}, stars: {}, muted: false }; }
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } }
setMuted(save.muted);

let difficulty = 'journeyman';
let mode = 'classic';
let game = null; // active plate state
let raf = 0;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function announce(msg) { statusEl.textContent = msg; }

// ---------------- atlas (menu) ----------------
function showAtlas() {
  cancelAnimationFrame(raf); game = null;
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const daily = dailyPick(SCENES);
  app.innerHTML = `
  <section class="sheet">
    <h1>The Cartographer&rsquo;s Atlas</h1>
    <p class="subtitle">Ten plates from the expedition survey — each inked twice, and the copy is never quite honest.</p>
    <div class="rule"><span>✦</span></div>
    <div class="controls" role="group" aria-label="Difficulty">
      <div class="seg" id="diff-seg">${Object.values(DIFFICULTIES).map((d) =>
        `<button data-diff="${d.key}" aria-pressed="${d.key === difficulty}" title="${esc(d.blurb)}">${d.label}</button>`).join('')}</div>
      <div class="seg" id="mode-seg">${Object.values(MODES).map((m) =>
        `<button data-mode="${m.key}" aria-pressed="${m.key === mode}" title="${esc(m.blurb)}">${m.label}</button>`).join('')}</div>
    </div>
    <p class="subtitle" id="setup-blurb">${DIFFICULTIES[difficulty].blurb} · ${MODES[mode].blurb}</p>
    <div class="controls">
      <button class="btn primary" id="daily-btn">☀ Daily plate — ${esc(daily.scene.title.split('—')[1].trim())}</button>
      <button class="btn" id="howto-btn">How to survey</button>
      <button class="btn" id="mute-btn" aria-pressed="${isMuted()}">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <span class="stat">Atlas stars <b>${totalStars} / ${SCENES.length * 3}</b></span>
    </div>
    <div class="atlas" id="atlas-grid"></div>
  </section>
  <p class="footer">Every plate is drawn in code — no two surveys alike. Progress is kept on this device.</p>`;

  const grid = document.getElementById('atlas-grid');
  SCENES.forEach((scene, i) => {
    const locked = i >= save.unlocked;
    const stars = save.stars[scene.id] || 0;
    const best = save.best[scene.id];
    const card = document.createElement('button');
    card.className = 'plate-card';
    card.disabled = locked;
    card.setAttribute('aria-label', locked ? `${scene.title}, locked` : `Survey ${scene.title}`);
    card.innerHTML = `
      <canvas width="${SHEET_W}" height="${SHEET_H}"></canvas>
      <div class="t">${esc(scene.title)}</div>
      <div class="s">${esc(scene.sub)}</div>
      <div class="meta"><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
      <span>${locked ? '🔒 sealed' : best ? `best ${best}` : 'unsurveyed'}</span></div>`;
    const ctx = card.querySelector('canvas').getContext('2d');
    drawPlate(ctx, scene, expandParts(scene), locked ? { dim: true } : {});
    card.addEventListener('click', () => { sfxPage(); startPlate(scene); });
    grid.appendChild(card);
  });

  document.getElementById('diff-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-diff]'); if (!b) return;
    difficulty = b.dataset.diff; sfxClick(); showAtlas();
  });
  document.getElementById('mode-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]'); if (!b) return;
    mode = b.dataset.mode; sfxClick(); showAtlas();
  });
  document.getElementById('daily-btn').addEventListener('click', () => { sfxPage(); startPlate(daily.scene, { daily: daily.dateKey }); });
  document.getElementById('howto-btn').addEventListener('click', showHowto);
  document.getElementById('mute-btn').addEventListener('click', (e) => {
    setMuted(!isMuted()); save.muted = isMuted(); persist();
    e.currentTarget.textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
    e.currentTarget.setAttribute('aria-pressed', String(isMuted()));
  });
}

function overlay(html) {
  const sheet = app.querySelector('.sheet');
  const el = document.createElement('div');
  el.className = 'overlay'; el.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`;
  sheet.appendChild(el);
  return el;
}

function showHowto() {
  const el = overlay(`
    <h2>How to survey a plate</h2>
    <div class="howto">
      <p>Each plate is shown twice. The right-hand copy differs in a handful of
      quiet ways — a repainted sail, a vanished whale, a flag flying reversed.
      <b>Tap a difference in either picture</b> and it is ringed in both.</p>
      <p>Modes: <b>Classic</b> gives five hearts, <b>Relax</b> has no penalty but
      pride, <b>Timed</b> races the survey clock (a wrong mark costs 5 seconds).
      A wrong mark shows a red ✕; double-taps within a moment cost only once.</p>
      <p><b>Hints</b> climb a ladder — first the quadrant, then a narrow circle,
      then the exact ring — each rung costs more. Zoom both plates together with
      the buttons, mouse wheel, or <kbd>Z</kbd>, then drag to pan.</p>
      <p>Keyboard: arrows move the survey crosshair, <kbd>Enter</kbd> marks,
      <kbd>H</kbd> hint, <kbd>Z</kbd> zoom, <kbd>P</kbd> pause, <kbd>Esc</kbd> atlas.</p>
      <div class="formula"><b>Published scoring:</b> ${SCORE.find} per find
      + ${SCORE.perSecondLeft} per second of par time left
      ${SCORE.wrong} per wrong mark − hint ladder ${SCORE.hint.join(' / ')},
      all × difficulty (Apprentice ×1, Journeyman ×1.5, Master ×2), floored at 0.</div>
    </div>
    <button class="btn primary" id="howto-close">Back to the atlas</button>`);
  el.querySelector('#howto-close').addEventListener('click', () => { sfxClick(); el.remove(); });
  el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
}

// ---------------- plate play ----------------
function startPlate(scene, opts = {}) {
  const diff = DIFFICULTIES[difficulty];
  const edits = editsFor(scene, difficulty);
  game = {
    scene, edits, daily: opts.daily || null,
    partsA: expandParts(scene), partsB: deriveB(scene, difficulty),
    found: new Map(), // edit index -> seconds at find
    wrong: 0, hearts: 5, hintsLeft: diff.hints, hintTarget: -1, hintStage: -1,
    hintCosts: [], startedAt: performance.now(), elapsed: 0, paused: false,
    over: false, lastWrongAt: -Infinity, wrongs: [], combo: 0,
    zoom: 1, panX: 0, panY: 0, crosshair: { x: 300, y: 225 }, showCrosshair: false,
    toast: opts.daily ? `Daily plate of ${opts.daily} — same survey for every cartographer today.`
      : 'Compare the two plates. Tap a difference in either one.',
  };
  renderPlay();
  cancelAnimationFrame(raf);
  const tick = () => {
    if (!game) return;
    if (!game.paused && !game.over) {
      game.elapsed = (performance.now() - game.startedAt) / 1000;
      if (mode === 'timed' && game.elapsed >= diff.time) { finishPlate(false, 'The survey clock ran out.'); }
      updateHud();
      if (game.wrongs.length) drawPanels();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

function parSeconds() { return DIFFICULTIES[difficulty].time; }

function renderPlay() {
  const g = game;
  app.innerHTML = `
  <section class="sheet">
    <div class="hud">
      <span class="title">${esc(g.scene.title)}</span>
      <span class="counter" id="counter"></span>
      <span class="hearts" id="hearts" aria-label="Hearts"></span>
      <span class="stat">⏱ <b id="clock">0:00</b></span>
      <span class="stat">Score <b id="score">0</b></span>
    </div>
    <div class="panels">
      <div class="panel-wrap"><p class="panel-label">— the original survey —</p>
        <canvas class="plate" id="panel-a" width="${SHEET_W * 2}" height="${SHEET_H * 2}"
          aria-label="Original plate. Click a difference."></canvas></div>
      <div class="panel-wrap"><p class="panel-label">— the copyist&rsquo;s plate —</p>
        <canvas class="plate" id="panel-b" width="${SHEET_W * 2}" height="${SHEET_H * 2}"
          aria-label="Copy plate. Click a difference."></canvas></div>
    </div>
    <p class="toast" id="toast"></p>
    <div class="toolbar">
      <button class="btn" id="hint-btn">🔭 Hint</button>
      <button class="btn" id="zoom-out" aria-label="Zoom out">−</button>
      <button class="btn" id="zoom-btn">🔍 Zoom</button>
      <button class="btn" id="zoom-in" aria-label="Zoom in">+</button>
      <button class="btn" id="pause-btn">⏸ Pause</button>
      <button class="btn" id="restart-btn">↻ Restart plate</button>
      <button class="btn" id="mute-btn">${isMuted() ? '🔇' : '🔊'}</button>
      <button class="btn" id="atlas-btn">🗺 Atlas</button>
    </div>
  </section>
  <p class="footer">${DIFFICULTIES[difficulty].label} · ${MODES[mode].label} — ${SCORE.find}/find, ${SCORE.wrong} wrong, hints ${SCORE.hint.join('/')}, ×${DIFFICULTIES[difficulty].multiplier}</p>`;

  for (const id of ['panel-a', 'panel-b']) attachPanelInput(document.getElementById(id));
  document.getElementById('hint-btn').addEventListener('click', useHint);
  document.getElementById('zoom-btn').addEventListener('click', () => setZoom(game.zoom >= 2 ? 1 : game.zoom + 0.5));
  document.getElementById('zoom-in').addEventListener('click', () => setZoom(game.zoom + 0.25));
  document.getElementById('zoom-out').addEventListener('click', () => setZoom(game.zoom - 0.25));
  document.getElementById('pause-btn').addEventListener('click', togglePause);
  document.getElementById('restart-btn').addEventListener('click', () => { sfxPage(); startPlate(game.scene, { daily: game.daily }); });
  document.getElementById('atlas-btn').addEventListener('click', () => { sfxPage(); showAtlas(); });
  document.getElementById('mute-btn').addEventListener('click', (e) => {
    setMuted(!isMuted()); save.muted = isMuted(); persist();
    e.currentTarget.textContent = isMuted() ? '🔇' : '🔊';
  });
  updateHud(); drawPanels();
}

function currentScore() {
  return scoreRun({
    found: game.found.size, seconds: Math.floor(game.elapsed), parSeconds: parSeconds(),
    wrong: game.wrong, hintCosts: game.hintCosts, multiplier: DIFFICULTIES[difficulty].multiplier,
  });
}

function updateHud() {
  if (!game || !document.getElementById('counter')) return;
  const total = game.edits.length, found = game.found.size;
  document.getElementById('counter').innerHTML =
    `<b>${found}</b> of ${total} found · <b>${total - found}</b> remain`;
  document.getElementById('hearts').innerHTML = mode === 'classic'
    ? '♥'.repeat(game.hearts) + `<span class="lost">${'♥'.repeat(5 - game.hearts)}</span>` : '';
  const clock = document.getElementById('clock');
  clock.textContent = mode === 'timed'
    ? fmtTime(Math.max(0, parSeconds() - game.elapsed)) : fmtTime(game.elapsed);
  clock.style.color = mode === 'timed' && parSeconds() - game.elapsed < 30 ? '#a63d2f' : '';
  document.getElementById('score').textContent = currentScore();
  document.getElementById('toast').textContent = game.toast;
  const hintBtn = document.getElementById('hint-btn');
  hintBtn.textContent = `🔭 Hint (${game.hintsLeft} left${game.hintStage >= 0 && game.hintStage < 2 ? `, next −${SCORE.hint[game.hintStage + 1]}` : ''})`;
  hintBtn.disabled = game.hintsLeft <= 0 && game.hintStage < 0;
}

function drawPanels() {
  if (!game) return;
  const rings = [...game.found.keys()].map((i) => {
    const c = hitCircle(game.scene, game.edits[i]);
    return { ...c, r: Math.min(c.r, 46), colour: i % 2 ? '#2e6f6a' : '#a63d2f' };
  });
  const hint = game.hintTarget >= 0 && !game.found.has(game.hintTarget)
    ? { ...hitCircle(game.scene, game.edits[game.hintTarget]), stage: game.hintStage } : null;
  const now = performance.now();
  game.wrongs = game.wrongs.filter((w) => now - w.at < 900);
  for (const [id, parts] of [['panel-a', game.partsA], ['panel-b', game.partsB]]) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.save();
    ctx.translate(game.panX, game.panY); ctx.scale(game.zoom, game.zoom);
    drawPlate(ctx, game.scene, parts, {
      rings, hint,
      wrongs: game.wrongs.map((w) => ({ x: w.x, y: w.y, age: (now - w.at) / 900 })),
      crosshair: game.showCrosshair ? game.crosshair : null,
      dim: game.paused,
    });
    ctx.restore();
  }
}

function setZoom(z, cx = SHEET_W / 2, cy = SHEET_H / 2) {
  const next = Math.min(3, Math.max(1, z));
  if (next === game.zoom) return;
  // keep the point under the cursor steady
  game.panX = cx - (cx - game.panX) * (next / game.zoom);
  game.panY = cy - (cy - game.panY) * (next / game.zoom);
  game.zoom = next;
  clampPan(); drawPanels();
}
function clampPan() {
  game.panX = Math.min(0, Math.max(SHEET_W - SHEET_W * game.zoom, game.panX));
  game.panY = Math.min(0, Math.max(SHEET_H - SHEET_H * game.zoom, game.panY));
}

function attachPanelInput(canvas) {
  let drag = null;
  const toSheet = (e) => {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * SHEET_W;
    const py = (e.clientY - r.top) / r.height * SHEET_H;
    return { px, py, x: (px - game.panX) / game.zoom, y: (py - game.panY) / game.zoom };
  };
  canvas.addEventListener('pointerdown', (e) => {
    drag = { ...toSheet(e), moved: false, panX: game.panX, panY: game.panY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || game.zoom <= 1) return;
    const p = toSheet(e);
    if (Math.hypot(p.px - drag.px, p.py - drag.py) > 6) drag.moved = true;
    if (drag.moved) {
      game.panX = drag.panX + (p.px - drag.px);
      game.panY = drag.panY + (p.py - drag.py);
      clampPan(); drawPanels();
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved) { const p = toSheet(e); mark(p.x, p.y, canvas); }
    drag = null;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = toSheet(e);
    setZoom(game.zoom + (e.deltaY < 0 ? 0.25 : -0.25), p.px, p.py);
  }, { passive: false });
}

function mark(x, y, canvas) {
  const g = game;
  if (!g || g.paused || g.over) return;
  // nearest unfound difference wins; hit circles are forgiving (min ~52px across)
  let best = -1, bestDist = Infinity;
  g.edits.forEach((edit, i) => {
    if (g.found.has(i)) return;
    const c = hitCircle(g.scene, edit);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d <= Math.max(c.r, 26) && d < bestDist) { best = i; bestDist = d; }
  });
  if (best >= 0) {
    g.found.set(best, g.elapsed);
    g.combo++;
    if (g.hintTarget === best) { g.hintTarget = -1; g.hintStage = -1; }
    g.toast = `✦ ${g.edits[best].label}. ${g.edits.length - g.found.size} still hiding.`;
    announce(g.toast);
    sfxFind(g.combo - 1);
    drawPanels(); updateHud();
    if (g.found.size === g.edits.length) finishPlate(true);
    return;
  }
  // already-found ring: free, no penalty
  for (const i of g.found.keys()) {
    const c = hitCircle(g.scene, g.edits[i]);
    if (Math.hypot(x - c.x, y - c.y) <= Math.max(c.r, 26)) {
      g.toast = 'That one is already ringed in the survey.';
      updateHud(); return;
    }
  }
  const now = performance.now();
  if (now - g.lastWrongAt < 1300) return; // miss debounce: a double-tap costs once
  g.lastWrongAt = now;
  g.wrong++; g.combo = 0;
  g.wrongs.push({ x, y, at: now });
  sfxWrong();
  if (canvas && !reducedMotion) {
    canvas.classList.remove('shake'); void canvas.offsetWidth; canvas.classList.add('shake');
  }
  if (mode === 'classic') {
    g.hearts--;
    g.toast = g.hearts > 0 ? `✕ No difference there — ${g.hearts} heart${g.hearts === 1 ? '' : 's'} left.`
      : '✕ The last heart is spent.';
    if (g.hearts <= 0) { drawPanels(); updateHud(); finishPlate(false, 'Five wrong marks — the plate is withdrawn.'); return; }
  } else if (mode === 'timed') {
    g.startedAt -= 5000;
    g.toast = '✕ No difference there — five seconds lost.';
  } else {
    g.toast = '✕ No difference there. The ink is innocent.';
  }
  announce(g.toast);
  drawPanels(); updateHud();
}

function useHint() {
  const g = game;
  if (!g || g.paused || g.over) return;
  if (g.hintTarget < 0 || g.found.has(g.hintTarget) || g.hintStage >= 2) {
    if (g.hintsLeft <= 0) { g.toast = 'No hints remain on this plate.'; updateHud(); return; }
    const remaining = g.edits.map((_, i) => i).filter((i) => !g.found.has(i));
    if (!remaining.length) return;
    g.hintTarget = remaining[0];
    g.hintStage = 0;
    g.hintsLeft--;
  } else {
    g.hintStage++;
  }
  g.hintCosts.push(SCORE.hint[g.hintStage]);
  g.toast = ['🔭 The quadrant is washed in gold — search there.',
    '🔭 Narrower: inside the dashed circle.',
    '🔭 The exact ring. Mark it, cartographer.'][g.hintStage];
  announce(g.toast);
  sfxHint(); drawPanels(); updateHud();
}

function togglePause() {
  const g = game;
  if (!g || g.over) return;
  g.paused = !g.paused;
  const btn = document.getElementById('pause-btn');
  if (g.paused) {
    g.pauseStarted = performance.now();
    btn.textContent = '▶ Resume';
    const el = overlay(`<h2>Plate covered</h2>
      <p class="subtitle">The survey waits under its cloth. No peeking at the copyist&rsquo;s work.</p>
      <div class="toolbar"><button class="btn primary" id="resume-btn">Resume survey</button>
      <button class="btn" id="pause-atlas">Back to atlas</button></div>`);
    el.id = 'pause-overlay';
    el.querySelector('#resume-btn').addEventListener('click', togglePause);
    el.querySelector('#pause-atlas').addEventListener('click', () => { sfxPage(); showAtlas(); });
  } else {
    g.startedAt += performance.now() - g.pauseStarted;
    btn.textContent = '⏸ Pause';
    document.getElementById('pause-overlay')?.remove();
  }
  drawPanels();
}

function finishPlate(won, reason = '') {
  const g = game;
  g.over = true;
  const seconds = Math.floor(g.elapsed);
  const score = currentScore();
  const stars = won ? starsFor({ wrong: g.wrong, hintsUsed: g.hintCosts.length, seconds, parSeconds: parSeconds() }) : 0;
  if (won) {
    sfxWin();
    const idx = SCENES.indexOf(g.scene);
    save.unlocked = Math.max(save.unlocked, Math.min(SCENES.length, idx + 2));
    save.best[g.scene.id] = Math.max(save.best[g.scene.id] || 0, score);
    save.stars[g.scene.id] = Math.max(save.stars[g.scene.id] || 0, stars);
    persist();
  } else sfxLose();

  const rows = g.edits.map((edit, i) => {
    const t = g.found.get(i);
    return `<tr><td>${esc(edit.label)}</td><td>${KIND_LABEL[edit.kind]}</td>
      <td>${t === undefined ? '— not found' : fmtTime(t)}</td></tr>`;
  }).join('');
  const byKind = {};
  g.edits.forEach((edit, i) => {
    byKind[edit.kind] = byKind[edit.kind] || { found: 0, total: 0 };
    byKind[edit.kind].total++;
    if (g.found.has(i)) byKind[edit.kind].found++;
  });
  const kindLine = Object.entries(byKind)
    .map(([k, v]) => `${KIND_LABEL[k]} ${v.found}/${v.total}`).join(' · ');
  const atlasDone = won && Object.keys(save.stars).length >= SCENES.length;
  const next = SCENES[SCENES.indexOf(g.scene) + 1];

  const el = overlay(`
    <h2>${won ? (atlasDone ? 'The Atlas is complete ✦' : 'Plate surveyed!') : 'Survey abandoned'}</h2>
    <p class="subtitle">${esc(g.scene.title)} — ${DIFFICULTIES[difficulty].label}, ${MODES[mode].label}${g.daily ? ` · daily ${g.daily}` : ''}</p>
    ${won ? `<div class="big-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : `<p>${esc(reason)}</p>`}
    <table><thead><tr><th>Difference</th><th>Kind</th><th>Found at</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="subtitle">${kindLine}</p>
    <p class="subtitle">${g.found.size}/${g.edits.length} found · ${fmtTime(seconds)} · ${g.wrong} wrong · ${g.hintCosts.length} hint rung${g.hintCosts.length === 1 ? '' : 's'} (−${g.hintCosts.reduce((a, b) => a + b, 0)})</p>
    <div class="score-line"><span>Survey score</span><span>${score}</span></div>
    <div class="toolbar">
      ${won && next ? '<button class="btn primary" id="next-btn">Next plate →</button>' : ''}
      <button class="btn ${won && next ? '' : 'primary'}" id="again-btn">Survey again</button>
      <button class="btn" id="done-atlas">🗺 Atlas</button>
    </div>`);
  el.querySelector('#again-btn').addEventListener('click', () => { sfxPage(); startPlate(g.scene, { daily: g.daily }); });
  el.querySelector('#done-atlas').addEventListener('click', () => { sfxPage(); showAtlas(); });
  el.querySelector('#next-btn')?.addEventListener('click', () => { sfxPage(); startPlate(next); });
  announce(won ? `Plate complete. Score ${score}.` : `Survey over. ${reason}`);
  drawPanels(); updateHud();
}

// ---------------- keyboard ----------------
document.addEventListener('keydown', (e) => {
  if (!game) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { sfxPage(); showAtlas(); return; }
  if (game.over) return;
  const step = e.shiftKey ? 28 : 12;
  if (k.startsWith('arrow')) {
    e.preventDefault();
    game.showCrosshair = true;
    if (k === 'arrowleft') game.crosshair.x -= step;
    if (k === 'arrowright') game.crosshair.x += step;
    if (k === 'arrowup') game.crosshair.y -= step;
    if (k === 'arrowdown') game.crosshair.y += step;
    game.crosshair.x = Math.max(8, Math.min(SHEET_W - 8, game.crosshair.x));
    game.crosshair.y = Math.max(8, Math.min(SHEET_H - 8, game.crosshair.y));
    drawPanels();
  } else if (k === 'enter' || k === ' ') {
    e.preventDefault();
    game.showCrosshair = true;
    mark(game.crosshair.x, game.crosshair.y, document.getElementById('panel-a'));
  } else if (k === 'h') useHint();
  else if (k === 'r') { sfxPage(); startPlate(game.scene, { daily: game.daily }); }
  else if (k === 'z') setZoom(game.zoom >= 2 ? 1 : game.zoom + 0.5, game.crosshair.x, game.crosshair.y);
  else if (k === 'p') togglePause();
  else if (k === 'm') { setMuted(!isMuted()); save.muted = isMuted(); persist(); }
});

// ---------------- screenshot states (?shot=cover|play|play2|results) ----------------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'play' || shot === 'play2' || shot === 'results') {
  difficulty = shot === 'play2' ? 'master' : 'journeyman';
  mode = 'classic';
  const scene = SCENES[shot === 'play2' ? 7 : 0];
  startPlate(scene);
  const preFound = shot === 'results' ? game.edits.length : 3;
  for (let i = 0; i < preFound; i++) game.found.set(i, 17 + i * 22);
  game.elapsed = shot === 'results' ? 162 : 96;
  game.startedAt = performance.now() - game.elapsed * 1000;
  game.wrong = 1; game.hearts = 4; game.combo = preFound;
  game.toast = shot === 'play2'
    ? '✦ The seal has hauled out further west. 6 still hiding.'
    : '✦ The sun has swollen over the harbour. 4 still hiding.';
  drawPanels(); updateHud();
  if (shot === 'results') finishPlate(true);
} else {
  if (shot === 'cover') { // a lived-in atlas for the cover: six plates open, three surveyed
    save.unlocked = 6;
    save.stars = { harbour: 3, mountain: 2, desert: 3 };
    save.best = { harbour: 1103, mountain: 864, desert: 1210 };
  }
  showAtlas();
}
