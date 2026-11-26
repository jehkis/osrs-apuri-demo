# OSRS-apuri – demo

Kirjautumaton demo sovelluksesta [OSRS-apuri: bossiprojekti 3000](https://github.com/jehkis/osrs-apuri)
(Web Development 1, Projekti 3). Sama käyttöliittymä (jQuery, Bootstrap, Chart.js) esimerkkidatalla:
ei kirjautumista, ei taustapalvelua, mitään ei tallenneta.

Oikea sovellus hakee datan Wise Old Manista ja Dink-pluginista Supabasen kautta kirjautumisen takana.

## Miten demo toimii

- `demo.js` korvaa Supabase-kirjaston: kirjautuminen on aina auki lukutilassa (opettajan näkymä), ja
  sovelluksen `$.ajax`-kutsut rajapintaan vastataan selaimessa esimerkkidatalla (jQueryn `ajaxTransport`).
  Sovelluksen oma koodi pysyy muuttumattomana.
- `esimerkkidata.json` on keksittyä dataa, joka on laskettu sovelluksen omilla funktioilla
  (`tee-esimerkkidata.ts`). Aikaleimat siirretään latauksen hetkeen.
- `build.sh` päivittää demon oikean sovelluksen päähaarasta ja varmistaa, ettei oikean Supabasen
  osoite tai avain jää demoon.

```sh
./build.sh            # OSRS_APURI=../osrs-apuri REF=main
python3 -m http.server
```
