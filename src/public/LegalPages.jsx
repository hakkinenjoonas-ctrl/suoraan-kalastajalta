import { LEGAL_TERMS_VERSION } from "../lib/legalTerms.js";
import "./legal-pages.css";

const SUPPORT_EMAIL = "info@suoraankalastajalta.fi";

function Header() {
  return <header className="legal-header"><a className="legal-brand" href="/esittely"><img src="/logo.png" alt="" /><span>Suoraan Kalastajalta</span></a><a href="/esittely">Esittelysivu</a></header>;
}

function Footer() {
  return <footer className="legal-footer"><a href="/tietosuojaseloste-ja-käyttöehdot">Tietosuojaseloste ja käyttöehdot</a><a href="/tilin-poisto">Tilin poisto</a><span>© {new Date().getFullYear()} Blue Saimaa Oy</span></footer>;
}

function VersionDate() {
  return <time dateTime={LEGAL_TERMS_VERSION}>{LEGAL_TERMS_VERSION.split("-").reverse().join(".")}</time>;
}

function PrivacyAndTerms() {
  return <main className="legal-page"><Header /><article className="legal-card">
    <p className="legal-eyebrow">Päivitetty <VersionDate /></p><h1>Tietosuojaseloste ja käyttöehdot</h1><p className="legal-lead">Nämä ehdot koskevat Suoraan Kalastajalta -sovellusta, kuluttajamarkkinapaikkaa ja niihin liittyviä palveluja.</p>
    <section><h2>1. Rekisterinpitäjä ja yhteystiedot</h2><p><strong>Blue Saimaa Oy</strong><br />Y-tunnus 2378199-7<br />Kapteeninkatu 28, 53600 Lappeenranta<br />Sähköposti: <a href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a></p></section>
    <nav aria-label="Siirry kohtaan">
      <a href="#viestit">Viestit ja markkinointi</a> · <a href="#oikeudet">Omat oikeudet</a> · <a href="#ehdot">Käyttöehdot</a> · <a href="#peruminen">Varauksen peruminen</a>
    </nav>
    <section>
      <h2>2. Mitä tietoja keräämme ja mistä?</h2>
      <p>Saamme tietoja sinulta, edustamaltasi yritykseltä, kaupan toiselta osapuolelta ja palvelun käytöstä. Esimerkiksi kalastaja voi lisätä yritysostajan yhteystiedot tarjousta tai laskua varten. Voimme saada tietoja myös viranomaisilta ja julkisista lähteistä.</p>
      <ul>
        <li><strong>Käyttäjätili.</strong> Käsittelemme nimeä, kirjautumis- ja yhteystietoja, käyttäjäroolia, yritys- ja laskutustietoja sekä ehtojen hyväksymisajankohtaa ja versiota. Premiumin tarkistamista varten käsittelemme myös sovelluskaupan ostotunnistetta ja tilauksen voimassaolotietoja.</li>
        <li><strong>Kalastus ja kauppa.</strong> Tietoihin kuuluvat saalis, pyyntiaika ja -paikka, pyydys, purkamispaikka, jäljitettävyystiedot, tuotepohjat, kuvat, tarjoukset, huudot, tilaukset, toimitukset, raportit, laskut ja maksujen tila.</li>
        <li><strong>Kuluttajavaraus.</strong> Tarvitsemme nimen, sähköpostiosoitteen ja puhelinnumeron myös ilman tiliä varaavalta. Ilman niitä varausta ei voi tehdä. Viesti myyjälle on vapaaehtoinen. Tallennamme tuotteet, määrät, hinnat, noutotiedot, varauksen tilan, ehtojen version ja hyväksymisajan sekä peruutuslinkin tarkistamiseen tarvittavan tunnisteen.</li>
        <li><strong>Tekniset tiedot.</strong> Palvelun käytöstä voi syntyä IP-osoite-, laite-, kirjautumis- ja virhelokeja. Puhelimen ilmoituksia varten käsittelemme laitteen ilmoitustunnistetta ja käyttöjärjestelmätietoa.</li>
      </ul>
      <h3>Mitä muut voivat nähdä?</h3>
      <p>Kuluttajailmoitus on julkinen. Siinä voidaan näyttää myyjän nimi, Y-tunnus, osoite, puhelinnumero, sähköpostiosoite ja vapaaehtoinen yritysesittely. <strong>Jos erillistä yhteyssähköpostia ei ole, myyjän tilin sähköpostiosoite voi näkyä julkisesti.</strong> Tarkista tiedot ennen julkaisua.</p>
      <p>Tuotteen tiedot, kuva ja sen verkko-osoite, hinta, saatavuus, maksutavat ja noutopaikka voivat olla julkisia. Päättyneitäkin ilmoituksia voidaan näyttää. Ilmoituksesta tai erän QR-koodilla avattavalta sivulta voi selvitä myös kalastajan nimi, erätunnus, pyyntipäivä, vesialue, pyyntipaikka ja pyydys. Älä lisää kuviin tai teksteihin tarpeettomia henkilötietoja. Varaajan yhteystietoja ei näytetä julkisessa ilmoituksessa.</p>
    </section>
    <section>
      <h2>3. Miksi käsittelemme tietoja?</h2>
      <p>Tilin ylläpito, varausten ja tarjousten välitys, kaupan ja toimitusten järjestäminen, raportit, laskutus ja Premiumin käyttöoikeuden tarkistus perustuvat kanssasi tehtyyn sopimukseen tai pyytämiisi toimiin ennen sopimusta. Kirjanpitoon ja muihin lakisääteisiin velvoitteisiimme tarvittavaa tietoa käsittelemme lain perusteella.</p>
      <p>Oikeutettuja etujamme ovat asiointi yritysasiakkaiden yhteyshenkilöiden kanssa, palvelun suojaaminen, väärinkäytösten ehkäisy, virheiden selvittäminen ja palvelun toimivuuden parantaminen. Käytämme tätä perustetta vain, kun oikeutesi ja etusi eivät syrjäytä näitä etuja.</p>
      <h3 id="viestit">Palveluviestit ja vapaaehtoinen markkinointi</h3>
      <p><strong>Palveluviestit.</strong> Käytämme yhteystietojasi esimerkiksi kirjautumiseen, varausvahvistuksiin, noudosta sopimiseen, kauppa- ja laskutusviesteihin sekä välttämättömiin tietoihin tietoturvasta, häiriöistä ja ehtojen muutoksista. Nämä viestit perustuvat palvelun toteuttamiseen, tietoturvaan tai lakisääteiseen velvoitteeseen.</p>
      <p><strong>Kalaeräilmoitukset.</strong> Voit kuluttajatilillä tilata vapaaehtoisesti tietoa uusista eristä valitsemasi kalalajin ja paikkakunnan perusteella. Lähetämme ilmoituksia suostumuksellasi sähköpostitse ja puhelimeen, jos olet sallinut push-ilmoitukset. Tallennamme valinnat, suostumustekstin version, ajankohdan, mahdollisen peruutusajan ja tiedot lähetysyrityksistä.</p>
      <p>Voit perua suostumuksesi maksutta valitsemalla <strong>Kalaeräilmoitukset → Lopeta kaikki kalaeräilmoitukset</strong> tai kirjoittamalla osoitteeseen <a href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>. Puhelimen ilmoitusluvan poistaminen ei lopeta sähköposteja. Peruminen ei vaikuta varaamiseen eikä aiemman käsittelyn lainmukaisuuteen.</p>
      <p><strong>Blue Saimaa Oy:n oma markkinointi.</strong> Tilin luominen, varaus, käyttöehtojen hyväksyminen tai kalaeräilmoitusten tilaaminen ei anna lupaa lähettää palvelun mainoksia, uutiskirjeitä tai Premium-tarjouksia. Voit antaa erillisen vapaaehtoisen luvan rekisteröityessäsi tai Omissa tiedoissa. Käytämme silloin tilisi sähköpostiosoitetta Suoraan Kalastajalta -palvelun uutisiin, käyttövinkkeihin, tarjouksiin ja uusista ominaisuuksista kertomiseen.</p>
      <p>Lupa on tilikohtainen. Tallennamme käyttäjätunnisteen, valinnan, ajankohdan, suostumustekstin version ja tiedon siitä, missä valinta tehtiin. Voit perua luvan maksutta poistamalla valinnan Omissa tiedoissa tai ottamalla meihin yhteyttä. Sähköpostiosoitteen vaihtuessa lupa ei siirry uuteen osoitteeseen. Peruminen ei vaikuta aiemman käsittelyn lainmukaisuuteen, palveluviesteihin eikä kalaeräilmoituksiin.</p>
      <h3>Tiedot omalla laitteellasi</h3>
      <p>Sovellus ja selain tallentavat esimerkiksi kirjautumisistunnon, kielivalinnan ja ilman verkkoyhteyttä kirjatut saaliit laitteelle. Varmista synkronointi ennen sovelluksen poistamista, selaintietojen tyhjentämistä tai laitteen vaihtoa.</p>
    </section>
    <section>
      <h2>4. Kenelle tietoja annetaan ja kuinka kauan niitä säilytetään?</h2>
      <p>Välitämme varauksen, yhteystietosi ja mahdollisen viestisi tuotteet myyvälle kalastajalle. Myyjä vastaa omana rekisterinpitäjänään asiakkaidensa tietojen käsittelystä myyntiä, noutoa, kirjanpitoa ja reklamaatioita varten. Varaus ei anna myyjälle yleistä markkinointilupaa.</p>
      <p>Yrityskaupan osapuolet saavat kauppaan tarvittavat tiedot. Tarjoukset, laskut ja raportit voidaan lähettää käyttäjän valitsemille vastaanottajille, kuten ostajalle, taloushallinnon skannausosoitteeseen tai viranomaiselle. Luovutamme tietoja viranomaisille myös lain niin vaatiessa.</p>
      <p>Palvelun tuottamiseen osallistuvat Supabase (kirjautuminen, tietokanta ja tiedostot), Vercel (verkkopalvelu), Resend (sähköposti) sekä Apple ja Google (puhelimen ilmoitukset ja sovelluskauppojen tilaukset). Sovelluskaupat käsittelevät ostotietoja myös omien tietosuojakäytäntöjensä mukaisesti. Emme myy yhteystietoja suoramarkkinointiin.</p>
      <p>Säilytämme tilitietoja asiakkuuden ajan. Säilytämme varausten tietoja noutoa, asiakaspalvelua ja mahdollisten vaatimusten selvittämistä varten. Laskutus- ja kirjanpitoaineistoa säilytetään lakisääteisen ajan. Saalis- ja jäljitettävyystietojen säilytys määräytyy raportoinnin, käyttäjän kirjanpidon ja lakisääteisten velvoitteiden mukaan.</p>
      <p>Käytämme ilmoitusvalintoja lähetyksiin tilauksen voimassaolon ajan. Sen jälkeen voimme säilyttää tiedon suostumuksesta ja peruutuksesta niin kauan kuin se on tarpeen suostumuksen osoittamiseksi tai kiellon noudattamiseksi. Lokien säilytystä ohjaavat tietoturvan ja virheiden selvittämisen tarpeet. Poistettuja tietoja voi olla varmuuskopioissa niiden kierron päättymiseen asti.</p>
    </section>
    <section>
      <h2>5. Siirrot EU:n ja ETA:n ulkopuolelle</h2>
      <p>Palveluntarjoajat voivat käsitellä tietoja myös Euroopan talousalueen ulkopuolella. Tällöin siirrolle tarvitaan esimerkiksi Euroopan komission päätös tietosuojan riittävyydestä tai asianmukaiset suojatoimet, kuten komission vakiosopimuslausekkeet ja tarvittaessa lisäsuojatoimet. Voit pyytää meiltä tiedot siirtomaista ja sovellettavista perusteista sekä jäljennöksen suojatoimista.</p>
    </section>
    <section><h2 id="oikeudet">6. Tietoturva ja rekisteröidyn oikeudet</h2><p>Tietoja suojataan käyttöoikeuksilla, salatuilla yhteyksillä ja palvelun teknisillä suojatoimilla. Voit soveltuvin osin pyytää pääsyä tietoihisi, niiden oikaisua tai poistamista, käsittelyn rajoittamista tai tietojen siirtämistä järjestelmästä toiseen. Voit vastustaa oikeutettuun etuun perustuvaa käsittelyä ja suoramarkkinointia sekä peruuttaa antamasi suostumuksen. Oikeuksien käyttö voi olla lainsäädännön perusteella rajoitettua.</p><p>Ota yhteyttä yllä olevaan sähköpostiosoitteeseen. Vastaamme pyyntöön lähtökohtaisesti kuukauden kuluessa. Tarvittaessa voimme lain sallimissa tilanteissa pidentää määräaikaa ja ilmoitamme siitä sekä perusteesta. Voimme pyytää lisätietoja henkilöllisyytesi varmistamiseksi. Voit myös tehdä valituksen <a href="https://tietosuoja.fi/">Tietosuojavaltuutetun toimistolle</a>.</p><p><strong>Voit aina vastustaa suoramarkkinointia maksutta.</strong> Voit poistaa tilisi sovelluksessa tai <a href="/tilin-poisto">pyytää tilin poistoa sähköpostitse</a>. Ilman tiliä voit käyttää oikeuksiasi ottamalla meihin yhteyttä.</p></section>
    <hr /><p className="legal-eyebrow">Käyttöehdot päivitetty <VersionDate /></p><h2 id="ehdot">Käyttöehdot</h2>
    <section><h3>1. Palvelun käyttö</h3><p>Blue Saimaa Oy ylläpitää Suoraan Kalastajalta -palvelua. Palvelu auttaa ammattikalastajaa kirjaamaan saaliita, tuottamaan jäljitettävyys- ja raportointiaineistoa sekä myymään tuotteita yrityksille ja kuluttajille. Käyttäjä vastaa antamiensa tietojen oikeellisuudesta, omista tunnuksistaan ja siitä, että hänen toimintansa täyttää soveltuvat kalastus-, elintarvike-, kuluttajansuoja- ja verosäännökset.</p></section>
    <section>
      <h3>2. Ostaminen kuluttajamarkkinapaikalla</h3>
      <p>Blue Saimaa Oy ylläpitää markkinapaikkaa ja välittää varauksen. Tuotteen myyjä ja ostajan sopimuskumppani on ilmoituksessa nimetty elinkeinonharjoittaja. Myyjä vastaa tuotetiedoista, hinnasta, punnituksesta, elintarviketurvallisuudesta, jäljitettävyydestä, luovutuksesta ja tuotetta koskevista reklamaatioista. Blue Saimaa Oy vastaa omasta palvelustaan.</p>
      <p>Myynnissä olevat erät näytetään luontiajan mukaan uusimmasta vanhimpaan. Haku ja suodattimet rajaavat tuloksia. Saman myyjän tuotteita voidaan näyttää yhdessä. Premium ei paranna sijoitusta.</p>
      <p><strong>Varaaminen sitoo maksamaan.</strong> Voit varata ilman käyttäjätiliä. Tarkista tuotteet, määrät, hinnat, maksutavat ja noutotiedot ennen kuin painat ”Varaa ja sitoudu maksamaan”. Kun varaus on tallentunut, varatut määrät vähennetään saatavuudesta. Maksat tuotteet suoraan myyjälle ilmoitetulla maksutavalla. Kuluttajahinnat sisältävät soveltuvan arvonlisäveron. Jos hinta on arvio, lopullinen hinta määräytyy ilmoitetun kilohinnan ja punnitun painon perusteella.</p>
      <p>Voit varata saman myyjän useita tuotteita kerralla. Eri myyjien tuotteet varataan erikseen. Tarkista jokaisen tuotteen noutopaikka ja -aika, sillä ne voivat poiketa toisistaan myös samassa varauksessa.</p>
      <h3 id="peruminen">Varauksen peruminen ja kuluttajan oikeudet</h3>
      <p>Voit perua koko varauksen vahvistusviestin peruutuslinkistä tai tilille tallennetun varauksen kohdasta Omat varaukset. Vahvista peruminen. Tämä onnistuu ennen kuin yhdenkään varatun tuotteen tilausaika päättyy, kun kaikki tuotteet ovat vielä varattuina tai vahvistettuina. Jos haluat muuttaa vain osaa varauksesta tai peruminen ei onnistu, ota yhteys myyjään. Pidä peruutuslinkki omana tietonasi.</p>
      <p>Tuoreella kalalla ja muilla nopeasti pilaantuvilla tai vanhentuvilla tuotteilla ei ole lakisääteistä 14 päivän peruuttamisoikeutta. Muilla tavaroilla oikeus on etämyynnissä yleensä voimassa 14 päivää tavaran vastaanottamisesta. Jos oikeus on voimassa, ilmoita peruuttamisesta myyjälle selkeästi määräajassa esimerkiksi sähköpostilla. Kerro, mitä tilausta ja tuotetta ilmoitus koskee. Palauta tavara viimeistään 14 päivän kuluttua ilmoituksesta. Sovelluksen varauksen perumisehdot eivät rajoita lakisääteisiä oikeuksiasi.</p>
      <p>Ilmoita tuotteen virheestä tai toimitusongelmasta myyjälle. Oikeus reklamoida säilyy myös nopeasti pilaantuvilla tuotteilla. Palvelun toiminnasta voit reklamoida Blue Saimaa Oy:lle. Autamme myös löytämään myyjän yhteystiedot. Voit kysyä neuvoa <a href="https://www.kkv.fi/kuluttaja-asiat/kuluttajaneuvonta/">kuluttajaneuvonnasta</a> ja saattaa riidan <a href="https://www.kuluttajariita.fi/">kuluttajariitalautakuntaan</a>.</p>
    </section>
    <section>
      <h3>3. Myyjän velvollisuudet ja yrityskauppa</h3>
      <p>Kalastajan on varmistettava oikeutensa myydä tuotteita ja tarkistettava myyntiin soveltuvat rajoitukset, kuten merialueen suoramyynnin määrärajat. Myyjän tulee antaa ennen tilausta tuotekohtaiset tiedot peruuttamisoikeudesta, sen mahdollisesta puuttumisesta ja soveltuvista palautusehdoista.</p>
      <p>Yritysmyynnissä myyjä ja ostaja vastaavat tarjoustensa, vastatarjoustensa ja huutojensa sisällöstä sekä sovituista toimitus-, maksu- ja laskutusehdoista. Tarkista eräkohtaiset ehdot ja määräajat ennen hyväksymistä tai huutamista. Palvelu voi ratkaista huutokaupan sen ehtojen mukaisesti määräajan päättyessä. Blue Saimaa Oy välittää tiedot kaupan osapuolille.</p>
      <p>Käytä toisen henkilön yhteystietoja vain tarkoitukseen, johon sinulla on oikeus. Tarkista ennen tarjouksen, laskun tai raportin lähettämistä vastaanottaja, yhteystiedot ja liitteet. Kalastaja vastaa viranomaisilmoituksen sisällöstä ja sen toimittamisesta määräajassa.</p>
    </section>
    <section><h3>Elintarviketiedot ennen varausta</h3><p>Myyjän on huolehdittava, että kuluttaja saa sovellettavat pakolliset elintarviketiedot, kuten allergeenit, ennen ostopäätöstä. Pakatun elintarvikkeen tiedot annetaan Suomessa pääsääntöisesti suomeksi ja ruotsiksi. Pelkkä tietojen antaminen noudettaessa ei korvaa ennen ostopäätöstä annettavia tietoja.</p></section>
    <section><h3>Tuotekuvat ja tuotetiedot</h3><p>Myyjä vastaa siitä, että ilmoituksen kuvat ja tiedot kuvaavat myytävää tuotetta oikein ja että hänellä on oikeus käyttää kuvia. Myyjän tulee tarkistaa esimerkiksi ainesosat, allergeenit ja ravintoarvot alkuperäisestä tuotetiedosta ennen ilmoituksen julkaisemista.</p></section>
    <section><h3>4. Maksuton versio ja Premium</h3><p>Ostajille palvelun käyttö on maksutonta. Kalastajan maksuttomassa versiossa voi ylläpitää käyttäjä- ja saalistietoja sekä käyttää kuluttajamyyntiä ja tulostaa kuluttajamyynnin asiakaskortin. Maksuton versio ei sisällä kalaetikettien tulostusta, virallisen sisävesikalastuksen saalisilmoituksen muodostamista tai lähettämistä, yritysmyyntiä, tarjouksia, huutokauppaa eikä yritysmyynnin laskutusta.</p><p>Premium maksaa 12,99 € kuukaudessa (sis. ALV). Premium sisältää maksuttomat toiminnot sekä yritysmyynnin, huutokaupan, laskutuksen, jäljitettävyystunnukset, QR-koodit, kalaetiketit ja sisävesikalastuksen saalisilmoituksen. Premium-käyttäjän kuluttajamyynnin palvelukomissio on 5 % + ALV ja yritysmyynnin sekä huutokaupan palvelukomissio 3 % + ALV. Maksuttoman version kuluttajamyynnin palvelukomissio on 8 % + ALV.</p></section>
    <section><h3>Premium-tilauksen hallinta</h3><p>Tarkista hinta, tilausjakso ja uusiutumisehdot App Storen tai Google Playn vahvistusnäkymästä ennen tilaamista. Automaattisesti uusiutuva tilaus jatkuu, kunnes se irtisanotaan kaupan ehtojen mukaisesti. Sovelluskaupasta hankittua tilausta hallitaan ja se perutaan kyseisen kaupan tilausasetuksissa. Sovelluksen tai käyttäjätilin poistaminen ei itsessään peru sovelluskaupan tilausta.</p></section>
    <section><h3>5. Komissiot ja laskutus</h3><p>Kuluttajavarausta, yrityskauppaa tai huutokauppaa koskeva komissio määräytyy palvelutason ja kaupan verottoman myyntiarvon perusteella. Kuluttajamyynnin komissioprosentti määräytyy varaushetkellä. Perutusta kuluttajatilauksesta ei peritä komissiota. Ilmoita mahdollisesta peruutuksesta tai hyvityksestä palveluntarjoajalle, jotta jo laskutettu komissio voidaan oikaista. Jos komissio on ehditty laskuttaa ennen peruutusta, se hyvitetään. Komissiot laskutetaan kalastajalta kuukausittain. Jos laskutettava määrä on alle 20 €, se siirtyy seuraavaan laskutukseen. Palvelun päättyessä tai vuoden vaihteessa kertynyt määrä voidaan laskuttaa. Maksuehto on 14 päivää.</p></section>
    <section><h3>6. Palvelun saatavuus ja muutokset</h3><p>Palvelua kehitetään jatkuvasti. Palveluntarjoaja voi tehdä välttämättömiä teknisiä muutoksia ja keskeyttää palvelun tilapäisesti ylläpidon tai tietoturvan vuoksi. Olennaisista ehtomuutoksista ilmoitetaan palvelussa tai käyttäjän ilmoittamaan sähköpostiosoitteeseen.</p></section>
    <section><h3>7. Sovellettava laki ja yhteydenotot</h3><p>Ehtoihin sovelletaan Suomen lakia. Ehdot eivät rajoita kuluttajan pakottavia lakisääteisiä oikeuksia. Kysymykset, reklamaatiot ja tietosuoja-asioita koskevat pyynnöt voi lähettää osoitteeseen <a href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p></section>
  </article><Footer /></main>;
}

function AccountDeletion() {
  const subject = encodeURIComponent("Tilin poisto – Suoraan Kalastajalta");
  const body = encodeURIComponent("Pyydän poistamaan Suoraan Kalastajalta -käyttäjätilini.\n\nTilin sähköpostiosoite:\nNimi / yritys:\n");
  const mailto = "mailto:" + SUPPORT_EMAIL + "?subject=" + subject + "&body=" + body;
  return <main className="legal-page"><Header /><article className="legal-card legal-card-narrow"><p className="legal-eyebrow">Suoraan Kalastajalta</p><h1>Tilin poisto</h1><p className="legal-lead">Voit poistaa tilisi sovelluksen tilitiedoista valitsemalla ”Poista käyttäjätili” tai ”Poista käyttäjätili pysyvästi” ja vahvistamalla poiston. Voit myös pyytää poistoa sähköpostitse.</p><section><h2>Näin pyydät poistoa sähköpostitse</h2><ol><li>Lähetä pyyntö tililläsi käytössä olevasta sähköpostiosoitteesta.</li><li>Kerro viestissä tilin sähköpostiosoite sekä nimesi tai yrityksesi nimi.</li><li>Lähetä pyyntö osoitteeseen <a href={mailto}>{SUPPORT_EMAIL}</a>.</li></ol><p><a className="legal-button" href={mailto}>Pyydä tilin poistoa sähköpostilla</a></p><p>Jos olet hankkinut Premium-tilauksen sovelluskaupasta, peru tilaus erikseen kyseisen kaupan tilausasetuksissa. Tilin poistaminen ei peru tilausta automaattisesti.</p></section><section><h2>Mitä poistetaan</h2><p>Poistamme tai anonymisoimme käyttäjätilin ja siihen liittyvät tarpeettomat henkilötiedot normaalisti viimeistään kuukauden kuluessa pyynnön vastaanottamisesta. Saat vahvistuksen, kun pyyntö on käsitelty.</p></section><section><h2>Mitä voidaan joutua säilyttämään</h2><p>Emme voi poistaa tietoja, joiden säilyttämistä edellyttää laki tai joiden säilyttäminen on tarpeen oikeudellisen vaatimuksen käsittelyä varten. Tällaisia voivat olla esimerkiksi laskutus- ja kirjanpitoaineisto sekä saalis-, pyynti-, jäljitettävyys- ja viranomaisraportointitiedot. Tietoja ei käytetä uuden palvelun tarjoamiseen poiston jälkeen.</p></section></article><Footer /></main>;
}

export default function LegalPages({ page }) {
  return page === "account-deletion" ? <AccountDeletion /> : <PrivacyAndTerms />;
}
