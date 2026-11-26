// OSRS-apuri – demotila (Web Development 1, Projekti 3).
// Korvaa Supabase-kirjautumisen ja palvelimen rajapinnan, jotta käyttöliittymää voi esitellä ilman
// tunnuksia. Sovelluksen oma koodi (app.js) pysyy muuttumattomana: se tuo createClientin tästä
// tiedostosta oikean Supabase-kirjaston sijaan, ja sen $.ajax-kutsut vastataan esimerkkidatalla.
// Käyttäjä on "opettaja" eli lukutilassa: "Sain" näyttää juhlinnan, mutta mitään ei tallenneta.

const API_ALKU = "https://demo.invalid/functions/v1/api";
const KAYTTAJA = { id: "demo", email: "opettaja@demo.invalid" };
let kirjautunut = true;

// Supabase-asiakas: vain ne kirjautumisfunktiot, joita app.js käyttää
export function createClient() {
  const istunto = () => (kirjautunut ? { user: KAYTTAJA, access_token: "demo" } : null);
  return {
    auth: {
      getSession: async () => ({ data: { session: istunto() }, error: null }),
      signInWithPassword: async () => { kirjautunut = true; return { data: { session: istunto() }, error: null }; },
      signOut: async () => { kirjautunut = false; return { error: null }; },
    },
  };
}

// Esimerkkidata on laskettu sovelluksen omilla funktioilla (tee-esimerkkidata.ts). Aikaleimat siirretään
// tähän hetkeen, jotta tahti, "päivitetty" ja arvioitu valmistuminen näyttävät samalta kuin luontihetkellä.
let tilanne;
async function haeTilanne() {
  if (tilanne) return tilanne;
  const { luotu, tilanne: t } = await (await fetch("esimerkkidata.json")).json();
  const siirto = Date.now() - luotu;
  const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;
  const siirra = (v) =>
    typeof v === "string" && ISO.test(v) ? new Date(Date.parse(v) + siirto).toISOString()
    : Array.isArray(v) ? v.map(siirra)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, siirra(x)]))
    : v;
  return (tilanne = siirra(t));
}

// jQueryn AJAX-kuljetin: kutsut demopalvelimelle vastataan selaimessa. Lukija saa kuten oikeasti
// vain GET /tilanne -vastauksen; kirjoitukset palauttavat 403 kuten oikea palvelin lukutilassa.
$.ajaxTransport("+*", (asetukset) => {
  if (!asetukset.url.startsWith(API_ALKU)) return;
  const reitti = asetukset.url.slice(API_ALKU.length) || "/";
  return {
    send(_otsakkeet, valmis) {
      if (asetukset.type === "GET" && reitti === "/tilanne") {
        haeTilanne().then((t) => valmis(200, "OK", { text: JSON.stringify(t) }));
      } else {
        valmis(403, "Forbidden", { text: JSON.stringify({ virhe: "demo: vain lukutila, mitään ei tallenneta" }) });
      }
    },
    abort() {},
  };
});
