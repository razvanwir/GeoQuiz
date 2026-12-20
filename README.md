# GeoQuiz România — Cucerirea hărții

Joc de geografie pentru bacalaureat, ca un joc de societate de cucerire:
harta României împărțită în regiuni istorice, castele, sigilii și campanii —
județe și reședințe, relief, râuri, orașe și regiuni, în runde rapide de
10 întrebări, contra cronometru.

**Joacă online:** https://razvanwir-geoquiz.netlify.app/ (sau https://razvanwir.github.io/GeoQuiz/)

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

Dacă un jucător se deconectează, e marcat „deconectat" și cursa continuă.
Multiplayerul are nevoie de internet; single-player merge și offline.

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
single-player merge offline, direct din `index.html`.

```
index.html   — structura paginii (start, joc, final, lobby, podium)
test-seeded.js — test Node: același seed = aceeași rundă (node test-seeded.js)
style.css    — design „Cucerirea României”: tablă de joc, pergament și aur
app.js       — banca de întrebări + logica jocului
```

Pentru GitHub Pages: Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

## De ce

Construit pentru pregătirea bacalaureatului la geografie (profil uman) —
pentru că harta României se învață mai ușor jucându-te decât tocind.

## Licență

MIT — vezi [LICENSE](LICENSE).
