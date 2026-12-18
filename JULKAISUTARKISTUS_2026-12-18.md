# Suoraan Kalastajalta – julkaisutarkistus 18.12.2026

**Paikallinen versio on valmis laitetesteihin.** Tarkistus ei vahvista kauppojen hyväksyntää tai tuotantopalvelujen toimintaa. Testit ajettiin työpuun tiedostoista, mukana myös aiempia tallentamattomia Git-muutoksia. Mitään ei julkaistu.

## Toistettavat tarkistukset

| Tarkistus | Tulos |
| --- | --- |
| `npm test` | 357 testiä läpi 63 tiedostossa |
| `npm run test:e2e` | 48 testiä läpi neljässä selainkokoonpanossa, joista 16 uusia kauppatestejä |
| `npm run build` | Onnistui. Suurin JavaScript-tiedosto 3,18 Mt, gzip-pakattuna 976 kt. Vite varoittaa koosta. |
| Android `bundleRelease lintRelease` | AAB ehjä, allekirjoittamaton. 0 virhettä ja 25 varoitusta kuvakkeista, resursseista ja työkaluversioista. DEX yhteensä 1 723 228 tavua. |
| iOS Release | Arkistointi onnistui iOS 26.5 SDK:lla. Paikallinen codesign-tarkistus läpi. Xcode ohitti App Intents -metatiedot. |
| Verkkosisällön vertailu | Kaikki 29 yhteistä tiedostoa täsmäsivät tavuittain molemmissa paketeissa. Finderin .DS_Store puuttui molemmista ja verkkotunnuksen .well-known/assetlinks.json Android-paketista. Verkkopalvelimen linkkiasetuksia ei näin todennettu. |

Selaimet saa uuteen kehitysympäristöön komennolla `npx playwright install chromium webkit firefox` projektin riippuvuuksien asennuksen jälkeen. Testit käyttävät porttia 4179. Palvelupyynnöt simuloidaan, ulkoiset pyynnöt katkaistaan ja service worker on pois käytöstä. Testit eivät luo oikeita tilejä tai varauksia.

## Mitä testattiin

- Chromium 360 × 800, WebKit 390 × 844 ja 768 × 1024 sekä Firefox 1280 × 800. Jokaisessa testattiin suomeksi, ruotsiksi ja englanniksi kahden saman myyjän tuotteen varaus, ehtojen hyväksyntä, vahvistuksen rivit ja yhteishinta sekä perumislinkin pyyntö. Samannimisen eri myyjän tuote jäi ulkopuolelle.
- Lisäksi testattiin yritysostajan linkki, kalastajan roolivalinta, erillinen markkinointilupa, yhteyskatko, puutteellinen palvelinvastaus, saldovirhe sekä tallennettu varaus ilman vahvistussähköpostia.
- PGlite ajoi projektin SQL-funktiot rajatulla testitietokannalla. Molemmat tilausrivit saivat saman tunnuksen ja ehtoversion. Peruminen palautti saldot. Toisen tuotteen loppuminen perui ensimmäisen rivin muutokset. Eri myyjien yhdistäminen estyi. Verollisesta 113,50 eurosta saatiin 100 euroa verotonta ja 13,50 euroa veroa. Testatuissa tapauksissa komissio pysyi 5 tai 8 eurossa tilauksen jälkeen muuttuneesta Premium-tilasta huolimatta.
- Aiemmissa testeissä tarkistettiin myös tarjousten ja huutokaupan logiikkaa, ostajan käyttöoikeuksia, laskutusta, offline-jonoa ja kauppojen tilausvastausten käsittelyä. Kirjautuneiden roolien jatkotestit kuvataan alla.
- Firefox raportoi Supabasen automaattisen istuntopäivityksen lukitusyrityksen. Testi kirjaa tämän yksilöidyn poikkeuksen erikseen. Kirjasto käsittelee sen, eikä ikkunan virhe- tai käsittelemättömän lupauksen tapahtumaa havaittu. Pitkän kirjautuneen istunnon uusiminen jää testattavaksi.
- 153 kuvatonta testi-ilmoitusta näkyi paikallisesti noin 256–330 millisekunnissa. Haku rajasi tuloksen yhteen ilman sivun vaakavieritystä. Chromiumin JavaScript-keon yksittäinen havainto oli 11,4 Mt. Luvut eivät mittaa natiivimuistia, kuvakuormaa, muistivuotoja tai palvelimen kapasiteettia.

## Huutokaupan ja tukkumyynnin jatkotestit

Ajo komennolla `npm run test:e2e -- trade.pw.js`. Neljä suomenkielistä tapausta jokaisessa selainkokoonpanossa. Jokaisessa oli kalastaja ja kaksi ostajaa omissa selainistunnoissaan. Alussa oli valmis kalaerä ja testikäyttäjät. Testit eivät kata erän luontia tai kirjautumispalvelua.

| Tilanne | Havainto |
| --- | --- |
| Sama huuto kahdelta ostajalta | Yksi 5,50 €/kg huuto hyväksyttiin, toiselle näkyi virhe. Huutokaupan loppuaika siirtyi. Toinen ostaja korotti 6,50 euroon ja voitti pohjahinnan ollessa 6 €/kg. Yksi kauppa syntyi. |
| Pohjahinta 9 €/kg | Korkein huuto 6,50 €/kg jäi alle pohjahinnan. Kauppaa ei syntynyt ja huutaja näki syyn. |
| Kaksi varauspyyntöä | Molemmat pyynnöt näkyivät kalastajalle. Yhden hyväksyminen sulki kilpailevan tarjouksen ja vain yksi ostaja näki ostoksen. |
| Vastatarjous ja toimitus | Kalastaja hyväksyi 10 kg kuhaa hintaan 5,50 €/kg alkuperäisen 6 €/kg sijaan. Lähetyspäivä tallentui ja ilmoituspyyntö sisälsi ostajan ja päivämäärän. Ostaja kuittasi vastaanoton. |
| Laskutus ja raportti | Veroton 55,00 €, ALV 7,43 € ja lasku 62,43 €. Testi tarkisti laskutusosoitteen, PDF-tunnisteen, laskutetuksi siirtymisen sekä ostajan raportin määrän ja hinnan. |

Huutokaupan huudot, näkyvyys, pohjahinta ja ratkaisu käyttivät projektin SQL-funktioita paikallisessa PGlitessa. Testi aikaisti päättymistä. PGlite käsittelee tapahtumat peräkkäin. Tukkukaupan palvelin ja tiedot simuloitiin käyttäen sovelluksen omia ostajatoimintojen ja raportin apufunktioita. Tämä ei varmista tuotannon lukituksia, käyttöoikeussääntöjä, kahden myyjäistunnon samanaikaisia hyväksyntöjä tai viestien perillemenoa.

Korjattu vastatarjouslomakkeen katoaminen uuden tarjouksen muuttuessa katsotuksi, huutovirheen häviäminen taustapäivityksessä ja toimitusilmoituksen muodostamisen keskeyttänyt päivämäärävirhe. Uusi verkkoversio kopioitiin paikallisiin Android- ja iOS-projekteihin. Taulukon natiivipaketit rakennettiin ennen näitä jatkokorjauksia. Kauppoihin tai verkkopalveluun ei tehty julkaisua.

## Korjaukset ja jatko

Yhteysvirhe näkyy nyt varausikkunassa. Epäselvä vastaus säilyttää tiedot ja ohjaa tarkistamaan varauksen ennen uutta yritystä. Tallennettu varaus ei lupaa sähköpostia, jos lähetys jäi vahvistamatta. Kuluttajan istunnon alustus käyttää yhtä tilauskuuntelijaa. Androidin käyttöoikeuksien järjestys korjattiin muuttamatta oikeuksia.

1. Varmista ennen jakelua palvelinfunktioiden ja tietokantamuutosten versiot sekä verkkotunnuksen linkit. Kokeile testitileillä oikea vahvistusviesti ja peruminen.
2. Varaa uudet vapaat versionumerot molempiin kauppoihin. Testatut paikalliset paketit ovat edelleen 1.0.37 (38). Tee uudet allekirjoitetut paketit ja tarkista niiden jakelu testaajille.
3. Tarkista Androidilla ja iPhonella sovelluspäivitys, kirjautuminen ja istunnon palautuminen, kuvat, ilmoitukset, linkit, verkkokatkosta palautuminen sekä Premiumin testiosto ja palautus. Testaa kahdella tilillä myös tarjous, hyväksyntä ja laskun sisältö.

## Iltatarkistus 18.12.2026

Nämä tulokset korvaavat aiemmat testimäärät ja pakettien tilanteen. Testattu paikallisesta työpuusta. Tuotantoon ei tehty muutoksia.

- Kaikki 366 yksikkötestiä ja 52 Playwright-testiä läpäistiin. Selainpalvelut simuloitiin. Mukana on Premiumin hallinta neljässä selainkokoonpanossa.
- Androidin bundleRelease ja lintRelease onnistuivat, 0 virhettä ja 25 varoitusta. Allekirjoittamaton AAB läpäisi ZIP-tarkistuksen. iOS-arkisto valmistui ja Apple Distribution -allekirjoitus läpäisi codesign-tarkistuksen Macin avainnipulla. Varmenne on voimassa 17.8.2027 asti. Molemmat paikalliset tarkistusversiot ovat 1.0.37 (38). Kaikki 29 yhteistä verkkotiedostoa vastasivat rakennettua versiota. Androidista puuttui palvelimelle kuuluva .well-known/assetlinks.json.
- Supabasen kaikki 104 migraatiotunnusta täsmäsivät. Tarkistettu markkinointiluvan funktio ja tapahtumataulun rivisuojaus sekä molempien varausfunktioiden ja perumisen palvelinroolin suoritusoikeus. Anonyymillä roolilla ei ollut suoraa suoritusoikeutta näihin kolmeen. Molemmat julkiset kuluttajalistat vastasivat HTTP 200.
- Tuotannossa 23 aktiivista palvelinfunktiota. consumer-order-action täydentää puuttuvat hyväksyntätiedot oletusarvoilla. Paikallinen versio hylkää puuttuvat tiedot. Tuotannon perumislinkki ja notify-consumer-listing käyttävät PUBLIC_APP_URL-asetuksen puuttuessa Vercel-osoitetta. Asetusta ei löytynyt salaisuuksien nimilistasta. Julkaise tarkistetut funktiot erikseen ja varmista testivarauksella koko viestiketju. public-consumer-sold-listings eroaa myös lähdekoodiltaan. get-water-temperature löytyi vain tuotannosta ja database-backup vain projektista. Varmuuskopiointia ei voi päätellä tästä.
- Sivuston sovellus-, esittely-, kuluttaja-, erä-, perumis-, käyttöehto- ja tilinpoistoreitit vastasivat HTTP 200. Palvelimen Android-linkkitiedosto täsmää, mutta manifestissa on vain Vercel-isäntä. iOS:n apple-app-site-association palautti HTML:ää ja Associated Domains puuttuu. Oman verkkotunnuksen linkeissä varaudu selainkäyttöön. Viimeiset Premium-tekstit puuttuvat tuotannon verkkoversiosta.
- Google Play Console vahvisti tuotantopääsyn, suljetun Alphan 38 (1.0.37) ja 0/5 tuotantovaihetta. App Store Connect vaati kirjautumisen. Tarkista Apple-jakelun tila ja valitse vapaat versionumerot ennen uusien jakelupakettien luontia. Git-työpuussa on tallentamattomia muutoksia. Oikeaa tilausta tai viestin lähetystä ei tehty.

## Julkaisukorjaukset iltatarkistuksen jälkeen

- Tuotantoon julkaistiin consumer-order-action v22 ja notify-consumer-listing v9. Lähdekoodit ja yhteiset apufunktiot verrattiin lataamalla ne takaisin, ja kummankin JWT-asetus säilyi ennallaan. Puutteellinen ehtohyväksyntä hylättiin HTTP 400 -vastauksella. Vanhojen sovellusversioiden lähettämä ehtoversio säilytetään.
- Kuluttajien perumis- ja ilmoituslinkit käyttävät suoraankalastajalta.fi-osoitetta. Peruminen avautuu selaimessa ja edellyttää vahvistusta. Oikeaa asiakasvarausta tai sähköpostilähetystä ei tehty.
- Verkkoversio päivitettiin. Kolmen kielen Premium-selvennykset ja sisävesikalastuksen rajaus tarkistettiin julkaistusta sovellustiedostosta.
- Sovelluslinkit kattavat polut /kuluttaja/era/* ja /batch/*. Play Consolen jakeluvarmenne päivitettiin assetlinks.json-tiedostoon. Google Digital Asset Links vahvisti yhteyden. Apple Developerissa Associated Domains on käytössä, App Store -profiili uusittiin ja allekirjoitetun arkiston oikeus tarkistettiin. Applen CDN palautti sovellustunnisteen. Vanhat QR-koodit toimivat edelleen verkkoselaimessa.
- Androidin bundleRelease ja lintRelease läpäistiin, 0 virhettä ja 25 varoitusta. iOS-arkiston codesign-tarkistus onnistui. Tarkistuskäännökset ovat edelleen 1.0.37 (38), eikä niitä lähetetty jakeluun.
- Yksikkötestejä läpäistiin 367. Ensimmäisillä selainajoilla esiintyi WebKitin osoitintapahtumien virheitä ja aikakatkaisuja. Kauppatestien selainistunnot suljetaan nyt ennen testikannan sulkemista ja testit ajetaan kahdella työntekijällä. Viimeinen kokonaisajo läpäisi 52/52 selaintestiä.
- Seuraavaksi tarvitaan uusilla versionumeroilla jaeltavat mobiiliversiot ja laitteilla tehtävä linkki-, tilaus- ja viestitestaus.
