"use strict";

/* ============================================================
   GeoQuiz România — joc de geografie.
   Fără dependențe, fără build: deschizi index.html și joci.
   ============================================================ */

const ROUND_LENGTH = 10;
const TIME_PER_QUESTION = 15; // secunde, dificultatea medie (implicită)
const HIGHSCORE_KEY = "geoquiz-romania-highscore";
const DIFFICULTY_KEY = "geoquiz-romania-difficulty";

/* Dificultăți: timer, punctaj, ajutor 50/50 și cât de „aproape" sunt
   variantele greșite la județe (aceeași regiune = mai greu de eliminat).
   Punctajul per răspuns corect rămâne între base și base+bonus, ca
   validarea din clasament să poată verifica scorul per dificultate. */
const DIFFICULTIES = {
  usor:  { label: "Ușor",  time: 20, base: 100, bonus: 20, reverse: 0.2,  lifelines: 2 },
  mediu: { label: "Mediu", time: 15, base: 100, bonus: 50, reverse: 0.35, lifelines: 1 },
  greu:  { label: "Greu",  time: 8,  base: 150, bonus: 50, reverse: 0.55, lifelines: 0 },
};
function difficultyConfig(difficulty) {
  return DIFFICULTIES[difficulty] || DIFFICULTIES.mediu;
}
function normalizeDifficulty(difficulty) {
  return Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : "mediu";
}
/* Modul din clasament: mediu rămâne fără sufix (compatibil cu intrările
   vechi), ușor/greu primesc sufix, ca scorurile să nu se amestece. */
function lbModeFor(mode, difficulty) {
  const d = normalizeDifficulty(difficulty);
  return d === "mediu" ? mode : `${mode}-${d}`;
}

/* ---------- Date: județe și reședințe (41 + București) ---------- */

const COUNTIES = [
  ["Alba", "Alba Iulia"],
  ["Arad", "Arad"],
  ["Argeș", "Pitești"],
  ["Bacău", "Bacău"],
  ["Bihor", "Oradea"],
  ["Bistrița-Năsăud", "Bistrița"],
  ["Botoșani", "Botoșani"],
  ["Brașov", "Brașov"],
  ["Brăila", "Brăila"],
  ["Buzău", "Buzău"],
  ["Caraș-Severin", "Reșița"],
  ["Călărași", "Călărași"],
  ["Cluj", "Cluj-Napoca"],
  ["Constanța", "Constanța"],
  ["Covasna", "Sfântu Gheorghe"],
  ["Dâmbovița", "Târgoviște"],
  ["Dolj", "Craiova"],
  ["Galați", "Galați"],
  ["Giurgiu", "Giurgiu"],
  ["Gorj", "Târgu Jiu"],
  ["Harghita", "Miercurea Ciuc"],
  ["Hunedoara", "Deva"],
  ["Ialomița", "Slobozia"],
  ["Iași", "Iași"],
  ["Ilfov", "Buftea"],
  ["Maramureș", "Baia Mare"],
  ["Mehedinți", "Drobeta-Turnu Severin"],
  ["Mureș", "Târgu Mureș"],
  ["Neamț", "Piatra Neamț"],
  ["Olt", "Slatina"],
  ["Prahova", "Ploiești"],
  ["Satu Mare", "Satu Mare"],
  ["Sălaj", "Zalău"],
  ["Sibiu", "Sibiu"],
  ["Suceava", "Suceava"],
  ["Teleorman", "Alexandria"],
  ["Timiș", "Timișoara"],
  ["Tulcea", "Tulcea"],
  ["Vaslui", "Vaslui"],
  ["Vâlcea", "Râmnicu Vâlcea"],
  ["Vrancea", "Focșani"],
];

const COUNTY_FACTS = {
  Ilfov: "Capcana clasică: reședința Ilfovului e Buftea, nu Bucureștiul. Bucureștiul e municipiu separat, înconjurat de Ilfov.",
  Alba: "Alba Iulia e orașul Marii Uniri de la 1 Decembrie 1918.",
  Hunedoara: "Deva e reședința, dar castelul celebru e la Hunedoara: Castelul Corvinilor.",
  Maramureș: "Baia Mare e poarta spre Maramureșul istoric, cu bisericile lui de lemn UNESCO.",
  Tulcea: "Tulcea e poarta de intrare în Delta Dunării.",
  Constanța: "Constanța are cel mai mare port al României la Marea Neagră.",
  Sibiu: "Sibiul a fost Capitală Europeană a Culturii în 2007.",
  Cluj: "Cluj-Napoca e considerat capitala neoficială a Transilvaniei.",
  Iași: "Iașiul e fosta capitală a Moldovei și un mare centru universitar.",
  Timiș: "Timișoara a fost Capitală Europeană a Culturii în 2023.",
};

/* Regiunea istorică a fiecărui județ (aceleași 9 regiuni ca pe hartă).
   Folosită la dificultăți: pe greu variantele greșite vin din aceeași
   regiune, pe ușor din regiuni diferite. */
const COUNTY_REGION = {
  Alba: "Transilvania", "Bistrița-Năsăud": "Transilvania", Brașov: "Transilvania",
  Cluj: "Transilvania", Covasna: "Transilvania", Harghita: "Transilvania",
  Hunedoara: "Transilvania", Mureș: "Transilvania", Sibiu: "Transilvania",
  Arad: "Banat", "Caraș-Severin": "Banat", Timiș: "Banat",
  Bihor: "Crișana", Sălaj: "Crișana",
  Maramureș: "Maramureș", "Satu Mare": "Maramureș",
  Suceava: "Bucovina",
  Bacău: "Moldova", Botoșani: "Moldova", Galați: "Moldova", Iași: "Moldova",
  Neamț: "Moldova", Vaslui: "Moldova", Vrancea: "Moldova",
  Argeș: "Muntenia", Brăila: "Muntenia", Buzău: "Muntenia", Călărași: "Muntenia",
  Dâmbovița: "Muntenia", Giurgiu: "Muntenia", Ialomița: "Muntenia",
  Ilfov: "Muntenia", Prahova: "Muntenia", Teleorman: "Muntenia",
  Dolj: "Oltenia", Gorj: "Oltenia", Mehedinți: "Oltenia", Olt: "Oltenia",
  Vâlcea: "Oltenia",
  Constanța: "Dobrogea", Tulcea: "Dobrogea",
};

/* ---------- Bancă de întrebări: relief & râuri ---------- */
/* format: [întrebare, răspuns corect, [3 variante greșite], explicație] */

const RELIEF_QUESTIONS = [
  ["Care este cel mai înalt vârf din România?", "Vârful Moldoveanu",
    ["Vârful Omu", "Vârful Negoiu", "Vârful Peleaga"],
    "Moldoveanu are 2.544 m și se află în Munții Făgăraș."],
  ["În ce munți se află Vârful Moldoveanu?", "Munții Făgăraș",
    ["Munții Bucegi", "Munții Retezat", "Munții Rodnei"],
    "Făgărașul e cel mai înalt masiv din Carpații românești."],
  ["Care este al doilea vârf ca înălțime din România?", "Vârful Negoiu",
    ["Vârful Omu", "Vârful Parângul Mare", "Vârful Pietrosu"],
    "Negoiu are 2.535 m, tot în Munții Făgăraș."],
  ["Vârful Omu se află în…", "Munții Bucegi",
    ["Munții Făgăraș", "Munții Ceahlău", "Munții Apuseni"],
    "Pe platoul Bucegilor găsești și Babele și Sfinxul."],
  ["Ce râu formează granița de est a României cu Republica Moldova?", "Prutul",
    ["Siretul", "Nistrul", "Dunărea"],
    "Prutul desparte România de Republica Moldova pe aproape toată lungimea graniței."],
  ["Care este cel mai lung râu care curge prin interiorul României?", "Mureșul",
    ["Oltul", "Siretul", "Someșul"],
    "Mureșul străbate Transilvania și iese din țară spre Ungaria, pe la Nădlac."],
  ["Dunărea intră în România pe la…", "Baziaș",
    ["Drobeta-Turnu Severin", "Giurgiu", "Galați"],
    "La Baziaș, în județul Caraș-Severin, Dunărea devine fluviu românesc."],
  ["Care sunt cele trei brațe principale ale Deltei Dunării?", "Chilia, Sulina și Sfântu Gheorghe",
    ["Chilia, Sulina și Periboina", "Sulina, Sfântu Gheorghe și Musura", "Chilia, Sfântu Gheorghe și Gârla Împuțita"],
    "Brațul Sulina e cel amenajat pentru navigație, cu canal drept."],
  ["Delta Dunării este rezervație a biosferei UNESCO din anul…", "1991",
    ["1985", "2000", "1975"],
    "Delta e una dintre cele mai mari zone umede din Europa și adăpostește sute de specii de păsări."],
  ["Ce râu trece prin Craiova?", "Jiul",
    ["Oltul", "Argeșul", "Motru"],
    "Jiul izvorăște din Carpații Meridionali și se varsă în Dunăre."],
  ["Râul care trece prin Cluj-Napoca este…", "Someșul Mic",
    ["Mureșul", "Crișul Repede", "Arieșul"],
    "Someșul Mic se unește cu Someșul Mare la Dej."],
  ["Ce lac vulcanic se află în județul Harghita?", "Lacul Sfânta Ana",
    ["Lacul Roșu", "Lacul Bâlea", "Lacul Colibița"],
    "Sfânta Ana e singurul lac vulcanic din România, format într-un crater."],
  ["Lacul Roșu s-a format prin…", "alunecare de teren",
    ["erupție vulcanică", "topirea unui ghețar", "baraj artificial"],
    "În 1837, o alunecare de teren a blocat cursul râului Bicaz. Trunchiurile copacilor se mai văd și azi."],
  ["Care este cea mai veche unitate de relief din România?", "Munții Măcinului",
    ["Munții Apuseni", "Munții Banatului", "Podișul Dobrogei de Sud"],
    "Munții Măcinului, din Dobrogea, s-au format în orogeneza hercinică, acum sute de milioane de ani."],
  ["Câmpia Bărăganului face parte din…", "Câmpia Română",
    ["Câmpia de Vest", "Câmpia Moldovei", "Câmpia Transilvaniei"],
    "Bărăganul e partea estică a Câmpiei Române, celebră pentru cereale."],
  ["Defileul Porțile de Fier este săpat de…", "Dunăre",
    ["Olt", "Jiu", "Mureș"],
    "La Porțile de Fier, Dunărea trece printre Carpați și Munții Balcani, la granița cu Serbia."],
  ["Care este cel mai înalt drum din România?", "Transalpina",
    ["Transfăgărășanul", "Drumul Național 1", "Transrarăul"],
    "Transalpina (DN67C) urcă până la 2.145 m în Pasul Urdele, în Munții Parâng."],
  ["Transfăgărășanul traversează…", "Munții Făgăraș",
    ["Munții Bucegi", "Munții Parâng", "Munții Retezat"],
    "Drumul trece pe lângă Lacul Bâlea, lac glaciar la peste 2.000 m."],
  ["Ce râu se varsă în Dunăre la Galați?", "Siretul",
    ["Prutul", "Buzăul", "Bârladul"],
    "Siretul adună apele Moldovei și se varsă în Dunăre lângă Galați."],
  ["Oltul izvorăște din…", "Munții Hășmașu Mare",
    ["Munții Făgăraș", "Munții Rodnei", "Munții Apuseni"],
    "Oltul face o mare buclă prin Transilvania, apoi taie Carpații Meridionali spre Dunăre."],
  ["Care munți sunt cunoscuți pentru peșteri și chei, în vestul țării?", "Munții Apuseni",
    ["Munții Rodnei", "Munții Vrancei", "Munții Buzăului"],
    "În Apuseni găsești Peștera Scărișoara, cu ghețar subteran, și Cheile Turzii."],
  ["Piatra Craiului este celebră pentru creasta ei…", "îngustă, ca o lamă de cuțit",
    ["plată, ca un platou", "vulcanică", "acoperită de dune de nisip"],
    "Creasta Pietrei Craiului are circa 25 km și e una dintre cele mai spectaculoase din Carpați."],
  ["Suprafața României este de aproximativ…", "238.000 km²",
    ["180.000 km²", "295.000 km²", "320.000 km²"],
    "Mai exact 238.397 km², locul 8 în Uniunea Europeană ca suprafață."],
  ["Lungimea țărmului românesc la Marea Neagră este de circa…", "245 km",
    ["120 km", "380 km", "500 km"],
    "De la Sulina, în nord, până la Vama Veche, la granița cu Bulgaria."],
  ["Care este cel mai mare lac natural din România?", "Lacul Razim",
    ["Lacul Snagov", "Lacul Techirghiol", "Lacul Bâlea"],
    "Razim face parte din complexul lagunar Razim-Sinoe, lângă Delta Dunării."],
  ["Râul Bega trece prin orașul…", "Timișoara",
    ["Arad", "Oradea", "Reșița"],
    "Canalul Bega a făcut din Timișoara un oraș navigabil, legat de Dunăre prin Tisa."],
];

/* ---------- Bancă de întrebări: orașe, regiuni, vecini ---------- */

const CITY_QUESTIONS = [
  ["Care este al doilea oraș ca populație din România, după București?", "Cluj-Napoca",
    ["Timișoara", "Iași", "Constanța"],
    "Cluj-Napoca a depășit celelalte mari orașe în ultimele recensăminte."],
  ["Cu câte țări se învecinează România?", "5",
    ["4", "6", "7"],
    "Ucraina, Republica Moldova, Bulgaria, Serbia și Ungaria."],
  ["Care țară NU se învecinează cu România?", "Polonia",
    ["Ucraina", "Serbia", "Ungaria"],
    "Polonia e aproape, dar între noi e Ucraina."],
  ["Capitala istorică a Moldovei, înainte de Iași, a fost…", "Suceava",
    ["Bacău", "Roman", "Vaslui"],
    "Suceava a fost capitală în vremea lui Ștefan cel Mare."],
  ["Orașul Marii Uniri din 1918 este…", "Alba Iulia",
    ["Cluj-Napoca", "Brașov", "Sibiu"],
    "La 1 Decembrie 1918, la Alba Iulia s-a votat unirea Transilvaniei cu România."],
  ["Castelul Corvinilor se află în orașul…", "Hunedoara",
    ["Deva", "Alba Iulia", "Sighișoara"],
    "E unul dintre cele mai mari castele medievale din Europa."],
  ["Cetatea medievală UNESCO, locul nașterii lui Vlad Țepeș, este…", "Sighișoara",
    ["Brașov", "Sibiu", "Mediaș"],
    "Sighișoara păstrează Turnul cu Ceas și străzi medievale locuite și azi."],
  ["Mănăstirea Voroneț, cu celebra ei pictură albastră, e în județul…", "Suceava",
    ["Neamț", "Botoșani", "Iași"],
    "Voronețul e supranumit „Capela Sixtină a Răsăritului”."],
  ["Cel mai mare port al României este la…", "Constanța",
    ["Galați", "Brăila", "Mangalia"],
    "Portul Constanța e cel mai mare port maritim al României."],
  ["Orașul-port de unde pleci cu vaporul spre Delta Dunării este…", "Tulcea",
    ["Galați", "Brăila", "Sulina"],
    "Din Tulcea pleacă navele spre Sulina și Sfântu Gheorghe."],
  ["Capitala neoficială a Olteniei este…", "Craiova",
    ["Târgu Jiu", "Râmnicu Vâlcea", "Drobeta-Turnu Severin"],
    "Craiova e cel mai mare oraș din Oltenia."],
  ["Regiunea istorică din nord-vestul țării, cu orașul Oradea, este…", "Crișana",
    ["Banatul", "Maramureșul", "Bucovina"],
    "Crișana e străbătută de cele trei Crișuri: Alb, Negru și Repede."],
  ["Timișoara se află în regiunea istorică…", "Banat",
    ["Crișana", "Transilvania", "Oltenia"],
    "Banatul e regiunea dintre Mureș, Dunăre și granița cu Serbia și Ungaria."],
  ["Dobrogea se află între…", "Dunăre și Marea Neagră",
    ["Prut și Siret", "Carpați și Dunăre", "Mureș și Tisa"],
    "Dobrogea cuprinde județele Constanța și Tulcea."],
  ["Care oraș a fost Capitală Europeană a Culturii în 2023?", "Timișoara",
    ["Sibiu", "Cluj-Napoca", "Iași"],
    "Sibiul fusese Capitală Europeană a Culturii în 2007."],
  ["Podul lui Apollodor din Damasc, construit de romani peste Dunăre, era la…", "Drobeta-Turnu Severin",
    ["Giurgiu", "Călărași", "Brăila"],
    "Podul, construit în anii 103–105 d.Hr., era cel mai lung pod al lumii antice."],
  ["Cel mai estic oraș al României este…", "Sulina",
    ["Constanța", "Tulcea", "Mangalia"],
    "Sulina e singurul oraș din Delta Dunării, la vărsarea brațului Sulina în mare."],
  ["Orașul de sub Tâmpa, cu Biserica Neagră, este…", "Brașov",
    ["Sibiu", "Predeal", "Râșnov"],
    "Biserica Neagră e cea mai mare biserică gotică din sud-estul Europei."],
  ["Fosta capitală a Țării Românești, cu Turnul Chindia, este…", "Târgoviște",
    ["Pitești", "Câmpulung", "Curtea de Argeș"],
    "Târgoviște a fost capitală în vremea lui Vlad Țepeș."],
  ["Bucovina corespunde, în mare, județului…", "Suceava",
    ["Botoșani", "Neamț", "Maramureș"],
    "Bucovina de sud e azi în județul Suceava; nordul ei e în Ucraina."],
  ["Care oraș e cunoscut pentru clădirile Art Nouveau și băile termale din apropiere?", "Oradea",
    ["Arad", "Satu Mare", "Zalău"],
    "Centrul Oradei e un muzeu în aer liber de arhitectură Art Nouveau."],
  ["România a aderat la Uniunea Europeană în anul…", "2007",
    ["2004", "2010", "2000"],
    "În 2004 intrasem în NATO; în 2007, în Uniunea Europeană."],
  ["Cea mai lungă graniță a României este cu…", "Ucraina",
    ["Bulgaria", "Ungaria", "Republica Moldova"],
    "Granița cu Ucraina are circa 650 km, în nord și în est, spre Deltă."],
  ["Orașul Brăila se află pe malul…", "Dunării",
    ["Prutului", "Siretului", "Mării Negre"],
    "Brăila a fost un mare port dunărean de cereale în secolul al XIX-lea."],
  ["Ce localitate din Maramureș e cunoscută pentru Cimitirul Vesel?", "Săpânța",
    ["Sighetu Marmației", "Baia Mare", "Vișeu de Sus"],
    "Crucile albastre pictate de la Săpânța spun, cu umor, povestea celor îngropați."],
  ["Regiunea istorică din centrul țării, înconjurată de Carpați, este…", "Transilvania",
    ["Moldova", "Muntenia", "Dobrogea"],
    "Transilvania e înconjurată de Carpații Orientali, Meridionali și Apuseni."],
];

/* ---------- Utilitare ---------- */

// RNG cu seed (mulberry32): același seed = aceeași secvență, pentru multiplayer.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(array, rng = Math.random) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sample(array, count, rng = Math.random) {
  return shuffle(array, rng).slice(0, count);
}

/* ---------- Construirea întrebărilor ---------- */

/* Variantele greșite pentru o întrebare de județ, după dificultate:
   greu = vecini de regiune (greu de eliminat), ușor = alte regiuni. */
function countyDistractors(county, rng, difficulty) {
  const others = COUNTIES.filter(([c]) => c !== county);
  if (difficulty === "mediu") return sample(others, 3, rng);
  const region = COUNTY_REGION[county];
  const same = others.filter(([c]) => COUNTY_REGION[c] === region);
  const rest = others.filter(([c]) => COUNTY_REGION[c] !== region);
  const first = difficulty === "greu" ? same : rest;
  const second = difficulty === "greu" ? rest : same;
  return [...sample(first, Math.min(3, first.length), rng),
          ...sample(second, 3, rng)].slice(0, 3);
}

function countyQuestion([county, capital], rng = Math.random, difficulty = "mediu") {
  const cfg = difficultyConfig(difficulty);
  const reverse = rng() < cfg.reverse;
  if (reverse) {
    const wrong = countyDistractors(county, rng, difficulty).map(([c]) => c);
    return {
      category: "Județe & reședințe", county,
      text: `Orașul ${capital} este reședința cărui județ?`,
      correct: county,
      options: shuffle([county, ...wrong], rng),
      fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
    };
  }
  const wrong = countyDistractors(county, rng, difficulty)
    .filter(([, cap]) => cap !== capital).map(([, cap]) => cap);
  return {
    category: "Județe & reședințe", county,
    text: `Care este reședința județului ${county}?`,
    correct: capital,
    options: shuffle([capital, ...wrong], rng),
    fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
  };
}

function bankQuestion([text, correct, wrong, fact], category, rng = Math.random) {
  return { category, text, correct, options: shuffle([correct, ...wrong], rng), fact };
}

function buildRound(mode, rng = Math.random, difficulty = "mediu") {
  difficulty = normalizeDifficulty(difficulty);
  let pool;
  if (mode === "judete") {
    pool = COUNTIES.map((c) => countyQuestion(c, rng, difficulty));
  } else if (mode === "relief") {
    pool = RELIEF_QUESTIONS.map((q) => bankQuestion(q, "Relief & râuri", rng));
  } else if (mode === "orase") {
    pool = CITY_QUESTIONS.map((q) => bankQuestion(q, "Orașe & regiuni", rng));
  } else {
    pool = [
      ...COUNTIES.map((c) => countyQuestion(c, rng, difficulty)),
      ...RELIEF_QUESTIONS.map((q) => bankQuestion(q, "Relief & râuri", rng)),
      ...CITY_QUESTIONS.map((q) => bankQuestion(q, "Orașe & regiuni", rng)),
    ];
  }
  return sample(pool, ROUND_LENGTH, rng);
}

/* ---------- Record (localStorage) ---------- */

function loadHighscore() {
  try {
    const raw = localStorage.getItem(HIGHSCORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Date corupte / format vechi: fără un scor numeric valid nu există record,
    // altfel am afișa "undefined puncte" și n-am mai putea salva un record nou.
    if (!parsed || typeof parsed !== "object" ||
        typeof parsed.score !== "number" || !Number.isFinite(parsed.score) || parsed.score < 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveHighscore(score) {
  try {
    localStorage.setItem(HIGHSCORE_KEY, JSON.stringify({ score, date: new Date().toISOString() }));
  } catch {
    /* localStorage indisponibil (ex. mod privat) — jocul merge și fără record */
  }
}

/* ---------- Starea jocului ---------- */

const state = {
  mode: "mix",
  questions: [],
  index: 0,
  score: 0,
  correctCount: 0,
  streak: 0,
  bestStreak: 0,
  answered: false,
  roundLength: ROUND_LENGTH,
  timerId: null,
  deadline: 0,
  multiplayer: false,
  difficulty: "mediu",
  lifelines: 1,     // ajutoare 50/50 rămase în toată runda (nu per întrebare)
  lifelineUsedThisQuestion: false,
  results: [],      // true/false per întrebare, pentru banda de teritorii
  review: [],       // întrebările greșite, pentru cronica de la final
};

const $ = (id) => document.getElementById(id);

const screens = {
  start: $("screen-start"),
  game: $("screen-game"),
  end: $("screen-end"),
  lobby: $("screen-lobby"),
  podium: $("screen-podium"),
};

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.hidden = key !== name;
  }
}

function renderHighscore() {
  const record = loadHighscore();
  for (const id of ["highscore-start", "highscore-end"]) {
    const el = $(id);
    if (record) {
      el.textContent = `Record local: ${record.score} puncte`;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }
}

/* ---------- Fluxul jocului ---------- */

function startGame(mode, seed = null, difficulty = state.difficulty) {
  state.mode = mode;
  state.difficulty = normalizeDifficulty(difficulty);
  state.lifelines = difficultyConfig(state.difficulty).lifelines;
  state.lifelineUsedThisQuestion = false;
  state.results = [];
  state.review = [];
  state.questions = seed === null
    ? buildRound(mode, Math.random, state.difficulty)
    : buildRound(mode, mulberry32(seed), state.difficulty);
  // Dacă o bancă ar avea vreodată mai puține întrebări decât ROUND_LENGTH,
  // runda e cât banca, nu crăpăm pe o întrebare inexistentă.
  state.roundLength = state.questions.length;
  state.answered = false;
  state.index = 0;
  state.score = 0;
  state.correctCount = 0;
  state.streak = 0;
  state.bestStreak = 0;
  clearMapHighlights();
  showScreen("game");
  $("leaderboard-panel").hidden = !state.multiplayer;
  $("btn-quit-game").hidden = state.multiplayer;
  document.body.classList.toggle("in-race", state.multiplayer);
  showQuestion();
  if (state.multiplayer) mpSendProgress(false);
}

function showQuestion() {
  const question = state.questions[state.index];
  if (!question) { endGame(); return; }
  state.answered = false;
  state.lifelineUsedThisQuestion = false;

  $("hud-progress").textContent = `${state.index + 1}/${state.roundLength}`;
  $("hud-score").textContent = state.score;
  updateStreakHud();
  $("question-category").textContent =
    `${question.category} · ${difficultyConfig(state.difficulty).label}`;
  renderTerritories();
  updateLifelineButton();
  $("question-text").textContent = question.text;
  $("feedback").hidden = true;

  const answersEl = $("answers");
  answersEl.innerHTML = "";
  question.options.forEach((option, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "answer-btn";
    btn.innerHTML = `<span class="answer-key">${"ABCD"[i]}</span><span class="answer-text"></span>`;
    btn.lastChild.textContent = option;
    btn.addEventListener("click", () => answer(option, btn));
    answersEl.appendChild(btn);
  });

  startTimer();
}

/* Banda de teritorii: un romb per întrebare — cucerit (auriu),
   pierdut (roșu), curent (contur), rămas (stins). Ca pe tabla de joc. */
function renderTerritories() {
  const el = $("territories");
  if (!el) return;
  el.innerHTML = "";
  for (let i = 0; i < state.roundLength; i++) {
    const cell = document.createElement("span");
    cell.className = "territory" +
      (i < state.results.length
        ? (state.results[i] ? " territory-won" : " territory-lost")
        : i === state.index ? " territory-current" : "");
    el.appendChild(cell);
  }
}

function updateLifelineButton() {
  const btn = $("btn-lifeline");
  if (!btn) return;
  const cfg = difficultyConfig(state.difficulty);
  btn.hidden = cfg.lifelines === 0;
  btn.disabled = state.answered || state.lifelines <= 0 || state.lifelineUsedThisQuestion;
  const left = state.lifelines === 1 ? "1 rămas în rundă" : `${state.lifelines} rămase în rundă`;
  btn.textContent = state.lifelines <= 0
    ? "Ajutor 50/50 · niciunul rămas în rundă"
    : state.lifelineUsedThisQuestion
      ? `Ajutor 50/50 folosit aici · ${left}`
      : `Ajutor 50/50 · ${left}`;
}

/* 50/50: scoate două variante greșite. O dată per ajutor, nu după răspuns. */
function useLifeline() {
  if (state.answered || state.lifelines <= 0 || state.lifelineUsedThisQuestion) return;
  const question = state.questions[state.index];
  if (!question) return;
  const wrongBtns = [...$("answers").children]
    .filter((btn) => !btn.disabled && btn.lastChild.textContent !== question.correct);
  if (wrongBtns.length < 2) return;
  state.lifelines--;
  state.lifelineUsedThisQuestion = true;
  shuffle(wrongBtns).slice(0, 2).forEach((btn) => {
    btn.disabled = true;
    btn.classList.add("eliminated");
  });
  updateLifelineButton();
}

function updateStreakHud() {
  const el = $("hud-streak");
  el.textContent = state.streak >= 2 ? `×${state.streak}` : state.streak === 1 ? "1" : "—";
  el.classList.toggle("streak-hot", state.streak >= 3);
}

function startTimer() {
  stopTimer();
  state.deadline = Date.now() + difficultyConfig(state.difficulty).time * 1000;
  timerShownSecond = -1;
  tickTimer();
  state.timerId = setInterval(tickTimer, 100);
}

function stopTimer() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function timeLeftSeconds() {
  return Math.max(0, (state.deadline - Date.now()) / 1000);
}

// Referințe cache-uite: tickTimer rulează de 10 ori/secundă, nu căutăm în DOM de fiecare dată.
let timerEls = null;
let timerShownSecond = -1;
function tickTimer() {
  const left = timeLeftSeconds();
  if (!timerEls) timerEls = { time: $("hud-time"), bar: $("timer-bar") };
  const shown = Math.ceil(left);
  if (shown !== timerShownSecond) {
    timerShownSecond = shown;
    timerEls.time.textContent = shown;
  }
  const total = difficultyConfig(state.difficulty).time;
  // transform, nu width: fără layout la fiecare tick, doar compositing.
  timerEls.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / total))})`;
  timerEls.bar.classList.toggle("warning", left <= total * 0.45 && left > total * 0.22);
  timerEls.bar.classList.toggle("danger", left <= total * 0.22);
  if (left <= 0) {
    answer(null, null); // timpul a expirat
  }
}

function answer(chosen, chosenBtn) {
  if (state.answered) return;
  const question = state.questions[state.index];
  if (!question) return;
  // Click ajuns după deadline (interval întârziat / tab în fundal) = timeout,
  // nu răspuns corect cu bonus 0.
  if (chosen !== null && timeLeftSeconds() <= 0) { chosen = null; chosenBtn = null; }
  state.answered = true;
  stopTimer();

  const isCorrect = chosen === question.correct;
  const buttons = [...$("answers").children];

  buttons.forEach((btn) => {
    btn.disabled = true;
    const label = btn.lastChild.textContent;
    if (label === question.correct) btn.classList.add("correct");
    else if (btn === chosenBtn) btn.classList.add("wrong");
  });

  state.results[state.index] = isCorrect;
  renderTerritories();
  updateLifelineButton();

  const title = $("feedback-title");
  if (isCorrect) {
    const cfg = difficultyConfig(state.difficulty);
    const timeBonus = Math.round((timeLeftSeconds() / cfg.time) * cfg.bonus);
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    // Bonus de serie de la 3 corecte la rând, plafonat la base+bonus,
    // ca scorul să rămână verificabil în clasament.
    const streakBonus = state.streak >= 3 ? 10 : 0;
    const points = Math.min(cfg.base + cfg.bonus, cfg.base + timeBonus + streakBonus);
    state.score += points;
    state.correctCount++;
    const cheer = state.streak >= 5 ? "Ești de neoprit!" :
      state.streak >= 3 ? "Serie caldă!" :
      timeBonus >= cfg.bonus * 0.7 ? "Rapid ca fulgerul!" : "Teritoriu cucerit!";
    title.textContent = `${cheer} +${points} puncte` +
      (streakBonus && points > cfg.base + timeBonus ? " (cu bonus de serie)" : "");
    title.className = "feedback-title good";
  } else {
    state.streak = 0;
    state.review.push({ text: question.text, correct: question.correct, fact: question.fact });
    title.textContent = chosen === null
      ? `Timpul te-a bătut. Era: ${question.correct}`
      : `Ai pierdut teritoriul. Era: ${question.correct}`;
    title.className = "feedback-title bad";
  }

  mapFeedback(question.county, isCorrect);
  $("feedback-fact").textContent = question.fact;
  $("hud-score").textContent = state.score;
  updateStreakHud();
  $("btn-next").textContent = state.index + 1 >= state.roundLength ? "Vezi rezultatul →" : "Următoarea întrebare →";
  $("feedback").hidden = false;
  $("btn-next").focus({ preventScroll: true });
  if (state.multiplayer) mpSendProgress(false);
}

/* Șterge orice evidențiere de pe hărți: răspunsul anterior (map-good/
   map-bad) ȘI pulsul hărții vii de pe start (county-live). Fără asta,
   clona din feedback moștenea județul care pulsa pe start (ex. spre
   Craiova) și îl arăta evidențiat la întrebări fără legătură cu el,
   pe lângă județul corect — harta părea că arată greșit. */
function clearMapHighlights() {
  if (typeof document.querySelector !== "function") return;
  const box = $("feedback-map");
  const roots = [document.querySelector(".map-board .ro-map"), box && box.firstChild];
  for (const root of roots) {
    if (!root || typeof root.querySelectorAll !== "function") continue;
    root.querySelectorAll(".county.map-good, .county.map-bad, .county.county-live")
      .forEach((p) => p.classList.remove("map-good", "map-bad", "county-live"));
  }
}

/* Feedback pe hartă: județul întrebării se colorează verde/roșu pe o
   mini-hartă în feedback (clonă a hărții de pe start, fără etichete)
   și rămâne colorat și pe harta mare. Fără județ (relief/orașe) = nimic.
   Doar județul întrebării rămâne evidențiat, nimic altceva. */
function mapFeedback(county, isCorrect) {
  const box = $("feedback-map");
  if (!box) return;
  clearMapHighlights();
  if (!county || typeof document.querySelector !== "function") { box.hidden = true; return; }
  const main = document.querySelector(".map-board .ro-map");
  if (!main || typeof main.cloneNode !== "function") { box.hidden = true; return; }
  if (!box.firstChild) box.appendChild(main.cloneNode(true));
  const cls = isCorrect ? "map-good" : "map-bad";
  for (const root of [main, box.firstChild]) {
    if (!root || typeof root.querySelector !== "function") continue;
    const path = root.querySelector(`.county[data-county="${county}"]`);
    if (path) path.classList.add(cls);
  }
  box.hidden = false;
}

function nextQuestion() {
  if (!state.answered) return; // dublu-click pe Next / Enter repetat nu sar întrebări
  state.index++;
  if (state.index >= state.roundLength) {
    endGame();
  } else {
    const y = typeof window !== "undefined" ? window.scrollY : 0;
    showQuestion();
    if (typeof window !== "undefined" && window.scrollTo) window.scrollTo(0, y);
    if (state.multiplayer) mpSendProgress(false);
  }
}

/* Abandon solo: oprim cronometrul și ne întoarcem la start, fără scor
   trimis în clasament. În multiplayer butonul e ascuns (cursa continuă). */
function quitGame() {
  if (state.multiplayer) return;
  stopTimer();
  state.answered = true;
  clearMapHighlights();
  renderHighscore();
  showScreen("start");
  lbRefresh().catch(() => {});
}

function gradeMessage(correct, total = ROUND_LENGTH) {
  if (total > 0 && correct === total) return `${total}/${total}! România e a ta, coroana ți se cuvine.`;
  const ratio = total > 0 ? correct / total : 0;
  if (ratio >= 0.8) return "Aproape toată harta e a ta. Vecinii deja îți plătesc tribut.";
  if (ratio >= 0.6) return "Binișor! Ai cucerit mai mult de jumătate. Restul data viitoare.";
  if (ratio >= 0.4) return "Ai ținut câteva teritorii. Baza e acolo, mai o rundă?";
  return "Harta te-a bătut azi. Se întâmplă și la case mai mari — revanșă?";
}

function endGame() {
  if (state.multiplayer) {
    mpSendProgress(true);
    showPodium();
    lbOnMultiplayerEnd();
    return;
  }
  showScreen("end");
  const accuracy = state.roundLength ? Math.round((state.correctCount / state.roundLength) * 100) : 0;
  $("end-grade").textContent = gradeMessage(state.correctCount, state.roundLength);
  $("stat-score").textContent = state.score;
  $("stat-accuracy").textContent = `${accuracy}%`;
  $("stat-streak").textContent = state.bestStreak;
  renderReview();

  const record = loadHighscore();
  const isRecord = !record || state.score > record.score;
  if (isRecord && state.score > 0) saveHighscore(state.score);
  $("end-record").hidden = !isRecord || state.score === 0;
  renderHighscore();
  lbOnGameEnd();
}

/* Cronica campaniei: ce ai greșit, cu răspunsul corect — de recitit
   înainte de revanșă. Textul vine din banca de întrebări, randat ca text. */
function renderReview() {
  const box = $("end-review");
  const list = $("end-review-list");
  if (!box || !list) return;
  list.innerHTML = "";
  box.hidden = state.review.length === 0;
  for (const item of state.review) {
    const li = document.createElement("li");
    li.className = "review-item";
    const q = document.createElement("p");
    q.className = "review-q";
    q.textContent = item.text;
    const a = document.createElement("p");
    a.className = "review-a";
    a.textContent = `Răspuns corect: ${item.correct}. ${item.fact}`;
    li.appendChild(q);
    li.appendChild(a);
    list.appendChild(li);
  }
}

/* ---------- Evenimente ---------- */

document.querySelectorAll(".mode-card").forEach((card) => {
  card.addEventListener("click", () => startGame(card.dataset.mode));
});

function renderDifficulty() {
  const cfg = difficultyConfig(state.difficulty);
  document.querySelectorAll(".difficulty-btn").forEach((btn) => {
    const active = btn.dataset.difficulty === state.difficulty;
    btn.classList.toggle("difficulty-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  const intro = $("intro-line");
  if (intro) {
    intro.textContent =
      `10 teritorii de cucerit, câte ${cfg.time} secunde de întrebare, nivel ${cfg.label.toLowerCase()}. ` +
      `Rapid = puncte bonus. ` +
      (cfg.lifelines ? `Ai ${cfg.lifelines} ${cfg.lifelines === 1 ? "ajutor" : "ajutoare"} 50/50, folosește-l cu cap.` : "Fără ajutor 50/50. Curaj.") +
      ` Ia harta întreagă dacă poți.`;
  }
}
function setDifficulty(difficulty) {
  state.difficulty = normalizeDifficulty(difficulty);
  try { localStorage.setItem(DIFFICULTY_KEY, state.difficulty); } catch { /* ignorăm */ }
  renderDifficulty();
}
document.querySelectorAll(".difficulty-btn").forEach((btn) => {
  btn.addEventListener("click", () => setDifficulty(btn.dataset.difficulty));
});
try {
  const savedDifficulty = localStorage.getItem(DIFFICULTY_KEY);
  if (savedDifficulty) state.difficulty = normalizeDifficulty(savedDifficulty);
} catch { /* ignorăm */ }
renderDifficulty();

$("btn-lifeline").addEventListener("click", useLifeline);
$("btn-quit-game").addEventListener("click", quitGame);

$("btn-next").addEventListener("click", nextQuestion);
$("btn-again").addEventListener("click", () => { state.multiplayer = false; startGame(state.mode); });
$("btn-menu").addEventListener("click", () => {
  clearMapHighlights();
  renderHighscore();
  showScreen("start");
  lbRefresh().catch(() => {});
});

document.addEventListener("keydown", (event) => {
  if (screens.game.hidden || event.repeat) return;
  const key = event.key.toLowerCase();
  const byNumber = ["1", "2", "3", "4"].indexOf(key);
  const byLetter = ["a", "b", "c", "d"].indexOf(key); // butoanele sunt etichetate A–D
  const idx = byNumber !== -1 ? byNumber : byLetter;
  if (!state.answered && idx !== -1) {
    const btn = $("answers").children[idx];
    if (btn) btn.click();
  } else if (state.answered && event.key === "Enter") {
    // btn-next e focusat: fără preventDefault, Enter ar genera și un click pe el
    // și am avansa de două ori.
    event.preventDefault();
    nextQuestion();
  }
});

/* ---------- Zarul: nu știi ce mod? decide zarul ---------- */
const DICE_DOTS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};
function paintDice(face, value) {
  face.innerHTML = "";
  for (const [x, y] of DICE_DOTS[value]) {
    const dot = document.createElement("i");
    dot.style.left = x + "%";
    dot.style.top = y + "%";
    face.appendChild(dot);
  }
}
(function wireDice() {
  const btn = $("btn-dice");
  const face = $("dice-face");
  if (!btn || !face || typeof btn.addEventListener !== "function") return;
  paintDice(face, 5);
  let rolling = false;
  btn.addEventListener("click", () => {
    if (rolling) return;
    rolling = true;
    face.classList.add("rolling");
    const modes = ["judete", "relief", "orase", "mix"];
    const pick = modes[Math.floor(Math.random() * modes.length)];
    let ticks = 0;
    const iv = setInterval(() => {
      paintDice(face, 1 + Math.floor(Math.random() * 6));
      if (++ticks >= 9) {
        clearInterval(iv);
        face.classList.remove("rolling");
        rolling = false;
        startGame(pick);
      }
    }, 70);
  });
})();

/* ---------- Harta vie: județe care pulsează și răspund la apăsare ---------- */
(function livingMap() {
  if (typeof window === "undefined" || typeof document.querySelectorAll !== "function") return;
  const note = $("map-live-note");
  const paths = [...document.querySelectorAll(".map-board .county")];
  if (!note || paths.length === 0) return;
  const capitalOf = Object.fromEntries(COUNTIES);
  let current = null;
  function spotlight(path, announce) {
    if (current) current.classList.remove("county-live");
    current = path;
    if (!path) return;
    path.classList.add("county-live");
    if (announce) {
      const county = path.dataset.county;
      const region = COUNTY_REGION[county] || "";
      note.textContent = `${county} · reședința ${capitalOf[county] || "—"}${region ? " · " + region : ""}`;
    }
  }
  for (const path of paths) {
    path.addEventListener("click", () => spotlight(path, true));
    path.addEventListener("mouseenter", () => spotlight(path, true));
  }
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) {
    setInterval(() => {
      if (screens.start.hidden || document.hidden) return;
      spotlight(paths[Math.floor(Math.random() * paths.length)], false);
    }, 3800);
  }
})();

renderHighscore();
showScreen("start");

/* ---------- Export pentru teste (Node) ---------- */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
  mulberry32, shuffle, sample, buildRound, ROUND_LENGTH,
  DIFFICULTIES, difficultyConfig, normalizeDifficulty, lbModeFor,
  COUNTY_REGION, countyDistractors, useLifeline, setDifficulty,
  COUNTIES, RELIEF_QUESTIONS, CITY_QUESTIONS,
  loadHighscore, gradeMessage, state, screens, showScreen,
  startGame, showQuestion, answer, nextQuestion, endGame, quitGame,
};
}

/* ---------- Multiplayer: cursă cu prietenii (PeerJS, peer-to-peer) ---------- */

const MP_PREFIX = "geoquiz-ro-";
const NICK_KEY = "geoquiz-romania-nickname";
const MODE_LABELS = { judete: "Județe & reședințe", relief: "Relief & râuri", orase: "Orașe", mix: "Mix total", quiz: "Quiz" };
// În clasament, cursele multiplayer au mod distinct (mp-<campanie>), ca să
// stea separat de rundele solo. MODE_LABELS rămâne doar pentru modurile de joc.
const LB_MODE_LABELS = {};
for (const [mode, label] of Object.entries(MODE_LABELS)) {
  LB_MODE_LABELS[mode] = label;
  LB_MODE_LABELS[`${mode}-usor`] = `${label} · Ușor`;
  LB_MODE_LABELS[`${mode}-greu`] = `${label} · Greu`;
  LB_MODE_LABELS[`mp-${mode}`] = `Multiplayer · ${label}`;
  LB_MODE_LABELS[`mp-${mode}-usor`] = `Multiplayer · ${label} · Ușor`;
  LB_MODE_LABELS[`mp-${mode}-greu`] = `Multiplayer · ${label} · Greu`;
}
function lbCategory(mode) {
  return typeof mode === "string" && mode.startsWith("mp-") ? "multiplayer" : "solo";
}

const mp = {
  peer: null,
  isHost: false,
  code: null,
  myId: null,
  myName: "",
  mode: "mix",
  players: new Map(), // id -> {id,name,index,score,streak,finished,connected}
  conns: new Map(),   // host: guestId -> DataConnection
  hostConn: null,     // guest: connection to host
  racing: false,
  difficulty: "mediu", // aleasă de gazdă, aceeași pentru toată camera
  seed: null,         // seedul cursei curente (pentru cine intră târziu)
  hostLeft: false,
  lbSubmitted: false, // scorul cursei curente a fost deja trimis în clasamentul MP
};

function mpError(message) {
  const el = $("mp-error");
  el.textContent = message;
  el.hidden = !message;
}

function mpNickname() {
  const name = [...$("mp-nickname").value.trim()].slice(0, 20).join("");
  if (name) {
    try { localStorage.setItem(NICK_KEY, name); } catch { /* ignorăm */ }
    return name;
  }
  return "";
}

const MP_CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ"; // fără I, L, O — se confundă ușor
const MP_CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/;

function mpRoomCode() {
  let code = "";
  for (let i = 0; i < 5; i++) code += MP_CODE_LETTERS[Math.floor(Math.random() * MP_CODE_LETTERS.length)];
  return code;
}

/* Date primite de la alți jucători = neîncrezute: le aducem în limite valide,
   ca un client stricat/modificat să nu spargă clasamentul (NaN, scor uriaș…). */
function mpClampInt(value, min, max) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

function mpSanitizePlayer(raw) {
  if (!raw || typeof raw !== "object" || raw.id === undefined || raw.id === null) return null;
  const finished = !!raw.finished;
  const index = finished ? ROUND_LENGTH : mpClampInt(raw.index, 0, ROUND_LENGTH);
  return {
    id: String(raw.id),
    name: [...String(raw.name || "Jucător")].slice(0, 20).join("") || "Jucător",
    index,
    // Invariant legitim: max base+bonus puncte per întrebare răspunsă,
    // după dificultatea cursei (150 mediu, 120 ușor, 200 greu).
    score: mpClampInt(raw.score, 0,
      index * (difficultyConfig(mp.difficulty).base + difficultyConfig(mp.difficulty).bonus)),
    streak: mpClampInt(raw.streak, 0, index),
    finished,
    connected: raw.connected !== false,
    host: !!raw.host,
    waiting: !!raw.waiting,
  };
}

function mpSanitizePlayers(raw) {
  if (!Array.isArray(raw)) return null;
  return raw.map(mpSanitizePlayer).filter(Boolean);
}

/* Nume unic în cameră: al doilea "Razvan" devine "Razvan (2)". */
function mpUniqueName(base, excludeId = null) {
  const taken = new Set([...mp.players.values()]
    .filter((pl) => pl.id !== excludeId)
    .map((pl) => pl.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const candidate = [...base].slice(0, 20 - suffix.length).join("") + suffix;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

/* Reconectare la serverul de semnalizare PeerJS dacă pică (codul camerei rămâne). */
function mpWatchPeer(peer) {
  peer.on("disconnected", () => {
    if (mp.peer === peer) { try { peer.reconnect(); } catch { /* deja închis */ } }
  });
}

function mpPeerAvailable() {
  if (typeof Peer === "undefined") {
    mpError("Multiplayerul nu s-a putut încărca (verifică internetul și reîncarcă pagina). Single-player merge în continuare!");
    return false;
  }
  return true;
}

function mpReset() {
  if (mp.peer) { try { mp.peer.destroy(); } catch { /* deja închis */ } }
  Object.assign(mp, { peer: null, isHost: false, code: null, myId: null, myName: "", mode: "mix", difficulty: "mediu", players: new Map(), conns: new Map(), hostConn: null, racing: false, seed: null, hostLeft: false, lbSubmitted: false });
  // Fără asta, modul ales într-o cameră veche rămânea activ în camera nouă,
  // deși selectul arăta altceva.
  const modeSelect = $("lobby-mode");
  if (modeSelect) modeSelect.value = "mix";
  const difficultySelect = $("lobby-difficulty");
  if (difficultySelect) difficultySelect.value = "mediu";
  state.multiplayer = false;
  document.body.classList.remove("in-race");
}

function mpPlayerList() {
  return [...mp.players.values()].sort((a, b) =>
    b.score - a.score || b.index - a.index || a.name.localeCompare(b.name));
}

function mpBroadcast(message) {
  for (const conn of mp.conns.values()) {
    if (conn.open) conn.send(message);
  }
}

function mpSyncLobby() {
  mpBroadcast({ type: "lobby", players: mpPlayerList(), mode: mp.mode, difficulty: mp.difficulty, code: mp.code });
  renderLobby();
}

function mpSyncLeaderboard() {
  mpBroadcast({ type: "leaderboard", players: mpPlayerList() });
  renderLeaderboard();
  if (!screens.podium.hidden) renderPodium();
}

/* ----- Gazdă ----- */

function mpRequireName() {
  const name = mpNickname();
  if ([...name].length < 2) {
    mpError("Scrie-ți numele întâi (minimum 2 caractere), ca prietenii să știe cu cine joacă.");
    $("mp-nickname").focus({ preventScroll: true });
    return "";
  }
  return name;
}

function mpCreateRoom() {
  if (!mpPeerAvailable()) return;
  const name = mpRequireName();
  if (!name) return;
  mpError("");
  const homeDifficulty = state.difficulty;
  mpReset();
  mp.isHost = true;
  mp.myName = name;
  mp.difficulty = normalizeDifficulty(homeDifficulty);
  mp.code = mpRoomCode();
  const peer = new Peer(MP_PREFIX + mp.code);
  mp.peer = peer;
  mpWatchPeer(peer);

  peer.on("open", (id) => {
    if (mp.peer !== peer) return; // cameră înlocuită între timp (dublu-click etc.)
    mp.myId = id;
    if (!mp.myName) mp.myName = "Jucător 1";
    mp.players.set(id, { id, name: mp.myName, index: 0, score: 0, streak: 0, finished: false, connected: true, host: true, waiting: false });
    showLobby();
  });
  peer.on("connection", (conn) => {
    if (mp.peer !== peer) return;
    conn.on("open", () => {
      mp.conns.set(conn.peer, conn);
    });
    conn.on("data", (data) => mpHostOnData(conn, data));
    conn.on("close", () => mpHostOnDisconnect(conn.peer));
    conn.on("error", () => mpHostOnDisconnect(conn.peer));
  });
  peer.on("error", (err) => {
    if (mp.peer !== peer) return;
    if (err.type === "unavailable-id") {
      mpCreateRoom(); // codul e luat, generăm altul
    } else if (!mp.myId) {
      mpError("Nu am putut crea camera. Verifică internetul și încearcă din nou.");
      mpReset();
    }
  });
}

function mpHostOnData(conn, data) {
  if (!data || typeof data !== "object") return;
  if (data.type === "join") {
    const existing = mp.players.get(conn.peer);
    if (existing) {
      // Re-join de la același peer: NU resetăm progresul din mijlocul cursei.
      existing.connected = true;
      mpSyncLobby();
      if (mp.racing) mpSyncLeaderboard();
      return;
    }
    const base = [...String(data.name || "").trim()].slice(0, 20).join("") || `Jucător ${mp.players.size + 1}`;
    const player = { id: conn.peer, name: mpUniqueName(base), index: 0, score: 0, streak: 0, finished: false, connected: true, host: false, waiting: false };
    // Intrat în mijlocul cursei? Îi trimitem startul cu același seed, ca să
    // joace și el. Dacă toți au terminat deja, așteaptă revanșa (waiting),
    // altfel ar bloca butonul de revanșă la nesfârșit.
    const raceInProgress = mp.racing && mp.seed !== null &&
      [...mp.players.values()].some((pl) => !pl.finished && pl.connected && !pl.waiting);
    if (mp.racing && !raceInProgress) player.waiting = true;
    mp.players.set(conn.peer, player);
    mpSyncLobby();
    if (mp.racing) mpSyncLeaderboard();
    if (raceInProgress && conn.open) {
      conn.send({ type: "start", seed: mp.seed, mode: mp.mode, difficulty: mp.difficulty, count: ROUND_LENGTH });
    }
  } else if (data.type === "progress") {
    const player = mp.players.get(conn.peer);
    if (!player) return;
    player.finished = !!data.finished;
    player.index = player.finished ? ROUND_LENGTH : mpClampInt(data.index, 0, ROUND_LENGTH);
    player.score = mpClampInt(data.score, 0, player.index * 150);
    player.streak = mpClampInt(data.streak, 0, player.index);
    mpSyncLeaderboard();
  }
}

function mpHostOnDisconnect(peerId) {
  const player = mp.players.get(peerId);
  mp.conns.delete(peerId);
  if (!player) return;
  if (mp.racing) {
    player.connected = false;
    mpSyncLeaderboard();
  } else {
    mp.players.delete(peerId);
    mpSyncLobby();
  }
}

function mpStartRace() {
  if (!mp.isHost) return;
  if (!screens.game.hidden) return; // deja în cursă (dublu-click pe start/revanșă)
  const seed = Math.floor(Math.random() * 0xffffffff);
  for (const player of [...mp.players.values()]) {
    // Deconectații nu mai participă la revanșă (rămâneau în clasament cu 0).
    if (!player.connected && player.id !== mp.myId) { mp.players.delete(player.id); continue; }
    player.index = 0; player.score = 0; player.streak = 0; player.finished = false; player.waiting = false;
  }
  mp.racing = true;
  mp.seed = seed;
  mpBroadcast({ type: "start", seed, mode: mp.mode, difficulty: mp.difficulty, count: ROUND_LENGTH });
  mpBeginRace(seed, mp.mode, mp.difficulty);
}

/* ----- Oaspete ----- */

function mpJoinRoom() {
  if (!mpPeerAvailable()) return;
  const name = mpRequireName();
  if (!name) return;
  const code = $("mp-code-input").value.trim().toUpperCase();
  if (!MP_CODE_RE.test(code)) {
    mpError("Codul camerei are 5 litere (fără I, L sau O). Verifică-l și încearcă din nou.");
    return;
  }
  mpError("");
  mpReset();
  mp.code = code;
  mp.myName = name;
  const peer = new Peer();
  mp.peer = peer;
  mpWatchPeer(peer);

  peer.on("open", (id) => {
    if (mp.peer !== peer) return;
    mp.myId = id;
    const conn = peer.connect(MP_PREFIX + code, { reliable: true });
    mp.hostConn = conn;
    conn.on("open", () => conn.send({ type: "join", name: mp.myName }));
    conn.on("data", mpGuestOnData);
    conn.on("close", mpHostLeft);
    conn.on("error", mpHostLeft);
  });
  peer.on("error", (err) => {
    if (mp.peer !== peer) return;
    if (err.type === "peer-unavailable") {
      mpError(`Nu am găsit camera ${code}. Poate gazda a închis-o sau codul e greșit.`);
      mpReset();
    } else if (!mp.hostConn || !mp.hostConn.open) {
      mpError("Conexiunea a eșuat. Verifică internetul și încearcă din nou.");
    }
  });
}

function mpGuestOnData(data) {
  if (!data || typeof data !== "object") return;
  if (data.type === "lobby") {
    const players = mpSanitizePlayers(data.players);
    if (!players) return;
    mp.players = new Map(players.map((p) => [p.id, p]));
    if (Object.hasOwn(MODE_LABELS, data.mode)) mp.mode = data.mode;
    mp.difficulty = normalizeDifficulty(data.difficulty);
    if (!mp.racing) showLobby();
    renderLobby();
  } else if (data.type === "start") {
    if (!screens.game.hidden) return; // start duplicat în mijlocul cursei: nu restartăm
    if (typeof data.seed !== "number" || !Number.isFinite(data.seed)) return;
    const mode = Object.hasOwn(MODE_LABELS, data.mode) ? data.mode : "mix";
    mp.difficulty = normalizeDifficulty(data.difficulty);
    mp.racing = true;
    mp.seed = data.seed;
    for (const player of mp.players.values()) {
      player.index = 0; player.score = 0; player.streak = 0; player.finished = false; player.waiting = false;
    }
    mpBeginRace(data.seed, mode, mp.difficulty);
  } else if (data.type === "leaderboard") {
    const players = mpSanitizePlayers(data.players);
    if (!players) return;
    mp.players = new Map(players.map((p) => [p.id, p]));
    renderLeaderboard();
    if (!screens.podium.hidden) renderPodium();
  }
}

function mpHostLeft() {
  if (!mp.peer || mp.hostLeft) return;
  mp.hostLeft = true;
  mp.racing = false;
  // Bannerul e în ecranul de joc; în lobby/podium anunțăm pe elementele de acolo,
  // altfel oaspetele aștepta la nesfârșit fără să știe că gazda a plecat.
  if (!screens.game.hidden) {
    const banner = $("mp-banner");
    banner.textContent = "Gazda a părăsit camera. Poți termina cursa solo, până la clasament.";
    banner.hidden = false;
  } else if (!screens.lobby.hidden) {
    const note = $("lobby-guest-note");
    note.textContent = "Gazda a părăsit camera. Ieși și creează tu o cameră nouă.";
    note.hidden = false;
  } else if (!screens.podium.hidden) {
    const wait = $("podium-wait");
    wait.textContent = "Gazda a părăsit camera, deci nu mai vine nicio revanșă. Poți ieși.";
    wait.hidden = false;
  }
}

/* ----- Cursa ----- */

function mpBeginRace(seed, mode, difficulty = "mediu") {
  state.multiplayer = true;
  mp.difficulty = normalizeDifficulty(difficulty);
  mp.lbSubmitted = false;
  $("podium-lb-status").textContent = "";
  $("mp-banner").hidden = true;
  renderLeaderboard();
  startGame(mode, seed, mp.difficulty);
}

function mpSendProgress(finished) {
  const total = state.roundLength || ROUND_LENGTH;
  const progress = {
    index: Math.min(finished ? total : state.index + (state.answered ? 1 : 0), total),
    score: state.score,
    streak: state.streak,
    finished,
  };
  if (mp.isHost) {
    const me = mp.players.get(mp.myId);
    if (me) Object.assign(me, progress);
    mpSyncLeaderboard();
  } else if (mp.hostConn && mp.hostConn.open) {
    mp.hostConn.send({ type: "progress", ...progress });
  }
}

function playerRow(player, position) {
  const total = state.roundLength || ROUND_LENGTH;
  const pct = Math.min(100, Math.round((player.index / total) * 100));
  const row = document.createElement("li");
  row.className = "lb-row" + (player.id === mp.myId ? " lb-me" : "") + (!player.connected ? " lb-off" : "");
  row.innerHTML = `
    <span class="lb-pos">${position}</span>
    <span class="lb-main">
      <span class="lb-name"></span>
      <span class="lb-track"><span class="lb-fill" style="width:${pct}%"></span></span>
    </span>
    <span class="lb-meta">${player.finished ? "sosit" : player.waiting ? "așteaptă revanșa" : "în cursă"} · ${player.index}/${total}<br><strong>${player.score}</strong> pct</span>`;
  row.querySelector(".lb-name").textContent =
    player.name + (player.host ? " (gazdă)" : "") + (!player.connected ? " (deconectat)" : "") +
    (player.streak >= 3 ? ` · serie ×${player.streak}` : "");
  return row;
}

function renderLeaderboard() {
  const list = $("leaderboard-list");
  list.innerHTML = "";
  mpPlayerList().forEach((player, i) => list.appendChild(playerRow(player, i + 1)));
}

function showPodium() {
  document.body.classList.remove("in-race");
  showScreen("podium");
  renderPodium();
}

function renderPodium() {
  const players = mpPlayerList();
  const allDone = players.length > 0 &&
    players.every((p) => p.finished || !p.connected || p.waiting);
  // Coroana o ia cel mai bun dintre cei care AU terminat: un deconectat cu
  // scor mare, dar cursă neterminată, nu câștigă. La egalitate de scor, egalitate.
  const finishers = players.filter((p) => p.finished);
  const topScore = finishers.length ? finishers[0].score : null;
  const winners = topScore === null ? [] : finishers.filter((p) => p.score === topScore);
  $("podium-title").textContent = allDone ? "Clasament final" : "Ai terminat! Așteptăm restul…";
  $("podium-winner").textContent = !allDone
    ? "Clasamentul se actualizează live, pe măsură ce termină și ceilalți."
    : winners.length === 0
      ? "Nimeni nu a terminat cursa."
      : winners.length > 1
        ? `Egalitate pe primul loc: ${winners.map((w) => w.name).join(" și ")}`
        : winners[0].id === mp.myId
          ? "Ai câștigat coroana, șefu'!"
          : `Câștigător: ${winners[0].name}`;
  const list = $("podium-list");
  list.innerHTML = "";
  players.forEach((player, i) => {
    const row = playerRow(player, i + 1);
    if (allDone && winners.some((w) => w.id === player.id)) row.classList.add("lb-winner");
    list.appendChild(row);
  });
  $("btn-rematch").hidden = !mp.isHost;
  $("btn-rematch").disabled = !allDone;
  $("btn-rematch").textContent = allDone ? "Revanșă" : "Așteptăm să termine toți…";
  $("podium-wait").hidden = mp.isHost;
}

/* ----- Lobby ----- */

function showLobby() {
  showScreen("lobby");
  $("lobby-code").textContent = mp.code;
  const link = `${location.origin}${location.pathname}?room=${mp.code}`;
  $("lobby-link").value = link;
  $("lobby-mode").value = mp.mode;
  const difficultySelect = $("lobby-difficulty");
  if (difficultySelect) difficultySelect.value = mp.difficulty;
  $("lobby-host-controls").hidden = !mp.isHost;
  $("lobby-guest-note").hidden = mp.isHost;
  renderLobby();
}

function renderLobby() {
  $("lobby-mode-label").textContent =
    `${MODE_LABELS[mp.mode] || mp.mode} · ${difficultyConfig(mp.difficulty).label}`;
  const list = $("lobby-players");
  list.innerHTML = "";
  for (const player of mp.players.values()) {
    const li = document.createElement("li");
    li.className = "lobby-player" + (player.id === mp.myId ? " lb-me" : "");
    li.textContent = `${player.name}${player.host ? " (gazdă)" : ""}${player.id === mp.myId ? " (tu)" : ""}`;
    list.appendChild(li);
  }
  $("lobby-count").textContent = `${mp.players.size} ${mp.players.size === 1 ? "jucător" : "jucători"} în cameră`;
}

function mpLeave() {
  stopTimer();
  mpReset();
  $("mp-banner").hidden = true;
  renderHighscore();
  showScreen("start");
}

/* ----- Evenimente multiplayer ----- */

$("btn-create-room").addEventListener("click", mpCreateRoom);
$("btn-join-room").addEventListener("click", mpJoinRoom);
$("mp-code-input").addEventListener("keydown", (e) => { if (e.key === "Enter") mpJoinRoom(); });
$("mp-code-input").addEventListener("input", (e) => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
});
$("btn-start-race").addEventListener("click", mpStartRace);
$("btn-rematch").addEventListener("click", mpStartRace);
$("btn-leave-lobby").addEventListener("click", mpLeave);
$("btn-leave-podium").addEventListener("click", mpLeave);
$("lobby-mode").addEventListener("change", (e) => {
  mp.mode = e.target.value;
  if (mp.isHost) mpSyncLobby();
});
$("lobby-difficulty").addEventListener("change", (e) => {
  mp.difficulty = normalizeDifficulty(e.target.value);
  if (mp.isHost) mpSyncLobby();
});
$("btn-copy-link").addEventListener("click", async () => {
  const input = $("lobby-link");
  try {
    await navigator.clipboard.writeText(input.value);
    $("btn-copy-link").textContent = "Copiat!";
  } catch {
    input.select();
    document.execCommand("copy");
    $("btn-copy-link").textContent = "Copiat!";
  }
  setTimeout(() => { $("btn-copy-link").textContent = "Copiază linkul"; }, 2000);
});

/* Prefill din linkul de invitație ?room=CODE + nickname salvat */
(function mpInit() {
  try {
    const saved = localStorage.getItem(NICK_KEY);
    if (saved) $("mp-nickname").value = saved;
  } catch { /* ignorăm */ }
  const room = new URLSearchParams(location.search).get("room");
  if (room && MP_CODE_RE.test(room.toUpperCase())) {
    $("mp-code-input").value = room.toUpperCase();
    $("mp-section").scrollIntoView({ behavior: "smooth", block: "center" });
    $("mp-nickname").focus();
  }
})();

/* ---------- Clasamentul cuceritorilor (global + local) ---------- */

// Global: funcție serverless + stocare cheie-valoare
// (Netlify: netlify/functions/leaderboard.mjs + Blobs;
//  Cloudflare Pages: functions/api/leaderboard.js + Workers KV).
// Dacă API-ul nu răspunde (fișier local, GitHub Pages, offline), arătăm
// clasamentul local din localStorage: cel mai bun scor per nume, pe dispozitiv.
const LB_API = "/api/leaderboard";
const LB_API_FALLBACK = "/.netlify/functions/leaderboard";
const LB_LOCAL_KEY = "geoquiz-romania-local-leaderboard";
const LB_MAX_SCORE = ROUND_LENGTH * 200; // greu: 150 + bonus max. 50, per întrebare

let lbGlobalAvailable = null; // null = nu știm încă, true/false după primul fetch
let lbPendingEntry = null;    // scorul rundei încheiate, netrimis încă (fără nume)
let lbTab = "solo";           // "solo" | "multiplayer"
let lbCachedEntries = [];     // ultimele intrări randate (pentru comutarea tabului)
let lbCachedGlobal = false;

function lbSavedNickname() {
  try {
    const name = (localStorage.getItem(NICK_KEY) || "").trim();
    return [...name].length >= 2 ? [...name].slice(0, 20).join("") : "";
  } catch {
    return "";
  }
}

function lbClampEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = [...String(raw.name || "").trim().replace(/\s+/g, " ")].slice(0, 20).join("");
  if ([...name].length < 2 || /[<>&]/.test(name)) return null;
  const total = mpClampInt(raw.total, 1, ROUND_LENGTH);
  const mode = Object.hasOwn(LB_MODE_LABELS, raw.mode) ? raw.mode : "mix";
  const cfg = difficultyConfig(
    mode.endsWith("-usor") ? "usor" : mode.endsWith("-greu") ? "greu" : "mediu");
  return {
    name,
    score: mpClampInt(raw.score, 0, Math.min(LB_MAX_SCORE, total * (cfg.base + cfg.bonus))),
    mode,
    correct: mpClampInt(raw.correct, 0, total),
    total,
    ts: typeof raw.ts === "string" ? raw.ts : "",
  };
}

function lbSort(entries) {
  return [...entries].sort((a, b) =>
    b.score - a.score || b.correct - a.correct || a.ts.localeCompare(b.ts));
}

/* ----- Clasament local (fallback) ----- */

function lbCapPerCategory(entries, perCategory) {
  const counts = { solo: 0, multiplayer: 0 };
  return lbSort(entries).filter((entry) => {
    const category = lbCategory(entry.mode);
    counts[category]++;
    return counts[category] <= perCategory;
  });
}

function lbLoadLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LB_LOCAL_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return lbCapPerCategory(parsed.map(lbClampEntry).filter(Boolean), 50);
  } catch {
    return [];
  }
}

function lbSaveLocal(entry) {
  const entries = lbLoadLocal();
  // Cel mai bun scor per nume, separat pe categorii: un scor MP nu-l șterge
  // pe cel solo al aceluiași jucător (și invers).
  const key = `${lbCategory(entry.mode)}:${entry.name.toLowerCase()}`;
  const entryKey = (e) => `${lbCategory(e.mode)}:${e.name.toLowerCase()}`;
  const existing = entries.find((e) => entryKey(e) === key);
  if (!existing || entry.score > existing.score) {
    const next = lbCapPerCategory([
      ...entries.filter((e) => entryKey(e) !== key),
      entry,
    ], 100);
    try { localStorage.setItem(LB_LOCAL_KEY, JSON.stringify(next)); } catch { /* ignorăm */ }
    return next;
  }
  return entries;
}

/* ----- API global ----- */

async function lbApiFetch(options) {
  // Ruta frumoasă întâi; dacă funcția nu e rutată acolo (404), calea clasică.
  let res = await fetch(LB_API, options);
  if (res.status === 404) res = await fetch(LB_API_FALLBACK, options);
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  return res.json();
}

async function lbFetchGlobal() {
  const data = await lbApiFetch({ headers: { accept: "application/json" } });
  if (!data || !Array.isArray(data.entries)) throw new Error("răspuns invalid");
  return lbCapPerCategory(data.entries.map(lbClampEntry).filter(Boolean), 50);
}

async function lbPostGlobal(entry) {
  const data = await lbApiFetch({
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      name: entry.name, score: entry.score, mode: entry.mode,
      correct: entry.correct, total: entry.total,
    }),
  });
  if (!data || !Array.isArray(data.entries)) throw new Error("răspuns invalid");
  return {
    rank: Number.isInteger(data.rank) ? data.rank : null,
    entries: lbCapPerCategory(data.entries.map(lbClampEntry).filter(Boolean), 50),
  };
}

/* ----- Randare galerie a cuceritorilor ----- */

const LB_CROWN_SVG =
  '<svg class="hof-crown" viewBox="0 0 64 44" aria-hidden="true">' +
  '<path d="M4 38 L8 12 L22 26 L32 6 L42 26 L56 12 L60 38 Z"/>' +
  '<rect x="4" y="38" width="56" height="4"/>' +
  '<circle cx="8" cy="9" r="3.4"/><circle cx="32" cy="4" r="3.8"/><circle cx="56" cy="9" r="3.4"/></svg>';

function lbRender(entries, { global }) {
  lbCachedEntries = entries;
  lbCachedGlobal = global;
  const list = $("hof-list");
  const status = $("hof-status");
  const note = $("hof-note");
  const me = lbSavedNickname().toLowerCase();
  list.innerHTML = "";
  for (const [tab, id] of [["solo", "hof-tab-solo"], ["multiplayer", "hof-tab-mp"]]) {
    const btn = $(id);
    btn.classList.toggle("hof-tab-active", lbTab === tab);
    btn.setAttribute("aria-selected", String(lbTab === tab));
  }
  entries = entries.filter((entry) => lbCategory(entry.mode) === lbTab);

  if (!entries.length) {
    status.textContent = lbTab === "multiplayer"
      ? "Încă nicio cursă multiplayer în clasament. Adună-ți prietenii într-o cameră!"
      : "Încă niciun scor în clasament. Fii primul!";
  } else {
    status.textContent = global
      ? (lbTab === "multiplayer"
        ? "Clasament global · cei mai buni din cursele cu prietenii."
        : "Clasament global · cei mai buni jucători solo.")
      : "Clasament local · doar pe acest dispozitiv.";
    entries.forEach((entry, i) => {
      const li = document.createElement("li");
      li.className = "lb-row hof-row" +
        (i < 3 ? ` hof-rank-${i + 1}` : "") +
        (me && entry.name.toLowerCase() === me ? " lb-me" : "");
      li.innerHTML =
        `<span class="lb-pos">${i + 1}</span>` +
        `<span class="lb-main"><span class="lb-name"></span>` +
        `<span class="hof-mode"></span></span>` +
        `<span class="lb-meta"><strong></strong><br><span class="hof-correct"></span></span>`;
      const nameEl = li.querySelector(".lb-name");
      if (i === 0) nameEl.innerHTML = LB_CROWN_SVG;
      nameEl.appendChild(document.createTextNode(entry.name));
      li.querySelector(".hof-mode").textContent = LB_MODE_LABELS[entry.mode];
      li.querySelector("strong").textContent = `${entry.score} pct`;
      li.querySelector(".hof-correct").textContent = `${entry.correct}/${entry.total} corecte`;
      list.appendChild(li);
    });
  }

  note.hidden = global;
  if (!global) {
    note.textContent =
      "Clasament local, salvat doar pe acest dispozitiv — cel global nu e disponibil momentan.";
  }
}

async function lbRefresh() {
  const btn = $("btn-hof-refresh");
  btn.disabled = true;
  $("hof-status").textContent = "Se încarcă clasamentul…";
  try {
    const entries = await lbFetchGlobal();
    lbGlobalAvailable = true;
    lbRender(entries, { global: true });
  } catch {
    lbGlobalAvailable = false;
    lbRender(lbLoadLocal(), { global: false });
  } finally {
    btn.disabled = false;
  }
}

/* ----- Trimiterea scorului la final de rundă (single-player) ----- */

function lbSetEndStatus(text) {
  $("end-lb-status").textContent = text;
}

async function lbSubmitEntry(entry) {
  lbTab = "solo";
  lbSaveLocal(entry); // local întâi: scorul nu se pierde niciodată
  lbSetEndStatus("Se trimite scorul în clasament…");
  try {
    const { rank, entries } = await lbPostGlobal(entry);
    lbGlobalAvailable = true;
    lbRender(entries, { global: true });
    lbSetEndStatus(rank
      ? `Ești pe locul ${rank} în clasamentul global!`
      : "Scorul tău e în clasamentul global!");
  } catch {
    lbGlobalAvailable = false;
    lbRender(lbLoadLocal(), { global: false });
    lbSetEndStatus("Scor salvat în clasamentul local de pe acest dispozitiv.");
  }
}

function lbOnGameEnd() {
  const entry = lbClampEntry({
    name: lbSavedNickname() || "Cuceritor",
    score: state.score,
    mode: lbModeFor(state.mode, state.difficulty),
    correct: state.correctCount,
    total: state.roundLength,
    ts: new Date().toISOString(),
  });
  lbPendingEntry = entry;
  $("end-lb-error").hidden = true;

  if (!entry || entry.score <= 0) {
    $("end-lb-form").hidden = true;
    lbSetEndStatus("Fără puncte, fără loc în clasament. Mai o rundă?");
    lbRefresh().catch(() => {});
    return;
  }

  const nickname = lbSavedNickname();
  if (nickname) {
    $("end-lb-form").hidden = true;
    lbSubmitEntry({ ...entry, name: nickname }).catch(() => {});
  } else {
    // Fără nume salvat: îl cerem inline, o singură dată (se refolosește
    // și la multiplayer, e aceeași cheie în localStorage).
    lbSetEndStatus("Intră în clasamentul global cu scorul ăsta:");
    $("end-lb-form").hidden = false;
    lbRefresh().catch(() => {});
  }
}

/* ----- Trimiterea scorului la final de cursă multiplayer ----- */

// Fiecare jucător își trimite propriul scor, o singură dată per cursă: doar
// el își știe răspunsurile corecte (ceilalți văd doar scorul live), iar
// validarea serverului cere scor între correct*100 și correct*150.
async function lbOnMultiplayerEnd() {
  if (mp.lbSubmitted) return;
  mp.lbSubmitted = true;
  const status = $("podium-lb-status");
  const me = mp.players.get(mp.myId);
  const rawName = (me && me.name) || mp.myName || lbSavedNickname() || "";
  const entry = lbClampEntry({
    name: rawName.replace(/[<>&]/g, "").trim(),
    score: state.score,
    mode: `mp-${lbModeFor(state.mode, state.difficulty)}`,
    correct: state.correctCount,
    total: state.roundLength,
    ts: new Date().toISOString(),
  });
  if (!entry || entry.score <= 0) {
    status.textContent = "Fără puncte, fără loc în clasamentul multiplayer.";
    return;
  }
  lbSaveLocal(entry);
  status.textContent = "Se trimite scorul în clasamentul multiplayer…";
  try {
    const { rank, entries } = await lbPostGlobal(entry);
    lbGlobalAvailable = true;
    lbTab = "multiplayer";
    lbRender(entries, { global: true });
    status.textContent = rank
      ? `Ești pe locul ${rank} în clasamentul multiplayer!`
      : "Scorul tău e în clasamentul multiplayer!";
  } catch {
    lbGlobalAvailable = false;
    lbTab = "multiplayer";
    lbRender(lbLoadLocal(), { global: false });
    status.textContent = "Scor salvat în clasamentul local de pe acest dispozitiv.";
  }
}

function lbSubmitFromForm() {
  const input = $("end-lb-name");
  const name = [...input.value.trim().replace(/\s+/g, " ")].slice(0, 20).join("");
  const error = $("end-lb-error");
  if ([...name].length < 2 || /[<>&]/.test(name)) {
    error.textContent = "Alege un nume de 2–20 de caractere, fără < sau >.";
    error.hidden = false;
    input.focus();
    return;
  }
  error.hidden = true;
  try { localStorage.setItem(NICK_KEY, name); } catch { /* ignorăm */ }
  $("mp-nickname").value = name;
  $("end-lb-form").hidden = true;
  if (lbPendingEntry) {
    const entry = { ...lbPendingEntry, name };
    lbPendingEntry = null;
    lbSubmitEntry(entry).catch(() => {});
  }
}

function lbSetTab(tab) {
  lbTab = tab;
  lbRender(lbCachedEntries, { global: lbCachedGlobal });
}
$("hof-tab-solo").addEventListener("click", () => lbSetTab("solo"));
$("hof-tab-mp").addEventListener("click", () => lbSetTab("multiplayer"));
$("btn-hof-refresh").addEventListener("click", () => { lbRefresh().catch(() => {}); });
$("btn-end-lb-submit").addEventListener("click", lbSubmitFromForm);
$("end-lb-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") lbSubmitFromForm();
});

/* La încărcare: încearcă globalul, cade pe local dacă nu răspunde. */
lbRefresh().catch(() => {});


/* ---------- Temă luminos / întunecat / auto ---------- */
// Preferința se salvează; scriptul inline din <head> o aplică înainte de
// primul paint (fără flash). Aici doar comutăm și ținem butoanele la zi.
const THEME_KEY = "geoquiz-romania-theme";

function themeNormalize(pref) {
  return ["light", "dark", "auto"].includes(pref) ? pref : "auto";
}
function themeResolve(pref, systemDark) {
  pref = themeNormalize(pref);
  return pref === "auto" ? (systemDark ? "dark" : "light") : pref;
}
function themeSystemDark() {
  return typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches;
}
function themeApply(pref) {
  pref = themeNormalize(pref);
  const resolved = themeResolve(pref, themeSystemDark());
  const root = document.documentElement;
  if (root && root.dataset) {
    root.dataset.theme = resolved;
    root.dataset.themePref = pref;
  }
  if (typeof document.querySelectorAll === "function") {
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      const active = btn.dataset && btn.dataset.themePref === pref;
      btn.classList.toggle("theme-active", !!active);
      btn.setAttribute("aria-pressed", String(!!active));
    });
  }
  const meta = typeof document.querySelector === "function"
    ? document.querySelector('meta[name="theme-color"]') : null;
  if (meta && meta.setAttribute) {
    meta.setAttribute("content", resolved === "dark" ? "#122b20" : "#21513d");
  }
  return resolved;
}
function themeInitialPref() {
  try { return themeNormalize(localStorage.getItem(THEME_KEY)); }
  catch { return "auto"; }
}
if (typeof document.querySelectorAll === "function") {
  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pref = themeNormalize(btn.dataset && btn.dataset.themePref);
      try { localStorage.setItem(THEME_KEY, pref); } catch { /* ignorăm */ }
      themeApply(pref);
    });
  });
}
if (typeof matchMedia === "function") {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (themeInitialPref() === "auto") themeApply("auto");
  };
  if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
  else if (mq.addListener) mq.addListener(onSystemChange);
}
themeApply(themeInitialPref());

/* ---------- Ediția de Crăciun ---------- */

// Pornită automat în decembrie și primele zile din ianuarie; butonul din
// subsol o poate opri/porni oricând, iar alegerea se păstrează.
const XMAS_KEY = "geoquiz-romania-xmas";

function xmasDefaultForDate(date) {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

function xmasInitialEnabled() {
  try {
    const saved = localStorage.getItem(XMAS_KEY);
    if (saved === "on") return true;
    if (saved === "off") return false;
  } catch { /* ignorăm */ }
  return xmasDefaultForDate(new Date());
}

let xmasSnow = null; // { stop() } cât timp ninge
function xmasStartSnow() {
  const canvas = $("snow-canvas");
  if (!canvas || typeof canvas.getContext !== "function") return;
  if (typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let flakes = [];
  let rafId = null;
  let last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Densitate modestă, plafonată: lin pe mobil, fără să mănânce bateria.
    const count = Math.min(110, Math.max(50, Math.round(width / 14)));
    flakes = Array.from({ length: count }, () => {
      const depth = Math.random(); // 0 = departe (mic, lent, palid), 1 = aproape
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.1 + depth * 2.1,
        speed: 10 + depth * 26,              // px/s, cădere lină
        sway: 6 + Math.random() * 14,        // px, legănare laterală
        phase: Math.random() * Math.PI * 2,
        swaySpeed: 0.25 + Math.random() * 0.35,
        alpha: 0.45 + depth * 0.5,
      };
    });
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    ctx.clearRect(0, 0, width, height);
    const dark = document.documentElement &&
      document.documentElement.dataset.theme === "dark";
    ctx.fillStyle = dark ? "#ffffff" : "#a9c0dc";
    // Fără shadowBlur: e cel mai scump lucru pe canvas, mai ales pe mobil.
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x += 3.5 * dt; // vânt ușor
      f.phase += dt * f.swaySpeed;
      if (f.y > height + 4) { f.y = -4; f.x = Math.random() * width; }
      if (f.x > width + 4) f.x = -4;
      const x = f.x + Math.sin(f.phase) * f.sway * 0.15;
      ctx.globalAlpha = f.alpha * (dark ? 1 : 0.5);
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function onVisibility() {
    if (document.hidden) {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      last = 0;
    } else if (rafId === null && xmasSnow) {
      rafId = requestAnimationFrame(frame);
    }
  }

  let resizeQueued = false;
  function onResize() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; resize(); });
  }
  resize();
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);
  rafId = requestAnimationFrame(frame);

  xmasSnow = {
    stop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, width, height);
      xmasSnow = null;
    },
  };
}

function xmasApply(enabled) {
  document.body.classList.toggle("xmas", enabled);
  const btn = $("btn-xmas-toggle");
  btn.textContent = `Tema de Crăciun: ${enabled ? "pornită" : "oprită"}`;
  btn.setAttribute("aria-pressed", String(enabled));
  if (enabled && !xmasSnow) xmasStartSnow();
  if (!enabled && xmasSnow) xmasSnow.stop();
}

$("btn-xmas-toggle").addEventListener("click", () => {
  const enabled = !document.body.classList.contains("xmas");
  try { localStorage.setItem(XMAS_KEY, enabled ? "on" : "off"); } catch { /* ignorăm */ }
  xmasApply(enabled);
});

xmasApply(xmasInitialEnabled());

/* ---------- Export pentru teste (Node), partea multiplayer ---------- */
if (typeof module !== "undefined" && module.exports) {
  Object.assign(module.exports, {
    mp, mpReset, mpHostOnData, mpGuestOnData, mpHostLeft, mpStartRace,
    mpJoinRoom, mpCreateRoom, mpUniqueName, mpSanitizePlayers, renderPodium,
    lbClampEntry, lbLoadLocal, lbSaveLocal, lbSort, lbOnGameEnd, lbRefresh, lbCategory, lbOnMultiplayerEnd, lbSetTab, lbRender,
    xmasDefaultForDate, xmasInitialEnabled, themeNormalize, themeResolve, themeApply, mapFeedback, clearMapHighlights,
  });
}
