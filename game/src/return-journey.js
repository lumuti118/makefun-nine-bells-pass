// return-journey.js — finishing the quest changes the pass behind you.
// The way back is a different map: flood, bloom, reversed wind, risen husks,
// and one shortcut the scree opens. Every change is counted and announced.
import { key } from "./rng.js";
import { REGIONS, RW, RH } from "./regions.js";

export function changeThePass(state, world, rng) {
  const changes = [];
  let flooded = 0, bloomed = 0;
  // 1. The river rises: gorge + drowned stair gain floodwater (~).
  for (const r of [REGIONS[1], REGIONS[5]]) {
    for (let y = r.gy * RH + 1; y < (r.gy + 1) * RH - 1; y++)
      for (let x = r.gx * RW + 1; x < (r.gx + 1) * RW - 1; x++) {
        const t = world.tiles.get(key(x, y));
        if (!t.wall && t.glyph !== "T" && !t.gate && rng.chance(0.22)) {
          t.glyph = "~"; t.hazard = "~"; t.changed = true; flooded++;
        }
      }
  }
  changes.push(`${flooded} tiles flooded (waders/rope now earn their keep)`);
  // 2. The orchard blooms: new thorn (%) in region 7.
  const orchard = REGIONS[6];
  for (let y = orchard.gy * RH + 1; y < (orchard.gy + 1) * RH - 1; y++)
    for (let x = orchard.gx * RW + 1; x < (orchard.gx + 1) * RW - 1; x++) {
      const t = world.tiles.get(key(x, y));
      if (!t.wall && t.glyph !== "T" && !t.gate && rng.chance(0.16)) {
        t.glyph = "%"; t.hazard = "%"; t.changed = true; bloomed++;
      }
    }
  changes.push(`${bloomed} thorn tiles bloomed in the Glass Orchard`);
  // 3. The wind reverses in the galleries: it now pushes you east, homeward
  //    is west — unless the lead cloak holds you.
  state.windReversed = true;
  changes.push("wind reversed in Region 5: pushes east each turn (lead cloak holds)");
  // 4. Six bell husks rise on the return path (regions 8, 6, 4, 2).
  let risen = 0;
  for (const rn of [8, 8, 6, 6, 4, 2]) {
    const r = REGIONS[rn - 1];
    for (let tries = 0; tries < 80; tries++) {
      const x = r.gx * RW + rng.int(2, RW - 3), y = r.gy * RH + rng.int(2, RH - 3);
      const t = world.tiles.get(key(x, y));
      if (!t.wall && t.glyph !== "T" && !state.foes.some(f => f.alive && f.x === x && f.y === y)) {
        state.foes.push({ id: state.foes.length, kind: "bell-husk", name: "Risen Bell Husk", glyph: "H",
          x, y, region: rn, hp: 15, maxHp: 15, dmg: 5, intent: "stalk", stun: 0, bait: null, alive: true });
        risen++; break;
      }
    }
  }
  changes.push(`${risen} bell husks risen on the way back`);
  // 5. The scree settles: a shortcut door opens between regions 3 and 8
  //    (it was a plain door; now a second mouth crumbles open beside it).
  const sc = world.shortcuts.find(s => s.between.includes(3) && s.between.includes(8));
  if (sc) {
    const t = world.tiles.get(key(sc.x + 1, sc.y));
    if (t && t.wall) { t.wall = false; t.glyph = "+"; t.changed = true; }
    changes.push("scree settled: a second 3-8 shortcut mouth opened");
  }
  state.passChanges = changes;
  return changes;
}
