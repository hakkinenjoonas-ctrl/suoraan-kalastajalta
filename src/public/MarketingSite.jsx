import React, { useState } from "react";
import "./marketing-site.css";

const fisherTools = [
  ["Kirjaa saalis kerran", "Saalistiedot, pyydys, alue ja purkamispaikka pysyvät samassa ketjussa saaliskirjanpidosta myyntiin."],
  ["Myy omalla tavalla", "Tarjoa erä yritysostajille kiinteällä hinnalla tai huutokauppana. Myy myös suoraan kuluttajille noutoon."],
  ["Tee jäljitettävyys näkyväksi", "Erätunnus, QR-koodi ja kalaetiketti kokoavat tuotteen alkuperätiedot selkeäksi kokonaisuudeksi."],
  ["Hoida kaupan jälkityöt", "Toimitus, laskutus ja saalisraportit rakentuvat samasta tiedosta ilman erillistä käsin kirjaamista."],
];

const buyerBenefits = [
  "Näe tarjolla olevat kalaerät, niiden alkuperä ja toimitustapa.",
  "Tee tarjous, vastatarjous tai varaus silloin kun erä on sinulle sopiva.",
  "Saat kaupasta, toimituksesta ja laskusta selkeät ilmoitukset.",
];

const freePlan = [
  "Saaliin ja pyydystietojen kirjaaminen",
  "Omat saalistiedot ja saaliskirjanpito",
  "Kuluttajamyynti ja kuluttajan asiakaskortti",
  "Kuluttajamyynnin komissio 8 % + ALV",
];

const premiumPlan = [
  "Kaikki maksuttoman version toiminnot",
  "Yritysmyynti ja huutokauppa · komissio 3 % + ALV",
  "Kuluttajamyynnin komissio 5 % + ALV",
  "Jäljitettävyystunnus, QR-koodit ja kalaetiketit",
  "Laskutus sekä virallinen sisävesikalastuksen saalisilmoitus",
];

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function MarketingSite() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="marketing-site">
      <header className="marketing-nav">
        <a className="brand brand-main" href="/esittely" aria-label="Suoraan Kalastajalta – esittely">
          <span className="brand-main-icon"><img src="/logo.png" alt="" /></span>
          <span>Suoraan<br />Kalastajalta</span>
        </a>
        <button className="menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen}>
          <span /> <span /> <span />
          <span className="sr-only">Avaa valikko</span>
        </button>
        <nav className={menuOpen ? "marketing-links marketing-links-open" : "marketing-links"} aria-label="Päävalikko">
          <button type="button" onClick={() => { scrollToSection("kalastajalle"); closeMenu(); }}>Kalastajalle</button>
          <button type="button" onClick={() => { scrollToSection("ostajalle"); closeMenu(); }}>Ostajalle</button>
          <button type="button" onClick={() => { scrollToSection("hinnat"); closeMenu(); }}>Versiot</button>
          <a href="/kuluttaja" onClick={closeMenu}>Kuluttajamyynti</a>
          <a href="/sovellus" onClick={closeMenu}>Kirjaudu selainversioon</a>
          <button type="button" onClick={() => { scrollToSection("palvelutiedot"); closeMenu(); }}>Tietosuoja ja ehdot</button>
        </nav>
        <button type="button" className="nav-action" onClick={() => scrollToSection("lataa-sovellus")}>
          Sovellus tulossa
        </button>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">DIGITAALINEN TYÖKALU KAUPALLISELLE KALASTAJALLE</p>
          <h1 id="hero-title">Koko kalakauppa hoituu <em>puhelimella.</em></h1>
          <p className="hero-lead">Suoraan Kalastajalta -sovellus kulkee mukana veneessä, rannassa ja toimituksissa. Kirjaa saalis, tulosta etiketti, myy erä ja hoida laskutus – kaikki samalta puhelimelta.</p>
          <div className="hero-actions">
            <button type="button" className="button button-primary" onClick={() => scrollToSection("kalastajalle")}>Tutustu kalastajan työkaluihin <span>↓</span></button>
            <a className="button button-ghost" href="/kuluttaja">Katso kuluttajamyyntiä <span>↗</span></a>
            <a className="button button-ghost" href="/sovellus">Kirjaudu sovelluksen selainversioon <span>↗</span></a>
          </div>
          <div id="lataa-sovellus" className="store-launch">
            <div>
              <p className="store-launch-eyebrow">TULOSSA SOVELLUSKAUPPOIHIN</p>
              <p><strong>Sovellus on testausvaiheessa.</strong> Latauslinkit lisätään, kun sovellus on saatavilla sovelluskaupoissa.</p>
            </div>
            <div className="store-badges" aria-label="Sovelluskaupat">
              <div className="store-badge" aria-label="Google Play – tulossa">
                <span className="store-badge-overline">SAATAVILLA PIAN</span>
                <strong>Google Play</strong>
                <span className="store-badge-status">Tulossa</span>
              </div>
              <div className="store-badge" aria-label="App Store – tulossa">
                <span className="store-badge-overline">SAATAVILLA PIAN</span>
                <strong>App Store</strong>
                <span className="store-badge-status">Tulossa</span>
              </div>
            </div>
          </div>
          <div className="hero-proof" aria-label="Sovelluksen keskeiset osa-alueet">
            <span>Saaliskirjanpito</span><i />
            <span>Myynti</span><i />
            <span>Jäljitettävyys</span><i />
            <span>Laskutus</span>
          </div>
        </div>
        <div className="hero-visual" aria-label="Sovelluksen huutokauppanäkymä">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <img src="/hero-phone-auction-v2.png" alt="Suoraan Kalastajalta -sovelluksen huutokauppanäkymä" />
        </div>
      </section>

      <section className="intro-band" aria-label="Sovelluksen idea">
        <p>Yksi sovellus, yksi puhelin, koko työnkulku. Kirjaa saalis kerran – sama tieto kulkee <strong>saalisraporttiin, etikettiin, myyntiin, toimitukseen ja laskuun.</strong></p>
      </section>

      <section className="phone-flow" aria-labelledby="phone-flow-title">
        <div className="phone-flow-heading">
          <p className="eyebrow">PUHELIN MUKANA KOKO PÄIVÄN</p>
          <h2 id="phone-flow-title">Kalastajan arki kulkee mukana.</h2>
          <p>Kaikki oleellinen on Suoraan Kalastajalta -sovelluksessa juuri silloin, kun sitä tarvitset.</p>
        </div>
        <div className="phone-flow-steps">
          <article>
            <span>RANNASSA</span>
            <h3>Kirjaa saalis heti.</h3>
      <p>Tallenna lajit, määrät, pyydys- ja aluetiedot ennen kuin ne unohtuvat.</p>
          </article>
          <article>
            <span>MYYNNISSÄ</span>
            <h3>Avaa erä ostajille.</h3>
            <p>Valitse yritysmyynti, huutokauppa tai kuluttajanouto ja jaa tiedot yhdestä paikasta.</p>
          </article>
          <article>
            <span>TOIMITUKSESSA</span>
            <h3>Hoida kauppa loppuun.</h3>
            <p>Tulosta etiketti, seuraa tilausta ja muodosta lasku ilman uutta käsin kirjaamista.</p>
          </article>
        </div>
      </section>

      <section className="label-print-section" aria-labelledby="label-print-title">
        <div className="label-print-copy">
          <p className="eyebrow">ETIKETTI SUORAAN PUHELIMESTA</p>
          <h2 id="label-print-title">Kalaetiketti <em>puhelimesta.</em></h2>
          <p>Valitse kalaerä sovelluksesta ja tulosta QR-koodillinen etiketti puhelimesta yhteensopivalla Bluetooth-lämpötulostimella. Vedenkestävyys riippuu käyttämästäsi etikettimateriaalista.</p>
        </div>
        <div className="label-print-points" aria-label="Etikettitulostuksen hyödyt">
          <div><span>01</span><strong>Nopea</strong><p>Etiketti tulostuu suoraan puhelimesta ilman tietokonetta.</p></div>
          <div><span>02</span><strong>Työhön sopiva</strong><p>Valitse kylmään ja kosteaan käyttöön sopiva etikettimateriaali.</p></div>
          <div><span>03</span><strong>Jäljitettävä</strong><p>QR-koodi kokoaa kalaerän tiedot selkeäksi kokonaisuudeksi.</p></div>
        </div>
      </section>

      <section className="real-batch-section" aria-labelledby="real-batch-title">
        <div className="real-batch-copy">
          <p className="eyebrow">OIKEA KALAERÄ · OIKEA KUVA</p>
          <h2 id="real-batch-title">Tuore kala näkyy ostajalle heti.</h2>
          <p>Kalastaja lisää myynti-ilmoitukseen kuvan suoraan puhelimesta. Ostaja näkee lajin, saatavuuden, noutopaikan ja myyntitavan samassa selkeässä näkymässä.</p>
          <a className="text-link" href="/kuluttaja">Katso myynnissä olevat erät <span>→</span></a>
        </div>
        <figure className="real-batch-image">
          <div className="buyer-phone">
            <div className="real-batch-screen">
              <img src="/marketing/kuluttajamyynti-oikea-kalaera.jpeg" alt="Suoraan Kalastajalta -kuluttajamyynnin näkymä, jossa myynnissä on oikea ahvenerä" loading="lazy" width="692" height="1500" />
            </div>
          </div>
          <figcaption>Kuva, saatavuus ja noutotiedot pysyvät mukana, kun kalaerä julkaistaan kuluttajille.</figcaption>
        </figure>
      </section>

      <section id="kalastajalle" className="section tools-section" aria-labelledby="tools-title">
        <div className="section-heading">
          <p className="eyebrow">KALASTAJALLE</p>
          <h2 id="tools-title">Enemmän aikaa kalastukseen.<br /><em>Vähemmän aikaa papereihin.</em></h2>
          <p>Arjen tärkeimmät työvaiheet pysyvät samassa paikassa – myös silloin, kun kalaerä vaihtaa omistajaa.</p>
        </div>
        <div className="tool-list">
          {fisherTools.map(([title, body]) => (
            <article className="tool-row" key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
              <span className="tool-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section id="myynti" className="showcase-section">
        <div className="showcase-copy">
          <p className="eyebrow">KAUPPA, JOKA PYSYY HALLUSSA</p>
          <h2>Myy yrityksille tai suoraan kuluttajille.</h2>
          <p>Valitse erälle sopivin tapa: kiinteä hinta, tarjous tai huutokauppa. Kuluttajamyynnissä voit avata noutoerän ja jakaa linkin suoraan asiakkaille.</p>
          <a className="text-link" href="/kuluttaja">Avaa kuluttajamarkkinapaikka <span>→</span></a>
        </div>
        <figure className="showcase-image">
          <div className="showcase-photos">
            <img className="showcase-fishing" src="/marketing/rysakalastus.jpg" alt="Rysän kokemista järvellä kalastusveneestä" loading="lazy" width="1500" height="2000" />
            <div className="showcase-phone">
              <div className="showcase-phone-screen">
                <img src="/marketing/kalaeran-myynti.jpg" alt="Sovelluksen myyntinäkymä: ahvenerän kuva ja ostajaryhmien valinta kaupoille, ravintoloille ja tukuille" loading="lazy" width="945" height="2048" />
              </div>
            </div>
          </div>
        </figure>
      </section>

      <section id="ostajalle" className="buyer-section" aria-labelledby="buyer-title">
        <figure className="buyer-art">
          <div className="buyer-phone">
            <div className="buyer-phone-screen">
              <img src="/marketing/yritysostaja-muikku-19-11.svg" alt="Yritysostajan näkymä: muikkuerän kuva, määrä, hinta ja jäljitettävyyden QR-koodi" loading="lazy" width="945" height="2048" />
            </div>
          </div>
          <figcaption>Ostajan näkymä · kalaerän tiedot</figcaption>
        </figure>
        <div className="buyer-copy">
          <div className="buyer-free-badge">Ostajille aina ilmainen</div>
          <h2 id="buyer-title">Tiedä, mistä kala tulee.</h2>
          <p>Ostaja näkee kalaerän perustiedot, pyyntialueen, toimitusvaihtoehdot ja hinnan ennen kaupantekoa. Kauppa syntyy nopeasti, mutta tieto säilyy koko matkan mukana.</p>
          <div className="buyer-invoicing">
            <h3>Pieneltäkin toimittajalta lasku suoraan ostajan taloushallintoon.</h3>
            <p>Lisää omiin tietoihisi taloushallintojärjestelmäsi laskujen vastaanotto- eli skannaussähköposti. Kalastaja voi lähettää laskun sovelluksesta PDF:nä suoraan tähän osoitteeseen, josta se siirtyy taloushallintosi käsittelyyn.</p>
          </div>
          <ul>
            {buyerBenefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
          </ul>
          <a className="button button-ghost" href="/sovellus?role=buyer">Kirjaudu tai rekisteröidy yritysostajaksi <span>↗</span></a>
        </div>
      </section>

      <section id="hinnat" className="section pricing-section" aria-labelledby="pricing-title">
        <div className="section-heading pricing-heading">
          <p className="eyebrow">SOVELLUS ON ILMAINEN LADATA JA KÄYTTÄÄ</p>
          <h2 id="pricing-title">Aloita <em>ilmaiseksi.</em> Saat paljon valmiiksi.</h2>
          <p>Kalastajan ilmaisversiossa kirjaat saaliit ja voit myydä kuluttajille ilman kuukausimaksua. Kalastajan Premium tuo käyttöön lisää työkaluja.</p>
        </div>
        <div className="buyer-pricing-note">
          <strong>Ostajille aina ilmainen.</strong>
          <p>Ei kuukausimaksua eikä maksullista tilausta. Ostokset ja mahdolliset toimituskulut maksetaan erikseen.</p>
        </div>
        <div className="plan-grid">
          <article className="plan-card plan-free">
            <div className="free-topline"><p className="plan-kicker">ILMAINEN</p><span>EI KUUKAUSIMAKSUA</span></div>
            <h3>Paljon työkaluja<br />ilman kuukausimaksua.</h3>
            <p className="plan-description">Maksuttomassa versiossa käytössäsi ovat saaliskirjanpito ja kuluttajamyynti ilman kuukausimaksua.</p>
            <ul>{freePlan.map((item) => <li key={item}>{item}</li>)}</ul>
            <button type="button" className="button button-ghost" onClick={() => scrollToSection("lataa-sovellus")}>Katso latausvaihtoehdot <span>↓</span></button>
          </article>
          <article className="plan-card plan-premium">
            <div className="premium-topline"><p className="plan-kicker">PREMIUM</p></div>
            <h3>Kun tarvitset enemmän,<br /><em>ota Premium käyttöön.</em></h3>
            <p className="price">Kalastajan Premium <strong>12,99 € / kk</strong></p>
            <ul>{premiumPlan.map((item) => <li key={item}>{item}</li>)}</ul>
            <p className="premium-flow"><strong>Näin se toimii:</strong> Premium on tarkoitus ottaa käyttöön sovelluksessa, kun tilaus on saatavilla sovelluskaupassa.</p>
            <button type="button" className="button button-light" onClick={() => scrollToSection("lataa-sovellus")}>Katso sovelluksen saatavuus <span>↓</span></button>
          </article>
        </div>
        <p className="pricing-note">Komissiot laskutetaan toteutuneista kaupoista. Arvonlisävero lisätään palvelukomissioon.</p>
      </section>

      <section className="contact-strip" aria-labelledby="contact-title">
        <div>
          <p className="eyebrow">Haluatko mukaan?</p>
          <h2 id="contact-title">Tehdään kalakaupasta sujuvampaa.</h2>
        </div>
        <div className="contact-actions">
          <a className="button button-primary" href="mailto:info@suoraankalastajalta.fi">info@suoraankalastajalta.fi <span>↗</span></a>
          <a className="contact-phone" href="tel:+358407354021">040 735 4021</a>
        </div>
      </section>

      <section id="palvelutiedot" className="service-info" aria-labelledby="service-info-title">
        <div>
          <p className="eyebrow">TIETOA PALVELUSTA</p>
          <h2 id="service-info-title">Tietosuoja, käyttöehdot ja tilin poisto</h2>
          <p>Nämä sivut ovat aina saatavilla myös sovelluksen ulkopuolella.</p>
        </div>
        <div className="service-info-links">
          <a href="/tietosuojaseloste-ja-käyttöehdot">
            <strong>Tietosuojaseloste ja käyttöehdot</strong>
            <span>Lue, miten palvelua käytetään ja miten tietoja käsitellään. →</span>
          </a>
          <a href="/tilin-poisto">
            <strong>Tilin poisto</strong>
            <span>Pyydä Suoraan Kalastajalta -tilisi poistamista. →</span>
          </a>
        </div>
      </section>

      <footer className="marketing-footer">
        <a className="brand brand-footer" href="/esittely"><img src="/logo.png" alt="" /><span>Suoraan Kalastajalta</span></a>
        <p>Tuoretta lähikalaa ilman välikäsiä.</p>
        <div className="marketing-footer-right">
          <a href="/tietosuojaseloste-ja-käyttöehdot">Tietosuojaseloste ja käyttöehdot</a>
          <a href="/tilin-poisto">Tilin poisto</a>
          <span>© {new Date().getFullYear()} Blue Saimaa Oy</span>
        </div>
      </footer>
    </main>
  );
}
