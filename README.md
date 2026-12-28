<p align="center"><img src="docs/banner.svg" alt="GeoQuiz România" width="100%"></p>

# GeoQuiz România — Cucerirea hărții

> Joc de geografie, ca un joc de societate de cucerire.

**Joacă online:** https://razvanwir-geoquiz.pages.dev/

**Doar web:** GeoQuiz se joacă direct în browser. Nu există aplicație de
instalat sau de descărcat — deschizi linkul și joci.

Harta României împărțită în regiuni istorice, cu reședințele de județ
marcate pe hartă (punct + etichetă, coordonate reale): județe și
reședințe, relief, râuri, orașe și regiuni, în runde rapide de
10 întrebări, contra cronometru. Solo sau în cursă multiplayer cu
prietenii, cu clasament global separat pentru fiecare.

## Ce e nou în 1.6.0

- Remake vizual ca masă de joc de societate: felt verde, harta ca planșă
  de hârtie prinsă cu pioneze, modurile ca cărți de joc, notițe scrise de
  mână pe margine. Fără gradiente, fără carduri de template.
- Harta e vie: un județ pulsează la câteva secunde, iar apăsarea pe orice
  județ îți spune reședința și regiunea.
- Zar pentru indeciși: arunci zarul, el alege modul de joc.
- Texte rescrise ca între oameni: teritorii cucerite/pierdute, coroană,
  revanșă. Gameplay, multiplayer și clasamentul rămân aceleași.

## Ce e nou în 1.5.0

- Interfață: indicații complete de tastatură (`1`–`4`, `A`–`D`, `Enter`) și
  feedback anunțat pentru cititoarele de ecran (`aria-live`).
- Optimizări: bara cronometrului se mișcă prin `transform` (fără layout la
  fiecare tick), referințe DOM cache-uite în timer, ninsoare fără
  `shadowBlur` și resize grupat pe cadre.

## Temă și ediția de Crăciun

Comutatorul **Luminos / Întunecat / Auto** din antet schimbă tema (masă de
joc verde ziua sau seara, planșa hărții rămâne hârtie); alegerea se
salvează în browser, iar pe Auto urmează tema sistemului. Separat,
**Tema de Crăciun** pornește/oprește ediția de sărbătoare: ninsoare fină,
luminițe cu twinkle pe toată lățimea sus, căciulă de Moș pe titlu și
insigna „Ediția de Crăciun" (pornită automat în decembrie și primele zile
din ianuarie; alegerea se păstrează, iar cu `prefers-reduced-motion`
ninsoarea nu pornește).

## Cum se joacă

1. Alegi dificultatea și un mod: **Județe & reședințe**, **Relief & râuri**,
   **Orașe** sau **Mix total**.
2. Fiecare întrebare are 4 variante și cronometru, după dificultate:

   | Dificultate | Timp | Puncte per corect | Ajutor 50/50 | Variantele greșite |
   |---|---|---|---|---|
   | Ușor | 20s | 100 + bonus până la 20 | 2 | din alte regiuni |
   | Mediu | 15s | 100 + bonus până la 50 | 1 | aleatorii |
   | Greu | 8s | 150 + bonus până la 50 | — | din aceeași regiune |

   Pe greu, întrebările de județe sunt mai des inverse („orașul X e
   reședința cărui județ?"). De la 3 răspunsuri corecte la rând primești
   și bonus de serie (+10, în plafonul dificultății).
3. Banda de teritorii de sub cronometru arată ce ai cucerit și ce ai
   pierdut, întrebare cu întrebare.
4. După fiecare răspuns afli un fapt scurt care te ajută să reții răspunsul.
5. La final vezi scorul, acuratețea, cel mai bun streak și **cronica
   campaniei**: întrebările greșite, cu răspunsul corect. Recordul se
   salvează automat în browser.

Poți răspunde cu mouse-ul, cu degetul sau cu tastele `1`–`4` / `A`–`D`; `Enter` trece la întrebarea următoare.


## Multiplayer — cursă pentru coroană

Poți juca în timp real cu prietenii, fără cont și fără server propriu
(conexiune peer-to-peer prin [PeerJS](https://peerjs.com/)):

1. Unul dintre voi apasă **Creează cameră** și primește un **cod de 5 litere**
   plus un link de invitație (`?room=COD`).
2. Prietenii intră cu codul sau direct din link, își aleg un nume și apar
   în lobby. Gazda alege campania **și dificultatea** (aceeași pentru
   toată camera) și apasă **Start cursa!**
3. Toți primesc **aceleași 10 întrebări, în aceeași ordine** (generate dintr-un
   seed comun), fiecare răspunde în ritmul lui, cu același cronometru.
4. **Clasamentul live** arată în timp real pozițiile, progresul și scorurile —
   perfect de filmat pentru un clip.
5. La final: podium cu câștigătorul și buton de **Revanșă** în aceeași cameră.
   Fiecare jucător își trimite automat propriul scor în clasamentul
   multiplayer (tabul „Cursa pentru coroană" din galeria cuceritorilor).

Dacă un jucător se deconectează, e marcat „deconectat" și cursa continuă.
Multiplayerul are nevoie de internet; single-player merge și offline.

## Clasamentul cuceritorilor

Pe ecranul de start e clasamentul global, cu două taburi separate:
**Campanii solo** și **Cursa pentru coroană** (multiplayer), fiecare cu
top 3 evidențiat (coroană pentru locul 1). La finalul unei runde solo
scorul se trimite automat cu numele salvat (același ca la multiplayer);
dacă n-ai nume încă, ți-l cere o singură dată și ți se spune pe ce loc
ești. La finalul unei curse multiplayer fiecare jucător își trimite
propriul scor, cu modul marcat `mp-<campanie>`, deci cele două
clasamente nu se amestecă. Dificultatea e sufix pe mod (`mix-usor`,
`mp-judete-greu`); mediu rămâne fără sufix, ca intrările vechi să rămână
valide. Serverul validează punctajul după dificultate (ușor 100–120,
mediu 100–150, greu 150–200 per răspuns corect).

- Backend live: Cloudflare Pages Function
  (`functions/api/leaderboard.js`) + Workers KV (binding
  `LEADERBOARD_KV`), fără server propriu. `GET /api/leaderboard` dă top 50
  solo + top 50 multiplayer, `POST` validează și adaugă o intrare
  (se păstrează top 100 per categorie; locul raportat e în categoria
  intrării). Există și varianta Netlify
  (`netlify/functions/leaderboard.mjs` + Netlify Blobs), cu același API,
  aceleași validări și moduri solo/multiplayer.
- Dacă API-ul nu răspunde (joci din fișier local, pe GitHub Pages sau
  offline), clasamentul cade elegant pe unul **local**, salvat în
  browser: cel mai bun scor per nume și categorie, doar pe dispozitivul tău.
- Scorurile vin din client, deci clasamentul e bazat pe încredere, cu
  validare de bun-simț pe server (nume, mod, limite de scor/răspunsuri).

## Ce conține

- **93 de întrebări** în total:
  - toate cele **41 de județe** (reședințe, inclusiv capcana clasică Ilfov → Buftea;
    Bucureștiul, municipiu separat, e pe hartă alături de ele),
    cu întrebări în ambele sensuri (județ → reședință și invers);
  - **26 de întrebări de relief și râuri**: vârfuri, Carpați, Dunăre, Delta
    Dunării, lacuri, câmpii, drumuri montane;
  - **26 de întrebări despre orașe, regiuni și vecini**: capitale istorice,
    porturi, regiuni istorice, granițe.
- Variantele de răspuns sunt amestecate la fiecare rundă, deci nu poți
  învăța pe de rost poziția răspunsului corect.
- Explicație scurtă după fiecare întrebare — înveți chiar și când greșești.

## Tehnologie

HTML, CSS și JavaScript pur, fără framework-uri și fără build. Dependențele externe sunt PeerJS (CDN, doar pentru multiplayer) și
fonturile Lora + Manrope + Caveat (Google Fonts; offline cade pe Georgia/system);
single-player merge offline, direct din `index.html`. Clasamentul global
folosește o Cloudflare Pages Function cu Workers KV; varianta Netlify folosește `@netlify/blobs` (vezi `package.json`).

```
index.html     — structura paginii (start, joc, final, lobby, podium)
style.css      — masă de joc cu felt verde, planșă de hârtie, cărți de joc;
                 titluri Lora serif + Manrope, notițe Caveat, teme luminos/întunecat
app.js         — banca de întrebări + logica jocului
functions/api/leaderboard.js — API-ul clasamentului global (Cloudflare, live)
wrangler.toml  — config Cloudflare Pages + binding KV
_headers       — headere de securitate (Cloudflare Pages)
_routes.json   — doar /api/* trece prin funcție, restul e static
docs/banner.svg — bannerul din capul acestui README
netlify.toml   — varianta Netlify: publish din rădăcină + folderul de funcții
package.json   — doar dependența @netlify/blobs pentru varianta Netlify
netlify/functions/leaderboard.mjs — același API, varianta Netlify
test-seeded.js      — același seed = aceeași rundă
test-functional.js  — regresii single/multiplayer, clasament local, Crăciun
test-leaderboard.mjs — validare + handler clasament Netlify (store fals)
test-leaderboard-cloudflare.mjs — același handler, varianta Cloudflare/KV
```

Teste: `node test-seeded.js && node test-functional.js && node test-leaderboard.mjs && node test-leaderboard-cloudflare.mjs`

### Deploy pe Cloudflare Pages (live)

Site-ul live e pe Cloudflare Pages. Deploy cu Wrangler sau integrare Git
(drag-and-drop din dashboard nu compilează `functions/`, deci clasamentul
nu ar merge):

```
npx wrangler pages deploy . --project-name razvanwir-geoquiz
```

`wrangler.toml` leagă namespace-ul Workers KV ca `LEADERBOARD_KV`
(la un fork, creează propriul namespace și schimbă id-urile din fișier).
Fără binding, API-ul răspunde 503 și jocul cade pe clasamentul local.

### Deploy manual pe Netlify (zip, variantă alternativă)

Arhiva trebuie să aibă **la rădăcină** (nu într-un subfolder):
`index.html`, `style.css`, `app.js`, `netlify.toml`, `package.json` și
folderul `netlify/functions/` cu `leaderboard.mjs`. Fără `netlify.toml` +
`package.json` + `netlify/`, funcția de clasament nu se publică și site-ul
cade pe clasamentul local.

## Limite cunoscute

- Scorurile din clasamentul global vin din client: serverul validează
  numele, modul și plafoanele de scor per dificultate, dar un scor
  plauzibil trimis manual nu poate fi deosebit de unul jucat. E un
  clasament între prieteni, nu unul anti-cheat.
- Multiplayerul e peer-to-peer prin PeerJS: dacă gazda închide pagina,
  camera se închide pentru toți; nu există reconectare în cursă.
- Întrebările de județe acoperă cele 41 de județe; Bucureștiul apare pe
  hartă și în întrebările de orașe, nu ca „județ" separat.

## De ce

Construit pentru că harta României se învață mai ușor jucându-te
decât tocind.

## Licență

MIT — vezi [LICENSE](LICENSE).
