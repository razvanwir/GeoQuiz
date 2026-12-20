# GeoQuiz România 🗺️

Joc de geografie pentru bacalaureat: județe și reședințe, relief, râuri,
orașe și regiuni — în runde rapide de 10 întrebări, contra cronometru.

**Joacă online:** https://razvanwir.github.io/GeoQuiz/

## Cum se joacă

1. Alegi un mod: **Județe & reședințe**, **Relief & râuri**, **Orașe** sau **Mix total**.
2. Ai **15 secunde** pentru fiecare întrebare și 4 variante de răspuns.
3. Răspunsul corect îți aduce 100 de puncte + bonus de viteză (până la 50).
4. Ține streak-ul aprins 🔥 și află, după fiecare întrebare, un fapt scurt
   care te ajută să reții răspunsul.
5. La final vezi scorul, acuratețea și cel mai bun streak. Recordul se
   salvează automat în browser.

Poți răspunde cu mouse-ul, cu degetul sau cu tastele `1`–`4`.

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

HTML, CSS și JavaScript pur. Fără framework-uri, fără build, fără CDN-uri:
deschizi `index.html` și merge, inclusiv offline sau de pe telefon.

```
index.html   — structura paginii (3 ecrane: start, joc, final)
style.css    — design dark, responsive, mobile-first
app.js       — banca de întrebări + logica jocului
```

Pentru GitHub Pages: Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

## De ce

Construit pentru pregătirea bacalaureatului la geografie (profil uman) —
pentru că harta României se învață mai ușor jucându-te decât tocind.

## Licență

MIT — vezi [LICENSE](LICENSE).
