#!/usr/bin/env node
// Sprawdza klucze z locales/en Vortexa (teksty/en-locales.json) względem gotowych plików pl/<przestrzeń>.json.
// Użycie: node scripts/sprawdz-locales.mjs   (po paczka.mjs)
// Błędy: brak tłumaczenia, puste tłumaczenie, zmienione wstawki {{…}} i znaczniki. Wstawkę {{count}} wolno pominąć.
import fs from "node:fs";

const plaskie = (o, sciezka = [], wynik = new Map()) => {
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === "object") plaskie(v, [...sciezka, k], wynik);
    else wynik.set(JSON.stringify([...sciezka, k]), v);
  }
  return wynik;
};
const wstawki = (s) => [...s.matchAll(/\{\{\s*[^}]+?\s*\}\}|<\/?\w+>/g)].map((m) => m[0].replace(/\s/g, ""))
  .filter((x) => x !== "{{count}}").sort().join();

const en = JSON.parse(fs.readFileSync("teksty/en-locales.json", "utf8"));
let kluczy = 0;
let bledy = 0;
const blad = (m) => { bledy++; console.log(`BŁĄD  ${m}`); };

for (const [ns, teksty] of Object.entries(en)) {
  const plik = `pl/${ns}.json`;
  const pl = fs.existsSync(plik) ? plaskie(JSON.parse(fs.readFileSync(plik, "utf8"))) : new Map();
  for (const [klucz, tekst] of plaskie(teksty)) {
    const sciezka = JSON.parse(klucz);
    const ostatni = sciezka.pop();
    if (ostatni === "_comment" || ostatni.endsWith("_plural")) continue; // polskie formy mają _0, _1, _2
    kluczy++;
    const formy = ["", "_0", "_1", "_2"].map((s) => pl.get(JSON.stringify([...sciezka, ostatni + s]))).filter((x) => x !== undefined);
    const opis = [ns, ...sciezka, ostatni].join(" / ");
    if (formy.length === 0) blad(`brak tłumaczenia: ${opis}`);
    for (const f of formy) {
      if (!f.trim()) blad(`puste tłumaczenie: ${opis}`);
      else if (wstawki(f) !== wstawki(tekst)) blad(`wstawki lub znaczniki różnią się: ${opis}`);
    }
  }
}
console.log(`locales: kluczy ${kluczy}, błędów ${bledy}`);
process.exit(bledy ? 1 : 0);
