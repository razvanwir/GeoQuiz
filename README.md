<p align="center"><img src="docs/banner.svg" alt="GeoQuiz România" width="100%"></p>

# GeoQuiz România — Cucerirea hărții

> Joc de geografie pentru bacalaureat, ca un joc de societate de cucerire.

**Joacă online:** https://razvanwir-geoquiz.netlify.app/

Joc de geografie pentru bacalaureat, ca un joc de societate de cucerire:
harta României împărțită în regiuni istorice, castele, sigilii și campanii —
județe și reședințe, relief, râuri, orașe și regiuni, în runde rapide de
10 întrebări, contra cronometru.

## Cum se joacă

1. Alegi un mod: **Județe & reședințe**, **Relief & râuri**, **Orașe** sau **Mix total**.
2. Ai **15 secunde** pentru fiecare întrebare și 4 variante de răspuns.
3. Răspunsul corect îți aduce 100 de puncte + bonus de viteză (până la 50).
4. Ține seria aprinsă și află, după fiecare întrebare, un fapt scurt
   care te ajută să reții răspunsul.
5. La final vezi scorul, acuratețea și cel mai bun streak. Recordul se
   salvează automat în browser.

Poți răspunde cu mouse-ul, cu degetul sau cu tastele `1`–`4`.


## Multiplayer — cursă pentru coroană

Poți juca în timp real cu prietenii, fără cont și fără server propriu
(conexiune peer-to-peer prin [PeerJS](https://peerjs.com/)):

1. Unul dintre voi apasă **Creează cameră** și primește un **cod de 5 litere**
   plus un link de invitație (`?room=COD`).
2. Prietenii intră cu codul sau direct din link, își aleg un nume și apar
   în lobby. Gazda alege modul de joc și apasă **Start cursa!**
3. Toți primesc **aceleași 10 întrebări, în aceeași ordine** (generate dintr-un
   seed comun), fiecare răspunde în ritmul lui, cu același timer de 15 secunde.
4. **Clasamentul live** arată în timp real pozițiile, progresul și scorurile —
   perfect de filmat pentru un clip.
5. La final: podium cu câștigătorul și buton de **Revanșă** în aceeași cameră.
   Fiecare jucător își trimite automat propriul scor în clasamentul
   multiplayer (tabul „Cursa pentru coroană" din Hall of Fame).

Dacă un jucător se deconectează, e marcat „deconectat" și cursa continuă.
Multiplayerul are nevoie de internet; single-player merge și offline.

## Clasamentul cuceritorilor (Hall of Fame)

Pe ecranul de start e clasamentul global, cu două taburi separate:
**Campanii solo** și **Cursa pentru coroană** (multiplayer), fiecare cu
top 3 evidențiat (coroană pentru locul 1). La finalul unei runde solo
scorul se trimite automat cu numele salvat (același ca la multiplayer);
dacă n-ai nume încă, ți-l cere o singură dată și ți se spune pe ce loc
ești. La finalul unei curse multiplayer fiecare jucător își trimite
propriul scor, cu modul marcat `mp-<campanie>`, deci cele două
clasamente nu se amestecă.

- Backend: Netlify Function (`netlify/functions/leaderboard.mjs`) +
  Netlify Blobs, fără server propriu. `GET /api/leaderboard` dă top 50
  solo + top 50 multiplayer, `POST` validează și adaugă o intrare
  (se păstrează top 100 per categorie; locul raportat e în categoria
  intrării).
- Dacă API-ul nu răspunde (joci din fișier local, pe GitHub Pages sau
  offline), clasamentul cade elegant pe unul **local**, salvat în
  browser: cel mai bun scor per nume și categorie, doar pe dispozitivul tău.
- Scorurile vin din client, deci clasamentul e bazat pe încredere, cu
  validare de bun-simț pe server (nume, mod, limite de scor/răspunsuri).

## Ediția de Crăciun

În decembrie și primele zile din ianuarie jocul poartă haine de sărbătoare:
ninsoare lină, luminițe calde pe banner, căciuliță de Moș și panglica
„Ediția de Crăciun". Se poate opri/porni oricând din butonul din subsol;
alegerea se păstrează. Cu `prefers-reduced-motion`, ninsoarea nu pornește.

## Ce conține

- **93 de întrebări** în total:
  - toate cele **41 de județe** (reședințe, inclusiv capcana clasică Ilfov → Buftea),
    cu întrebări în ambele sensuri (județ → reședință și invers);
  - **26 de întrebări de relief și râuri**: vârfuri, Carpați, Dunăre, Delta
    Dunării, lacuri, câmpii, drumuri montane;
  - **26 de întrebări despre orașe, regiuni și vecini**: capitale istorice,
    porturi, regiuni istorice, granițe.
- Variantele de răspuns sunt amestecate la fiecare rundă, deci nu poți
  învăța pe de rost poziția răspunsului corect.
- Explicație scurtă după fiecare întrebare — înveți chiar și când greșești.

## Tehnologie

HTML, CSS și JavaScript pur, fără framework-uri și fără build. Singura
dependență externă e PeerJS (CDN), folosită doar pentru multiplayer;
single-player merge offline, direct din `index.html`. Clasamentul global
folosește o Netlify Function cu `@netlify/blobs` (vezi `package.json`).

```
index.html     — structura paginii (start, joc, final, lobby, podium)
style.css      — design „Cucerirea României”: tablă de joc, pergament și aur
app.js         — banca de întrebări + logica jocului
netlify.toml   — publish din rădăcină + folderul de funcții
package.json   — doar dependența @netlify/blobs pentru funcție
netlify/functions/leaderboard.mjs — API-ul clasamentului global
test-seeded.js      — același seed = aceeași rundă
test-functional.js  — regresii single/multiplayer, clasament local, Crăciun
test-leaderboard.mjs — validare + handler clasament (store fals)
```

Teste: `node test-seeded.js && node test-functional.js && node test-leaderboard.mjs`

Pentru GitHub Pages: Settings → Pages → Deploy from branch `main`, folder
`/ (root)` (clasamentul global nu merge acolo, cade pe cel local).

### Deploy manual pe Netlify (zip)

Arhiva trebuie să aibă **la rădăcină** (nu într-un subfolder):
`index.html`, `style.css`, `app.js`, `netlify.toml`, `package.json` și
folderul `netlify/functions/` cu `leaderboard.mjs`. Fără `netlify.toml` +
`package.json` + `netlify/`, funcția de clasament nu se publică și site-ul
cade pe clasamentul local.

## De ce

Construit pentru pregătirea bacalaureatului la geografie (profil uman) —
pentru că harta României se învață mai ușor jucându-te decât tocind.

## Licență

MIT — vezi [LICENSE](LICENSE).
