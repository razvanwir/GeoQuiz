// Test: același seed = aceeași rundă (întrebări + opțiuni), seed diferit = rundă diferită.
// Rulează: node test-seeded.js
"use strict";

// Stub minimal de DOM, cât să se încarce app.js în Node.
const stubEl = () => ({
  hidden: false, textContent: "", value: "", className: "", dataset: {},
  classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
  addEventListener() {}, appendChild() {}, focus() {}, scrollIntoView() {}, setAttribute() {},
  querySelector: () => stubEl(), style: {}, children: [],
});
global.document = {
  getElementById: () => stubEl(),
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => stubEl(),
  body: { classList: { toggle() {}, remove() {}, contains: () => false } },
};
global.localStorage = { getItem: () => null, setItem() {} };
global.location = { search: "", origin: "http://localhost", pathname: "/" };

const { mulberry32, buildRound, ROUND_LENGTH } = require("./app.js");

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? "✅" : "❌"} ${name}`);
  if (!cond) failures++;
}

for (const mode of ["judete", "relief", "orase", "mix"]) {
  const a = buildRound(mode, mulberry32(123456789));
  const b = buildRound(mode, mulberry32(123456789));
  check(`${mode}: același seed = rundă identică`, JSON.stringify(a) === JSON.stringify(b));
  check(`${mode}: ${ROUND_LENGTH} întrebări, 4 opțiuni, răspuns prezent`,
    a.length === ROUND_LENGTH && a.every(q => q.options.length === 4 && q.options.includes(q.correct)
      && new Set(q.options).size === 4));
  const c = buildRound(mode, mulberry32(987654321));
  check(`${mode}: seed diferit = rundă diferită`, JSON.stringify(a) !== JSON.stringify(c));
}

// Single-player (fără seed) rămâne aleatoriu și valid.
const sp1 = buildRound("mix");
const sp2 = buildRound("mix");
check("single-player: runde valide fără seed",
  sp1.length === ROUND_LENGTH && sp1.every(q => q.options.includes(q.correct)));
check("single-player: două runde diferă (aleatoriu)", JSON.stringify(sp1) !== JSON.stringify(sp2));

console.log(failures === 0 ? "\nToate testele au trecut 🏁" : `\n${failures} teste au picat`);
process.exit(failures === 0 ? 0 : 1);
