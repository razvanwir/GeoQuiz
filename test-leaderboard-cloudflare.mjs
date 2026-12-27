// Teste pentru funcția de clasament pe Cloudflare Pages (KV fals, fără cont).
// Rulează: node test-leaderboard-cloudflare.mjs
// Acoperă același contract ca test-leaderboard.mjs (Netlify), plus intrarea
// onRequest cu env.LEADERBOARD_KV fals.
import {
  onRequest, createHandler, validateEntry, sortEntries, entryCategory,
} from "./functions/api/leaderboard.js";

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? "✅" : "❌"} ${name}`);
  if (!cond) failures++;
}

/* KV fals: aceeași interfață ca Workers KV (get/put pe string). */
function fakeKV(initial = null) {
  return {
    data: initial,
    async get(key) { return key === "entries" ? this.data : null; },
    async put(key, value) { if (key === "entries") this.data = value; },
  };
}
const call = (kv, method, body) => onRequest({
  env: kv ? { LEADERBOARD_KV: kv } : {},
  request: new Request("http://localhost/api/leaderboard", {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined
      : typeof body === "string" ? body : JSON.stringify(body),
  }),
});
const get = (kv) => call(kv, "GET");
const post = (kv, body) => call(kv, "POST", body);

/* ---------- Validare (identică cu Netlify) ---------- */
check("intrare validă trece, numele e curățat",
  validateEntry({ name: "  Razvan  Wir ", score: 1200, mode: "mix", correct: 9, total: 10 })
    .entry.name === "Razvan Wir");
for (const [label, bad] of [
  ["nume prea scurt", { name: "R", score: 1, mode: "mix", correct: 1, total: 10 }],
  ["nume prea lung", { name: "x".repeat(21), score: 1, mode: "mix", correct: 1, total: 10 }],
  ["HTML în nume", { name: "<b>Raz</b>", score: 1, mode: "mix", correct: 1, total: 10 }],
  ["scor negativ", { name: "Razvan", score: -1, mode: "mix", correct: 1, total: 10 }],
  ["scor peste maximul real", { name: "Razvan", score: 20000, mode: "mix", correct: 10, total: 10 }],
  ["scor fără răspunsuri corecte", { name: "Razvan", score: 1500, mode: "mix", correct: 0, total: 10 }],
  ["scor sub minimul pentru correct", { name: "Razvan", score: 500, mode: "mix", correct: 10, total: 10 }],
  ["scor peste maximul pentru correct", { name: "Razvan", score: 151, mode: "mix", correct: 1, total: 10 }],
  ["scor neîntreg", { name: "Razvan", score: 10.5, mode: "mix", correct: 1, total: 10 }],
  ["mod necunoscut", { name: "Razvan", score: 1, mode: "hack", correct: 1, total: 10 }],
  ["correct > total", { name: "Razvan", score: 1, mode: "mix", correct: 11, total: 10 }],
  ["total > 10", { name: "Razvan", score: 1, mode: "mix", correct: 1, total: 11 }],
  ["total 0", { name: "Razvan", score: 1, mode: "mix", correct: 0, total: 0 }],
  ["nu e obiect", "Razvan"],
  ["mod mp necunoscut", { name: "Razvan", score: 100, mode: "mp-hack", correct: 1, total: 10 }],
  ["scor MP peste maximul pentru correct", { name: "Razvan", score: 151, mode: "mp-mix", correct: 1, total: 10 }],
  ["sufix de dificultate inventat", { name: "Razvan", score: 1000, mode: "mix-extrem", correct: 10, total: 10 }],
  ["scor de greu trimis ca mediu", { name: "Razvan", score: 2000, mode: "mix", correct: 10, total: 10 }],
  ["scor sub baza de greu", { name: "Razvan", score: 1000, mode: "mix-greu", correct: 10, total: 10 }],
  ["scor ușor peste 120 per corect", { name: "Razvan", score: 1500, mode: "mix-usor", correct: 10, total: 10 }],
]) {
  check(`respinge: ${label}`, Boolean(validateEntry(bad).error));
}
check("dificultăți valide: ușor ≤120, greu 150–200 per corect, inclusiv MP",
  !validateEntry({ name: "Razvan", score: 1200, mode: "mix-usor", correct: 10, total: 10 }).error &&
  !validateEntry({ name: "Razvan", score: 2000, mode: "mix-greu", correct: 10, total: 10 }).error &&
  !validateEntry({ name: "Razvan", score: 1500, mode: "mp-judete-greu", correct: 10, total: 10 }).error);
check("sortare: scor desc, apoi corecte desc, apoi mai vechi întâi",
  sortEntries([
    { name: "B", score: 100, correct: 5, ts: "2026-01-02" },
    { name: "A", score: 100, correct: 5, ts: "2026-01-01" },
    { name: "C", score: 200, correct: 1, ts: "2026-01-03" },
    { name: "D", score: 100, correct: 9, ts: "2026-01-04" },
  ]).map((e) => e.name).join("") === "CDAB");
check("categorii solo/multiplayer separate",
  entryCategory("mp-mix") === "multiplayer" && entryCategory("mix") === "solo");

/* ---------- onRequest + KV ---------- */
const kv = fakeKV();
let res = await get(kv);
check("GET pe KV gol -> listă goală", res.status === 200 && (await res.json()).entries.length === 0);

res = await post(kv, { name: "Razvan", score: 900, mode: "judete", correct: 8, total: 10 });
let body = await res.json();
check("POST valid -> 201, locul 1, timestamp adăugat, scris în KV",
  res.status === 201 && body.rank === 1 && typeof body.entry.ts === "string" &&
  JSON.parse(kv.data).length === 1);

res = await post(kv, { name: "Maria", score: 1400, mode: "mix", correct: 10, total: 10 });
body = await res.json();
check("scor mai mare ia locul 1", body.rank === 1 && body.entries[0].name === "Maria");

res = await post(kv, { name: "Gerr", score: 800, mode: "mp-mix", correct: 7, total: 10 });
body = await res.json();
check("POST multiplayer -> locul 1 în categoria MP, coexistă cu solo",
  res.status === 201 && body.rank === 1 &&
  body.entries.some((e) => e.name === "Gerr" && e.mode === "mp-mix") &&
  body.entries.some((e) => e.name === "Maria" && e.mode === "mix"));

res = await post(kv, "{nu-i json");
check("JSON stricat -> 400", res.status === 400);
res = await post(kv, { name: "<script>", score: 1, mode: "mix", correct: 1, total: 10 });
check("intrare invalidă -> 400 cu mesaj", res.status === 400 && Boolean((await res.json()).error));
res = await post(kv, "x".repeat(3000));
check("corp prea mare -> 413", res.status === 413);
res = await call(kv, "DELETE");
check("metodă nepermisă -> 405", res.status === 405);

/* Plafonul de 100 stocate / 50 returnate, per categorie */
const many = fakeKV(JSON.stringify(Array.from({ length: 100 }, (_, i) => ({
  name: `Jucător ${i}`, score: 1500 - i, mode: "mix", correct: 10, total: 10,
  ts: "2026-01-01T00:00:00.000Z",
}))));
res = await post(many, { name: "Nou", score: 100, mode: "mix", correct: 1, total: 10 });
body = await res.json();
check("se păstrează top 100 solo, se returnează top 50 solo, rank real raportat",
  JSON.parse(many.data).length === 100 && body.entries.length === 50 && body.rank === 101);

const mixed = fakeKV(JSON.stringify([
  ...Array.from({ length: 100 }, (_, i) => ({
    name: `Solo ${i}`, score: 1500 - i, mode: "mix", correct: 10, total: 10,
    ts: "2026-01-01T00:00:00.000Z",
  })),
  { name: "Gerr", score: 800, mode: "mp-mix", correct: 7, total: 10, ts: "2026-01-01T00:00:00.000Z" },
]));
res = await get(mixed);
body = await res.json();
check("GET returnează top 50 solo + intrările MP, separat",
  body.entries.filter((e) => !e.mode.startsWith("mp-")).length === 50 &&
  body.entries.some((e) => e.name === "Gerr" && e.mode === "mp-mix"));

/* Date corupte în KV nu crapă funcția */
res = await get(fakeKV("{nu-i json"));
check("KV cu JSON corupt -> clasament gol, fără crash",
  res.status === 200 && (await res.json()).entries.length === 0);
res = await get(fakeKV(JSON.stringify([{ name: "<x>", score: "mult" }, null, 42])));
check("KV cu intrări corupte -> clasament gol, fără crash",
  res.status === 200 && (await res.json()).entries.length === 0);

/* Fără binding KV -> 503 JSON (frontend-ul cade pe local) */
res = await get(null);
check("fără binding LEADERBOARD_KV -> 503", res.status === 503);
res = await createHandler(async () => null)(
  new Request("http://localhost/api/leaderboard"));
check("fără stocare (fabrica) -> 503", res.status === 503);

if (failures) {
  console.error(`\n${failures} teste au picat ❌`);
  process.exit(1);
}
console.log("\nToate testele Cloudflare de clasament au trecut 🏁");
