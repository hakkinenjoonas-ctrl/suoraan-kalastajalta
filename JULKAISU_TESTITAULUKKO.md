# Julkaisun Testitaulukko

Kayta tata taulukkoa ennen julkaisua. Merkitse jokainen kohta `OK`, `EI OK` tai `N/A`, ja kirjoita tarvittaessa huomio.

| # | Testi | Missa testataan | Odotettu lopputulos | Tulos | Huomiot |
|---|---|---|---|---|---|
| 1 | Uusi ostaja rekisteroityy | Puhelin / emulaattori | Rekisteroityminen onnistuu ja ostaja paasee heti appiin ilman yllapitajan hyvaksyntaa |  |  |
| 2 | Uusi kalastaja rekisteroityy | Puhelin / emulaattori | Rekisteroityminen onnistuu ja kalastaja paasee heti appiin ilman yllapitajan hyvaksyntaa |  |  |
| 3 | Uusi kayttaja nakyy yllapitajalle | Selain | Uusi ostaja tai kalastaja nakyy `Kayttajat`-valilehdella ilman erillista hyvaksyntaa |  |  |
| 4 | Kalastaja kirjautuu sisaan | Puhelin | Kirjautuminen onnistuu ja valilehdet toimivat |  |  |
| 5 | Ostaja kirjautuu sisaan | Puhelin / emulaattori | Kirjautuminen onnistuu ja tarjoukset-nakyma latautuu oikein |  |  |
| 6 | Kalastaja tallentaa saaliin ilman myyntia | Puhelin | Saalis tallentuu ilman virhetta |  |  |
| 7 | Kalastaja tallentaa saaliin ja lahettaa tarjouksen | Puhelin | Saalis tallentuu ja tarjous lahtee oikeille ostajille | OK | Saalisera lisatty onnistuneesti |
| 8 | Tarjous saapuu ostajalle appiin | Puhelin / emulaattori | Tarjous nakyy `Tarjoukset`-listassa | OK | Tarjous tuli ostajille appiin |
| 9 | Tarjous saapuu ostajalle sahkopostiin | Oikea sahkoposti | Sahkoposti tulee ja linkki avautuu oikein | OK | Tarjous tuli ostajille sahkopostiin |
| 10 | Push-ilmoitus saapuu ostajalle | Oikea puhelin | Push tulee aanella ja avaa appin oikein |  |  |
| 11 | Ostaja ei voi varata ilman omia tietoja | Puhelin / emulaattori | Punainen viesti nakyy nappien ylapuolella ja `Omat tiedot` aukeaa |  |  |
| 12 | Ostaja tayttaa omat tiedot | Puhelin / selain | Tallennus onnistuu ja pakolliset kentat validioituvat oikein |  |  |
| 13 | Ostaja voi asettaa min kg / max kg | Selain / puhelin | Kentat nakyvat, tallentuvat ja `0` = ei rajaa |  |  |
| 14 | Ostaja varaa yksilajisen eran | Puhelin / emulaattori | Varaus onnistuu ja nakyy kalastajalle |  |  |
| 15 | Ostaja tekee vastatarjouksen yksilajisesta erasta | Puhelin / emulaattori | Vastatarjous onnistuu ja ALV 0 % / sis. ALV lasketaan oikein |  |  |
| 16 | Ostaja tekee vastatarjouksen ravuista | Puhelin / emulaattori | Yksikko on `€/kpl`, ei `€/kg` |  |  |
| 17 | Kalastaja saa ilmoituksen ostajan varauksesta / vastatarjouksesta | Puhelin | Ilmoitus tulee appiin oikein |  |  |
| 18 | Kalastaja hyvaksyy varauksen | Puhelin | Hyvaksytty kauppa nakyy ostajalle oikein |  |  |
| 19 | Ostaja nakee kalastajan tiedot hyvaksytyssa kaupassa | Puhelin | Nimi, Y-tunnus, yhteystiedot ja erätiedot nakyvat |  |  |
| 20 | Eratunnus rivittyy oikein mobiilissa | Puhelin | Eratunnus ei mene paallekain muiden tietojen kanssa |  |  |
| 21 | Ostaja kuittaa erän vastaanotetuksi | Puhelin | Toiminto onnistuu ja kalastajalle lahtee ilmoitus laskutusvalmiudesta |  |  |
| 22 | Kalastaja tekee laskun apissa | Selain / puhelin | Lasku muodostuu oikein |  |  |
| 23 | Ostaja nakee laskun `Laskut`-valilehdella | Puhelin / selain | Lasku nakyy oikeilla tiedoilla |  |  |
| 24 | Ostaja avaa PDF-laskun | Puhelin / selain | PDF aukeaa, ei kuollutta nappia |  |  |
| 25 | Kalastaja merkitsee laskun maksetuksi | Selain / puhelin | Lasku siirtyy maksettuihin eika sotke ownerin komissioita |  |  |
| 26 | Owner nakee komission oikein | Selain | Kaupan arvo ja 3 % komissio lasketaan oikein |  |  |
| 27 | Monilajisen eraan komissio | Selain | Monilajisen erän kaupan arvo ja komissio eivät ole nollia |  |  |
| 28 | Ostajaraportti muodostuu | Selain / puhelin | Raportissa nakyvat oikeat lajit, maarat ja keskihinnat |  |  |
| 29 | Virallinen saalisraportti muodostuu | Selain | Raportti muodostuu ilman puuttuvia pakollisia tietoja |  |  |
| 30 | Virallisessa raportissa kalastajan tiedot nakyvat | Selain | Kalastajan nimi, yritys, tunnukset ja yhteystiedot ovat mukana |  |  |
| 31 | Pyydyskoodit ovat oikein virallisessa raportissa | Selain | Koodit vastaavat virallista ohjetta |  |  |
| 32 | Troolin raportointi | Selain / puhelin | Troolausaika + vetonopeus tallentuvat ja raportoidaan oikein |  |  |
| 33 | Nuotan raportointi | Selain / puhelin | Nuottausaika + vetonopeus tallentuvat ja raportoidaan oikein |  |  |
| 34 | Verkon lisakentat | Selain / puhelin | Solmuvali ja tarvittavat lisatiedot tallentuvat oikein |  |  |
| 35 | Etiketin tulostus Munbylla | Oikea puhelin + Munby | Tulostuu juuri viimeksi valitulla etiketilla |  |  |
| 36 | QR-koodi Androidilla | Oikea puhelin | QR avaa eran tiedot eika vaaria toimintoja |  |  |
| 37 | QR-koodi iPhonella | Oikea iPhone | QR avaa eran tiedot eika Mailia |  |  |
| 38 | Vaakasuuntainen valilehtirivi | Puhelin | Kayttaja huomaa vihjeen `Lisaa ->` ja voi pyyhkaista lisaa valilehtia |  |  |
| 39 | Ostajan poistaminen ownerina | Selain | Ostaja poistuu kokonaan eika voi kirjautua sisaan |  |  |
| 40 | Kayttajan poistaminen ownerina | Selain | Kayttaja poistuu kokonaan eika voi kirjautua sisaan |  |  |
| 41 | Paaasiallinen paasta-paatyyppinen ostovirta yhdelle kalaeralle | Puhelin + selain + oikea sahkoposti + oikea tulostin | Kalastaja lisaa kalaeran, ostaja varaa eran, ostaja hylkaa eran ja tekee vastatarjouksen, jokaisesta vaiheesta lahtee oikea sahkoposti, era- ja ostotiedot seka QR-koodit pysyvat oikein, kalastaja tulostaa etiketit ja tekee laskun ilman virheita |  | Vaiheet 1-2 tehty: saalisera lisatty, tarjous tuli ostajille appiin ja sahkopostiin. Seuraavaksi vaihe 3: varaa era ostajana |

## Julkaisupaatos

### Valmis julkaisuun
- Kaikki kriittiset kohdat 1-10, 14-27, 29-37 = `OK`

### Viela korjattavaa ennen julkaisua
- Jos yksikin kriittinen kohta on `EI OK`

### Suositellut kriittiset kohdat
- 7, 8, 9, 10
- 14, 15, 18, 21
- 22, 23, 24, 26
- 29, 30, 31
- 35, 36, 37

## Julkaisuvalmistelu 7.12.2026

Google Playn suljettu testi 12 testaajalla on käyttäjän ilmoituksen mukaan tehty.
Tämä ei yksin vahvista Play Consolen tuotantokäyttöoikeuden hakemuksen tilaa.
Aiemmin täytettyjä laitetestituloksia ei ole muutettu eikä tyhjiä kohtia merkitty tehdyiksi.

### Varmennetut tekniset tarkistukset

- Android: `:app:bundleRelease --offline` onnistui Android Studion Java-ympäristöllä.
- Androidin Release-koonnin kriittinen lint-tarkistus (`lintVitalRelease`) läpäisi.
- Android: target SDK 36, versionName 1.0.34 ja versionCode 35.
- Uusi AAB: `android/app/build/outputs/bundle/release/app-release.aab`.
  Tämä paketti on **allekirjoittamaton**. Se ei ole sama tiedosto kuin mahdollinen
  aiemmin käsin allekirjoitettu `android/app/release/app-release.aab`.
- Androidin arm64-v8a- ja x86_64-natiivikirjastojen ELF LOAD -segmenttien kohdistus
  on vähintään 16 kt. Tämä on binääritarkistus, ei laitteella tehty toiminnallinen testi.
- iOS: Xcode 26.6:n laitekohtainen Release-koonti onnistui ilman allekirjoitusta.
- iOS: version 1.0.29, build 13. Kauppoihin jo ladattujen numeroiden tila on tarkistettava
  ennen seuraavaa latausta; numeroita ei tässä muutettu.
- iOS: lisätty `App/PrivacyInfo.xcprivacy` ja kytketty Xcoden Copy Bundle Resources -vaiheeseen.
  Käytetyt API-kategoriat: UserDefaults (`CA92.1`) ja FileTimestamp (`C617.1`).
  Valmiista Release-sovelluspaketista tarkistettu, että manifesti todella sisältyy siihen.
- Android AAB:n ja iOS Release-sovelluksen mukana olevat verkkotiedostot vastaavat nykyistä `dist`-koontia.
  Androidin pakkaus jättää `.well-known`-hakemiston palvelimen linkkivarmennustiedostot pois
  nykyisen pakkausasetuksen mukaisesti; ne eivät ole sovelluksen käyttöliittymätiedostoja.
- iOS:n Release-ilmoitusympäristö on `production`.

Privacy manifestiin kirjattiin API-käyttösyyt. Tämä ei täytä App Store Connectin
App Privacy -lomaketta tai Google Playn Data safety -lomaketta eikä tarkoita,
ettei sovellus keräisi tietoja. Sovellus käsittelee muun muassa käyttäjä-, yhteys-,
kauppa- ja tilaustietoja; kauppojen ilmoitukset on tarkistettava erikseen.

Käyttösyiden lähteet:
- https://next.capacitorjs.com/docs/apis/preferences
- https://next.capacitorjs.com/docs/apis/filesystem

### App Review / App access -ohjeiden luonnos

Alla oleva englanninkielinen teksti on pohja kauppojen tarkastusohjeisiin.
Lisää tarkastukseen tarkoitettujen testitilien tunnukset kaupan omiin suojattuihin
kenttiin. Älä tallenna salasanoja tähän tiedostoon. Tarkastustileillä tulee olla
esimerkkieriä ja tarvittavat käyttöoikeudet.

> Suoraan Kalastajalta is a Finnish fish marketplace and catch-recording app.
> The app supports Finnish, Swedish and English. Choose English using the language
> selector where available.
>
> Please use the supplied fisher and buyer review accounts. The fisher account can
> record catches and manage listings. The buyer account can browse business offers
> and manage purchases. Consumer listings are also accessible without signing in.
>
> The Premium subscription product identifier is `fisher_premium_monthly`.
> Premium unlocks digital app features. Fish and other physical products are paid
> directly to the seller; their reservation is separate from the Premium subscription.
>
> To review consumer sales, open the consumer marketplace, inspect a listing and its
> seller, pickup, price and payment information. Please do not place a reservation
> on a real seller's listing. Use only a clearly identified review listing.
>
> Label and customer-card printing uses PDF generation and the device's sharing /
> printing options. A compatible label printer is needed to verify physical output.
> Provide a physical-device demonstration video if requested for hardware review.
>
> Privacy policy and terms: https://suoraankalastajalta.fi/tietosuojaseloste-ja-k%C3%A4ytt%C3%B6ehdot
> Account deletion information: https://suoraankalastajalta.fi/tilin-poisto
> Support: info@suoraankalastajalta.fi

### Vielä varmennettava ennen kauppaan lähettämistä

- Play Consolen tuotantokäyttöoikeus suljetun testin jälkeen.
- Nykyisiä kauppaversioita suuremmat versionCode/build-numerot tarvittaessa.
- Androidin allekirjoitus oikealla upload-avaimella ja iOS:n jakeluallekirjoitus / arkistointi.
- Premiumin kauppakohtainen sandbox-osto, palautus sekä päättyneen tilauksen käsittely.
- Tilin poistaminen erillisellä testitilillä.
- Push-ilmoitusten saapuminen sekä kuvaus ja tulostus oikeilla Android- ja iOS-laitteilla.
- App Privacy / Data safety, ikäraja, kauppakuvat, yritystiedot ja testitunnukset.
- Google Playn automaattinen tarkastus ja App Store Connectin Validate App.

Tässä valmistelussa ei ladattu paketteja kauppoihin eikä muutettu kauppatilien asetuksia.

### Lisätarkistus 7.12.2026 ennen käyttäjän laitetestausta

- Koko Android `lintRelease` läpäisi ilman virheitä. Raportissa on 22 varoitusta,
  pääosin kuvakeresursseista ja käyttämättömistä resursseista.
- Oman tilin poisto oli rajattu vain iOS:ään. Rajaus poistettiin kalastajan ja ostajan
  Omat tiedot -näkymistä sekä hyväksyntää odottavan käyttäjän näkymästä.
  Toiminto käyttää jo olemassa olevaa palvelinrajapintaa, joka tunnistaa poistettavan
  käyttäjän istunnosta. Asiakas ei lähetä vapaasti valittavaa käyttäjätunnusta.
- Tilinpoistossa säilytettiin kaksi vahvistusta; peruminen kummassa tahansa estää
  pyynnön lähettämisen. Tilausmuistutus kattaa nyt App Storen ja Google Playn kolmella kielellä.
- iOS:n Info.plist-tiedostoon rekisteröitiin sovelluksen jo käyttämä URL-malli
  `fi.suoraankalastajalta.app`. Tämä tarvitaan kuluttajasivun Avaa sovelluksessa -linkille.
  Lähde: https://developer.apple.com/documentation/Xcode/defining-a-custom-url-scheme-for-your-app
- Kaikki 295 automaattista testiä läpäisivät tarkistuksen.
- Verkkokoonti ja Capacitor-synkronointi Androidiin ja iOS:ään tehtiin uudelleen.
- Muutoksia ei julkaistu selainpalveluun tai sovelluskauppoihin tällä tarkistuskierroksella.

Käyttäjän seuraava testaus tehdään **uusista korjaukset sisältävistä asennuksista**:

1. Testitilin Omat tiedot -näkymä Androidissa: tilinpoisto näkyy, varoituksessa mainitaan
   Google Play. Peru ensin ensimmäinen vahvistus ja sitten toisella yrityksellä viimeinen
   vahvistus. Tilin tulee säilyä molemmissa tapauksissa. Tee varsinainen poisto vain erillisellä
   hävitettäväksi tarkoitetulla testitilillä.
2. Sama poisto ja perumiset iPhonella; tarkista myös tilausten hallinta erikseen.
3. iPhonella kuluttajailmoituksen Avaa sovelluksessa -linkki: avaa oikean ilmoituksen.
4. Premiumin sandbox-osto ja palautus molemmissa kaupoissa, push-ilmoitus oikeaan puhelimeen,
   kuvan lisäys ja asiakaskortin / etiketin fyysinen tulostus.
5. Androidin HTTPS-linkkien automaattinen avautuminen tuotanto-osoitteesta on erillinen
   tarkistus: manifestissa on tällä hetkellä vain vanhan Vercel-osoitteen autoVerify-määritys.
   Tuotantoverkkotunnuksen ja Playn allekirjoitusvarmenteen vastaavuutta ei ole tässä varmennettu.

Viimeisten korjausten jälkeen molemmat Release-koonnit läpäisivät uudelleen. Valmiista
iOS-paketista tarkistettiin URL-rekisteröinti ja privacy manifest; molempien alustojen
verkkotiedostot verrattiin nykyiseen koontiin. Paketointi tehtiin ilman jakeluallekirjoitusta.

### Ruotsin ja englannin tarkistus 7.12.2026

Ostajan ja kalastajan näkymistä tarkistettiin käännössanastot, näkymiin suoraan kirjoitetut
tekstit sekä dynaamiset onnistumis- ja virheilmoitukset. Tarkistus täydensi 203 yhteistä
tekstiä tai viestipohjaa molemmille kielille.

Korjatut kokonaisuudet: etiketin tulostusikkunan säätimet ja ohjeet, kuljetusvalinnat,
kuluttajamyynnin uuden ilmoituksen painike, laskujen avaaminen ja lähettämisen tilaviestit,
Premiumin tilaviestit, offline-synkronointi, anonyymien ostajien nimikkeet ja kappaleyksiköt,
jäljitettävyysnäkymä sekä rannikkoraportin puuttuvien tietojen ilmoitukset.

Tulostettavan etiketin kieli säilyy erikseen valittavana. Käyttöliittymän kieli ei muuta
suomenkielisen etiketin sisältöä, tallennettuja lajeja tai käyttäjän kirjoittamia tietoja.
Suomenkieliset lähdetekstit säilytettiin.

Automaattiset tarkistukset: 308 testiä läpäisi. Uudet näkymätestit kattavat tulostusikkunan,
jäljitettävyyden, ostajan raportit ja kalastajan laskutuksen. Viestipohjien testeissä
varmistetaan numeroitujen arvojen säilyminen kaikilla kielillä ja myös käyttäjän oman
tekstin säilyminen muuttumattomana.

Verkkokoonti ja Android-/iOS-synkronointi läpäisivät. Muutoksia ei julkaistu selainpalveluun
tai sovelluskauppoihin tällä tarkistuskierroksella. Lopullisessa laitetestissä tarkistetaan
vielä tekstien mahtuminen pienelle näytölle ja kauppojen omien ostoikkunoiden kieli.
Palvelimen vapaamuotoisia teknisiä virhetekstejä ja käyttäjien omia tuote- tai yritysnimiä
ei käännetä automaattisesti.

Kielikorjausten jälkeiset Androidin ja iOS:n Release-koonnit läpäisivät. Valmiiden
pakettien verkkotiedostot verrattiin tarkistettuun koontiin. Jakeluallekirjoitus puuttuu
yhä näistä paikallisista koonneista.


### 8.12.2026: tekstintunnistuksen poisto ja tuotepohjat

- Poistettu etiketin tekstintunnistus käyttöliittymästä, Androidin ML Kit -riippuvuus ja Java-lisäosa sekä iOS:n paikallinen tekstintunnistuslisäosa. Tuotekuvat ja käsin syötettävät ravintoarvot säilyvät.
- Uusi myynti-ilmoitus: tuotteen tiedot ja kuva voi tallentaa uutena käyttäjäkohtaisena tuotepohjana ilman ilmoituksen julkaisua. Pohja valitaan seuraavaa myyntiä varten. Määrä, päivämäärät ja tarkistuskuittaus tyhjennetään.
- Käyttöliittymä ja ohjeet päivitetty FI/SV/EN. Tietokantamuutos `2026120801_consumer_product_templates.sql`. RLS:n omistajan luku/tallennus ja toisen käyttäjän luku/tallennus testattu tietokannassa rollback-transaktiossa.
- 308 testiä / 56 testitiedostoa läpäisty. Paikallinen selaintesti: pohjan tallennus, nimen ja hinnan palautuminen sekä määrän tyhjentyminen (eristetty testitausta, ei julkaistu myynti-ilmoituksia).
- Android `bundleRelease lintRelease` ja iOS Release `CODE_SIGNING_ALLOWED=NO` onnistuvat. `update:all` synkronoi muutokset molempiin natiiviprojekteihin. AAB noin 36,7 MB → 18,9 MB (−48,6 %). Ei sovelluskauppalähetystä.
- Oma laitetesti ennen kauppajulkaisua: tallenna tuotepohja kuvalla, sulje lomake, avaa uudelleen ja julkaise pohjasta uusi myynti oikeilla määrillä ja ajoilla. Tarkista sama pohja toisella laitteella samalla tilillä.


### 8.12.2026: tuotepohja julkaisun yhteydessä

- Korvaa aiemman erillisen tuotepohjan tallennuspainikkeen valintaruudulla **Tallenna tuote tuotepohjaksi tulevia myyntejä varten** juuri julkaisupainikkeen yläpuolella.
- Kun valinta on käytössä, julkaisu ja tuotepohjan tallennus kuvineen tehdään yhdessä tietokantatransaktiossa (`2026120802_publish_product_with_template.sql`). Jos tallennus epäonnistuu, ilmoituskaan ei jää julkaistuksi. Ilman valintaa julkaistaan vain ilmoitus.
- Tietokannan rollback-testit: valinta päällä/pois, kuvan tallennus sekä ilmoitukselle että pohjalle, 0,1 kg:n myynti ja ilmoituksen peruminen tuotepohjan virheessä. Kaikki läpäisty; testit eivät jätä julkaisuja.
- Virheilmoitus vieritetään näkyviin. Ilmoitussähköpostin lähetys ei enää viivästytä onnistuneen julkaisun sulkemista ja myyntilistan päivittymistä.
- Paikallisen selaimen visuaalinen tarkistus: valintaruutu juuri ennen julkaisua. 308 automaattista testiä läpäisty. FI/SV/EN käyttöliittymä ja ohjeet päivitetty.

### 8.12.2026: yritysostajan esittelylinkki

- Ostajille-osiossa painike **Kirjaudu tai rekisteröidy yritysostajaksi** ohjaa `/sovellus?role=buyer`-osoitteeseen kuluttajamarkkinan sijaan.
- Rekisteröitymisen rooli esivalitaan yritysostajaksi. Linkki ei muuta olemassa olevan tilin roolia eikä muita kirjautumispolkuja.
- Selaimessa testattu esittelypainike → kirjautuminen → rekisteröityminen: Yritysostaja valittuna. Tunnusta ei luotu.
- 310 testiä läpäisty. Selainrakennus ja Android/iOS-synkronointi onnistuvat.


### 9.12.2026: saman kalastajan useat tuotteet

- Tuotekortin **Katso myyjän kaikki tuotteet (N)** rajaa listan saman Y-tunnuksen aktiivisiin tuotteisiin ja tyhjentää muut rajaukset. **Näytä kaikki myyjät** poistaa rajauksen. Samannimisiä eri yrityksiä ei yhdistetä.
- Varausnäkymässä **Samalta kalastajalta myös** näyttää muiden tuotteiden kuvat, hinnat ja noutotiedot. Tuotetta voi vaihtaa kortista. Jokainen tuote varataan edelleen erikseen.
- Kalastajalla **Julkaise ja lisää seuraava tuote** säilyttää noutopaikan, päivämäärät ja maksutavat. Tuotteen tiedot, kuva, määrä, tarkistus ja tuotepohjavalinta tyhjennetään uutta tuotetta varten. Valittu tuotepohjan tallennus tehdään edelleen julkaisun yhteydessä.
- Selaintestit eristetyllä testitaustalla: myyjän rajaus kolmesta kahteen tuotteeseen, siirtyminen toiseen tuotteeseen varausnäkymästä, julkaisu ja seuraavan lomakkeen tyhjennys sekä noutotietojen ja maksutavan säilyminen. Ei luotu oikeita ilmoituksia tai varauksia.
- FI/SV/EN käyttöliittymätekstit lisätty. Automaattiset testit myyjän tunnistukselle, päättyneiden/loppuneiden tuotteiden ohittamiselle ja seuraavan ilmoituksen esitäytölle.


### 9.12.2026: allekirjoitettava Play-julkaisupaketti

- Android versionName 1.0.35, versionCode 36. 312 testiä läpäisty. Build, Android-synkronointi sekä `bundleRelease lintRelease` onnistuvat.
- Valmis allekirjoittamaton AAB ja ohjeet: `output/play-console/1.0.35/`. Paketti noin 19,1 MB. 27 paketoidun verkkotiedoston vastaavuus nykyiseen dist-koontiin tarkistettu. ZIP-ehjyys tarkistettu ja kaikkien neljän natiivikirjaston ELF LOAD -kohdistus vähintään 16 KiB.
- Ei julkaisuallekirjoituksen määritystä projektissa. Käyttäjä allekirjoittaa version Android Studiossa aiemmalla upload-avaimellaan. Vanhaa `android/app/release/app-release.aab`-tiedostoa ei korvattu. Play Consoleen ei ole lähetetty mitään.
- versionCode 36:n käyttämättömyyttä Play Consolessa ei ole varmennettu. Ilmaisversion erillistä testitilaa ei ole toteutettu.


### 9.12.2026: iOS 1.0.35 (36) lähetetty App Store Connectiin

- Uusin verkkokoonti synkronoitu iOS:ään. MARKETING_VERSION 1.0.35 ja CURRENT_PROJECT_VERSION 36 (Debug ja Release).
- Release-arkistointi ja Apple Distribution -allekirjoitus onnistuivat. Arkiston kaikki 28 verkkotiedostoa vastasivat nykyistä dist-koontia ja PrivacyInfo.xcprivacy löytyi paketista. `codesign --verify --deep --strict` läpäisty.
- Xcoden App Store Connect -lähetys onnistui: `Upload succeeded`, `EXPORT SUCCEEDED`. Paketti jäi Applen käsittelyyn; App Review -lähetystä eikä julkista App Store -julkaisua ei tehty.
- Arkisto: `output/ios/SuoraanKalastajalta-1.0.35-build36.xcarchive`. Lähetysvahvistus: `output/ios/AppStore-1.0.35-build36/LAHETYSVAHVISTUS.txt`.
- Apple antoi varoituksen iOS 27 SDK:n vaatimuksesta huhtikuusta 2027 alkaen. Nykyinen iOS 26.5 SDK hyväksyttiin tämän lähetyksen yhteydessä.

### 10.12.2026: Googlen muistivaatimukset ja Applen SDK-päivitys

- Android 1.0.35 (36) AAB:n pakkaamaton DEX yhteensä 1 723 228 tavua (noin 1,72 MB); R8-minifiointi ja optimointi käytössä. Googlen yli 10 MB:n DEX-raja ei ylity. Tämä ei todenna P90-muistivaatimuksia.
- Korjattu kuvanvalmistelu: myös alle 5 MB:n kuvat tarkistetaan pikselimittojen osalta ja yli 1920 pikselin kuvat pienennetään. Dekoodattu alkuperäiskuva vapautetaan heti piirtämisen jälkeen; piirtoalustan mitat nollataan finally-lohkossa myös virheessä. Kuluttajan tuotelistan kuvat käyttävät lazy-latausta ja asynkronista dekoodausta. Ei muuta aiemmin tallennettuja kuvia.
- Kolme uutta testiä: pienen mutta 8000×6000-pikselisen kuvan pienennys 1920×1440-kokoon, pienen kuvan säilytys/puskurin vapautus ja muistipuskureiden vapautus pakkausvirheessä. 315 testiä läpäisty.
- Seuraava versio 1.0.36 (37), Android/iOS-projektit synkronoitu. iOS 1.0.35 (36) on aiemmin lähetetty App Store Connectiin; sitä ei korvattu uudella SDK 27 -koonnilla.
- Xcode 27 -päivityksen esteet: nykyinen macOS 26.3.2, Xcode 27 vaatii vähintään macOS 26.6 (https://developer.apple.com/xcode/system-requirements). Levytilaa tarkistushetkellä vain noin 5,1 GiB. Käyttöjärjestelmää ei päivitetty eikä konetta käynnistetty uudelleen. App Storen UI-ohjaus ei onnistunut.
- Ei USB-testipuhelinta/emulaattoria kytkettynä. Play Consolen Android vitalsin P90 Anonymous RSS + Swap- ja bitmap-mittareita ei ole vielä luettu; vaatimusten täyttymistä ei ole siten vahvistettu. Tarkista mittarit Google Playn uuden buildin käytön jälkeen sekä testaa kuvan lisääminen, tuotteiden selaus, PDF/tulostus ja taustalle siirtyminen todellisella laitteella.


### 11.12.2026: vapaaehtoinen yritysesittely

- Kalastajan Omat tiedot -lomakkeessa vapaaehtoinen yritysesittely (enintään 2 000 merkkiä). Kentässä kerrotaan, että teksti näytetään julkisesti kuluttajailmoituksissa.
- Kuluttajan aktiivisessa tuotekortissa ja varausnäkymässä avattava **Katso yritysesittely**, vain jos esittelyssä on tekstiä. Sama toimii kalaerille ja muille tuotteille. Teksti on tavallista tekstiä, ei suoritettavaa HTML:ää, ja rivinvaihdot säilyvät.
- Esittely luetaan ajantasaisesta myyjäprofiilista. Muutos koskee myös aiempia ilmoituksia; kentän tyhjennys piilottaa esittelyn.
- Tietokannan rollback-testit: oma tallennus/luku/tyhjennys, toisen profiilin muokkauksen esto, 2 000 merkin pituusraja. Kaikki läpäisty ja testimuutokset peruttu.
- 321 testiä läpäisty. Selaimessa tarkistettu tekstikenttä, esittelyn avaus ja piiloutuminen kentän tyhjennyksellä. FI/SV/EN käyttöliittymä ja ohjeet päivitetty.
- Tuotantoon otettu tietokantamuutos `2026121101_company_introduction.sql` ja `public-consumer-marketplace`-palvelutoiminto. Ennen palvelupäivitystä tuotannon koodin vertailupohja varmistettiin samaksi. Palvelun GET-kutsu onnistui; tarkistushetkellä ei ollut aktiivisia julkisia ilmoituksia, joten oikean ilmoituksen sisältöä ei voitu tarkistaa tuotannossa.
- Natiiviprojektit synkronoitu versioon 1.0.37 (38). Android bundleRelease/lintRelease ja iOS-käännös nykyisellä SDK:lla onnistuvat. Sovelluskauppalähetyksiä ei tehty.

### 11.12.2026: TestFlight-lähetys 1.0.37 (38)

- iOS-projekti synkronoitu uusimpaan web-koontiin. Release-arkistointi ja allekirjoituksen tarkistus onnistuivat.
- Arkiston 27 web-tiedostoa verrattu dist-koontiin; versio, build-numero ja PrivacyInfo.xcprivacy tarkistettu.
- Allekirjoitettu arkisto: `output/ios/SuoraanKalastajalta-1.0.37-build38.xcarchive`.
- App Store Connect -lähetys onnistui: `Upload succeeded` ja `EXPORT SUCCEEDED`. Apple ilmoitti paketin olevan käsittelyssä. Testaajaryhmän saatavuutta tai käsittelyn valmistumista ei tarkistettu.
- Lähetys antoi SDK-varoituksen: nykyinen iOS 26.5 SDK; huhtikuusta 2027 alkaen vaaditaan iOS 27 SDK / Xcode 27. Varoitus ei estänyt lähetystä.

### 14.12.2026: saman kalastajan tuotteiden yhteisvaraus (ei vielä tuotannossa)

- Varausikkunan ”Samalta kalastajalta myös” sisältää määränvalinnat ja avattavat Lisätietoja-kohdat. Asiakastiedot ja ehtohyväksyntä annetaan kerran, ja tuotteet lasketaan yhteissummaan niiden omilla hinnoilla ja ALV-tiedoilla.
- Uusi palvelutoiminnon toiminto `reserve_seller_basket` käyttää migraation `2026121401_consumer_seller_basket.sql` atomista RPC:tä. Se tarkistaa saman seller_user_id:n ja säilyttää vanhan yhden tuotteen API:n yhteensopivana.
- Yksi reservation_group_id ja peruutuslinkki koko tilaukselle. Peruutus tarkistaa kaikkien tuotteiden tilausajat ja palauttaa kaikkien tuotteiden saldot. Vahvistuksen, tilaushistorian ja asiakaskortin tuotenimet päivitetty monelle tuotteelle.
- 322 testiä läpäisty. Paikallinen PostgreSQL/PGlite-testi käytti yksinkertaistettua taulurakennetta sekä oikeita varaus- ja ehtofunktioita: eri myyjien esto, riittämättömän saldon täydellinen rollback, yhteinen varaustunnus/hinnat/ehdot ja peruutuksen saldojen sekä myyntitilojen palautus. Tuotannon kaikkia triggereitä ei ajettu tässä testissä.
- Selaintesti erillisellä paikallisella testisivulla: kaksi tuotetta (2 × 12 € + 1 × 8 €), yhteensä 32 €, lisätiedot avautuvat samassa näkymässä, yksi asiakastietolomake ja yksi callback molemmille tuotteille. Testisivu ja testitiedot poistettu projektista. Oikeaa tilausta tai ilmoituksia ei lähetetty.
- Web-koonti ja edge-toiminnon TypeScript-syntaksi tarkistettu. Tuotantoon tarvitaan tietokantamigraatio, `consumer-order-action`-päivitys ja verkkokoonti. Näitä ei vielä julkaistu. Puhelinsovellukset tarvitsevat uuden kauppaversion.

### 14.12.2026: yhteistilaus julkaistu käyttäjän hyväksynnällä

- Migraatio `2026121401` otettu käyttöön ja kirjattu migraatiohistoriaan yhtenä transaktiona. `consumer-order-action` päivitetty; tuotannon edellinen lähdekoodi varmistettu ennen julkaisua.
- Tuotannon tietokantafunktiot ja triggerit tarkistettu kahden aktiivisen tuotteen yhteisvarauksella ja peruutuksella. Kaikki testimuutokset peruttiin transaktion rollbackilla, eikä sähköposteja/push-ilmoituksia lähetetty.
- Varsinainen edge-käsittelijä testattu paikallisesti korvatuilla tietokanta- ja lähetysrajapinnoilla: yksi sähköposti sisältää molempien tuotteiden nimet, määrät, rivihinnat, yhteissumman ja molemmat noutopaikat sekä HTML- että tekstiversiossa. Otsikossa molemmat tuotteet. Ei oikeaa sähköpostilähetystä.
- Verkkoversio julkaistu Verceliin. Julkinen JavaScript-koonti vastaa tarkistettua dist-koontia. Tuotannon uusi varauspalvelu tunnistaa yhteistilaustoiminnon ja hylkää puuttuvan varaajan nimen oikein.
- Android/iOS-kauppaversiota ei tässä tehtävässä julkaistu. Puhelimen nykyinen 1.0.37 käyttää vielä aiempaa käyttöliittymää; vanhan yhden tuotteen API:n tuki säilyy.

### 17.12.2026: tekninen julkaisuauditointi

- 334 testiä läpäisty; web build, Android bundleRelease/lintRelease ja allekirjoitettu iOS Release-arkisto onnistuivat. 29 web-tiedostoa molemmissa natiivipaketeissa vastaa dist-koontia.
- Tuotannon RLS- ja RPC-oikeudet luettu. Löydetty vierasvarauksen peruutuksen NULL-valtuutusvirhe sekä sisäisten varausfunktioiden liian laajat kutsuoikeudet. Korjaus migraatiossa `2026121701_secure_consumer_cancellation.sql` ja 12 uutta paikallista SQL-regressiotestiä. Ei julkaistu tuotantoon; automaattinen hyväksyntätarkistus esti tuotannon rollback-kokeilun.
- Riippuvuusauditointi nosti päivitystarpeita, mukaan lukien Capacitor 8.3.0. Sovellus ei tämän tarkistuksen perusteella vielä valmis yleiseen julkaisuun. Tarkemmat tulokset ja rajaukset: `JULKAISUTARKISTUS_2026-12-17.md`.

### 17.12.2026: käyttöoikeus- ja riippuvuuskorjaukset tuotantoon

- Käyttäjän hyväksymä migraatio `2026121701` otettu käyttöön. Tuotannosta varmennettu NULL-valtuutuksen hylkäys ja sisäisten RPC-kutsujen rajaus service_role-roolille. Julkinen anonyymi RPC-kutsu estyi 42501-virheellä.
- Capacitor 8.7.1, SheetJS 0.20.3, Vite 8.4.4 ja päivitetyt aliriippuvuudet: npm audit 0 löydöstä. 334 testiä sekä Excel/PDF-tarkistukset läpäisty.
- Verkkoversio julkaistu. Android bundleRelease/lintRelease ja allekirjoitettu iOS-koonti läpäisty päivitetyillä riippuvuuksilla. Kauppalähetyksiä ei tehty; asennetut 1.0.37-puhelinversiot tarvitsevat erillisen päivityksen.
- Live-rollback-varauskoetta ei tehty auto-review-eston takia. Paikalliset SQL-testit ja tuotannon read-only-/estotarkistukset tehty. Tarkempi raportti: JULKAISUTARKISTUS_2026-12-17.md.
