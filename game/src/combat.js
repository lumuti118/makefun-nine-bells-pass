// combat.js — the ordinary encounter is a priced bet, not a bump.
// Every foe telegraphs its intent one turn early; the panel prices 4 answers
// in real numbers (damage dealt, damage taken, what it costs) before you pick.
import { FOES, GEAR } from "./regions.js";
import { dist } from "./rng.js";

export const INTENT_TEXT = {
  stalk: "stalking closer", windup: "WINDING UP — big hit next turn",
  strike: "striking now", spit: "aiming a spit down its lane",
  heal: "about to mend its kin", thief: "eyeing your rations",
  drain: "tolling: stamina drain next turn", stunned: "stunned, bell still ringing",
  baited: "chasing the bait you threw",
};

export function foeBase(foe) {
  return FOES[foe.kind] || { move: "charge", kind: "beast", weak: "bell-metal bites it for +3" };
}
export function strikeDamage(state, foe) {
  let dmg = 5;
  const base = foeBase(foe);
  if (state.gear.has("bell-knife") && (base.kind === "beast" || base.kind === "bell" || foe.kind === "quest-beast")) dmg += 3;
  if (base.move === "shield" && !state.flanked) dmg = Math.max(1, dmg - 4); // frontal: rings off
  if (foe.stun > 0) dmg += 2;
  return dmg;
}
export function incomingDamage(state, foe) {
  let dmg = foe.intent === "windup" || foe.intent === "strike" ? foe.dmg + 2 : foe.dmg;
  if (foe.stun > 0 || foe.intent === "baited") dmg = 0;
  if (state.bracing) dmg = Math.ceil(dmg / 2);
  if (state.gear.has("lead-cloak") && foeBase(foe).move === "push") dmg = Math.min(dmg, 1);
  return dmg;
}
// The 4 priced choices for the nearest foe. Numbers are computed from the
// live state — gear, terrain behind the foe, rations and stones in the pack.
export function encounterChoices(state, foe, world) {
  const base = foeBase(foe);
  const d = dist(state.player, foe);
  const behind = { x: foe.x + Math.sign(foe.x - state.player.x), y: foe.y + Math.sign(foe.y - state.player.y) };
  const behindTile = world.tiles.get(behind.x + "," + behind.y);
  const hazardBehind = behindTile && ["~", "^", "%"].includes(behindTile.glyph) ? behindTile.glyph : null;
  const strike = strikeDamage(state, foe);
  const taken = incomingDamage(state, foe);
  const baitKind = base.move === "thief" || foeBase(foe).kind === "beast" ? "ration" : "stone";
  return [
    { key: "1", name: d <= 1 ? "Strike" : "Close & strike",
      text: `${strike} dmg${base.move === "shield" && !state.flanked ? " (shield: frontal rings off — flank!)" : ""}, you take ~${taken}` },
    { key: "2", name: "Brace",
      text: `take ${Math.ceil(taken / 2)} not ${taken}, +2 stamina, wind-up spent` },
    { key: "3", name: baitKind === "ration" ? "Throw a ration (bait)" : "Throw a stone",
      text: state[baitKind === "ration" ? "rations" : "stones"] > 0
        ? (baitKind === "ration" ? `chases it 2 turns — walk past (${state.rations} left)`
                                 : `breaks its intent, 2 dmg (${state.stones} left)`)
        : `none left — this door is closed` },
    { key: "4", name: hazardBehind ? `Shove into ${hazardBehind === "~" ? "the water" : hazardBehind === "^" ? "hot scree" : "the thorn"}` : (state.gear.has("handbell") ? "Ring the handbell" : "Shove"),
      text: hazardBehind ? `8 dmg from terrain${state.gear.has("rope-coil") ? ", rope holds you" : ", may slip -2 HP"}`
        : state.gear.has("handbell") ? `stun ${base.kind === "beast" || foe.kind === "quest-beast" ? "2 turns" : "1 turn"}, wakes foes within 4`
        : `push 1 tile, 2 dmg, wind-up broken` },
  ];
}
export function nearestFoe(state, maxDist = 99) {
  let best = null;
  for (const f of state.foes) if (f.alive && dist(state.player, f) <= maxDist)
    if (!best || dist(state.player, f) < dist(state.player, best)) best = f;
  return best;
}
export function gearLedger(state) {
  return Object.entries(GEAR).map(([id, g]) => ({ id, ...g, have: state.gear.has(id) }));
}
