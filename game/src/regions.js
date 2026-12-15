// regions.js — the counted ledger of the pass: 9 named regions in a snake,
// 18 pieces of gear (2 per region), 18 foe kinds (2 per region), 5 hazard gates.
// Every number in the title is counted from these tables, never invented.

export const COLS = 3, ROWS = 3, RW = 22, RH = 12;
export const W = COLS * RW, H = ROWS * RH; // 66 x 36 tiles

// Snake order: 1-2-3 across the top, 4-5-6 back across the middle, 7-8-9 to the summit.
export const REGIONS = [
  { n: 1, gx: 0, gy: 0, name: "Lantern Steps", ground: ".", deco: [",", ",", "'", "T"],
    color: "#7fae6d", wall: "#4a6b4f", note: "pine steps, toll sign, the way home",
    foes: ["moss-hound", "lantern-moth"], gear: ["waders", "handbell"] },
  { n: 2, gx: 1, gy: 0, name: "Tollbridge Gorge", ground: ".", deco: ["~", ",", ":", "T"],
    color: "#6db3ae", wall: "#3f6b6e", note: "a river that charges in rations",
    foes: ["toll-wight", "river-eel"], gear: ["ember-boots", "stone-pouch"] },
  { n: 3, gx: 2, gy: 0, name: "Ember Scree", ground: ":", deco: ["^", ":", ".", "*"],
    color: "#d98a4b", wall: "#7a4a2b", note: "hot stones, hotter tempers",
    foes: ["cinder-imp", "scree-ram"], gear: ["lead-cloak", "lantern"] },
  { n: 4, gx: 2, gy: 1, name: "Salt Chapel", ground: ".", deco: ["+", ",", ":", "'"],
    color: "#cfc7a8", wall: "#6e6852", note: "nine bells, one of them wrong",
    foes: ["bell-husk", "salt-acolyte"], gear: ["glass-shears", "rope-coil"] },
  { n: 5, gx: 1, gy: 1, name: "Wind Galleries", ground: ".", deco: ["=", ",", "'", "-"],
    color: "#9fc6e8", wall: "#4a6285", note: "the wind reads your pack first",
    foes: ["kite-harpy", "wind-monk"], gear: ["ice-picks", "salt-charm"] },
  { n: 6, gx: 0, gy: 1, name: "Drowned Stair", ground: ",", deco: ["~", ",", ":", "'"],
    color: "#5f8fc4", wall: "#33506e", note: "steps that go down into weather",
    foes: ["drowned-pilgrim", "eel-saint"], gear: ["toll-token", "storm-lantern"] },
  { n: 7, gx: 0, gy: 2, name: "Glass Orchard", ground: ".", deco: ["%", "*", ",", "T"],
    color: "#b48fd9", wall: "#5c4370", note: "fruit you can see through, thorns you cannot",
    foes: ["thorn-widow", "glass-fox"], gear: ["thorn-gloves", "bell-knife"] },
  { n: 8, gx: 1, gy: 2, name: "Ashen Observatory", ground: ":", deco: ["o", ":", ".", "*"],
    color: "#b8b0a4", wall: "#5e584e", note: "lenses pointed at a sky that left",
    foes: ["lens-wraith", "ash-cartographer"], gear: ["star-chart", "crampons"] },
  { n: 9, gx: 2, gy: 2, name: "Summit of Nine Bells", ground: ".", deco: ["^", "*", ".", "+"],
    color: "#ffd479", wall: "#8a6d2f", note: "where the quest, whatever it is, is kept",
    foes: ["summit-goat", "bell-revenant"], gear: ["bell-clapper", "pilgrim-flask"] },
];

// Gear: each piece gates a named danger or buys a named decision. `gate` is the
// hazard tile it makes safe; `use` is the sentence the ledger panel prints.
export const GEAR = {
  "waders":        { glyph: ")", name: "River Waders",      gate: "~", use: "fords and floodwater cost 0 HP" },
  "handbell":      { glyph: "!", name: "Pilgrim Handbell",  gate: null, use: "[4] ring: stun a beast, wake the neighbours" },
  "ember-boots":   { glyph: "]", name: "Ember Boots",       gate: "^", use: "hot scree and summit ice cost 0 HP" },
  "stone-pouch":   { glyph: "o", name: "Stone Pouch",       gate: null, use: "+6 stones; [3] throw bends a foe's intent" },
  "lead-cloak":    { glyph: "(", name: "Lead Cloak",        gate: "=", use: "wind walls cannot push or strip stamina" },
  "lantern":       { glyph: "&", name: "Toll Lantern",      gate: null, use: "foe intent readable 3 tiles farther" },
  "glass-shears":  { glyph: "/", name: "Glass Shears",      gate: "%", use: "cut thorn gates instead of bleeding through" },
  "rope-coil":     { glyph: "}", name: "Rope Coil",         gate: "~", use: "deep water: cross, and shove foes in safely" },
  "ice-picks":     { glyph: "{", name: "Ice Picks",         gate: "#", use: "climb one wall tile per 3 stamina" },
  "salt-charm":    { glyph: "+", name: "Salt Charm",        gate: null, use: "curse drains and bell tolls are halved" },
  "toll-token":    { glyph: "$", name: "Toll Token",        gate: null, use: "toll-wights take the token, not a ration" },
  "storm-lantern": { glyph: "&", name: "Storm Lantern",     gate: null, use: "return flood cannot hide foe intent" },
  "thorn-gloves":  { glyph: "[", name: "Thorn Gloves",      gate: "%", use: "thorn tiles cost 0 HP, shoves bite harder" },
  "bell-knife":    { glyph: "|", name: "Bell-Metal Knife",  gate: null, use: "+3 strike vs beast and bell-kin" },
  "star-chart":    { glyph: "?", name: "Astrolabe Chart",   gate: null, use: "quest tile marked exact, not 'somewhere east'" },
  "crampons":      { glyph: "]", name: "Summit Crampons",   gate: "^", use: "summit slopes never slide you back" },
  "bell-clapper":  { glyph: "!", name: "Ninth Bell Clapper", gate: null, use: "ringing stuns every foe in earshot, once" },
  "pilgrim-flask": { glyph: "u", name: "Pilgrim's Flask",   gate: null, use: "drink: +12 HP, 2 drinks, costs a turn" },
};

// Foe kinds: behaviour is the tactical problem, intent is telegraphed one turn
// early, and every kind has a named weakness the clue system can quote truthfully.
export const FOES = {
  "moss-hound":      { glyph: "h", name: "Moss Hound",      hp: 9,  dmg: 4, kind: "beast",  move: "lunge",  weak: "bait: it chases a thrown ration", color: "#8fca7a" },
  "lantern-moth":    { glyph: "m", name: "Lantern Moth",    hp: 6,  dmg: 3, kind: "beast",  move: "spit",   weak: "a stone snuffs its light for 2 turns", color: "#e8d98a" },
  "toll-wight":      { glyph: "w", name: "Toll Wight",      hp: 11, dmg: 4, kind: "bell",   move: "thief",  weak: "a toll token settles it without blood", color: "#a8d8d2" },
  "river-eel":       { glyph: "e", name: "River Eel",       hp: 8,  dmg: 5, kind: "beast",  move: "spit",   weak: "shove it onto dry scree: 8 damage", color: "#6db3ae" },
  "cinder-imp":      { glyph: "i", name: "Cinder Imp",      hp: 7,  dmg: 5, kind: "ember",  move: "spit",   weak: "brace: its cinders spend themselves", color: "#ff9a5c" },
  "scree-ram":       { glyph: "R", name: "Scree Ram",       hp: 14, dmg: 6, kind: "beast",  move: "charge", weak: "step aside: it charges the tile you left", color: "#d98a4b" },
  "bell-husk":       { glyph: "H", name: "Bell Husk",       hp: 15, dmg: 5, kind: "bell",   move: "shield", weak: "frontal strikes ring off; flank or shove", color: "#cfc7a8" },
  "salt-acolyte":    { glyph: "a", name: "Salt Acolyte",    hp: 8,  dmg: 3, kind: "bell",   move: "heal",   weak: "kill or bait it first: it mends its kin", color: "#e8e2cc" },
  "kite-harpy":      { glyph: "k", name: "Kite Harpy",      hp: 10, dmg: 5, kind: "beast",  move: "lunge",  weak: "brace under the lead cloak, then strike", color: "#9fc6e8" },
  "wind-monk":       { glyph: "M", name: "Wind Monk",      hp: 11, dmg: 4, kind: "wind",   move: "push",   weak: "the lead cloak makes its push a breeze", color: "#c4dcf2" },
  "drowned-pilgrim": { glyph: "p", name: "Drowned Pilgrim", hp: 12, dmg: 4, kind: "curse",  move: "drain",  weak: "salt halves its stamina drain", color: "#5f8fc4" },
  "eel-saint":       { glyph: "S", name: "Eel Saint",       hp: 10, dmg: 4, kind: "beast",  move: "heal",   weak: "bait it from its pool, then strike dry", color: "#7ab8d9" },
  "thorn-widow":     { glyph: "W", name: "Thorn Widow",     hp: 12, dmg: 6, kind: "thorn",  move: "ambush", weak: "shears cut her web: she loses ambush", color: "#b48fd9" },
  "glass-fox":       { glyph: "f", name: "Glass Fox",      hp: 8,  dmg: 4, kind: "beast",  move: "thief",  weak: "it steals rations, never gear: bait it", color: "#d9b8f2" },
  "lens-wraith":    { glyph: "L", name: "Lens Wraith",     hp: 11, dmg: 6, kind: "curse",  move: "spit",   weak: "break line of sight: its beam needs a lane", color: "#b8b0a4" },
  "ash-cartographer":{ glyph: "C", name: "Ash Cartographer",hp: 14, dmg: 5, kind: "bell",   move: "shield", weak: "it guards the chart: flank, do not trade", color: "#a89f92" },
  "summit-goat":    { glyph: "G", name: "Summit Goat",     hp: 16, dmg: 6, kind: "beast",  move: "charge", weak: "crampons hold your ground vs its charge", color: "#ffd479" },
  "bell-revenant":   { glyph: "B", name: "Bell Revenant",   hp: 18, dmg: 7, kind: "bell",   move: "drain",  weak: "bell-metal knife bites it for +3", color: "#ffe9a8" },
};

// Hazard gates on the snake path: crossing without the gear is possible and
// priced in HP, so gear is a decision, not a locked door with one key.
export const GATES = [
  { from: 1, to: 2, tile: "~", name: "the ford",        gear: "waders",      cost: 5, price: "5 HP and a soaked ration" },
  { from: 2, to: 3, tile: "^", name: "the hot scree",   gear: "ember-boots", cost: 6, price: "6 HP of blistered feet" },
  { from: 3, to: 4, tile: "=", name: "the wind wall",   gear: "lead-cloak",  cost: 4, price: "4 stamina, pushed back a tile" },
  { from: 4, to: 5, tile: "%", name: "the thorn gate",  gear: "glass-shears",cost: 6, price: "6 HP of torn sleeves and skin" },
  { from: 5, to: 6, tile: "~", name: "the deep stair",  gear: "rope-coil",   cost: 7, price: "7 HP and your footing" },
  { from: 6, to: 7, tile: "%", name: "the orchard wall",gear: "glass-shears",cost: 6, price: "6 HP through glass thorn" },
  { from: 7, to: 8, tile: "^", name: "the ash slope",   gear: "ice-picks",   cost: 5, price: "5 HP sliding on ash and ice" },
  { from: 8, to: 9, tile: "=", name: "the summit wind", gear: "lead-cloak",  cost: 5, price: "5 stamina at the last stair" },
];

export const RELICS = ["Brass Astrolabe", "Toll-Keeper's Heart", "First Bell's Tongue", "Salt Crown of Nine"];
export const BEASTS = ["Vesskar, the Ninth-Bell Beast", "Mother of Scree", "the Toll-Eater", "Old Nine-Tongues"];
export const CURSES = ["the Wrong Bell", "the Drowned Toll", "the Ninth Silence", "the Chapel Debt"];
export const regionAt = (x, y) => REGIONS.find(r =>
  x >= r.gx * RW && x < (r.gx + 1) * RW && y >= r.gy * RH && y < (r.gy + 1) * RH);
