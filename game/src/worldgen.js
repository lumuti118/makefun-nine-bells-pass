// worldgen.js — one seed builds the whole pass: 9 connected regions, exactly
// one quest (relic, curse or beast), one true clue, gear before its gate.
import { makeRng, hashSeed, key } from "./rng.js";
import { REGIONS, GEAR, FOES, GATES, RELICS, BEASTS, CURSES, W, H, RW, RH, regionAt } from "./regions.js";

export function generatePass(seedText) {
  const rng = makeRng(seedText);
  const tiles = new Map(); // key -> {glyph, region, wall, hazard, gate, changed}
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = regionAt(x, y);
    const edge = x % RW === 0 || y % RH === 0 || x === W - 1 || y === H - 1;
    let glyph = r.ground;
    if (!edge && rng.chance(0.16)) glyph = rng.pick(r.deco);
    if (!edge && rng.chance(0.045)) glyph = "T"; // pine / pillar: blocks, breaks sight lines
    tiles.set(key(x, y), { x, y, glyph: edge ? "#" : glyph, region: r.n, wall: edge, hazard: null, gate: null, changed: false });
  }
  // Carve the snake path: a gate in every shared wall between consecutive
  // regions, plus two seeded shortcut gates between grid neighbours.
  const gates = [];
  const carve = (x, y, gateDef) => {
    const t = tiles.get(key(x, y));
    t.wall = false; t.glyph = gateDef ? gateDef.tile : "+";
    t.hazard = gateDef ? gateDef.tile : null; t.gate = gateDef || null;
    gates.push({ x, y, def: gateDef });
  };
  const wallBetween = (a, b) => {
    // returns candidate wall tiles on the shared edge of regions a and b
    const out = [];
    if (a.gy === b.gy) { const x = Math.max(a.gx, b.gx) * RW;
      for (let y = a.gy * RH + 2; y < (a.gy + 1) * RH - 2; y++) out.push([x, y]);
    } else { const y = Math.max(a.gy, b.gy) * RH;
      for (let x = a.gx * RW + 3; x < (a.gx + 1) * RW - 3; x++) out.push([x, y]);
    }
    return out;
  };
  for (const g of GATES) {
    const a = REGIONS[g.from - 1], b = REGIONS[g.to - 1];
    const spots = rng.shuffle(wallBetween(a, b));
    carve(spots[0][0], spots[0][1], g);
    carve(spots[1][0], spots[1][1], g); // a second, wider mouth of the same gate
  }
  // Shortcuts: 1-6 and 3-8 walls get a plain door each (the return journey
  // will change one of them; see return-journey.js).
  const shortcuts = [];
  for (const [an, bn] of [[1, 6], [3, 8], [4, 9]]) {
    const spots = rng.shuffle(wallBetween(REGIONS[an - 1], REGIONS[bn - 1]));
    carve(spots[0][0], spots[0][1], null);
    shortcuts.push({ x: spots[0][0], y: spots[0][1], between: [an, bn] });
  }
  const freeIn = (region, taken) => {
    for (let tries = 0; tries < 300; tries++) {
      const x = region.gx * RW + rng.int(2, RW - 3);
      const y = region.gy * RH + rng.int(2, RH - 3);
      const t = tiles.get(key(x, y));
      if (!t.wall && t.glyph !== "T" && !taken.has(key(x, y))) { taken.add(key(x, y)); return { x, y }; }
    }
    return { x: region.gx * RW + 3, y: region.gy * RH + 3 };
  };
  const taken = new Set();
  const start = { x: 3, y: 6 }; taken.add(key(start.x, start.y));
  const exit = { x: 2, y: 6 }; taken.add(key(exit.x, exit.y));
  tiles.get(key(exit.x, exit.y)).glyph = "X";

  // Gear: exactly the 2 pieces each region's ledger names, placed in that region.
  const items = [];
  for (const r of REGIONS) for (const id of r.gear) {
    const p = freeIn(r, taken);
    items.push({ id, ...p, region: r.n, glyph: GEAR[id].glyph, taken: false });
  }
  // Foes: 4 per region, alternating the region's 2 kinds = 36 foes, 18 kinds.
  const foes = [];
  for (const r of REGIONS) for (let i = 0; i < 4; i++) {
    const kind = r.foes[i % 2], p = freeIn(r, taken), base = FOES[kind];
    foes.push({ id: foes.length, kind, name: base.name, glyph: base.glyph, ...p, region: r.n,
      hp: base.hp, maxHp: base.hp, dmg: base.dmg, intent: "stalk", stun: 0, bait: null, alive: true });
  }
  // Exactly one quest per seed, kept at the summit (region 9).
  const questKind = ["relic", "curse", "beast"][hashSeed(seedText) % 3];
  const summit = REGIONS[8];
  const questPos = freeIn(summit, taken);
  const quest = { kind: questKind, x: questPos.x, y: questPos.y, region: 9, done: false,
    name: questKind === "relic" ? rng.pick(RELICS) : questKind === "beast" ? rng.pick(BEASTS) : rng.pick(CURSES),
    hp: questKind === "beast" ? 34 : questKind === "curse" ? 15 : 0 };
  if (questKind === "beast") { // the beast replaces one summit foe: still 36 foes
    const slot = foes.find(f => f.region === 9);
    Object.assign(slot, { kind: "quest-beast", name: quest.name, glyph: "B", x: quest.x, y: quest.y,
      hp: quest.hp, maxHp: quest.hp, dmg: 8 });
    quest.foeId = slot.id;
  }
  // The true clue: generated from the quest's real tile, so it cannot lie.
  const bells = { x: summit.gx * RW + 4, y: summit.gy * RH + 3 };
  const dx = quest.x - bells.x, dy = quest.y - bells.y;
  const receipt = 1000 + (hashSeed(seedText + ":receipt") % 9000);
  const where = `${Math.abs(dx)} steps ${dx >= 0 ? "east" : "west"} and ${Math.abs(dy)} ${dy >= 0 ? "south" : "north"} of the third bell, Region 9`;
  const weak = questKind === "beast" ? "bell-metal bites it for +3; ring, then strike"
    : questKind === "curse" ? "salt halves its toll; strike the bell itself, 15 HP"
    : "its guardian is bell-kin: flank it, frontal strikes ring off";
  const clue = `TRUE CLUE — toll receipt #${receipt}: "${quest.name} waits ${where}. ${weak}."`;
  const objective = questKind === "relic" ? `Recover the ${quest.name} (Region 9), then return to X`
    : questKind === "curse" ? `Break ${quest.name} (Region 9), then return to X`
    : `Drive out ${quest.name} (Region 9), then return to X`;
  return { seed: String(seedText), tiles, gates, shortcuts, start, exit, items, foes, quest, clue, objective, receipt };
}
export const tileAt = (world, x, y) => world.tiles.get(key(x, y));
