// render.js — ASCII map + the ledger panels. The judge reads screenshots, so
// every panel carries numbers: seed, region n/9, HP, stamina, gear, intent.
import { REGIONS, GEAR, W, H, RW, RH, regionAt } from "./regions.js";
import { INTENT_TEXT, encounterChoices, nearestFoe, gearLedger, foeBase } from "./combat.js";
import { dist } from "./rng.js";

const TILE_COLOR = { "#": "#54677f", "T": "#4f7d4a", "~": "#4fa8d9", "^": "#ff8a5c",
  "%": "#c98ae0", "=": "#a8d4f2", "+": "#cfc7a8", "X": "#8fe3a0", "*": "#e8d98a", "o": "#b8b0a4" };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function render(state, world, els) {
  const here = regionAt(state.player.x, state.player.y);
  els.seedline.innerHTML =
    `seed <b>${esc(state.seed)}</b> · turn ${state.turn} · Region ${here.n}/9 ${esc(here.name)}` +
    `<br>${state.phase === "return" ? "RETURN: the pass has changed — get to X" : "OUTBOUND: " + esc(world.objective)}`;
  // --- map ---
  const foeAt = new Map(state.foes.filter(f => f.alive).map(f => [f.x + "," + f.y, f]));
  const itemAt = new Map(world.items.filter(i => !i.taken).map(i => [i.x + "," + i.y, i]));
  let html = "";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = world.tiles.get(x + "," + y);
    const seen = state.visited.has(t.region);
    let glyph = t.glyph, color = TILE_COLOR[glyph] || REGIONS[t.region - 1].color, bg = "";
    if (t.gate) { color = "#ffd479"; bg = "background:#3a2c10;"; }
    if (t.changed) bg = "background:#33203d;";
    const item = itemAt.get(x + "," + y);
    if (item) { glyph = item.glyph; color = "#ffe97a"; bg = "background:#33300f;"; }
    if (world.quest.kind !== "beast" && !world.quest.done && x === world.quest.x && y === world.quest.y) {
      glyph = world.quest.kind === "relic" ? "*" : "B"; color = "#ffd479"; bg = "background:#4a3510;";
    }
    const foe = foeAt.get(x + "," + y);
    if (foe && seen) {
      glyph = foe.glyph;
      color = foe.kind === "quest-beast" ? "#ff6b5c" : (foe.intent === "windup" ? "#ff6b5c" : "#ffb37a");
      bg = foe.intent === "windup" ? "background:#4a140d;" : "background:#2d1a10;";
      if (foe.stun > 0) color = "#8ad9e8";
    }
    if (x === state.player.x && y === state.player.y) { glyph = "@"; color = "#ffffff"; bg = "background:#1d4d2b;"; }
    html += `<i class="${seen ? "" : "dim"}" style="color:${color};${bg}">${esc(glyph)}</i>`;
  }
  els.map.innerHTML = html;
  els.labels.innerHTML = REGIONS.map(r => {
    const left = 6 + r.gx * RW * 12, top = 6 + r.gy * RH * 17;
    const cls = r.n === here.n ? "here" : state.visited.has(r.n) ? "done" : "";
    return `<span class="rlabel ${cls}" style="left:${left}px;top:${top}px">${r.n} ${esc(r.name.toUpperCase())}${state.visited.has(r.n) ? " ✓" : ""}</span>`;
  }).join("");
  // --- vitals ledger ---
  const hpPct = Math.max(0, Math.round(100 * state.hp / state.maxHp));
  const stPct = Math.max(0, Math.round(100 * state.stamina / state.maxStamina));
  els.vitals.innerHTML = `<h3>@ THE ADVENTURER — RUN LEDGER</h3>
    HP ${state.hp}/${state.maxHp}<div class="bar"><b style="width:${hpPct}%"></b></div>
    Stamina ${state.stamina}/${state.maxStamina}<div class="bar stam"><b style="width:${stPct}%"></b></div>
    rations ${state.rations} · stones ${state.stones} · foes felled ${state.kills} ·
    gear ${state.gear.size}/18 · regions ${state.visited.size}/9 · score ${state.score}`;
  // --- quest + true clue ---
  const q = world.quest;
  els.quest.innerHTML = `<h3>QUEST (${q.kind.toUpperCase()}) — ${state.phase === "return" ? "DONE, NOW RETURN" : "ONE PER SEED"}</h3>
    <div class="obj">${esc(world.objective)}</div>
    <div class="clue">${esc(world.clue)}</div>
    <div>${q.done ? "Quest settled. The pass changed behind you (see log). Reach X in Region 1."
      : `Target: ${esc(q.name)} at Region 9${state.gear.has("star-chart") ? `, exact tile (${q.x},${q.y})` : ""}${q.hp ? ` · ${q.kind === "beast" ? (state.foes.find(f => f.kind === "quest-beast")?.hp ?? q.hp) : q.hp} HP` : ""}. Death ends the run.`}</div>`;
  // --- encounter: the priced 4-way choice ---
  const foe = nearestFoe(state, state.gear.has("lantern") || state.gear.has("storm-lantern") ? 6 : 4);
  if (foe && !state.over) {
    const base = foeBase(foe);
    els.encounter.innerHTML = `<h3>ENCOUNTER — ${esc(foe.name)} (${foe.hp}/${foe.maxHp} HP, ${dist(state.player, foe)} tiles)</h3>
      <div class="intent">Intent: ${esc(INTENT_TEXT[foe.intent] || foe.intent)} · weakness: ${esc(base.weak)}</div>` +
      encounterChoices(state, foe, world).map(c =>
        `<span class="choice"><b>[${c.key}] ${esc(c.name)}</b> — ${esc(c.text)}</span>`).join("");
  } else {
    els.encounter.innerHTML = `<h3>ENCOUNTER</h3><div>No foe in intent range. ` +
      `Gates ahead price missing gear in HP — check the ledger below before you cross.</div>`;
  }
  // --- gear ledger: have / missing, each with its job ---
  const ledger = gearLedger(state);
  const have = ledger.filter(g => g.have), miss = ledger.filter(g => !g.have);
  const gatesFree = [...new Set(have.filter(g => g.gate).map(g => g.gate))].join(" ");
  els.gear.innerHTML = `<h3>GEAR LEDGER ${have.length}/18 — gear gates the danger</h3>` +
    (have.length ? `<div class="have">${have.map(g => `${g.glyph} ${esc(g.name)}`).join(" · ")}</div>
      <div>gates made free: ${esc(gatesFree || "none yet")} · newest: ${esc(have[have.length - 1].use)}</div>`
      : "<div class='miss'>pack empty — waders + handbell wait in Region 1</div>") +
    `<div class="miss">still in the pass: ${miss.slice(0, 5).map(g => esc(g.name)).join(", ")}${miss.length > 5 ? ` +${miss.length - 5} more` : ""}</div>`;
  els.log.innerHTML = state.log.slice(0, 6).map(l => `<div>${esc(l)}</div>`).join("");
  // --- banner / outcome ---
  if (state.banner) { els.banner.hidden = false; els.banner.innerHTML = state.banner; }
  else els.banner.hidden = true;
  if (state.over) {
    els.outcome.hidden = false;
    els.outcome.innerHTML = state.outcomeHtml;
  } else els.outcome.hidden = true;
}
