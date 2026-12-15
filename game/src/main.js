// main.js — run state and keyboard turns. One key = one turn; foes answer.
// Death ends the run and reports its outcome; finishing the quest changes
// the pass (return-journey.js) and the run ends at the exit, or not at all.
import { generatePass, tileAt } from "./worldgen.js";
import { REGIONS, GEAR, regionAt } from "./regions.js";
import { makeRng, clamp, dist, key } from "./rng.js";
import { foeBase, strikeDamage, incomingDamage, nearestFoe } from "./combat.js";
import { changeThePass } from "./return-journey.js";
import { render } from "./render.js";
import { applyShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const seed = params.get("seed") || "42";
const world = generatePass(seed);
const rng = makeRng(seed + ":run");
export const state = {
  seed, player: { ...world.start }, prevPlayer: { ...world.start },
  hp: 30, maxHp: 30, stamina: 10, maxStamina: 10, rations: 3, stones: 5,
  gear: new Set(), foes: world.foes, visited: new Set([1]), turn: 0,
  kills: 0, score: 0, phase: "outbound", over: false, bracing: false,
  flanked: false, windReversed: false, passChanges: [], banner: null,
  outcomeHtml: "", log: [
    `Seed ${seed}: ${world.objective}.`,
    world.clue,
    "Gear before its gate: waders in Region 1 ford the river to Region 2.",
  ],
};
const els = Object.fromEntries(["map", "seedline", "vitals", "quest", "encounter", "gear", "log", "banner", "outcome"]
  .map(id => [id, document.getElementById(id)]));
els.labels = document.getElementById("regionlabels");
const say = (m) => { state.log.unshift(m); state.log = state.log.slice(0, 30); };
const foeAt = (x, y) => state.foes.find(f => f.alive && f.x === x && f.y === y);
const gearCovers = (tile) => [...state.gear].some(id => GEAR[id].gate === tile);

function recomputeScore() {
  state.score = state.kills * 25 + state.gear.size * 40 + state.visited.size * 30
    + (world.quest.done ? 500 : 0) + (state.phase === "won" ? 500 : 0) - state.turn;
}
function hurt(n, why) {
  state.hp -= n; say(`${why}: -${n} HP (${Math.max(0, state.hp)}/${state.maxHp}).`);
  if (state.hp <= 0) endRun(false, why);
}
function endRun(won, cause) {
  if (state.over) return;
  state.over = true; state.phase = won ? "won" : "dead"; recomputeScore();
  const q = world.quest;
  state.outcomeHtml = `<h2>${won ? "THE MOUNTAIN LETS YOU GO" : "DEATH ENDS THE RUN"}</h2>
    <div>${won ? `You settled the ${q.kind} — ${q.name} — and crossed the changed pass home.`
      : `Killed by ${cause} in Region ${regionAt(state.player.x, state.player.y).n}, ${regionAt(state.player.x, state.player.y).name}. The ${q.kind} (${q.name}) keeps the summit.`}</div>
    <table>
      <tr><td>Seed</td><td>${state.seed}</td></tr>
      <tr><td>Quest</td><td>${q.kind}: ${q.name} — ${q.done ? "settled" : "unsettled"}</td></tr>
      <tr><td>Turns survived</td><td>${state.turn}</td></tr>
      <tr><td>Regions reached</td><td>${state.visited.size}/9</td></tr>
      <tr><td>Gear carried</td><td>${state.gear.size}/18</td></tr>
      <tr><td>Foes felled</td><td>${state.kills}</td></tr>
      <tr><td>Pass changed</td><td>${state.passChanges.length ? state.passChanges.join("; ") : "never — you did not turn back"}</td></tr>
      <tr><td>Score</td><td>${state.score}</td></tr>
    </table>
    <div>Press <b>N</b> for a new seed, <b>S</b> to replay a seed. Same seed = same pass, same quest, same true clue.</div>`;
  say(won ? "Victory: home through the changed pass." : `Death: ${cause}. Run over.`);
}
function finishQuest(how) {
  if (world.quest.done) return;
  world.quest.done = true; state.phase = "return";
  const changes = changeThePass(state, world, makeRng(seed + ":return"));
  state.banner = `<b>QUEST SETTLED — ${how}.</b><br>THE PASS HAS CHANGED: ${changes.join(" · ")}.<br>Return to X in Region 1. Press any key to walk.`;
  say(`Quest settled: ${how}. Return to X — the pass has changed.`);
  changes.forEach(c => say("Changed: " + c));
  recomputeScore();
}
function killFoe(foe, how) {
  foe.alive = false; state.kills++;
  say(`${foe.name} felled (${how}). Kills ${state.kills}.`);
  if (foe.kind === "quest-beast") finishQuest(`drove out ${foe.name}`);
  recomputeScore();
}
function damageFoe(foe, n, how) {
  foe.hp -= n; say(`${how}: ${foe.name} -${n} HP (${Math.max(0, foe.hp)}/${foe.maxHp}).`);
  if (foe.hp <= 0) killFoe(foe, how);
}
function pickup() {
  const item = world.items.find(i => !i.taken && i.x === state.player.x && i.y === state.player.y);
  if (!item) return;
  item.taken = true; state.gear.add(item.id);
  if (item.id === "stone-pouch") state.stones += 6;
  if (item.id === "pilgrim-flask") state.flask = 2;
  say(`Gear ${state.gear.size}/18: ${GEAR[item.id].name} — ${GEAR[item.id].use}.`);
  recomputeScore();
}
function stepOnto(x, y) {
  const t = tileAt(world, x, y);
  state.prevPlayer = { ...state.player };
  state.player = { x, y };
  const region = regionAt(x, y);
  if (!state.visited.has(region.n)) {
    state.visited.add(region.n);
    say(`Region ${region.n}/9: ${region.name} — ${region.note}.`);
  }
  if (t.hazard && !gearCovers(t.hazard)) {
    const cost = t.gate ? t.gate.cost : 2;
    if (t.hazard === "=") {
      state.stamina = Math.max(0, state.stamina - cost);
      say(`${t.gate ? t.gate.name : "Wind"} without ${t.gate ? GEAR[t.gate.gear].name : "a lead cloak"}: -${cost} stamina.`);
    } else hurt(cost, `${t.gate ? t.gate.name : "Hazard " + t.hazard} without the right gear (${t.gate ? t.gate.price : "priced in HP"})`);
  } else if (t.gate) say(`${t.gate.name}: your ${GEAR[t.gate.gear].name} makes it free.`);
  pickup();
  if (world.quest.kind === "relic" && !world.quest.done && x === world.quest.x && y === world.quest.y)
    finishQuest(`recovered the ${world.quest.name}`);
  if (t.glyph === "X") {
    if (state.phase === "return") endRun(true, "home");
    else say("The exit is shut: settle the quest first, then the mountain lets you leave.");
  }
  if (state.windReversed && region.n === 5 && !state.gear.has("lead-cloak")) {
    const nx = x + 1, nt = tileAt(world, nx, y);
    if (nt && !nt.wall && !foeAt(nx, y)) { state.player.x = nx; say("Reversed wind shoves you east. The lead cloak would hold you."); }
  }
}
function tryMove(dx, dy) {
  const x = state.player.x + dx, y = state.player.y + dy;
  const t = tileAt(world, x, y);
  if (!t) return false;
  const foe = foeAt(x, y);
  if (foe) { // bump = strike, priced in the encounter panel
    state.flanked = dx !== 0 && dy !== 0;
    damageFoe(foe, strikeDamage(state, foe), state.flanked ? "Flanking strike" : "Strike");
    return true;
  }
  if (world.quest.kind === "curse" && !world.quest.done && x === world.quest.x && y === world.quest.y) {
    world.quest.hp -= 5;
    say(`You strike ${world.quest.name}: -5 HP (${Math.max(0, world.quest.hp)}/15). It tolls back.`);
    const drain = state.gear.has("salt-charm") ? 1 : 3;
    state.stamina = Math.max(0, state.stamina - drain);
    if (world.quest.hp <= 0) finishQuest(`broke ${world.quest.name}`);
    return true;
  }
  if (t.wall || t.glyph === "T") {
    if (t.wall && state.gear.has("ice-picks") && state.stamina >= 3) {
      state.stamina -= 3; say("Ice picks: you climb the wall tile (-3 stamina).");
      stepOnto(x, y); return true;
    }
    say(t.glyph === "T" ? "A pine blocks you — it also breaks spit lanes." : "Rock wall. Gates are the gold tiles; ice picks climb.");
    return false;
  }
  stepOnto(x, y);
  return true;
}

// ---- the 4 priced answers (keys 1-4), matching combat.js encounterChoices ----
function act(choice) {
  const foe = nearestFoe(state, 6);
  if (!foe) { say("No foe in reach — the choice panel prices the nearest one."); return false; }
  const base = foeBase(foe), d = dist(state.player, foe);
  if (choice === 1) {
    if (d > 1) { // close the distance instead of whiffing
      return tryMove(Math.sign(foe.x - state.player.x), Math.sign(foe.y - state.player.y));
    }
    state.flanked = state.player.x !== foe.x && state.player.y !== foe.y;
    damageFoe(foe, strikeDamage(state, foe), state.flanked ? "Flanking strike" : "Strike");
  } else if (choice === 2) {
    state.bracing = true;
    state.stamina = clamp(state.stamina + 2, 0, state.maxStamina);
    say(`You brace behind your pack: incoming halved, +2 stamina. ${foe.name} spends its wind-up.`);
  } else if (choice === 3) {
    const baitKind = base.move === "thief" || base.kind === "beast" ? "ration" : "stone";
    if (baitKind === "ration") {
      if (state.rations <= 0) { say("No rations left to bait with."); return false; }
      state.rations--; foe.intent = "baited"; foe.baitTurns = 2;
      foe.bait = { x: foe.x + Math.sign(foe.x - state.player.x) * 2, y: foe.y };
      say(`Ration thrown: ${foe.name} chases it for 2 turns. Walk past free. (${state.rations} rations left)`);
    } else {
      if (state.stones <= 0) { say("No stones left."); return false; }
      state.stones--; foe.intent = "stalk";
      damageFoe(foe, 2, "Stone throw (aim broken)");
    }
  } else if (choice === 4) {
    const behind = { x: foe.x + Math.sign(foe.x - state.player.x), y: foe.y + Math.sign(foe.y - state.player.y) };
    const bt = tileAt(world, behind.x, behind.y);
    const hazardBehind = bt && ["~", "^", "%"].includes(bt.glyph);
    if (d <= 1 && hazardBehind) {
      if (!bt.wall && !foeAt(behind.x, behind.y)) { foe.x = behind.x; foe.y = behind.y; }
      damageFoe(foe, 8, `Shoved into ${bt.glyph === "~" ? "the water" : bt.glyph === "^" ? "hot scree" : "the thorn"}`);
      if (!state.gear.has("rope-coil") && bt.glyph === "~" && rng.chance(0.5)) hurt(2, "You slip on the wet stone");
    } else if (state.gear.has("handbell") || state.gear.has("bell-clapper")) {
      const big = state.gear.has("bell-clapper");
      let stunned = 0;
      for (const f of state.foes) if (f.alive && dist(state.player, f) <= (big ? 5 : 3)) {
        f.stun = Math.max(f.stun, foeBase(f).kind === "beast" || f.kind === "quest-beast" ? 2 : 1);
        f.intent = "stunned"; stunned++;
      }
      say(`You ring the ${big ? "ninth bell clapper" : "handbell"}: ${stunned} foe(s) stunned — and every foe within 4 tiles now knows your name.`);
      for (const f of state.foes) if (f.alive && f.stun === 0 && dist(state.player, f) <= 4) f.alerted = true;
    } else if (d <= 1) {
      if (bt && !bt.wall && !foeAt(behind.x, behind.y)) { foe.x = behind.x; foe.y = behind.y; }
      foe.intent = "stalk";
      damageFoe(foe, 2, "Shove (wind-up broken)");
    } else { say("Too far to shove or ring at — close in, or throw."); return false; }
  }
  return true;
}
// ---- foe phase: intents execute, then new intents are telegraphed ----
function foeStep(foe, tx, ty) {
  const options = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
    .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
    .filter(p => { const t = tileAt(world, p.x, p.y);
      return t && !t.wall && t.glyph !== "T" && !foeAt(p.x, p.y) &&
        !(p.x === state.player.x && p.y === state.player.y); })
    .sort((a, b) => dist(a, { x: tx, y: ty }) - dist(b, { x: tx, y: ty }));
  if (options.length && dist(options[0], { x: tx, y: ty }) < dist(foe, { x: tx, y: ty })) {
    foe.x = options[0].x; foe.y = options[0].y;
  }
}
function foePhase() {
  for (const foe of state.foes) {
    if (!foe.alive || state.over) continue;
    const d = dist(state.player, foe), base = foeBase(foe);
    if (foe.stun > 0) { foe.stun--; foe.intent = foe.stun > 0 ? "stunned" : "stalk"; continue; }
    if (foe.intent === "baited") {
      if (foe.bait) foeStep(foe, foe.bait.x, foe.bait.y);
      if (--foe.baitTurns <= 0) foe.intent = "stalk";
      continue;
    }
    if (d > 8 && !foe.alerted) { foe.intent = "stalk"; continue; }
    if (foe.intent === "windup") {
      if (d <= 1) hurt(incomingDamage(state, foe), `${foe.name} lands its wound-up hit`);
      else if (d <= 2 && (base.move === "lunge" || base.move === "charge")) {
        foeStep(foe, state.player.x, state.player.y);
        hurt(Math.max(1, incomingDamage(state, foe) - 2), `${foe.name} lunges after you`);
      } else say(`${foe.name} ${base.move === "charge" ? "charges the tile you left — empty air" : "swings at where you were"}. Stepping aside worked.`);
      foe.intent = "stalk"; continue;
    }
    if (foe.intent === "spit") {
      const aligned = foe.x === state.player.x || foe.y === state.player.y;
      if (aligned && d <= 5) hurt(state.bracing ? Math.ceil(foe.dmg / 2) : foe.dmg, `${foe.name} spits down the lane`);
      else say(`${foe.name}'s spit splashes where the lane was. Breaking line of sight worked.`);
      foe.intent = "stalk"; continue;
    }
    if (foe.intent === "heal") {
      const ally = state.foes.filter(f => f.alive && f !== foe && f.hp < f.maxHp && dist(f, foe) <= 4)
        .sort((a, b) => a.hp - b.hp)[0];
      if (ally) { ally.hp = Math.min(ally.maxHp, ally.hp + 5); say(`${foe.name} mends ${ally.name} +5 HP. Kill or bait the healer first.`); }
      foe.intent = "stalk"; continue;
    }
    if (foe.intent === "drain") {
      const drain = state.gear.has("salt-charm") ? 1 : 3;
      state.stamina = Math.max(0, state.stamina - drain);
      say(`${foe.name} tolls: -${drain} stamina${state.gear.has("salt-charm") ? " (salt halves it)" : ""}.`);
      foe.intent = "stalk"; continue;
    }
    if (foe.intent === "thief" && d <= 1) {
      if (state.gear.has("toll-token") && foe.kind === "toll-wight") {
        state.gear.delete("toll-token"); foe.intent = "baited"; foe.baitTurns = 99;
        foe.bait = { x: foe.x + 4, y: foe.y };
        say("The toll token settles the wight. It leaves, counting. No blood, no ration lost.");
      } else if (state.rations > 0) {
        state.rations--; foe.intent = "baited"; foe.baitTurns = 3;
        foe.bait = { x: foe.x - Math.sign(foe.x - state.player.x) * 3, y: foe.y };
        say(`${foe.name} steals a ration and flees (${state.rations} left). Baiting it first was cheaper.`);
      } else { hurt(foe.dmg, `${foe.name} finds no ration and takes it in flesh`); foe.intent = "stalk"; }
      continue;
    }
    // stalk: move, then telegraph next turn's intent
    if (base.move === "heal") {
      const ally = state.foes.find(f => f.alive && f !== foe && f.hp < f.maxHp && dist(f, foe) <= 4);
      if (ally) { foe.intent = "heal"; continue; }
    }
    if (d > 1) foeStep(foe, state.player.x, state.player.y);
    const nd = dist(state.player, foe);
    const aligned = foe.x === state.player.x || foe.y === state.player.y;
    foe.intent = nd <= 1 ? (base.move === "thief" ? "thief" : base.move === "drain" ? "drain" : "windup")
      : base.move === "spit" && aligned && nd <= 5 ? "spit"
      : base.move === "drain" && nd <= 3 ? "drain" : "stalk";
  }
  state.bracing = false;
}
function takeTurn(acted) {
  if (!acted || state.over) { draw(); return; }
  state.turn++;
  state.stamina = clamp(state.stamina + (state.turn % 3 === 0 ? 1 : 0), 0, state.maxStamina);
  foePhase();
  recomputeScore();
  draw();
}
function draw() {
  const foe = nearestFoe(state, 6);
  state.flanked = !!foe && state.player.x !== foe.x && state.player.y !== foe.y;
  render(state, world, els);
}
// ---- input: keyboard turns first, click-to-step as a courtesy ----
const MOVES = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0],
  w: [0,-1], s: [0,1], a: [-1,0], d: [1,0], k: [0,-1], j: [0,1], h: [-1,0], l: [1,0],
  y: [-1,-1], u: [1,-1], b: [-1,1], n: [1,1] };
addEventListener("keydown", (e) => {
  if (e.key === "N" && e.shiftKey) { location.search = "?seed=" + Math.floor(Math.random() * 900000 + 1000); return; }
  if (e.key === "S" && e.shiftKey) {
    const s = prompt("Seed (same seed = same pass, quest and true clue):", seed);
    if (s) location.search = "?seed=" + encodeURIComponent(s);
    return;
  }
  if (state.banner) { state.banner = null; draw(); return; }
  if (state.over) return;
  if (e.key === "?") {
    state.banner = "<b>HOW TO CROSS</b><br>9 regions snake to the summit. Gear found in a region makes the next gate free; without it the gate prices you in HP. Foes telegraph intent — answer with [1] strike, [2] brace, [3] bait/throw, [4] shove/ring. Settle the one quest, then return through the changed pass to X. Death ends the run.<br>Press any key.";
    draw(); return;
  }
  if (["1", "2", "3", "4"].includes(e.key)) { takeTurn(act(Number(e.key))); return; }
  if (e.key === ".") { state.stamina = clamp(state.stamina + 1, 0, state.maxStamina); say("You wait a turn, breathing thin air (+1 stamina)."); takeTurn(true); return; }
  if (e.key === "e") {
    if (state.flask > 0 && state.hp < state.maxHp - 6) {
      state.flask--; state.hp = Math.min(state.maxHp, state.hp + 12);
      say(`Pilgrim's flask: +12 HP (${state.flask} drinks left). It costs the turn.`);
    } else if (state.rations > 0) {
      state.rations--; state.hp = Math.min(state.maxHp, state.hp + 8);
      say(`Ration eaten: +8 HP (${state.rations} left). Foes do not wait politely.`);
    } else { say("Nothing to eat or drink. The pass prices that too."); draw(); return; }
    takeTurn(true); return;
  }
  const move = MOVES[e.key];
  if (move) { e.preventDefault(); takeTurn(tryMove(move[0], move[1])); }
});
els.map.addEventListener("click", (e) => {
  if (state.over || state.banner) return;
  const rect = els.map.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left - 4) / 12), y = Math.floor((e.clientY - rect.top - 4) / 17);
  const dx = Math.sign(x - state.player.x), dy = Math.sign(y - state.player.y);
  if (dx || dy) takeTurn(tryMove(dx, dy));
});
// Screenshot scenes set up real states through the same functions play uses.
if (params.get("shot")) applyShot(params.get("shot"), state, world, { say, finishQuest, endRun, hurt, recomputeScore });
recomputeScore();
draw();
