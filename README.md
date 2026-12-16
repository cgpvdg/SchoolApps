# SchoolApps

Start met Start SchoolApps.cmd of met npm ci en npm start op Node 24. Open http://127.0.0.1:3191/ en gebruik Melle met pincode 0000. Laat het servervenster open. Sluit met Ctrl+C.

De app werkt lokaal. De voorbeeldlogin biedt geen beveiliging. Scores staan in localStorage en eigen sets in IndexedDB. Gebruik dezelfde browser en hetzelfde adres en wis de sitegegevens niet.

Kies Topo en Nieuwe topo. Voeg een kaart en een antwoordenblad toe. Draai foto's zo nodig rechtop en kies Lees tekst bij de antwoorden. Controleer alle regels (1 = Zwolle). Selecteer de kaart en klik elk punt op volgorde aan. Gebruik een kaart zonder namen. Zonder kaart wordt Nederland gebruikt. De originele voorbeeld-PDF wordt via bestandsherkenning gekoppeld aan de vooraf ingevoerde set. Bij een vermoedelijke match op een foto kan de app de voorbeeldlijst voorstellen.

De cameraknop gebruikt de bestandskiezer van het apparaat. Foto's van een telefoon kunnen als bestanden worden toegevoegd. De server luistert alleen op de lokale computer.

Gebruik npm test met de server actief en Microsoft Edge geïnstalleerd. Optioneel accepteert node test.js als argumenten het pad naar de voorbeeld-PDF en een afbeelding van het antwoordblad.

De Overijsselkaart komt uit het meegeleverde TopTopo-blad van Kids Learning NL. Controleer toestemming vóór publicatie. De provinciekaart nl.svg komt van @svg-maps/netherlands en MapSVG (https://mapsvg.com/maps/netherlands), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), met kleur en nummering in de app.
## GitHub Pages

Elke push naar main publiceert automatisch de inhoud van dist via GitHub Actions op https://schoolapps.coenvandergeest.nl. Maak lokaal dezelfde bestanden met npm ci en npm run build. De website en de broncode zijn openbaar. De demo-login houdt bezoekers niet tegen. Eigen oefensets en scores blijven in de browser per webadres.
