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

function shuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sample(array, count) {
  return shuffle(array).slice(0, count);
}

/* ---------- Construirea întrebărilor ---------- */

function countyQuestion([county, capital]) {
  const reverse = Math.random() < 0.35;
  if (reverse) {
    const wrong = sample(COUNTIES.filter(([c]) => c !== county), 3).map(([c]) => c);
    return {
      category: "Județe & reședințe",
      text: `Orașul ${capital} este reședința cărui județ?`,
      correct: county,
      options: shuffle([county, ...wrong]),
      fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
    };
  }
  const wrong = sample(COUNTIES.filter(([, cap]) => cap !== capital), 3).map(([, cap]) => cap);
  return {
    category: "Județe & reședințe",
    text: `Care este reședința județului ${county}?`,
    correct: capital,
    options: shuffle([capital, ...wrong]),
    fact: COUNTY_FACTS[county] || `${capital} este reședința județului ${county}.`,
  };
}

function bankQuestion([text, correct, wrong, fact], category) {
  return { category, text, correct, options: shuffle([correct, ...wrong]), fact };
}

function buildRound(mode) {
  let pool;
  if (mode === "judete") {
    pool = COUNTIES.map(countyQuestion);
  } else if (mode === "relief") {
    pool = RELIEF_QUESTIONS.map((q) => bankQuestion(q, "Relief & râuri"));
  } else if (mode === "orase") {
    pool = CITY_QUESTIONS.map((q) => bankQuestion(q, "Orașe & regiuni"));
  } else {
    pool = [
      ...COUNTIES.map(countyQuestion),
      ...RELIEF_QUESTIONS.map((q) => bankQuestion(q, "Relief & râuri")),
      ...CITY_QUESTIONS.map((q) => bankQuestion(q, "Orașe & regiuni")),
    ];
  }
  return sample(pool, ROUND_LENGTH);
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
};

const $ = (id) => document.getElementById(id);

const screens = {
  start: $("screen-start"),
  game: $("screen-game"),
  end: $("screen-end"),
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
      el.textContent = `🏆 Recordul tău: ${record.score} puncte`;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }
}

/* ---------- Fluxul jocului ---------- */

function startGame(mode) {
  state.mode = mode;
  state.questions = buildRound(mode);
  state.index = 0;
  state.score = 0;
  state.correctCount = 0;
  state.streak = 0;
  state.bestStreak = 0;
  showScreen("game");
  showQuestion();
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
    btn.innerHTML = `<span class="answer-key">${i + 1}</span><span></span>`;
    btn.lastChild.textContent = option;
    btn.addEventListener("click", () => answer(option, btn));
    answersEl.appendChild(btn);
  });

  startTimer();
}

function updateStreakHud() {
  const el = $("hud-streak");
  el.textContent = state.streak >= 2 ? `🔥 ${state.streak}` : state.streak === 1 ? "1" : "—";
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
    title.textContent = `✅ Corect! +${points} puncte${timeBonus >= 35 ? " (rapid ca fulgerul ⚡)" : ""}`;
    title.className = "feedback-title good";
  } else {
    state.streak = 0;
    title.textContent = chosen === null
      ? `⏰ Timpul a expirat! Răspunsul corect: ${question.correct}`
      : `❌ Greșit. Răspunsul corect: ${question.correct}`;
    title.className = "feedback-title bad";
  }

  $("feedback-fact").textContent = question.fact;
  $("hud-score").textContent = state.score;
  updateStreakHud();
  $("btn-next").textContent = state.index + 1 >= ROUND_LENGTH ? "Vezi rezultatul →" : "Următoarea întrebare →";
  $("feedback").hidden = false;
  $("btn-next").focus();
}

function nextQuestion() {
  state.index++;
  if (state.index >= ROUND_LENGTH) {
    endGame();
  } else {
    showQuestion();
  }
}

function gradeMessage(correct) {
  if (correct === 10) return "10/10, șefu'! Ești pregătit de bac, fără emoții. 🏆";
  if (correct >= 8) return "Foarte tare! Cu ritmul ăsta, geografia e ca și luată. 💪";
  if (correct >= 6) return "Binișor! Mai exersezi puțin și ești pe val.";
  if (correct >= 4) return "Se poate mai bine, dar baza e acolo. Mai o rundă?";
  return "Aoleu… dar stai liniștit, de-aia exersăm. Hai încă o rundă!";
}

function endGame() {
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
$("btn-again").addEventListener("click", () => startGame(state.mode));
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
