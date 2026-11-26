// Luo demon esimerkkidatan oikean sovelluksen laskentafunktioilla (samassa järjestyksessä kuin
// palvelimen tilanne()). Data on keksittyä: tapot, dropit ja lootti eivät ole Joonan oikeita.
// Käyttö: deno run --allow-read --allow-write tee-esimerkkidata.ts <polku osrs-apurin projekti.ts:ään>
const lahde = Deno.args[0];
if (!lahde) throw new Error("anna polku projekti.ts:ään");
const { BOSSIT, bossinTila, loottiTila, yhteenveto, kassa } = await import(new URL(lahde, `file://${Deno.cwd()}/`).href);

const PV = 86_400_000;
const nyt = Date.now();
const iso = (t: number) => new Date(t).toISOString();

// Toistettava satunnaisuus: sama siemen → sama demo
let s = 20261118;
const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

// Esimerkkiprojekti: alkanut 42 päivää sitten, tahti KC/päivä (pelipäivinä)
const PAIVIA = 42;
const TAHTI: Record<string, number> = { giant_mole: 16, sarachnis: 11, lunar_chests: 4, mad_angel: 3, amoxliatl: 8 };
// Keksityt uniikit: [bossi, esine, KC jolla saatu]
const UNIIKIT: [string, string, number][] = [
  ["giant_mole", "Long bone", 188], ["sarachnis", "Jar of eyes", 141], ["amoxliatl", "Glacial temotli", 97],
  ["giant_mole", "Long bone", 402], ["lunar_chests", "Blood moon helm", 63], ["sarachnis", "Sarachnis cudgel", 297],
];
// Keksitty tavallinen lootti ja GP/tappo-odotus bossikohtaisesti
const LOOTTI: Record<string, [string, number][]> = {
  giant_mole: [["Mole claw", 2_100], ["Mole skin", 1_400], ["Big bones", 300], ["Coins", 900]],
  sarachnis: [["Coins", 6_000], ["Rune med helm", 11_400], ["Dragon bones", 2_300], ["Grimy ranarr weed", 6_800]],
  lunar_chests: [["Coins", 25_000], ["Rune pickaxe", 11_000], ["Sun-kissed bones", 4_600]],
  mad_angel: [["Coins", 18_000], ["Death rune", 220], ["Rune platebody", 38_000]],
  amoxliatl: [["Coins", 9_000], ["Water rune", 5], ["Coal", 150], ["Uncut sapphire", 1_400]],
};

const historiat = new Map<string, { arvo: number; aika: string; lahde: string }[]>();
const kcNyt = new Map<string, number>();
for (const b of BOSSIT) {
  let kc = 0;
  const h = [];
  for (let p = PAIVIA; p >= 0; p--) {
    if (rnd() < 0.35) continue;                       // kaikki päivät eivät ole pelipäiviä
    kc += Math.max(0, Math.round(TAHTI[b.id] * (0.5 + rnd())));
    h.push({ arvo: kc, aika: iso(nyt - p * PV + 20 * 3_600_000 - PV), lahde: rnd() < 0.7 ? "events" : "wom" });
  }
  historiat.set(b.id, h);
  kcNyt.set(b.id, kc);
}

const kaikki = UNIIKIT.filter(([b, , kc]) => kc <= (kcNyt.get(b) ?? 0)).map(([bossi, esine, kc], i) => {
  const h = historiat.get(bossi)!;
  const aika = (h.find((l) => l.arvo >= kc) ?? h[h.length - 1]).aika;
  return { id: i + 1, bossi, esine, kc, aika };
}).sort((a, b) => a.aika.localeCompare(b.aika));

const odotukset = BOSSIT.map((b: { id: string }) => {
  const erittely = LOOTTI[b.id].map(([nimi, gp]) => ({ nimi, gp: Math.round(gp * (0.6 + rnd() * 0.3)) }));
  return { bossi: b.id, gpTappo: erittely.reduce((a, e) => a + e.gp, 0), erittely };
});

const bossit = BOSSIT.map((b: { id: string }) => {
  const tappoja = Math.round((kcNyt.get(b.id) ?? 0) * 0.8);   // Dink kirjannut osan tapoista
  const esineet = LOOTTI[b.id].map(([nimi, gp]) => {
    const maara = Math.round(tappoja * (0.3 + rnd()));
    return { bossi: b.id, nimi, maara, arvo: Math.round(maara * gp * (0.5 + rnd() * 0.2)) };
  });
  const rivi = tappoja ? { bossi: b.id, tappoja, arvo: esineet.reduce((a, e) => a + e.arvo, 0), alku: iso(nyt - PAIVIA * PV) } : null;
  return { ...bossinTila(b, historiat.get(b.id) ?? [], kaikki, nyt), lootti: loottiTila(rivi, esineet) };
});

const nimet = new Map(BOSSIT.map((b: { id: string; nimi: string }) => [b.id, b.nimi]));
const tilanne = {
  yhteenveto: yhteenveto(bossit, nyt),
  kassa: kassa(bossit, odotukset),
  bossit,
  viimeisimmat: kaikki.slice(-10).reverse().map((d) => ({ ...d, bossiNimi: nimet.get(d.bossi) ?? d.bossi })),
  wom: { paivitetty: iso(nyt - 25 * 60_000), virhe: null },
};
await Deno.writeTextFile("esimerkkidata.json", JSON.stringify({ luotu: nyt, tilanne }, null, 1));
console.log(`esimerkkidata.json: ${bossit.length} bossia, ${kaikki.length} uniikkia, KC ${[...kcNyt.values()].join("/")}`);
