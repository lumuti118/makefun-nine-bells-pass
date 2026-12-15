// shots.js — screenshot scenes (?shot=cover|quest|return|end). Each scene puts
// the real game into a real state (same functions play uses) so the four
// screenshots show: the priced encounter, the quest+clue, the changed pass
// on the way back, and death's outcome ledger. No compositing, no mock UI.
import { REGIONS, RW, RH } from "./regions.js";

function freeTile(world, region, near) {
  for (let r = 0; r < 12; r++)
    for (let y = region.gy * RH + 1; y < (region.gy + 1) * RH - 1; y++)
      for (let x = region.gx * RW + 1; x < (region.gx + 1) * RW - 1; x++) {
        if (Math.max(Math.abs(x - near.x), Math.abs(y - near.y)) !== r) continue;
        const t = world.tiles.get(x + "," + y);
        if (!t.wall && t.glyph !== "T" && !t.hazard) return { x, y };
      }
  return near;
}
function dress(state, world, { region, gear, visited, hp, stamina, rations, stones, kills, turn }) {
  const r = REGIONS[region - 1];
  state.player = freeTile(world, r, { x: r.gx * RW + 11, y: r.gy * RH + 6 });
  state.gear = new Set(gear);
  state.visited = new Set(visited);
  state.hp = hp; state.stamina = stamina; state.rations = rations;
  state.stones = stones; state.kills = kills; state.turn = turn;
  for (const item of world.items) if (state.gear.has(item.id)) item.taken = true;
  // Foes in unvisited regions stay home; visited-region foes thin out behind you.
  for (const f of state.foes) if (f.region < region && f.id % 2 === 0) f.alive = false;
}
const EARLY_GEAR = ["waders", "handbell", "ember-boots", "stone-pouch", "lead-cloak",
  "lantern", "glass-shears", "rope-coil", "ice-picks"];

export function applyShot(name, state, world, api) {
  if (name === "cover") {
    dress(state, world, { region: 5, gear: EARLY_GEAR, visited: [1, 2, 3, 4, 5],
      hp: 21, stamina: 6, rations: 2, stones: 4, kills: 11, turn: 87 });
    const harpy = state.foes.find(f => f.kind === "kite-harpy" && f.alive);
    harpy.x = state.player.x + 1; harpy.y = state.player.y; harpy.hp = 7; harpy.intent = "windup";
    const monk = state.foes.find(f => f.kind === "wind-monk" && f.alive);
    monk.x = state.player.x + 3; monk.y = state.player.y - 2; monk.intent = "stalk";
    state.log = [
      "Kite Harpy is WINDING UP — strike, brace, bait or ring: the panel prices all four.",
      "Region 5/9: Wind Galleries — the wind reads your pack first.",
      "Lead Cloak: the wind wall was free. Without it: 4 stamina and pushed back.",
      world.clue,
    ];
  } else if (name === "quest") {
    dress(state, world, { region: 9, gear: [...EARLY_GEAR, "salt-charm", "toll-token",
      "storm-lantern", "thorn-gloves", "bell-knife"], visited: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      hp: 17, stamina: 8, rations: 1, stones: 3, kills: 19, turn: 164 });
    const q = world.quest;
    state.player = freeTile(world, REGIONS[8], { x: q.x - 2, y: q.y });
    if (q.kind === "beast") {
      const beast = state.foes.find(f => f.kind === "quest-beast");
      beast.hp = 19; beast.intent = "windup";
      state.player = { x: beast.x - 1, y: beast.y };
    }
    state.log = [
      `Summit of Nine Bells: ${q.name} — the seed's one quest (${q.kind}).`,
      world.clue,
      "Gear 14/18 carried. Every gate behind you was priced; gear made it free.",
    ];
  } else if (name === "return") {
    dress(state, world, { region: 6, gear: [...EARLY_GEAR, "salt-charm", "toll-token",
      "storm-lantern", "thorn-gloves", "bell-knife", "star-chart"],
      visited: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      hp: 14, stamina: 5, rations: 1, stones: 2, kills: 23, turn: 203 });
    api.finishQuest(`settled the ${world.quest.kind} at the summit`);
    const husk = state.foes.filter(f => f.name === "Risen Bell Husk")[0];
    if (husk) { husk.x = state.player.x + 2; husk.y = state.player.y; husk.intent = "windup"; }
  } else if (name === "end") {
    dress(state, world, { region: 7, gear: [...EARLY_GEAR, "salt-charm", "toll-token",
      "storm-lantern", "thorn-gloves"], visited: [1, 2, 3, 4, 5, 6, 7, 8],
      hp: 0, stamina: 2, rations: 0, stones: 1, kills: 19, turn: 231 });
    const widow = state.foes.find(f => f.kind === "thorn-widow" && f.alive);
    widow.x = state.player.x + 1; widow.y = state.player.y;
    api.endRun(false, "the Thorn Widow's ambush in the Glass Orchard");
  }
  api.recomputeScore();
}
