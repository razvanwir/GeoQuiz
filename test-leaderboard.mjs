// Teste pentru funcția de clasament global (fără Netlify: store fals).
// Rulează: node test-leaderboard.mjs
import { createHandler, validateEntry, sortEntries, entryCategory } from "./netlify/functions/leaderboard.mjs";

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

check("mod multiplayer valid (mp-<campanie>), categorie separată",
  validateEntry({ name: "Razvan", score: 1200, mode: "mp-mix", correct: 9, total: 10 }).entry.mode === "mp-mix" &&
  entryCategory("mp-mix") === "multiplayer" && entryCategory("mix") === "solo");
check("respinge: mod mp necunoscut",
  Boolean(validateEntry({ name: "Razvan", score: 100, mode: "mp-hack", correct: 1, total: 10 }).error));
check("respinge: scor MP peste maximul pentru correct",
  Boolean(validateEntry({ name: "Razvan", score: 151, mode: "mp-mix", correct: 1, total: 10 }).error));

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

/* Multiplayer: rank separat de solo, intrările coexistă */
res = await post(handler, { name: "Gerr", score: 800, mode: "mp-mix", correct: 7, total: 10 });
body = await res.json();
check("POST multiplayer -> locul 1 în categoria MP, deși solo are scoruri mai mari",
  res.status === 201 && body.rank === 1 &&
  body.entries.some((e) => e.name === "Gerr" && e.mode === "mp-mix") &&
  body.entries.some((e) => e.name === "Maria" && e.mode === "mix"));
res = await post(handler, { name: "Razvan", score: 1300, mode: "mp-judete", correct: 10, total: 10 });
body = await res.json();
check("al doilea scor MP mai mare ia locul 1 MP",
  body.rank === 1 && body.entries.filter((e) => e.mode.startsWith("mp-")).length === 2);

/* Plafonul de 100 stocate / 50 returnate, per categorie */
const many = fakeStorage(Array.from({ length: 100 }, (_, i) => ({
  name: `Jucător ${i}`, score: 1500 - i, mode: "mix", correct: 10, total: 10,
  ts: "2026-01-01T00:00:00.000Z",
})));
const handlerMany = createHandler(async () => many);
res = await post(handlerMany, { name: "Nou", score: 100, mode: "mix", correct: 1, total: 10 });
body = await res.json();
check("se păstrează top 100 solo, se returnează top 50 solo, rank real raportat",
  many.data.length === 100 && body.entries.length === 50 && body.rank === 101);

/* 100 solo nu împing afară multiplayerul (plafon per categorie) */
const mixed = fakeStorage([
  ...Array.from({ length: 100 }, (_, i) => ({
    name: `Solo ${i}`, score: 1500 - i, mode: "mix", correct: 10, total: 10,
    ts: "2026-01-01T00:00:00.000Z",
  })),
  { name: "Gerr", score: 800, mode: "mp-mix", correct: 7, total: 10, ts: "2026-01-01T00:00:00.000Z" },
]);
res = await get(createHandler(async () => mixed));
body = await res.json();
check("GET returnează top 50 solo + intrările MP, separat",
  body.entries.filter((e) => !e.mode.startsWith("mp-")).length === 50 &&
  body.entries.some((e) => e.name === "Gerr" && e.mode === "mp-mix"));

/* Date corupte în blob nu crapă funcția */
const corrupt = fakeStorage([{ name: "<x>", score: "mult" }, null, 42]);
res = await get(createHandler(async () => corrupt));
check("blob corupt -> clasament gol, fără crash",
  res.status === 200 && (await res.json()).entries.length === 0);

/* Fără stocare disponibilă -> 503 JSON (frontend-ul cade pe local) */
res = await get(createHandler(async () => null));
check("fără stocare -> 503", res.status === 503);


/* Dificultăți: moduri cu sufix + punctaj valid per dificultate */
check("mod greu valid cu punctaj 150–200 per corect",
  !validateEntry({ name: "Razvan", score: 2000, mode: "mix-greu", correct: 10, total: 10 }).error &&
  !validateEntry({ name: "Razvan", score: 1500, mode: "mp-judete-greu", correct: 10, total: 10 }).error);
check("scor de greu trimis ca mediu e respins (peste plafon)",
  Boolean(validateEntry({ name: "Razvan", score: 2000, mode: "mix", correct: 10, total: 10 }).error));
check("scor sub baza de greu e respins",
  Boolean(validateEntry({ name: "Razvan", score: 1000, mode: "mix-greu", correct: 10, total: 10 }).error));
check("mod ușor valid până la 120 per corect, peste respins",
  !validateEntry({ name: "Razvan", score: 1200, mode: "mix-usor", correct: 10, total: 10 }).error &&
  Boolean(validateEntry({ name: "Razvan", score: 1500, mode: "mix-usor", correct: 10, total: 10 }).error));
check("sufix de dificultate inventat e respins",
  Boolean(validateEntry({ name: "Razvan", score: 1000, mode: "mix-extrem", correct: 10, total: 10 }).error) &&
  Boolean(validateEntry({ name: "Razvan", score: 1000, mode: "mp-mix-extrem", correct: 10, total: 10 }).error));

if (failures) {
  console.error(`\n${failures} teste au picat ❌`);
  process.exit(1);
}
console.log("\nToate testele de clasament au trecut 🏁");
