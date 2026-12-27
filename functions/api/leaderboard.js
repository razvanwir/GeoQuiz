// GeoQuiz România — clasament global (Cloudflare Pages Function + Workers KV).
//
// Echivalentul funcției Netlify (netlify/functions/leaderboard.mjs), cu
// același API, ca frontend-ul să nu se schimbe deloc:
//   GET  /api/leaderboard   -> { entries: [...] }  (top 50 solo + top 50 multiplayer)
//   POST /api/leaderboard   -> { rank, entry, entries }
//        body JSON: { name, score, mode, correct, total }
//        mode: judete|relief|orase|mix|quiz (solo, mediu), cu sufix
//        -usor/-greu pentru celelalte dificultăți, sau mp-<mod> (multiplayer);
//        rank e locul în categoria lui (solo / multiplayer), nu global.
//
// Stocare: o singură cheie KV ("entries") cu lista JSON, păstrată la
// top 100 per categorie (solo/multiplayer), ca o categorie să n-o împingă
// afară pe cealaltă. Binding-ul KV se numește LEADERBOARD_KV (wrangler.toml).
// Citire-modificare-scriere fără tranzacții, ca pe Netlify Blobs: la
// traficul unui joc mic, o coliziune rară între două trimiteri simultane
// e acceptabilă (cel mult se pierde o intrare). KV e eventual consistent
// (până la ~60s între regiuni), deci un scor nou poate apărea cu mică
// întârziere pentru jucători din altă regiune; răspunsul POST conține deja
// lista actualizată, deci cel care a trimis își vede locul imediat.
//
// Dacă binding-ul lipsește (deploy fără KV legat), răspundem 503 JSON,
// iar frontend-ul cade elegant pe clasamentul local — la fel ca pe Netlify.

const KV_KEY = "entries";
const MAX_STORED = 100;
const MAX_RETURNED = 50;
const MAX_BODY_BYTES = 2048;
const BASE_MODES = ["judete", "relief", "orase", "mix", "quiz"];
/* Dificultatea e sufix pe mod: fără sufix = mediu (intrările vechi rămân
   valide), -usor / -greu pentru celelalte. Punctajul valid per răspuns
   corect depinde de dificultate, ca în joc. */
const SCORE_RANGE = { usor: [100, 120], mediu: [100, 150], greu: [150, 200] };
const DIFFICULTY_SUFFIXES = ["", "-usor", "-greu"];
const MODES = new Set(
  BASE_MODES.flatMap((m) =>
    DIFFICULTY_SUFFIXES.flatMap((suffix) => [`${m}${suffix}`, `mp-${m}${suffix}`])),
);
export function modeDifficulty(mode) {
  if (typeof mode === "string" && mode.endsWith("-usor")) return "usor";
  if (typeof mode === "string" && mode.endsWith("-greu")) return "greu";
  return "mediu";
}

export function entryCategory(mode) {
  return typeof mode === "string" && mode.startsWith("mp-") ? "multiplayer" : "solo";
}

/* Plafon per categorie: top MAX_STORED solo + top MAX_STORED multiplayer. */
function capEntries(entries, perCategory) {
  const counts = { solo: 0, multiplayer: 0 };
  return sortEntries(entries).filter((entry) => {
    const category = entryCategory(entry.mode);
    counts[category]++;
    return counts[category] <= perCategory;
  });
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/* ---------- Validare (exportată pentru teste, identică cu Netlify) ---------- */

export function validateEntry(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: "Corp JSON invalid." };
  }

  // Nume: 2–20 de caractere, fără HTML / caractere de control.
  if (typeof raw.name !== "string") return { error: "Numele lipsește." };
  const name = raw.name.trim().replace(/\s+/g, " ");
  const nameLength = [...name].length;
  if (nameLength < 2 || nameLength > 20) {
    return { error: "Numele trebuie să aibă între 2 și 20 de caractere." };
  }
  if (/[<>&]/.test(name) || [...name].some((ch) => ch.codePointAt(0) < 32)) {
    return { error: "Numele conține caractere nepermise." };
  }

  if (!MODES.has(raw.mode)) return { error: "Mod de joc necunoscut." };

  if (
    !Number.isInteger(raw.correct) ||
    !Number.isInteger(raw.total) ||
    raw.total < 1 ||
    raw.total > 10 ||
    raw.correct < 0 ||
    raw.correct > raw.total
  ) {
    return { error: "Numărul de răspunsuri corecte e invalid." };
  }

  // Scor: fiecare răspuns corect valorează base + bonus de timp, după
  // dificultate (ușor 100–120, mediu 100–150, greu 150–200). Orice altceva
  // nu poate veni dintr-o rundă reală.
  const [minPerCorrect, maxPerCorrect] = SCORE_RANGE[modeDifficulty(raw.mode)];
  if (
    !Number.isInteger(raw.score) ||
    raw.score < raw.correct * minPerCorrect ||
    raw.score > raw.correct * maxPerCorrect
  ) {
    return { error: "Scorul nu corespunde răspunsurilor corecte." };
  }

  return {
    entry: {
      name,
      score: raw.score,
      mode: raw.mode,
      correct: raw.correct,
      total: raw.total,
    },
  };
}

export function sortEntries(entries) {
  return [...entries].sort(
    (a, b) =>
      b.score - a.score ||
      b.correct - a.correct ||
      String(a.ts).localeCompare(String(b.ts)),
  );
}

/* Curăță ce vine din KV: dacă datele sunt corupte, pornim de la zero
   în loc să crăpăm la fiecare cerere. */
function sanitizeStored(raw) {
  if (!Array.isArray(raw)) return [];
  const clean = [];
  for (const item of raw) {
    const { entry } = validateEntry(item);
    if (entry) {
      clean.push({
        ...entry,
        ts: typeof item.ts === "string" ? item.ts : new Date(0).toISOString(),
      });
    }
  }
  return capEntries(clean, MAX_STORED);
}

/* ---------- Acces la stocare (Workers KV) ---------- */

function kvStorage(env) {
  const kv = env && env.LEADERBOARD_KV;
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") {
    return null;
  }
  return {
    async read() {
      const text = await kv.get(KV_KEY);
      if (text == null) return null;
      try {
        return JSON.parse(text);
      } catch {
        return null; // JSON corupt în KV -> clasament gol, fără crash
      }
    },
    async write(entries) {
      await kv.put(KV_KEY, JSON.stringify(entries));
    },
  };
}

/* ---------- Handler (fabrica e exportată pentru teste cu store fals) ---------- */

export function createHandler(getStorage) {
  return async function handler(request) {
    if (request.method !== "GET" && request.method !== "POST") {
      return jsonResponse(405, { error: "Metodă nepermisă." });
    }

    let storage;
    try {
      storage = await getStorage();
    } catch {
      storage = null;
    }
    if (!storage) {
      return jsonResponse(503, {
        error: "Clasamentul global nu e disponibil momentan.",
      });
    }

    try {
      const entries = sanitizeStored(await storage.read());

      if (request.method === "GET") {
        return jsonResponse(200, { entries: capEntries(entries, MAX_RETURNED) });
      }

      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) {
        return jsonResponse(413, { error: "Cerere prea mare." });
      }
      let raw;
      try {
        raw = JSON.parse(text);
      } catch {
        return jsonResponse(400, { error: "JSON invalid." });
      }

      const { entry, error } = validateEntry(raw);
      if (error) return jsonResponse(400, { error });

      const stamped = { ...entry, ts: new Date().toISOString() };
      const category = entryCategory(stamped.mode);
      const rankedInCategory = sortEntries(
        [...entries, stamped].filter((e) => entryCategory(e.mode) === category),
      );
      const rank = rankedInCategory.indexOf(stamped) + 1;
      const kept = capEntries([...entries, stamped], MAX_STORED);
      await storage.write(kept);

      return jsonResponse(201, {
        rank,
        entry: stamped,
        entries: capEntries(kept, MAX_RETURNED),
      });
    } catch (err) {
      console.error("leaderboard:", err);
      return jsonResponse(500, {
        error: "Eroare internă la clasament. Încearcă din nou.",
      });
    }
  };
}

/* ---------- Intrarea Cloudflare Pages Functions ----------
   Fișierul stă în functions/api/leaderboard.js, deci ruta e automat
   /api/leaderboard — exact ce cheamă frontend-ul (LB_API din app.js). */
export async function onRequest(context) {
  const handler = createHandler(async () => kvStorage(context.env));
  return handler(context.request);
}
