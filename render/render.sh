#!/usr/bin/env bash
# Rendert alle Bilder neu (Java 17+, einige Minuten). Aufruf aus dem Repo: bash render/render.sh
# RT: Breite, Strahlen je Pixel, Ausgabe, Entrauschen, Helligkeit, Lüfterwinkel, Ausschnitt x0 y0 x1 y1
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
javac -nowarn -d out RT.java Car.java Sym.java
rt() { java -cp out "$@"; }
A=../assets
rt RT 1920 110 $A/wall.jpg .8 .92
rt -Dscene=wp RT 1920 100 $A/heat-pump.jpg .8 .92
# Ladeplatz mit und ohne Auto, dazu der Ausschnitt der Technikwand mit abgewickeltem Kabel
rt -Xmx5g -Dscene=ev -Dhalf=true RT 3840 28 $A/wallbox.jpg .7 .95
rt -Xmx5g -Dscene=ev -Dcar=0 -Dhalf=true RT 3840 16 $A/wallbox-free.jpg .7 .95
rt -Dcable=1 RT 1920 110 $A/wall-cable.jpg .8 .92 0 1060 740 1330 1080
# Hauswasserstation unter den PV-Modulen, als Ausschnitt über der Technikwand
rt -Dwater=1 RT 1920 110 $A/wall-water.jpg .8 .92 0 0 432 504 1080
# Lüfter: leeres Gitter als Grund, Flügel einzeln (werden im Browser gedreht)
rt -Dblades=0 RT 1920 80 $A/wall-fan-grille.jpg .8 .92 0 1640 754 1828 942
rt -Dscene=wp -Dblades=0 RT 1920 80 $A/heat-pump-fan-grille.jpg .8 .92 0 50 674 298 922
rt -Dslats=0 RT 2400 90 out/b1.jpg .8 1.05 0 2050 943 2284 1177
rt -Dscene=wp -Dslats=0 RT 2400 90 out/b2.jpg .8 1.05 0 61 842 373 1154
rt Sym out/b1.jpg $A/wall-fan-blades.png 112
rt Sym out/b2.jpg $A/heat-pump-fan-blades.png 152
mv $A/*.pts out/   # Bildpunkte der Anschlüsse, für die Leitungen im Overlay
