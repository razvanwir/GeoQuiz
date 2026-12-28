// Teste funcționale / de regresie pentru GeoQuiz România.
// Rulează: node test-functional.js
"use strict";

/* ---------- Stub DOM suficient de realist ---------- */
function makeEl(tag = "div") {
  const el = {
    tag, hidden: false, textContent: "", value: "", className: "", dataset: {},
    disabled: false, style: {}, children: [], _listeners: {}, _classes: new Set(),
    focus() {}, scrollIntoView() {}, select() {}, setAttribute() {},
    addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); },
    appendChild(child) { this.children.push(child); return child; },
    click() {
      if (this.disabled) return;
      for (const fn of this._listeners.click || []) fn({ preventDefault() {} });
    },
    querySelector(sel) {
      this._qs ||= {};
      return this._qs[sel] || (this._qs[sel] = makeEl("span"));
    },
  };
  el.classList = {
    add: (c) => el._classes.add(c),
    remove: (c) => el._classes.delete(c),
    toggle: (c, force) => { force ? el._classes.add(c) : el._classes.delete(c); },
    contains: (c) => el._classes.has(c),
  };
  Object.defineProperty(el, "lastChild", { get: () => el.children[el.children.length - 1] });
  Object.defineProperty(el, "innerHTML", {
    get: () => el._html || "",
    set: (html) => {
      el._html = html;
      el.children = [];
      el._qs = {};
      // Butonul de răspuns are 2 span-uri; rândul de clasament are .lb-name.
      if (html.includes("answer-key")) el.children = [makeEl("span"), makeEl("span")];
    },
  });
  return el;
}

const elements = new Map();
const docListeners = {};
global.document = {
  getElementById: (id) => {
    if (!elements.has(id)) elements.set(id, makeEl());
    return elements.get(id);
  },
  querySelectorAll: () => [],
  addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); },
  createElement: (tag) => makeEl(tag),
  createTextNode: (text) => ({ textContent: String(text) }),
  body: makeEl("body"),
  execCommand() {},
};
const store = new Map();
global.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
global.location = { search: "", origin: "http://localhost", pathname: "/" };
// Timer controlat manual: reținem callback-ul, nu-l rulăm automat.
let intervalCb = null;
global.setInterval = (fn) => { intervalCb = fn; return 1; };
global.clearInterval = () => { intervalCb = null; };

const app = require("./app.js");
const {
  COUNTIES, RELIEF_QUESTIONS, CITY_QUESTIONS, buildRound, mulberry32, ROUND_LENGTH,
  loadHighscore, gradeMessage, state, screens, showScreen,
  startGame, showQuestion, answer, nextQuestion,
  mp, mpReset, mpHostOnData, mpGuestOnData, mpHostLeft, mpStartRace, mpJoinRoom, renderPodium,
  lbClampEntry, lbLoadLocal, lbSaveLocal, lbOnGameEnd, lbCategory, lbOnMultiplayerEnd, lbSetTab, lbRender,
  DIFFICULTIES, difficultyConfig, normalizeDifficulty, lbModeFor,
  COUNTY_REGION, countyDistractors, useLifeline, setDifficulty, quitGame,
  xmasDefaultForDate, xmasInitialEnabled, themeNormalize, themeResolve,
} = app;
const $ = (id) => document.getElementById(id);

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? "✅" : "❌"} ${name}`);
  if (!cond) failures++;
}

/* ---------- Integritatea băncii de întrebări ---------- */
check("41 de județe, fără duplicate de județ/reședință",
  COUNTIES.length === 41 &&
  new Set(COUNTIES.map((c) => c[0])).size === 41 &&
  new Set(COUNTIES.map((c) => c[1])).size === 41);

for (const [label, bank] of [["relief", RELIEF_QUESTIONS], ["orașe", CITY_QUESTIONS]]) {
  check(`${label}: întrebări unice, 3 variante greșite distincte, corectul nu e printre ele, explicație prezentă`,
    new Set(bank.map((q) => q[0])).size === bank.length &&
    bank.every((q) => q[0] && q[1] && q[2].length === 3 &&
      new Set(q[2]).size === 3 && !q[2].includes(q[1]) && q[3] && q[3].length >= 10));
}
const allText = JSON.stringify([COUNTIES, RELIEF_QUESTIONS, CITY_QUESTIONS]);
check("diacritice corecte (ș/ț cu virgulă, nu ş/ţ cu sedilă)",
  !/[şţŞŢ]/.test(allText) && /ș/.test(allText) && /ț/.test(allText));

let roundsOk = true;
for (let seed = 0; seed < 500; seed++) {
  for (const mode of ["judete", "relief", "orase", "mix"]) {
    const r = buildRound(mode, mulberry32(seed));
    if (r.length !== ROUND_LENGTH ||
        new Set(r.map((q) => q.text)).size !== r.length ||
        r.some((q) => q.options.length !== 4 || new Set(q.options).size !== 4 ||
          !q.options.includes(q.correct) || !q.fact)) roundsOk = false;
  }
}
check("2000 de runde seed-uite: fără întrebări duplicate, opțiuni valide", roundsOk);
check("seed-uri extreme deterministe (0, -1, 2^32-1)",
  [0, -1, 4294967295].every((s) =>
    JSON.stringify(buildRound("mix", mulberry32(s))) ===
    JSON.stringify(buildRound("mix", mulberry32(s)))));

/* ---------- localStorage corupt ---------- */
for (const bad of ["nu-e-json", '"abc"', "123", '{"score":"x"}', '{"score":-5}', '{"score":null}', "{}"]) {
  store.set("geoquiz-romania-highscore", bad);
  check(`record corupt ${bad} -> null`, loadHighscore() === null);
}
store.set("geoquiz-romania-highscore", '{"score":500}');
check("record valid se citește", loadHighscore().score === 500);
store.clear();

/* ---------- Flux single-player ---------- */
state.multiplayer = false;
startGame("mix", 42);
check("startGame: ecran joc, 10 întrebări, index 0",
  !screens.game.hidden && state.questions.length === 10 && state.index === 0);

nextQuestion();
check("Next fără răspuns NU sare întrebarea (dublu-click)", state.index === 0);

const q0 = state.questions[0];
const correctBtn = $("answers").children.find((b) => b.lastChild.textContent === q0.correct);
correctBtn.click();
const scoreAfterOne = state.score;
check("răspuns corect: scor 100–150, serie 1",
  scoreAfterOne >= 100 && scoreAfterOne <= 150 && state.streak === 1 && state.correctCount === 1);
correctBtn.click();
answer(q0.correct, correctBtn);
check("dublu-click pe răspuns nu dublează scorul", state.score === scoreAfterOne);

nextQuestion();
nextQuestion();
check("dublu Next avansează o singură întrebare", state.index === 1);

// Răspuns după deadline = timeout, chiar dacă e cel corect.
state.streak = 3;
state.deadline = Date.now() - 1000;
const q1 = state.questions[1];
answer(q1.correct, null);
check("click după expirarea timpului = timeout, serie resetată",
  state.correctCount === 1 && state.streak === 0 &&
  $("feedback-title").textContent.includes("Timpul te-a bătut"));

// Timerul expiră singur.
nextQuestion();
state.deadline = Date.now() - 1;
intervalCb && intervalCb();
check("tick de timer după deadline răspunde cu timeout", state.answered === true);

/* ---------- Tastatură ---------- */
nextQuestion(); // întrebarea 4, nerăspunsă
const keydown = docListeners.keydown[0];
keydown({ key: "b", repeat: false, preventDefault() {} });
check("tasta B răspunde la a doua variantă", state.answered === true);
let prevented = false;
keydown({ key: "Enter", repeat: false, preventDefault() { prevented = true; } });
check("Enter avansează o dată și face preventDefault (fără click dublu pe Next)",
  prevented && state.index === 4 && state.answered === false);
keydown({ key: "2", repeat: false, preventDefault() {} });
check("tasta 2 încă merge", state.answered === true);

/* ---------- Rundă mai scurtă decât ROUND_LENGTH ---------- */
startGame("mix", 7);
state.questions = state.questions.slice(0, 3);
state.roundLength = 3;
state.index = 0; state.score = 0; state.correctCount = 0; state.bestStreak = 0;
showQuestion();
for (let i = 0; i < 3; i++) {
  answer(state.questions[state.index].correct, null);
  nextQuestion();
}
check("rundă de 3 întrebări se termină curat, acuratețe 100%",
  !screens.end.hidden && $("stat-accuracy").textContent === "100%");
check("gradeMessage pe total mic", gradeMessage(3, 3).startsWith("3/3") && gradeMessage(10, 10).startsWith("10/10"));

/* ---------- Multiplayer: gazdă ---------- */
function resetMp() {
  mpReset();
  showScreen("start");
  state.multiplayer = false;
}
resetMp();
mp.isHost = true; mp.myId = "host"; mp.code = "ABCDE"; mp.mode = "mix";
mp.players = new Map([["host", { id: "host", name: "Razvan", index: 0, score: 0, streak: 0, finished: false, connected: true, host: true, waiting: false }]]);
const sent = [];
const guestConn = { peer: "g1", open: true, send: (m) => sent.push(m) };

mpHostOnData(guestConn, { type: "join", name: "Razvan" });
check("nickname duplicat devine unic", mp.players.get("g1").name === "Razvan (2)");

mpHostOnData({ peer: "g2", open: true, send() {} }, { type: "join", name: "   " });
check("nickname gol primește nume implicit", /^Jucător \d+$/.test(mp.players.get("g2").name));

mp.racing = true; mp.seed = 12345;
mp.players.get("g1").score = 500; mp.players.get("g1").index = 5;
mpHostOnData(guestConn, { type: "join", name: "Altul" });
check("re-join același peer nu resetează progresul",
  mp.players.get("g1").score === 500 && mp.players.get("g1").index === 5);

mpHostOnData(guestConn, { type: "progress", index: 999, score: 999999, streak: -3, finished: false });
const g1 = mp.players.get("g1");
check("progres de la guest e clampat la limite valide",
  g1.index === ROUND_LENGTH && g1.score === ROUND_LENGTH * 150 && g1.streak === 0);
mpHostOnData(guestConn, { type: "progress", index: 2, score: 1400, streak: 9, finished: false });
check("scor/serie clampate la întrebările răspunse (max 150/întrebare)",
  g1.score === 300 && g1.streak === 2);
mpHostOnData(guestConn, { type: "progress", index: "x", score: NaN, streak: null, finished: true });
check("progres NaN/string nu sparge clasamentul",
  Number.isFinite(g1.score) && Number.isFinite(g1.index));

// Intrare târzie în cursă: primește start cu același seed.
sent.length = 0;
mp.players.get("host").finished = false;
mpHostOnData({ peer: "g3", open: true, send: (m) => sent.push(m) }, { type: "join", name: "Târziu" });
check("jucător intrat în mijlocul cursei primește start cu seedul cursei",
  sent.some((m) => m.type === "start" && m.seed === 12345) && mp.players.get("g3").waiting === false);

// Intrare după ce toți au terminat: așteaptă revanșa, nu blochează podiumul.
for (const p of mp.players.values()) { p.finished = true; }
mpHostOnData({ peer: "g4", open: true, send() {} }, { type: "join", name: "Și mai târziu" });
check("jucător intrat după final așteaptă revanșa", mp.players.get("g4").waiting === true);
showScreen("podium");
renderPodium();
check("podium: waiting nu blochează revanșa",
  $("btn-rematch").disabled === false && $("podium-title").textContent === "Clasament final");

// Egalitate + deconectat neterminat cu scor mare nu câștigă.
resetMp();
mp.isHost = true; mp.myId = "host"; mp.racing = true;
mp.players = new Map([
  ["host", { id: "host", name: "Ana", index: 10, score: 900, streak: 0, finished: true, connected: true, host: true, waiting: false }],
  ["g1", { id: "g1", name: "Ben", index: 10, score: 900, streak: 0, finished: true, connected: true, host: false, waiting: false }],
  ["g2", { id: "g2", name: "Cory", index: 9, score: 1400, streak: 0, finished: false, connected: false, host: false, waiting: false }],
]);
showScreen("podium");
renderPodium();
check("egalitate anunțată, deconectatul neterminat nu ia coroana",
  $("podium-winner").textContent.includes("Egalitate") &&
  $("podium-winner").textContent.includes("Ana") &&
  !$("podium-winner").textContent.includes("Cory"));

// Revanșa scoate deconectații și generează seed nou.
mp.conns = new Map();
mpStartRace();
check("revanșă: deconectatul e scos, scoruri resetate, seed setat",
  !mp.players.has("g2") && mp.players.get("host").score === 0 &&
  typeof mp.seed === "number" && !screens.game.hidden);
const firstSeed = mp.seed;
mpStartRace(); // în mijlocul cursei: ignorat
check("start duplicat în mijlocul cursei e ignorat", mp.seed === firstSeed);

/* ---------- Multiplayer: oaspete ---------- */
resetMp();
mp.myId = "me";
let threw = false;
try {
  mpGuestOnData({ type: "lobby", players: "stricat", mode: "mix" });
  mpGuestOnData({ type: "leaderboard", players: [{ id: "x", name: "X", score: "mult", index: 99 }] });
  mpGuestOnData(null); mpGuestOnData("junk");
} catch { threw = true; }
check("mesaje malformate de la gazdă nu aruncă", !threw && mp.players.get("x").score === 0);

mpGuestOnData({ type: "start", seed: "nu-i-numar", mode: "mix" });
check("start cu seed invalid e ignorat", screens.game.hidden === true);
mpGuestOnData({ type: "start", seed: 999, mode: "mod-inexistent" });
check("start cu mod invalid cade pe mix, cursa pornește",
  !screens.game.hidden && state.mode === "mix" && state.multiplayer === true);
const idxBefore = state.index;
mpGuestOnData({ type: "start", seed: 111, mode: "judete" });
check("start duplicat în mijlocul cursei nu restartează oaspetele",
  state.index === idxBefore && state.mode === "mix");

// Gazda pleacă din lobby: oaspetele e anunțat pe ecranul de lobby.
resetMp();
mp.peer = { destroy() {} }; mp.racing = false;
showScreen("lobby");
mpHostLeft();
check("gazda plecată din lobby e anunțată în lobby",
  $("lobby-guest-note").hidden === false &&
  $("lobby-guest-note").textContent.includes("Gazda a părăsit"));

// Cod invalid cu I/L/O: respins local, fără Peer creat.
resetMp();
let peerCreated = false;
global.Peer = class { constructor() { peerCreated = true; } on() {} };
$("mp-nickname").value = "Razvan";
$("mp-code-input").value = "ILOAB";
mpJoinRoom();
check("cod cu I/L/O respins instant, fără conexiune",
  peerCreated === false && $("mp-error").hidden === false);
delete global.Peer;

// Modul nu se scurge dintr-o cameră în alta.
mp.mode = "relief";
mpReset();
check("mpReset resetează modul la mix și selectul",
  mp.mode === "mix" && $("lobby-mode").value === "mix");

/* ---------- Clasamentul cuceritorilor (local) ---------- */
store.clear();
check("clasament local gol la început", lbLoadLocal().length === 0);
lbSaveLocal({ name: "Razvan", score: 900, mode: "mix", correct: 8, total: 10, ts: "2026-12-20T10:00:00Z" });
lbSaveLocal({ name: "Maria", score: 1200, mode: "judete", correct: 9, total: 10, ts: "2026-12-20T11:00:00Z" });
lbSaveLocal({ name: "razvan", score: 500, mode: "mix", correct: 5, total: 10, ts: "2026-12-20T12:00:00Z" });
check("local: cel mai bun scor per nume, sortat desc",
  lbLoadLocal().length === 2 && lbLoadLocal()[0].name === "Maria" &&
  lbLoadLocal()[1].score === 900);
lbSaveLocal({ name: "Razvan", score: 1500, mode: "mix", correct: 10, total: 10, ts: "2026-12-20T13:00:00Z" });
check("local: scor mai bun înlocuiește recordul numelui",
  lbLoadLocal()[0].name === "Razvan" && lbLoadLocal()[0].score === 1500);
check("clamp: scor peste maximul real e tăiat, HTML respins",
  lbClampEntry({ name: "Ion", score: 999999, mode: "mix", correct: 99, total: 99 }).score === 1500 &&
  lbClampEntry({ name: "<b>Ion</b>", score: 1, mode: "mix", correct: 1, total: 10 }) === null);
store.set("geoquiz-romania-local-leaderboard", "nu-e-json");
check("clasament local corupt -> gol, fără crash", lbLoadLocal().length === 0);
store.clear();

// Fără nickname salvat, finalul de rundă cere numele inline (nu trimite nimic).
state.score = 800; state.correctCount = 7; state.roundLength = 10; state.mode = "mix";
lbOnGameEnd();
check("fără nume salvat: formularul de trimitere apare",
  $("end-lb-form").hidden === false);
state.score = 0;
lbOnGameEnd();
check("scor 0: fără formular, mesaj explicativ",
  $("end-lb-form").hidden === true && $("end-lb-status").textContent.includes("Fără puncte"));

/* ---------- Clasamentul multiplayer ---------- */
store.clear();
check("clamp păstrează modul multiplayer, categoria e separată",
  lbClampEntry({ name: "Gerr", score: 800, mode: "mp-mix", correct: 7, total: 10 }).mode === "mp-mix" &&
  lbCategory("mp-mix") === "multiplayer" && lbCategory("mix") === "solo");
lbSaveLocal({ name: "Razvan", score: 1500, mode: "mix", correct: 10, total: 10, ts: "2026-12-20T13:00:00Z" });
lbSaveLocal({ name: "Razvan", score: 900, mode: "mp-mix", correct: 8, total: 10, ts: "2026-12-20T14:00:00Z" });
check("local: scorul MP nu-l șterge pe cel solo al aceluiași nume",
  lbLoadLocal().length === 2 &&
  lbLoadLocal().some((e) => e.mode === "mix" && e.score === 1500) &&
  lbLoadLocal().some((e) => e.mode === "mp-mix" && e.score === 900));

// Taburile filtrează intrările randate.
lbRender(lbLoadLocal(), { global: true });
lbSetTab("solo");
check("tab solo: doar intrările solo", $("hof-list").children.length === 1);
lbSetTab("multiplayer");
check("tab multiplayer: doar intrările MP", $("hof-list").children.length === 1);
lbSetTab("solo");

// La final de cursă MP, fiecare își trimite propriul scor o singură dată.
const fetchCalls = [];
global.fetch = async (url, opts) => {
  fetchCalls.push({ url, body: JSON.parse(opts.body) });
  return { ok: true, status: 201, json: async () => ({ rank: 1, entries: [] }) };
};
mp.myId = "eu"; mp.myName = "Razvan"; mp.lbSubmitted = false;
mp.players = new Map([["eu", { id: "eu", name: "Razvan", index: 10, score: 1100, streak: 2, finished: true, connected: true }]]);
state.score = 1100; state.correctCount = 9; state.roundLength = 10; state.mode = "relief";
lbOnMultiplayerEnd();
lbOnMultiplayerEnd(); // dublu apel (re-randare podium) nu retrimite
check("final MP: scor trimis o singură dată, cu mod mp-<campanie> și corectele proprii",
  fetchCalls.length === 1 && fetchCalls[0].body.mode === "mp-relief" &&
  fetchCalls[0].body.correct === 9 && fetchCalls[0].body.score === 1100 &&
  fetchCalls[0].body.name === "Razvan");
delete global.fetch;
store.clear();

/* ---------- Ediția de Crăciun ---------- */
check("Crăciun pornit automat în decembrie și până pe 6 ianuarie",
  xmasDefaultForDate(new Date(2026, 11, 1)) === true &&
  xmasDefaultForDate(new Date(2026, 11, 25)) === true &&
  xmasDefaultForDate(new Date(2027, 0, 6)) === true &&
  xmasDefaultForDate(new Date(2027, 0, 7)) === false &&
  xmasDefaultForDate(new Date(2026, 10, 30)) === false &&
  xmasDefaultForDate(new Date(2026, 6, 15)) === false);
store.set("geoquiz-romania-xmas", "off");
check("alegerea salvată bate sezonul (off)", xmasInitialEnabled() === false);
store.set("geoquiz-romania-xmas", "on");
check("alegerea salvată bate sezonul (on)", xmasInitialEnabled() === true);
store.clear();


/* ---------- Dificultăți ---------- */
check("dificultăți: timer/punctaj/ajutoare diferite, mediu e implicitul vechi",
  DIFFICULTIES.usor.time === 20 && DIFFICULTIES.mediu.time === 15 &&
  DIFFICULTIES.greu.time === 8 &&
  DIFFICULTIES.usor.base + DIFFICULTIES.usor.bonus === 120 &&
  DIFFICULTIES.mediu.base + DIFFICULTIES.mediu.bonus === 150 &&
  DIFFICULTIES.greu.base === 150 && DIFFICULTIES.greu.base + DIFFICULTIES.greu.bonus === 200 &&
  DIFFICULTIES.usor.lifelines === 2 && DIFFICULTIES.greu.lifelines === 0);
check("dificultate invalidă cade pe mediu",
  normalizeDifficulty("extrema") === "mediu" && normalizeDifficulty(undefined) === "mediu" &&
  difficultyConfig("greu").time === 8);
check("modul de clasament: mediu fără sufix (compatibil), ușor/greu cu sufix",
  lbModeFor("mix", "mediu") === "mix" && lbModeFor("mix", "usor") === "mix-usor" &&
  lbModeFor("judete", "greu") === "judete-greu");
check("fiecare județ are regiune istorică",
  COUNTIES.every(([c]) => typeof COUNTY_REGION[c] === "string" && COUNTY_REGION[c].length > 2));
check("greu: variantele greșite vin din aceeași regiune când se poate",
  (() => {
    // Muntenia are 10 județe: pe greu, toți cei 3 distractori sunt munteni.
    const d = countyDistractors("Prahova", mulberry32(5), "greu");
    return d.length === 3 && d.every(([c]) => COUNTY_REGION[c] === "Muntenia");
  })());
check("ușor: variantele greșite vin din alte regiuni",
  (() => {
    const d = countyDistractors("Prahova", mulberry32(5), "usor");
    return d.length === 3 && d.every(([c]) => COUNTY_REGION[c] !== "Muntenia");
  })());
check("runde pe fiecare dificultate: 10 întrebări valide, deterministe cu seed",
  ["usor", "mediu", "greu"].every((diff) =>
    ["judete", "mix"].every((mode) => {
      const a = buildRound(mode, mulberry32(99), diff);
      const b = buildRound(mode, mulberry32(99), diff);
      return a.length === ROUND_LENGTH &&
        JSON.stringify(a) === JSON.stringify(b) &&
        a.every((q) => q.options.length === 4 && q.options.includes(q.correct));
    })));
check("clamp clasament respectă plafonul dificultății",
  lbClampEntry({ name: "Ion", score: 999999, mode: "mix-greu", correct: 10, total: 10 }).score === 2000 &&
  lbClampEntry({ name: "Ion", score: 999999, mode: "mix-usor", correct: 10, total: 10 }).score === 1200 &&
  lbClampEntry({ name: "Ion", score: 999999, mode: "mp-mix-greu", correct: 10, total: 10 }).mode === "mp-mix-greu");

/* Flux complet pe greu: punctaj 150–200, fără ajutor */
state.multiplayer = false;
startGame("judete", 123, "greu");
check("greu: rundă pornită fără ajutoare, timer de 8s în HUD",
  state.difficulty === "greu" && state.lifelines === 0 &&
  String($("hud-time").textContent) === "8");
useLifeline();
check("greu: ajutorul 50/50 nu face nimic",
  [...$("answers").children].every((b) => !b.disabled));
answer(state.questions[0].correct, null);
check("greu: răspuns corect valorează 150–200",
  state.score >= 150 && state.score <= 200 && state.results[0] === true);

/* Flux pe ușor: 2 ajutoare, 50/50 scoate două variante greșite */
startGame("judete", 123, "usor");
check("ușor: 2 ajutoare, timer de 20s", state.lifelines === 2);
useLifeline();
check("50/50: două variante greșite eliminate, corectul rămâne activ",
  [...$("answers").children].filter((b) => b.disabled).length === 2 &&
  [...$("answers").children].some((b) =>
    !b.disabled && b.lastChild.textContent === state.questions[0].correct) &&
  state.lifelines === 1);
answer("răspuns greșit sigur", null);
check("greșeala intră în cronica campaniei și în teritorii",
  state.review.length === 1 && state.results[0] === false &&
  state.review[0].correct === state.questions[0].correct);
/* Text intro corect gramatical pe fiecare dificultate */
setDifficulty("usor");
check("intro ușor: «2 ajutoare», nu «ajutore»",
  $("intro-line").textContent.includes("2 ajutoare") &&
  !$("intro-line").textContent.includes("ajutore"));
setDifficulty("greu");
check("intro greu: fără ajutor, formulare curată",
  $("intro-line").textContent.includes("Fără ajutor 50/50") &&
  $("intro-line").textContent.includes("nivel greu"));

/* Abandon solo: întoarcere la start, cronometru oprit */
state.multiplayer = false;
startGame("mix", 7, "mediu");
check("butonul de abandon e vizibil la solo", $("btn-quit-game").hidden === false);
quitGame();
check("abandon: ecran start, cronometru oprit",
  !screens.start.hidden && screens.game.hidden && state.timerId === null);

setDifficulty("mediu");
check("setDifficulty salvează alegerea", store.get("geoquiz-romania-difficulty") === "mediu");
store.clear();

/* ---------- Temă deschis/închis/auto ---------- */
check("temă: preferință invalidă cade pe auto",
  themeNormalize("x") === "auto" && themeNormalize(null) === "auto" &&
  themeNormalize("dark") === "dark");
check("temă: auto urmează sistemul, explicitul bate sistemul",
  themeResolve("auto", true) === "dark" && themeResolve("auto", false) === "light" &&
  themeResolve("light", true) === "light" && themeResolve("dark", false) === "dark");
check("întrebările de județe poartă județul (feedback pe hartă)",
  buildRound("judete", mulberry32(7)).every((q) => q.county &&
    COUNTIES.some(([c]) => c === q.county)));


/* ---------- Regresii 1.4.3 ---------- */
// 50/50: total per rundă, o singură folosire per întrebare.
state.multiplayer = false;
startGame("judete", 321, "usor");
check("50/50 ușor: afișează 2 rămase în rundă",
  $("btn-lifeline").textContent.includes("2 rămase în rundă"));
useLifeline(); useLifeline();
check("50/50: al doilea click pe aceeași întrebare nu consumă ajutorul",
  state.lifelines === 1 && $("btn-lifeline").disabled === true &&
  $("btn-lifeline").textContent.includes("1 rămas în rundă"));
answer(state.questions[0].correct, null); nextQuestion();
check("50/50: nu se resetează la întrebarea următoare (tot 1 rămas)",
  state.lifelines === 1 && $("btn-lifeline").disabled === false);
useLifeline();
check("50/50: al doilea ajutor merge la altă întrebare, apoi gata",
  state.lifelines === 0 && $("btn-lifeline").textContent.includes("niciunul rămas"));

// Multiplayer: nume gol respins, dificultatea de pe homepage intră în cameră.
resetMp();
let peerCreated2 = false;
global.Peer = class { constructor() { peerCreated2 = true; } on() {} };
$("mp-nickname").value = "  ";
app.mpCreateRoom();
check("MP: nume gol respins la creare, fără conexiune",
  peerCreated2 === false && $("mp-error").hidden === false);
$("mp-code-input").value = "ABCDE";
mpJoinRoom();
check("MP: nume gol respins și la intrare", peerCreated2 === false);
$("mp-nickname").value = "Razvan";
state.difficulty = "greu";
app.mpCreateRoom();
check("MP: camera moștenește dificultatea aleasă pe homepage",
  mp.difficulty === "greu" && peerCreated2 === true);
delete global.Peer;
resetMp(); state.difficulty = "mediu";

/* ---------- Regresie: harta din feedback arată doar județul întrebării ----------
   Clona mini-hărții moștenea pulsul hărții vii (county-live, ex. Dolj spre
   Craiova) și îl arăta evidențiat la întrebări fără legătură cu el. */
{
  const fakePath = (county, classes) => {
    const set = new Set(classes);
    return { dataset: { county }, _set: set,
      classList: { add: (...cs) => cs.forEach((c) => set.add(c)),
                   remove: (...cs) => cs.forEach((c) => set.delete(c)),
                   contains: (c) => set.has(c) } };
  };
  const fakeMap = (paths) => ({
    cloneNode: () => fakeMap(paths.map((p) => fakePath(p.dataset.county, [...p._set]))),
    querySelectorAll: (sel) => paths.filter((p) =>
      sel.split(",").some((part) => part.trim().split(".").filter(Boolean)
        .every((c) => c === "county" || p._set.has(c)))),
    querySelector: (sel) => {
      const m = sel.match(/data-county="([^"]+)"/);
      return m ? paths.find((p) => p.dataset.county === m[1]) || null : null;
    },
    _paths: paths,
  });
  const mainMap = fakeMap([fakePath("Dolj", ["county-live"]), fakePath("Iași", []), fakePath("Olt", [])]);
  const cloneMap = fakeMap([fakePath("Dolj", ["county-live"]), fakePath("Iași", []), fakePath("Olt", ["map-bad"])]);
  document.querySelector = (sel) => (sel.includes(".map-board") ? mainMap : null);
  const box = $("feedback-map");
  box.firstChild = cloneMap;
  app.mapFeedback("Iași", true);
  const highlighted = (map) => map._paths
    .filter((p) => p._set.has("map-good") || p._set.has("map-bad") || p._set.has("county-live"))
    .map((p) => p.dataset.county);
  check("feedback hartă: doar județul întrebării evidențiat, fără puls moștenit spre Craiova",
    JSON.stringify(highlighted(mainMap)) === '["Iași"]' &&
    JSON.stringify(highlighted(cloneMap)) === '["Iași"]' && box.hidden === false);
  app.mapFeedback(undefined, false);
  check("feedback hartă: întrebare fără județ curăță harta și ascunde mini-harta",
    highlighted(mainMap).length === 0 && highlighted(cloneMap).length === 0 && box.hidden === true);
  delete document.querySelector;
  box.firstChild = undefined;
}

console.log(failures === 0 ? "\nToate testele funcționale au trecut 🏁" : `\n${failures} teste au picat`);
process.exit(failures === 0 ? 0 : 1);
