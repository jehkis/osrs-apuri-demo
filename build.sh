#!/usr/bin/env bash
# Rakentaa demon oikean OSRS-apurin käyttöliittymästä (osrs-apurin päähaara, ei työhaaroja).
# Supabase-kirjasto vaihdetaan demo.js:ään, oikea projektiosoite ja avain poistetaan, ja esimerkkidata
# lasketaan sovelluksen omilla funktioilla. Käyttö: ./build.sh  (OSRS_APURI=../osrs-apuri, REF=main)
set -euo pipefail
cd "$(dirname "$0")"
SRC=${OSRS_APURI:-../osrs-apuri}
REF=${REF:-main}

for f in index.html app.js tyyli.css; do git -C "$SRC" show "$REF:web/$f" > "$f"; done
cat > asetukset.js <<'EOF2'
// Demo: ei oikeaa taustapalvelua. Osoite ja avain eivät ole oikeita; TUNNUS on sama kuin oikeassa
// sovelluksessa, jotta demokäyttäjä on lukutilassa (opettajan näkymä).
export const SUPABASE_URL = "https://demo.invalid";
export const SUPABASE_AVAIN = "demo";
export const TUNNUS = "zei@osrs-apuri.invalid";
EOF2

python3 - <<'PY'
import re
def sub(polku, kuvio, korvaus, mika):
    s = open(polku, encoding="utf-8").read()
    uusi, n = re.subn(kuvio, korvaus, s, count=1)
    if n != 1:
        raise SystemExit(f"build.sh: kohtaa ei löytynyt: {mika}")
    open(polku, "w", encoding="utf-8").write(uusi)

sub("app.js", r'import \{ createClient \} from "https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js[^"]*";',
    'import { createClient } from "./demo.js";', "supabase-js-import")
sub("index.html", r"<title>([^<]*)</title>", r"<title>\1 (demo)</title>", "title")
sub("index.html", r"<body>", '''<body>
  <div class="demo-palkki" role="note">Demo esimerkkidatalla: ei kirjautumista, mitään ei tallenneta.
    Oikea sovellus hakee datan Wise Old Manista ja Dink-pluginista kirjautumisen takana.
    <a href="https://github.com/jehkis/osrs-apuri">Lähdekoodi</a></div>''', "body")
sub("index.html", r"</head>", '''  <style>
    .demo-palkki{position:sticky;top:0;z-index:1080;padding:6px 16px;font-size:.85rem;text-align:center;
      background:#c9a253;color:#1b1712}
    .demo-palkki a{color:inherit;font-weight:600}
  </style>
</head>''', "head")
PY

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
git -C "$SRC" show "$REF:supabase/functions/_jaettu/projekti.ts" > "$tmp/projekti.ts"
deno run --quiet --allow-read --allow-write tee-esimerkkidata.ts "$tmp/projekti.ts"

if grep -qE 'vysumajxdjjgttpvqjex|sb_publishable_|supabase\.co' index.html app.js asetukset.js; then
  echo "build.sh: oikean Supabasen tunnisteita jäi demoon" >&2; exit 1
fi
echo "Demo rakennettu ($SRC @ $REF $(git -C "$SRC" rev-parse --short "$REF"))."
