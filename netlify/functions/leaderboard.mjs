// GeoQuiz România — clasament global (Netlify Function + Netlify Blobs).
//
// Rute:
//   GET  /api/leaderboard   -> { entries: [...] }  (top 50 solo + top 50 multiplayer)
//   POST /api/leaderboard   -> { rank, entry, entries }
//        body JSON: { name, score, mode, correct, total }
//        mode: judete|relief|orase|mix|quiz (solo, mediu), cu sufix
//        -usor/-greu pentru celelalte dificultăți, sau mp-<mod> (multiplayer);
//        rank e locul în categoria lui (solo / multiplayer), nu global.
//   (aceeași funcție răspunde și la /.netlify/functions/leaderboard)
//
// Stocare: un singur blob JSON ("entries") în store-ul
// "geoquiz-leaderboard", păstrat la top 100 per categorie (solo/multiplayer),
// ca o categorie să n-o împingă afară pe cealaltă. Citire-modificare-scriere
// fără tranzacții: la traficul unui joc de bac, o coliziune rară între
// două trimiteri simultane e acceptabilă (cel mult se pierde o intrare).
//
// @netlify/blobs e importat dinamic, ca fișierul să poată fi încărcat
// (și testat) și fără pachet instalat; pe Netlify, bundler-ul de funcții
// rezolvă dependența din package.json. Dacă importul eșuează, încercăm
// API-ul REST intern pe baza contextului injectat de runtime
// (NETLIFY_BLOBS_CONTEXT); dacă nici așa nu merge, răspundem 503 JSON,
// iar frontend-ul cade elegant pe clasamentul local.

const STORE_NAME = "geoquiz-leaderboard";
const BLOB_KEY = "entries";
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

/* ---------- Validare (exportată pentru teste) ---------- */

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

/* Curăță ce vine din blob: dacă datele sunt corupte, pornim de la zero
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

/* ---------- Acces la stocare ---------- */

async function blobsStore() {
  // Calea normală: pachetul oficial, rezolvat de bundler-ul Netlify.
  try {
    const { getStore } = await import("@netlify/blobs");
    const store = getStore(STORE_NAME);
    return {
      async read() {
        return store.get(BLOB_KEY, { type: "json" });
      },
      async write(entries) {
        if (typeof store.setJSON === "function") {
          await store.setJSON(BLOB_KEY, entries);
        } else {
          await store.set(BLOB_KEY, JSON.stringify(entries));
        }
      },
    };
  } catch {
    /* cădem pe REST-ul intern, mai jos */
  }

  // Rezervă fără dependențe: contextul Blobs injectat de runtime-ul
  // Netlify Functions (base64 JSON cu edgeURL + token + siteID).
  const encoded = process.env.NETLIFY_BLOBS_CONTEXT;
  if (encoded) {
    try {
      const ctx = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
      const base = (ctx.edgeURL || ctx.uncachedEdgeURL || "").replace(/\/$/, "");
      if (base && ctx.token && ctx.siteID) {
        const url = `${base}/${ctx.siteID}/${STORE_NAME}/${BLOB_KEY}`;
        const headers = { authorization: `Bearer ${ctx.token}` };
        return {
          async read() {
            const res = await fetch(url, { headers });
            if (res.status === 404) return null;
            if (!res.ok) throw new Error(`Blobs REST ${res.status}`);
            return res.json();
          },
          async write(entries) {
            const res = await fetch(url, {
              method: "PUT",
              headers: { ...headers, "content-type": "application/json" },
              body: JSON.stringify(entries),
            });
            if (!res.ok) throw new Error(`Blobs REST ${res.status}`);
          },
        };
      }
    } catch {
      /* context neutilizabil — raportăm indisponibil mai jos */
    }
  }

  return null;
}

/* ---------- Handler (fabrica e exportată pentru teste cu store fals) ---------- */

export function createHandler(getStorage = blobsStore) {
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

export default createHandler();

// Rută frumoasă pe lângă /.netlify/functions/leaderboard (Functions v2).
export const config = { path: "/api/leaderboard" };
