# Suoraan Kalastajalta – julkaisutarkistus 19.12.2026

## Julkaisupäivitys

Tuotantokantaan asennettiin 2026121901 ja 2026121902. Ennen asennusta päällekkäisiä hyväksyttyjä eräryhmiä oli 0. Asennuksen jälkeen yksilöllinen indeksi oli voimassa ja molemmat liipaisimet käytössä. Palvelinfunktiot buyer-offer-action (20) ja consumer-order-action (23) olivat aktiivisia. Verkkokäännöksen tiedostot täsmäsivät Androidin ja iOS:n paikallisiin kopioihin. Sovelluskauppojen jakeluita ei muutettu.

## Testaus ennen julkaisua

**Uusintalähetys on korjattu ja testattu paikallisesti.** Työpuun testit kattavat myös katselutilastot ja suurennetut otsikot sisältävän käännöksen. Kauppojen versio 1.0.38 (39) on tätä vanhempi. Testivaiheessa ei tehty tuotantoon muutoksia.

## Alkuperäinen virhe ennen korjausta

Kahden tuotteen lähtösaldot olivat 2 ja 2. Ensimmäinen varaus vähensi saldot arvoihin 1 ja 1. Kun sama tietokantapyyntö toistettiin samoilla asiakkaan ja ehtojen tiedoilla, uusi varaustunnus syntyi ja saldot laskivat nollaan. Näin voi käydä, jos vahvistus katoaa tallennuksen jälkeen ja asiakas yrittää uudelleen. Sovellus varoittaa epäselvästä vastauksesta ja poistaa painikkeen käytöstä odottamisen ajaksi. Suoja ei kata myöhempää uutta lähetystä.

## Korjaus ja käyttöönottotilanne

Varausyritys saa oman tunnisteen. Sama pyyntö palauttaa aiemman varaustunnuksen ja hinnat, vaikka ehtojen hyväksyntäaika olisi vaihtunut sivun päivityksessä. Selain säilyttää keskeneräisen yrityksen tunnisteen istuntotallennuksessa samassa välilehdessä. Ilman tallennusta suoja toimii vain avoimella sivulla. Uusi välilehti, muuttunut tilaus tai uusi tilaus vahvistuksen jälkeen voi tuottaa uuden varauksen. Vanha asiakas ilman tunnistetta saa suojan vain täsmälleen saman hyväksyntäajan ja samojen tietojen uusintaan.

- Uusintatesti kuuluu nyt tavalliseen testiajoon. Sama tunniste eri ostoskorilla hylättiin. Virheellinen varaus vapautti tunnisteen, ja perutun varauksen uusinta ei synnyttänyt uutta tilausta.
- PostgreSQL-kokeessa rinnakkainen uusinta odotti alkuperäistä varausta, sai saman varaustunnuksen ja jätti alkuperäisen peruutuslinkin voimaan. Saldo palautui kerran. Simuloitu palvelinfunktio käsitteli kaksi pyyntöä ja kutsui kerran kumpaakin viestipalvelua. Jos ensimmäinen lähetys keskeytyy, uusinta ei takaa viestin toimitusta.
- Paikalliset Android- ja iOS-projektit synkronoitiin. Tuotantoon vietäessä asenna ensin tietokantamuutos 2026121901, sitten palvelinfunktio `consumer-order-action` ja lopuksi verkkoversio. Mobiilijakelu tehdään erikseen.

## Varmennetut tulokset

- `npm test` läpäisi 377 testiä. `npm run test:e2e` läpäisi 60 testiä neljässä selainkokoonpanossa. Ensimmäisen ajon uusi testi luki kahta yhteenvetoa ennen vahvistusta. Korjasin testin odottamaan vahvistusotsikkoa ja ajoin koko sarjan uudelleen. Vite varoittaa pääpaketin koosta, noin 978 kt gzip-pakattuna.
- Eristetyssä PostgreSQL 19 -kannassa kahden yhteyden lukitus varmennettiin pg_blocking_pids-kyselyllä. Vastakkaisessa järjestyksessä varatut viimeiset kappaleet menivät yhdelle asiakkaalle. Kahdesta yhtäaikaisesta peruutuksesta vain ensimmäinen palautti saldot. Samansuuruisista huudoista yksi hyväksyttiin, suurempi jatkohuuto voitti ja myöhäinen huuto hylättiin. Kaksi rinnakkaista sulkemista tuotti yhden kaupan. Tämä oli erillinen paikallinen koe suppealla testiskeemalla.
- Testikellolla pilotin päättyessä Suomen keskiyöllä 1.1.2027 vanhan tilauksen komissio säilyi 5 eurossa ja uuden oli 8 euroa sataa verotonta euroa kohti. Uutta kauppatilausta ei kirjattu testiprofiiliin. Erillinen ylläpitäjän oikeus säilyi. Testeissä käytettiin myös Apple- ja Google-tilausten simuloituja tiloja.
- Testit kattoivat ostajarajaukset, myyjien erottelun, varauksen perumisoikeuden, tukkuvastatarjouksen, laskun, vahvistusnäkymän ja yhteyskatkon. Varauspolku testattiin suomeksi, ruotsiksi ja englanniksi. Varsinaista viestiä tai laskua ei lähetetty.
- Katselutilastossa 10 katselusta 2 osui tälle päivälle ja 5 viimeiselle seitsemälle päivälle. Keskeytetyn ja noutoajaltaan päättyneen erän katselut sekä kirjautuneen myyjän omat avaukset jäivät pois. Facebookin selaintunnisteella viivästetty varaus tuotti yhden katselun ja yhden lähetyksen. Facebookin omaa sovellusta ei käytetty.
- Supabasessa oli kahdeksan valmistunutta varmuuskopiota 12.–19.12. Viimeisin oli 19.12. klo 4.09 Suomen aikaa. Palautus valittuun ajanhetkeen ei ollut käytössä. Paikallinen testikanta palautettiin kopioon, jossa saldot, peruutukset ja voittanut kauppa täsmäsivät. Tuotantovarmistusta ei palautettu.

## Ennen jakelua

Google Play Consolessa Alpha 39 (1.0.38) oli suljetussa testissä. Tuotantopääsy oli myönnetty, mutta tehtävistä oli valmiina 0/5. Maavalinta ja tuotantojulkaisun luonti ovat edessä. App Store Connectin vanha näkymä näytti ulkoiselle ryhmälle Waiting for Review. Päivitys vaati uuden kirjautumisen, joten Applen nykytila ja kauppasivun tiedot jäivät avoimiksi.

Tarkista lopullisella laiteversiolla ostot, palautukset, linkit, ilmoitukset, Facebookin sisäinen selain ja sähköpostin saapuminen. Katselutilastot ja otsikot edellyttävät seuraavaa mobiilipakettia.

## Tukkumyynnin ja huutokaupan uusintayritykset

**Ennen korjausta havaittu julkaisueste tukkumyynnissä.** Avaa saman myyjän kahteen ikkunaan saman erän kaksi varausta. Hyväksy ensimmäisessä ikkunassa ostaja A ja päivittämättä toisessa ikkunassa ostaja B. Molemmat tarjoukset päätyivät hyväksytyiksi. Sama toistui, kun ensimmäisen tallennuksen vastaus katkaistiin ennen kilpailevien tarjousten sulkemista. Tuolloin B:n varaus jäi ensin avoimeksi. Kaksi varauspyyntöä on sallittu, kaksi toteutunutta kauppaa samasta koko erästä ei.

- Selainkoe käytti paikallista sovellusta ja simuloituja palveluvastauksia. Kolme tapausta neljässä Playwright-kokoonpanossa, yhteensä 12 ajoa. Mukana olivat myös kadonneet vastaukset ostajan varauksessa ja vastatarjouksessa. Kokeet mittasivat nykyistä käyttäytymistä, myös virheen toistumista.
- Erillisessä PostgreSQL 19 -kokeessa kaksi yhteyttä hyväksyi saman erän eri tarjousrivit. Viivästynyt ostajan varauspäivitys pystyi myös vaihtamaan hyväksytyn rivin takaisin varatuksi. Saman varauksen tai vastatarjouksen rinnakkaiset uusinnat päivittivät yhtä riviä kahdesti. Tuoreesta tilasta tehty uusinta hylättiin.
- Myyjän päivitys src/App.jsx-tiedostossa ja ostajan päivitys supabase/functions/buyer-offer-action/index.ts-tiedostossa rajaavat kirjoituksen tarjouksen tunnisteella. Kilpailevat tarjoukset suljetaan erikseen. Tuotannosta luettiin vain buyer_offers-taulun indeksien ja liipaisinten metatiedot. Ainoa yksilöllinen indeksi koski rivin tunnistetta.
- Huutokaupassa samalla pyyntötunnisteella tehty myöhempi uusinta palautti alkuperäisen huudon tunnisteen myös korkeamman huudon ja sulkemisen jälkeen. Rinnakkainen uusinta sai virheilmoituksen jo johtavasta huudosta. Uusinta ei lisännyt huutoa eikä pidentänyt aikaa uudelleen. Kaksi sulkemista tuotti yhden kaupan korkeimman huudon tekijälle.
- Paikalliskanta käytti suppeaa testiskeemaa, projektin huutokauppafunktioita sekä tarjousten päivitys-, määräaika- ja osapuolitarkistuksia. Koe ei kattanut kaikkia tuotannon käyttöoikeuksia tai oikeita viestejä. Oikeita puhelimia ei käytetty.

## Tukkumyynnin korjaus ja uusintatesti

Korjattu ja testattu paikallisesti. Hyväksyntä sulkee saman myyjän saman erän kilpailevat tarjoukset samassa tietokantatapahtumassa. Eri erätunnuksia käsitellään erillisinä. Jos erätunnus puuttuu, vertailuun käytetään saman myyjän tunnuksettomien erien lajikuvausta, kiloja, aluetta ja pyyntipaikkaa. Tällöin kaksi muuten identtistä tunnuksetonta erää voidaan tulkita samaksi eräksi.

- PostgreSQL 19 -kokeessa kaksi yhteyttä lukitsi eri tarjousrivit ennen hyväksyntäyrityksiä. Vain yksi hyväksyntä onnistui. Toisen tarjous sulkeutui. Viivästyneet ostajapäivitykset estyivät. Hyväksynnän uusinta ei päivittänyt riviä toistamiseen. Toimituksen tilan päivitys onnistui. Huutokaupan uusintakoe läpäistiin.
- 381 yksikkö- ja tietokantatestiä sekä 68 selaintestiä läpäistiin. Mukana olivat kilpailevan tarjouksen sulkemisvirheestä palautuminen ja kaksi myyjän ikkunaa sekä yhteyskatkolla että ilman. Yhdeksän paikallista palvelinpyyntökoetta tarkisti katselun, varauksen ja vastatarjouksen ennen hyväksyntää sekä hyväksynnän jälkeen ja sen osuessa lukemisen ja kirjoittamisen väliin. Supabase-asiakas oli simuloitu.
- Kadonneen hyväksyntävastauksen jälkeen kauppa säilyy, mutta käyttöliittymästä käynnistettävä vahvistusviesti voi jäädä lähettämättä. Viestien toimitusta ei testattu.
- Android ja iOS synkronoitiin paikallisesti. Testaushetkellä tuotantoon ei tehty muutoksia. Asenna ensin tietokantamuutos 2026121902_atomic_wholesale_acceptance.sql, sitten buyer-offer-action ja vasta sen jälkeen uudet sovellusversiot. Jos jo hyväksytyissä kaupoissa on päällekkäisyyksiä, yksilöllisen indeksin luonti pysähtyy. Tarkista tällaiset kaupat erikseen säilyttäen historian tiedot.
