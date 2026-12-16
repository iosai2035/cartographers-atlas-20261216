// Independent verifier for The Cartographer's Atlas.
// Re-derives panel B from panel A + recorded edits, diffs A/B from scratch, and
// asserts the diff equals the declared answer key exactly — for every plate at
// every difficulty. Also: no shared parts, no overlapping hit circles, every
// change kind used, determinism, and daily-pick stability. Run: node tools/verify.mjs
import { SCENES } from '../game/src/scenes.js';
import {
  DIFFICULTIES, CHANGE_KINDS, expandParts, deriveB, editsFor, hitCircle, diffParts, dailyPick,
} from '../game/src/model.js';

let failures = 0;
const check = (ok, msg) => { if (!ok) { failures++; console.error('FAIL', msg); } };
const kindsUsed = new Set();
let totalDiffs = 0;

for (const scene of SCENES) {
  check(scene.edits.length === 9, `${scene.id}: expected 9 authored edits, got ${scene.edits.length}`);
  check(new Set(scene.edits.map((e) => e.label)).size === 9, `${scene.id}: edit labels not unique`);
  check(new Set(scene.edits.map((e) => e.kind)).size >= 4, `${scene.id}: fewer than 4 change kinds on one plate`);
  check(scene.edits.slice(0, 5).some((e) => e.kind === 'gone' || e.kind === 'added'),
    `${scene.id}: Apprentice five should include a vanished or newly-inked difference`);
  const ids = expandParts(scene).map((p) => p.id);
  check(new Set(ids).size === ids.length, `${scene.id}: duplicate part ids`);
  for (const part of expandParts(scene)) {
    check(part.x >= 20 && part.x <= 580 && part.y >= 24 && part.y <= 430,
      `${scene.id}: part ${part.id} off-sheet at ${part.x},${part.y}`);
  }

  for (const diffKey of Object.keys(DIFFICULTIES)) {
    const edits = editsFor(scene, diffKey);
    const a = expandParts(scene);
    const b = deriveB(scene, diffKey);
    const derived = diffParts(a, b);

    // The independent diff must equal the declared edits, part for part.
    check(derived.length === edits.length,
      `${scene.id}/${diffKey}: independent diff has ${derived.length}, declared ${edits.length}`);
    const declaredIds = edits.map((e) => e.part).sort();
    const derivedIds = derived.map((d) => d.id).sort();
    check(JSON.stringify(declaredIds) === JSON.stringify(derivedIds),
      `${scene.id}/${diffKey}: diff ids ${derivedIds} != declared ${declaredIds}`);
    for (const edit of edits) {
      kindsUsed.add(edit.kind);
      const d = derived.find((x) => x.id === edit.part);
      if (!d) continue;
      if (edit.kind === 'gone' || edit.kind === 'added') {
        check(d.change === edit.kind, `${scene.id}/${diffKey}: ${edit.part} should be ${edit.kind}, diff says ${d.change}`);
      } else {
        const field = { colour: 'c', size: 's', move: 'x', detail: 'flip' }[edit.kind];
        check(d.fields.includes(field),
          `${scene.id}/${diffKey}: ${edit.part} ${edit.kind} edit did not change ${field} (diff: ${d.change})`);
      }
    }

    // No two differences share a part; no hit circles overlap (one tap = one answer).
    check(new Set(declaredIds).size === declaredIds.length, `${scene.id}/${diffKey}: shared part`);
    const circles = edits.map((e) => ({ id: e.part, ...hitCircle(scene, e) }));
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) {
        const d = Math.hypot(circles[i].x - circles[j].x, circles[i].y - circles[j].y);
        check(d >= circles[i].r + circles[j].r - 6,
          `${scene.id}/${diffKey}: hit circles overlap: ${circles[i].id} & ${circles[j].id} (${d.toFixed(0)}px apart, radii ${circles[i].r.toFixed(0)}+${circles[j].r.toFixed(0)})`);
      }
      check(circles[i].r >= 26, `${scene.id}/${diffKey}: ${circles[i].id} hit radius under 26px`);
    }

    // Determinism: deriving twice gives byte-identical panels.
    check(JSON.stringify(deriveB(scene, diffKey)) === JSON.stringify(b),
      `${scene.id}/${diffKey}: derivation not deterministic`);
  }
  totalDiffs += scene.edits.length;
  console.log(`ok ${scene.id}: ${expandParts(scene).length} parts, 9 edits, all difficulties verified`);
}

for (const kind of CHANGE_KINDS) check(kindsUsed.has(kind), `change kind never used: ${kind}`);
const d1 = dailyPick(SCENES, new Date(2026, 11, 16));
const d2 = dailyPick(SCENES, new Date(2026, 11, 16));
check(d1.scene.id === d2.scene.id && d1.dateKey === d2.dateKey, 'daily pick not stable');

console.log(`\n${SCENES.length} plates · ${totalDiffs} authored differences · kinds used: ${[...kindsUsed].join(', ')}`);
if (failures) { console.error(`${failures} FAILURE(S)`); process.exit(1); }
console.log('ALL CHECKS PASSED — answer key correct by construction and by independent diff.');
