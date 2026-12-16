# SchoolApps

Start met Start SchoolApps.cmd of met npm ci en npm start op Node 24. Open http://127.0.0.1:3191/. Laat het servervenster open. Sluit met Ctrl+C.

Gebruik een bestaand account. Firebase Authentication controleert de login. Firebase onthoudt de sessie in deze browser, ook bij het vernieuwen van de pagina. Kies Uitloggen op een gedeeld apparaat voordat iemand anders het gebruikt. De openbare webconfiguratie verleent geen datatoegang. Firestore-regels controleren het profiel onder users/{uid}. Alleen vertrouwde projectbeheerders kunnen rollen instellen.

De database schoolapps in het Spark-project schoolapps-cgpvdg bevat topos en users/{uid}/results. Een administrator beheert de oefensets en kan bij Kinderen een kaart intrekken zonder de beste score te wissen. Een kind kan alleen de eigen resultaten opslaan. Scores worden op het apparaat berekend. Oefenrondes worden niet opgeslagen. Wijzigingen van andere apparaten worden bij de volgende login opgehaald. Oude browsergegevens worden niet automatisch overgezet.

Publiceer aangepaste toegangsregels apart met npx firebase-tools deploy --only firestore:rules -P schoolapps-cgpvdg. Gebruik geen pincodes of geheimen in de repository.

Kies als administrator Topo en Nieuwe topo. Voeg een kaart en een antwoordenblad toe. Draai foto's zo nodig rechtop en kies Lees tekst bij de antwoorden. Controleer alle regels (1 = Zwolle). Selecteer de kaart en klik elk punt op volgorde aan. Gebruik een kaart zonder namen. Zonder kaart wordt Nederland gebruikt. De originele voorbeeld-PDF wordt via bestandsherkenning gekoppeld aan de vooraf ingevoerde set. Bij een vermoedelijke match op een foto kan de app de voorbeeldlijst voorstellen.

De cameraknop gebruikt de bestandskiezer van het apparaat. Foto's van een telefoon kunnen als bestanden worden toegevoegd. De server luistert alleen op de lokale computer.

Gebruik npm test met de server actief en Microsoft Edge geïnstalleerd. Optioneel accepteert node test.js als argumenten het pad naar de voorbeeld-PDF en een afbeelding van het antwoordblad.

De Overijsselkaart komt uit het meegeleverde TopTopo-blad van Kids Learning NL. Controleer toestemming vóór publicatie. De provinciekaart nl.svg komt van @svg-maps/netherlands en MapSVG (https://mapsvg.com/maps/netherlands), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), met kleur en nummering in de app.
## GitHub Pages

Elke push naar main publiceert automatisch de inhoud van dist via GitHub Actions op https://schoolapps.coenvandergeest.nl. Maak lokaal dezelfde bestanden met npm ci en npm run build. De website en de broncode zijn openbaar.

