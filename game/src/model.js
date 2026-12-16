// The Cartographer's Atlas — pure model: seeded RNG, scene derivation, answer key.
//
// Every plate is DATA: a list of parts (id, kind, x, y, size, colour, flip) on a
// 600x450 logical sheet. Panel A is the part list as authored. Panel B is derived
// from A by applying recorded edits ONLY — so the answer key is correct by
// construction, and tools/verify.mjs can re-derive it independently and compare.

export const SHEET_W = 600;
export const SHEET_H = 450;

export const DIFFICULTIES = {
  apprentice: { key: 'apprentice', label: 'Apprentice', diffs: 5, hints: 3, multiplier: 1, time: 240, blurb: '5 differences · 3 hints · gentle changes' },
  journeyman: { key: 'journeyman', label: 'Journeyman', diffs: 7, hints: 2, multiplier: 1.5, time: 180, blurb: '7 differences · 2 hints · subtler ink' },
  master: { key: 'master', label: 'Master Cartographer', diffs: 9, hints: 1, multiplier: 2, time: 150, blurb: '9 differences · 1 hint · the full survey' },
};

export const MODES = {
  classic: { key: 'classic', label: 'Classic', blurb: 'Five hearts. A wrong mark costs one.' },
  relax: { key: 'relax', label: 'Relax', blurb: 'No hearts, no clock. Just the map.' },
  timed: { key: 'timed', label: 'Timed', blurb: 'Beat the survey clock; a wrong mark costs 5 seconds.' },
};

// Published scoring (also printed in-game): 100 per find, +5 per second of par
// time left, -25 per wrong mark, hint ladder 15/30/60, all x difficulty.
export const SCORE = { find: 100, perSecondLeft: 5, wrong: -25, hint: [15, 30, 60] };

export const CHANGE_KINDS = ['colour', 'size', 'move', 'detail', 'gone', 'added'];
export const KIND_LABEL = {
  colour: 'Repainted', size: 'Resized', move: 'Moved',
  detail: 'Detail flipped', gone: 'Vanished', added: 'Newly inked',
};

// Deterministic RNG (mulberry32) — daily puzzle and filler scatter are replayable.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Expand a scene's authored parts with its seeded filler scatter (identical on
// both panels — filler never carries a difference, it is the busy ink changes hide in).
export function expandParts(scene) {
  const parts = scene.parts.map((p) => ({ ...p }));
  if (scene.filler) {
    const rand = rng(hashString(scene.id + ':filler'));
    const { kinds, count, region, colours, size } = scene.filler;
    for (let i = 0; i < count; i++) {
      parts.push({
        id: `filler-${i}`,
        kind: kinds[Math.floor(rand() * kinds.length)],
        x: Math.round(region[0] + rand() * (region[2] - region[0])),
        y: Math.round(region[1] + rand() * (region[3] - region[1])),
        s: Math.round(size[0] + rand() * (size[1] - size[0])),
        c: colours[Math.floor(rand() * colours.length)],
        flip: rand() < 0.5,
        filler: true,
      });
    }
  }
  return parts;
}

// The edits in force at a difficulty: first N of the scene's authored list,
// authored easiest-first so Apprentice sees the bold changes, Master all nine.
export function editsFor(scene, difficultyKey) {
  return scene.edits.slice(0, DIFFICULTIES[difficultyKey].diffs);
}

// Derive panel B's part list from panel A by recorded edits only.
export function deriveB(scene, difficultyKey) {
  const parts = expandParts(scene).map((p) => ({ ...p }));
  for (const edit of editsFor(scene, difficultyKey)) {
    if (edit.kind === 'added') { parts.push({ ...edit.added }); continue; }
    const i = parts.findIndex((p) => p.id === edit.part);
    if (i === -1) throw new Error(`${scene.id}: edit targets missing part ${edit.part}`);
    if (edit.kind === 'gone') parts.splice(i, 1);
    else Object.assign(parts[i], edit.to);
  }
  return parts;
}

// Where a difference is tapped / ringed: centre of the part on whichever panel
// still shows it (midpoint for a move), radius forgiving but never overlapping.
export function hitCircle(scene, edit) {
  const a = expandParts(scene).find((p) => p.id === edit.part);
  if (edit.kind === 'added') return { x: edit.added.x, y: edit.added.y, r: Math.max(26, edit.added.s * 0.95) };
  if (edit.kind === 'gone') return { x: a.x, y: a.y, r: Math.max(26, a.s * 0.95) };
  if (edit.kind === 'move') {
    return { x: (a.x + edit.to.x) / 2, y: (a.y + edit.to.y) / 2, r: Math.max(30, a.s * 0.8 + Math.hypot(edit.to.x - a.x, edit.to.y - a.y) / 2) };
  }
  const s = edit.kind === 'size' ? Math.max(a.s, edit.to.s) : a.s;
  return { x: a.x, y: a.y, r: Math.max(26, s * 0.95) };
}

// Independent A/B comparison used by the verifier (and never by the game itself):
// returns the set of part ids that differ, with what changed about each.
export function diffParts(listA, listB) {
  const mapA = new Map(listA.map((p) => [p.id, p]));
  const mapB = new Map(listB.map((p) => [p.id, p]));
  const out = [];
  for (const [id, a] of mapA) {
    const b = mapB.get(id);
    if (!b) { out.push({ id, change: 'gone' }); continue; }
    const fields = ['kind', 'x', 'y', 's', 'c', 'flip'].filter((f) => (a[f] ?? false) !== (b[f] ?? false));
    if (fields.length) out.push({ id, change: fields.join('+'), fields });
  }
  for (const id of mapB.keys()) if (!mapA.has(id)) out.push({ id, change: 'added' });
  return out;
}

export function scoreRun({ found, seconds, parSeconds, wrong, hintCosts, multiplier }) {
  const base = found * SCORE.find
    + Math.max(0, parSeconds - Math.max(0, seconds)) * SCORE.perSecondLeft
    + wrong * SCORE.wrong
    - hintCosts.reduce((sum, c) => sum + c, 0);
  return Math.max(0, Math.round(base * multiplier));
}

export function starsFor({ wrong, hintsUsed, seconds, parSeconds }) {
  let stars = 3;
  if (wrong >= 2 || hintsUsed >= 2) stars = 2;
  if (wrong >= 4 || seconds > parSeconds) stars = 1;
  return stars;
}

// Daily seeded puzzle: same plate + edit subset for everyone on a given date.
export function dailyPick(scenes, date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const rand = rng(hashString('daily:' + key));
  const scene = scenes[Math.floor(rand() * scenes.length)];
  return { scene, dateKey: key };
}
