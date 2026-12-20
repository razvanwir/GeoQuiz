// Teste pentru funcția de clasament global (fără Netlify: store fals).
// Rulează: node test-leaderboard.mjs
import { createHandler, validateEntry, sortEntries } from "./netlify/functions/leaderboard.mjs";

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? "✅" : "❌"} ${name}`);
  if (!cond) failures++;
}

function fakeStorage(initial = null) {
  return {
    data: initial,
    async read() { return this.data; },
    async write(entries) { this.data = entries; },
  };
}

const post = (handler, body) =>
  handler(new Request("http://localhost/api/leaderboard", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }));
const get = (handler) =>
  handler(new Request("http://localhost/api/leaderboard"));

/* ---------- Validare ---------- */
check("intrare validă trece, numele e curățat",
  validateEntry({ name: "  Razvan  Wir ", score: 1200, mode: "mix", correct: 9, total: 10 })
    .entry.name === "Razvan Wir");
for (const [label, bad] of [
  ["nume prea scurt", { name: "R", score: 1, mode: "mix", correct: 1, total: 10 }],
  ["nume prea lung", { name: "x".repeat(21), score: 1, mode: "mix", correct: 1, total: 10 }],
  ["HTML în nume", { name: "<b>Raz</b>", score: 1, mode: "mix", correct: 1, total: 10 }],
  ["scor negativ", { name: "Razvan", score: -1, mode: "mix", correct: 1, total: 10 }],
  ["scor peste limită", { name: "Razvan", score: 20001, mode: "mix", correct: 1, total: 10 }],
  ["scor neîntreg", { name: "Razvan", score: 10.5, mode: "mix", correct: 1, total: 10 }],
  ["mod necunoscut", { name: "Razvan", score: 1, mode: "hack", correct: 1, total: 10 }],
  ["correct > total", { name: "Razvan", score: 1, mode: "mix", correct: 11, total: 10 }],
  ["total > 10", { name: "Razvan", score: 1, mode: "mix", correct: 1, total: 11 }],
  ["total 0", { name: "Razvan", score: 1, mode: "mix", correct: 0, total: 0 }],
  ["nu e obiect", "Razvan"],
]) {
  check(`respinge: ${label}`, Boolean(validateEntry(bad).error));
}
check("sortare: scor desc, apoi corecte desc, apoi mai vechi întâi",
  sortEntries([
    { name: "B", score: 100, correct: 5, ts: "2026-01-02" },
    { name: "A", score: 100, correct: 5, ts: "2026-01-01" },
    { name: "C", score: 200, correct: 1, ts: "2026-01-03" },
    { name: "D", score: 100, correct: 9, ts: "2026-01-04" },
  ]).map((e) => e.name).join("") === "CDAB");

/* ---------- Handler ---------- */
const storage = fakeStorage();
const handler = createHandler(async () => storage);

let res = await get(handler);
check("GET pe clasament gol -> listă goală", res.status === 200 && (await res.json()).entries.length === 0);

res = await post(handler, { name: "Razvan", score: 900, mode: "judete", correct: 8, total: 10 });
let body = await res.json();
check("POST valid -> 201, locul 1, timestamp adăugat",
  res.status === 201 && body.rank === 1 && typeof body.entry.ts === "string");

res = await post(handler, { name: "Maria", score: 1400, mode: "mix", correct: 10, total: 10 });
body = await res.json();
check("scor mai mare ia locul 1", body.rank === 1 && body.entries[0].name === "Maria");

res = await post(handler, { name: "Ion", score: 900, mode: "relief", correct: 7, total: 10 });
body = await res.json();
check("la egalitate de scor, mai multe corecte = mai sus", body.rank === 3);

res = await post(handler, "{nu-i json");
check("JSON stricat -> 400", res.status === 400);
res = await post(handler, { name: "<script>", score: 1, mode: "mix", correct: 1, total: 10 });
check("intrare invalidă -> 400 cu mesaj", res.status === 400 && Boolean((await res.json()).error));
res = await handler(new Request("http://localhost/api/leaderboard", { method: "DELETE" }));
check("metodă nepermisă -> 405", res.status === 405);

/* Plafonul de 100 stocate / 50 returnate */
const many = fakeStorage(Array.from({ length: 100 }, (_, i) => ({
  name: `Jucător ${i}`, score: 20000 - i, mode: "mix", correct: 10, total: 10,
  ts: "2026-01-01T00:00:00.000Z",
})));
const handlerMany = createHandler(async () => many);
res = await post(handlerMany, { name: "Nou", score: 1, mode: "mix", correct: 1, total: 10 });
body = await res.json();
check("se păstrează top 100, se returnează top 50, rank real raportat",
  many.data.length === 100 && body.entries.length === 50 && body.rank === 101);

/* Date corupte în blob nu crapă funcția */
const corrupt = fakeStorage([{ name: "<x>", score: "mult" }, null, 42]);
res = await get(createHandler(async () => corrupt));
check("blob corupt -> clasament gol, fără crash",
  res.status === 200 && (await res.json()).entries.length === 0);

/* Fără stocare disponibilă -> 503 JSON (frontend-ul cade pe local) */
res = await get(createHandler(async () => null));
check("fără stocare -> 503", res.status === 503);

if (failures) {
  console.error(`\n${failures} teste au picat ❌`);
  process.exit(1);
}
console.log("\nToate testele de clasament au trecut 🏁");
