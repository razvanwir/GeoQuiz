"use strict";

/* ============================================================
   GeoQuiz România — joc de geografie pentru bacalaureat.
   Fără dependențe, fără build: deschizi index.html și joci.
   ============================================================ */

const ROUND_LENGTH = 10;
const TIME_PER_QUESTION = 15; // secunde
const HIGHSCORE_KEY = "geoquiz-romania-highscore";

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
    "Mai exact 238.397 km², locul 12 în Uniunea Europeană ca suprafață."],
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
    "Portul Constanța e cel mai mare port la Marea Neagră."],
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
  ["Ce oraș din Maramureș e cunoscut pentru Cimitirul Vesel?", "Săpânța",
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

function countyQuestion([county, capital], rng = Math.random) {
  const reverse = rng() < 0.35;
  if (reverse) {
    const wrong = sample(COUNTIES.filter(([c]) => c !== county), 3, rng).map(([c]) => c);
    return {
      category: "Județe & reședințe",
      text: `Orașul ${capital} este reședința cărui județ?`,
      correct: county,
      options: shuffle([county, ...wrong], rng),
      fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
    };
  }
  const wrong = sample(COUNTIES.filter(([, cap]) => cap !== capital), 3, rng).map(([, cap]) => cap);
  return {
    category: "Județe & reședințe",
    text: `Care este reședința județului ${county}?`,
    correct: capital,
    options: shuffle([capital, ...wrong], rng),
    fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
  };
}

function bankQuestion([text, correct, wrong, fact], category, rng = Math.random) {
  return { category, text, correct, options: shuffle([correct, ...wrong], rng), fact };
}

function buildRound(mode, rng = Math.random) {
  let pool;
  if (mode === "judete") {
    pool = COUNTIES.map((c) => countyQuestion(c, rng));
  } else if (mode === "relief") {
    pool = RELIEF_QUESTIONS.map((q) => bankQuestion(q, "Relief & râuri", rng));
  } else if (mode === "orase") {
    pool = CITY_QUESTIONS.map((q) => bankQuestion(q, "Orașe & regiuni", rng));
  } else {
    pool = [
      ...COUNTIES.map((c) => countyQuestion(c, rng)),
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
    return raw ? JSON.parse(raw) : null;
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
  timerId: null,
  deadline: 0,
  multiplayer: false,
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
      el.textContent = `Recordul tău: ${record.score} puncte`;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }
}

/* ---------- Fluxul jocului ---------- */

function startGame(mode, seed = null) {
  state.mode = mode;
  state.questions = seed === null ? buildRound(mode) : buildRound(mode, mulberry32(seed));
  state.index = 0;
  state.score = 0;
  state.correctCount = 0;
  state.streak = 0;
  state.bestStreak = 0;
  showScreen("game");
  $("leaderboard-panel").hidden = !state.multiplayer;
  document.body.classList.toggle("in-race", state.multiplayer);
  showQuestion();
  if (state.multiplayer) mpSendProgress(false);
}

function showQuestion() {
  const question = state.questions[state.index];
  state.answered = false;

  $("hud-progress").textContent = `${state.index + 1}/${ROUND_LENGTH}`;
  $("hud-score").textContent = state.score;
  updateStreakHud();
  $("question-category").textContent = question.category;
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

function updateStreakHud() {
  const el = $("hud-streak");
  el.textContent = state.streak >= 2 ? `×${state.streak}` : state.streak === 1 ? "1" : "—";
  el.classList.toggle("streak-hot", state.streak >= 3);
}

function startTimer() {
  stopTimer();
  state.deadline = Date.now() + TIME_PER_QUESTION * 1000;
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

function tickTimer() {
  const left = timeLeftSeconds();
  $("hud-time").textContent = Math.ceil(left);
  const bar = $("timer-bar");
  bar.style.width = `${(left / TIME_PER_QUESTION) * 100}%`;
  bar.classList.toggle("warning", left <= 7 && left > 3.5);
  bar.classList.toggle("danger", left <= 3.5);
  if (left <= 0) {
    answer(null, null); // timpul a expirat
  }
}

function answer(chosen, chosenBtn) {
  if (state.answered) return;
  state.answered = true;
  stopTimer();

  const question = state.questions[state.index];
  const isCorrect = chosen === question.correct;
  const buttons = [...$("answers").children];

  buttons.forEach((btn) => {
    btn.disabled = true;
    const label = btn.lastChild.textContent;
    if (label === question.correct) btn.classList.add("correct");
    else if (btn === chosenBtn) btn.classList.add("wrong");
  });

  const title = $("feedback-title");
  if (isCorrect) {
    const timeBonus = Math.round((timeLeftSeconds() / TIME_PER_QUESTION) * 50);
    const points = 100 + timeBonus;
    state.score += points;
    state.correctCount++;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    title.textContent = `Corect! +${points} puncte${timeBonus >= 35 ? " (rapid ca fulgerul)" : ""}`;
    title.className = "feedback-title good";
  } else {
    state.streak = 0;
    title.textContent = chosen === null
      ? `Timpul a expirat! Răspunsul corect: ${question.correct}`
      : `Greșit. Răspunsul corect: ${question.correct}`;
    title.className = "feedback-title bad";
  }

  $("feedback-fact").textContent = question.fact;
  $("hud-score").textContent = state.score;
  updateStreakHud();
  $("btn-next").textContent = state.index + 1 >= ROUND_LENGTH ? "Vezi rezultatul →" : "Următoarea întrebare →";
  $("feedback").hidden = false;
  $("btn-next").focus();
  if (state.multiplayer) mpSendProgress(false);
}

function nextQuestion() {
  state.index++;
  if (state.index >= ROUND_LENGTH) {
    endGame();
  } else {
    showQuestion();
    if (state.multiplayer) mpSendProgress(false);
  }
}

function gradeMessage(correct) {
  if (correct === 10) return "10/10, șefu'! România e a ta, coroana ți se cuvine.";
  if (correct >= 8) return "Foarte tare! Cu ritmul ăsta, geografia e ca și luată.";
  if (correct >= 6) return "Binișor! Mai exersezi puțin și ești pe val.";
  if (correct >= 4) return "Se poate mai bine, dar baza e acolo. Mai o rundă?";
  return "Aoleu… dar stai liniștit, de-aia exersăm. Hai încă o rundă!";
}

function endGame() {
  if (state.multiplayer) {
    mpSendProgress(true);
    showPodium();
    return;
  }
  showScreen("end");
  const accuracy = Math.round((state.correctCount / ROUND_LENGTH) * 100);
  $("end-grade").textContent = gradeMessage(state.correctCount);
  $("stat-score").textContent = state.score;
  $("stat-accuracy").textContent = `${accuracy}%`;
  $("stat-streak").textContent = state.bestStreak;

  const record = loadHighscore();
  const isRecord = !record || state.score > record.score;
  if (isRecord && state.score > 0) saveHighscore(state.score);
  $("end-record").hidden = !isRecord || state.score === 0;
  renderHighscore();
}

/* ---------- Evenimente ---------- */

document.querySelectorAll(".mode-card").forEach((card) => {
  card.addEventListener("click", () => startGame(card.dataset.mode));
});

$("btn-next").addEventListener("click", nextQuestion);
$("btn-again").addEventListener("click", () => { state.multiplayer = false; startGame(state.mode); });
$("btn-menu").addEventListener("click", () => {
  renderHighscore();
  showScreen("start");
});

document.addEventListener("keydown", (event) => {
  if (screens.game.hidden) return;
  if (!state.answered && ["1", "2", "3", "4"].includes(event.key)) {
    const btn = $("answers").children[Number(event.key) - 1];
    if (btn) btn.click();
  } else if (state.answered && event.key === "Enter") {
    nextQuestion();
  }
});

renderHighscore();
showScreen("start");

/* ---------- Export pentru teste (Node) ---------- */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { mulberry32, shuffle, sample, buildRound, ROUND_LENGTH };
}

/* ---------- Multiplayer: cursă cu prietenii (PeerJS, peer-to-peer) ---------- */

const MP_PREFIX = "geoquiz-ro-";
const NICK_KEY = "geoquiz-romania-nickname";
const MODE_LABELS = { judete: "Județe & reședințe", relief: "Relief & râuri", orase: "Orașe", mix: "Mix total" };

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
};

function mpError(message) {
  const el = $("mp-error");
  el.textContent = message;
  el.hidden = !message;
}

function mpNickname() {
  const name = $("mp-nickname").value.trim().slice(0, 20);
  if (name) {
    try { localStorage.setItem(NICK_KEY, name); } catch { /* ignorăm */ }
    return name;
  }
  return "";
}

function mpRoomCode() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ"; // fără I, L, O — se confundă ușor
  let code = "";
  for (let i = 0; i < 5; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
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
  Object.assign(mp, { peer: null, isHost: false, code: null, myId: null, players: new Map(), conns: new Map(), hostConn: null, racing: false });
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
  mpBroadcast({ type: "lobby", players: mpPlayerList(), mode: mp.mode, code: mp.code });
  renderLobby();
}

function mpSyncLeaderboard() {
  mpBroadcast({ type: "leaderboard", players: mpPlayerList() });
  renderLeaderboard();
  if (!screens.podium.hidden) renderPodium();
}

/* ----- Gazdă ----- */

function mpCreateRoom() {
  if (!mpPeerAvailable()) return;
  mpError("");
  mpReset();
  mp.isHost = true;
  mp.myName = mpNickname();
  mp.code = mpRoomCode();
  mp.peer = new Peer(MP_PREFIX + mp.code);

  mp.peer.on("open", (id) => {
    mp.myId = id;
    if (!mp.myName) mp.myName = "Jucător 1";
    mp.players.set(id, { id, name: mp.myName, index: 0, score: 0, streak: 0, finished: false, connected: true, host: true });
    showLobby();
  });
  mp.peer.on("connection", (conn) => {
    conn.on("open", () => {
      mp.conns.set(conn.peer, conn);
    });
    conn.on("data", (data) => mpHostOnData(conn, data));
    conn.on("close", () => mpHostOnDisconnect(conn.peer));
    conn.on("error", () => mpHostOnDisconnect(conn.peer));
  });
  mp.peer.on("error", (err) => {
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
    const name = String(data.name || "").trim().slice(0, 20) || `Jucător ${mp.players.size + 1}`;
    mp.players.set(conn.peer, { id: conn.peer, name, index: 0, score: 0, streak: 0, finished: false, connected: true, host: false });
    mpSyncLobby();
    if (mp.racing) mpSyncLeaderboard();
  } else if (data.type === "progress") {
    const player = mp.players.get(conn.peer);
    if (!player) return;
    player.index = data.index;
    player.score = data.score;
    player.streak = data.streak;
    player.finished = !!data.finished;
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
  const seed = Math.floor(Math.random() * 0xffffffff);
  for (const player of mp.players.values()) {
    player.index = 0; player.score = 0; player.streak = 0; player.finished = false;
  }
  mp.racing = true;
  mpBroadcast({ type: "start", seed, mode: mp.mode, count: ROUND_LENGTH });
  mpBeginRace(seed, mp.mode);
}

/* ----- Oaspete ----- */

function mpJoinRoom() {
  if (!mpPeerAvailable()) return;
  const code = $("mp-code-input").value.trim().toUpperCase();
  if (!/^[A-Z]{5}$/.test(code)) {
    mpError("Codul camerei are 5 litere. Verifică-l și încearcă din nou.");
    return;
  }
  mpError("");
  mpReset();
  mp.code = code;
  mp.myName = mpNickname();
  mp.peer = new Peer();

  mp.peer.on("open", (id) => {
    mp.myId = id;
    const conn = mp.peer.connect(MP_PREFIX + code, { reliable: true });
    mp.hostConn = conn;
    conn.on("open", () => conn.send({ type: "join", name: mp.myName }));
    conn.on("data", mpGuestOnData);
    conn.on("close", mpHostLeft);
    conn.on("error", mpHostLeft);
  });
  mp.peer.on("error", (err) => {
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
    mp.players = new Map(data.players.map((p) => [p.id, p]));
    mp.mode = data.mode;
    if (!mp.racing) showLobby();
    renderLobby();
  } else if (data.type === "start") {
    mp.racing = true;
    for (const player of mp.players.values()) {
      player.index = 0; player.score = 0; player.streak = 0; player.finished = false;
    }
    mpBeginRace(data.seed, data.mode);
  } else if (data.type === "leaderboard") {
    mp.players = new Map(data.players.map((p) => [p.id, p]));
    renderLeaderboard();
    if (!screens.podium.hidden) renderPodium();
  }
}

function mpHostLeft() {
  if (!mp.peer) return;
  const wasRacing = mp.racing;
  mp.racing = false;
  if (wasRacing || !screens.lobby.hidden || !screens.podium.hidden) {
    const banner = $("mp-banner");
    banner.textContent = "Gazda a părăsit camera. Cursa s-a oprit aici — poți ieși și crea tu o cameră nouă.";
    banner.hidden = false;
  }
}

/* ----- Cursa ----- */

function mpBeginRace(seed, mode) {
  state.multiplayer = true;
  $("mp-banner").hidden = true;
  renderLeaderboard();
  startGame(mode, seed);
}

function mpSendProgress(finished) {
  const progress = {
    index: Math.min(state.index + (finished ? 0 : 0), ROUND_LENGTH),
    score: state.score,
    streak: state.streak,
    finished,
  };
  if (finished) progress.index = ROUND_LENGTH;
  else if (state.answered) progress.index = state.index + 1;
  if (mp.isHost) {
    const me = mp.players.get(mp.myId);
    if (me) Object.assign(me, progress);
    mpSyncLeaderboard();
  } else if (mp.hostConn && mp.hostConn.open) {
    mp.hostConn.send({ type: "progress", ...progress });
  }
}

function playerRow(player, position) {
  const pct = Math.round((player.index / ROUND_LENGTH) * 100);
  const row = document.createElement("li");
  row.className = "lb-row" + (player.id === mp.myId ? " lb-me" : "") + (!player.connected ? " lb-off" : "");
  row.innerHTML = `
    <span class="lb-pos">${position}</span>
    <span class="lb-main">
      <span class="lb-name"></span>
      <span class="lb-track"><span class="lb-fill" style="width:${pct}%"></span></span>
    </span>
    <span class="lb-meta">${player.finished ? "sosit" : "în cursă"} · ${player.index}/${ROUND_LENGTH}<br><strong>${player.score}</strong> pct</span>`;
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
  const allDone = players.length > 0 && players.every((p) => p.finished || !p.connected);
  const winner = players[0];
  $("podium-title").textContent = allDone ? "Clasament final" : "Ai terminat! Așteptăm restul…";
  $("podium-winner").textContent = allDone && winner
    ? (winner.id === mp.myId ? "Ai câștigat coroana, șefu'!" : `Câștigător: ${winner.name}`)
    : "Clasamentul se actualizează live, pe măsură ce termină și ceilalți.";
  const list = $("podium-list");
  list.innerHTML = "";
  players.forEach((player, i) => {
    const row = playerRow(player, i + 1);
    if (allDone && i === 0) row.classList.add("lb-winner");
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
  $("lobby-host-controls").hidden = !mp.isHost;
  $("lobby-guest-note").hidden = mp.isHost;
  renderLobby();
}

function renderLobby() {
  $("lobby-mode-label").textContent = MODE_LABELS[mp.mode] || mp.mode;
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
  if (room && /^[A-Za-z]{5}$/.test(room)) {
    $("mp-code-input").value = room.toUpperCase();
    $("mp-section").scrollIntoView({ behavior: "smooth", block: "center" });
    $("mp-nickname").focus();
  }
})();
