# Tekninen julkais tarkistus 17.12.2026

Tulos päivitetty 17.12.2026: alla kuvatut käyttöoikeuskorjaukset on otettu tuotantoon ja riippuvuudet päivitetty. npm audit: 0 tunnettua löydöstä. Uudet puhelinten kauppaversiot ja fyysisten laitteiden lopputestaus ovat vielä tekemättä. Alkuperäiset löydökset säilyvät alla tarkistushistoriana.

## Läpäistyt tarkistukset

- 334 testiä / 60 testitiedostoa. Mukana 12 uutta PostgreSQL/PGlite-testiä.
- Web-tuotantokoonti onnistui.
- Android bundleRelease ja lintRelease onnistuivat.
- iOS Release-arkistointi ja codesign --verify --deep --strict onnistuivat.
- Molempien natiivikoontien 29 web-tiedostoa verrattu dist-koontiin: identtiset. iOS PrivacyInfo.xcprivacy mukana.
- Tuotannon profiles-, consumer_orders-, consumer_listings-, consumer_listing_variants- ja consumer_product_templates-taulujen RLS käytössä. Tuotannon politiikat luettu: tilausten lukeminen osapuolille, tuotepohjien luku/tallennus omistajalle, ilmoituksen muokkaus myyjälle.
- Paikalliset oikeaa PostgreSQL-funktiota käyttävät testit: väärä käyttäjä ja väärä token hylätään korjauksen jälkeen; oikea token/omistaja hyväksytään; kahden tuotteen saldot palautuvat; minkä tahansa tuotteen päättynyt tilausaika estää peruutuksen; tuotepohjat eivät näy toiselle myyjälle eikä pohjaa voi tallentaa hänen nimiinsä.

## Ennen julkaisua korjattavat havainnot

### 1. Vierasvarauksen peruutuksen NULL-vertailu

Tuotannon funktion `internal_cancel_consumer_reservation` tarkistus `if not v_authorized` ei hylkää SQL NULL -arvoa. Vierasvarauksen consumer_user_id on NULL, joten toisen kirjautuneen käyttäjän vertailu voi johtaa NULL-arvoon ja ohittaa tarkistuksen, jos varaustunnus tiedetään. Tuotannon määritelmä luettu; virhe toistettu paikallisesti aiemmalla SQL-funktiolla. Oikeita asiakasvarauksia ei kokeiltu peruuttaa.

Korjaus valmisteltu: `supabase/migrations/2026121701_secure_consumer_cancellation.sql`, tarkistus `v_authorized is not true`. Korjauksen testit läpäisty. Myös ilmoituslukkojen järjestystä yhtenäistetty.

### 2. Sisäisten varausfunktioiden liian laajat kutsuoikeudet

Tuotannon pg_proc.proacl-tarkistus osoitti, että guest-, multiple- ja multiple_with_terms-varausfunktiot ovat kutsuttavissa anon/authenticated-rooleista. Näille funktioille kuluttajan tunnuksen kuuluu tulla validoidusta edge-palvelusta, ei suorasta asiakkaan RPC-kutsusta.

Sama migraatio rajaa sisäiset varaus-/peruutusfunktiot service_role-roolille. Vanha auth.uid()-pohjainen reserve_consumer_listing-rajapinta säilyy. Paikallinen testi varmisti anon/authenticated-eston ja service_role-oikeuden säilymisen.

Tuotantomigraation rollback-kokeilu estettiin automaattisessa hyväksyntätarkistuksessa: auditointilupa ei riittänyt tuotantofunktioiden/oikeuksien muuttamiseen, eikä etäkomennon rollbackia pidetty riittävänä takeena. Migraatiota ei otettu käyttöön.

### 3. Riippuvuudet

npm audit --omit=dev ilmoitti 13 löydöstä: 4 critical, 5 high ja 4 moderate. Määrä on pakettikohtainen hälytysten yhteenveto, ei todennettu hyökkäysmäärä tai arvio kaikkien soveltuvuudesta sovellukseen.

- Capacitor Android/iOS 8.3.0 osuu tunnetun sisäisen HTTP-proxyreitin haavoittuvuuden alueeseen. Päivitä korjattuun 8.x-versioon ja tee uudet natiiviversiot. Lähde: https://github.com/advisories/GHSA-rvm3-566m-v7fv
- Osa muista löydöksistä liittyy kehitys-/koontityökaluihin, osa PDF-riippuvuuksiin; päivitysten vaikutus testattava erikseen.
- xlsx: npm ei tarjoa korjausta nykyiseen pakettiin. Koodin tarkistuksessa kirjasto vain tuottaa Excel-tiedostoja eikä lue käyttäjän Excel-tiedostoja. Tämä rajaa ilmoitettujen tuontiin liittyvien hyökkäysten soveltuvuutta, mutta kirjasto on silti arvioitava/päivitettävä erikseen.
- Tarkistuksessa lisättiin vain paikallisten SQL-testien devDependency @electric-sql/pglite. Muita riippuvuuksia ei päivitetty.

## Tarkistuksen rajat

Tuotannon RLS-politiikat ja ACL:t luettiin, mutta kaikkien roolien kaikkia toimintoja ei ajettu tuotannossa. Paikalliset SQL-testit käyttävät suppeaa testiskeemaa, eivät kaikkia tuotantotriggereitä. Aiemman 14.12. tarkistuksen kahden tuotteen yhteisvaraus/peruutus tuotannossa rollbackilla on dokumentoitu JULKAISU_TESTITAULUKKO.md-tiedostoon.

Uutta samanaikaisten oikeiden ostajien kuormitus-/kilpajuoksutestiä, oikeaa sähköpostilähetystä, kauppaostoa, kameraa, push-ilmoitusten vastaanottoa tai fyysistä tulostusta ei tehty. Kauppakonsolien julkaisu-/tietosuojalomakkeita ei tarkistettu. Tarkistuskoonnit ovat 1.0.37 (38), eivät uusia kauppoihin lähetettäviä versioita.


## Korjaukset otettu käyttöön 17.12.2026

- Migraatio `2026121701_secure_consumer_cancellation.sql` otettu tuotantoon käyttäjän hyväksynnällä yhtenä transaktiona ja kirjattu migraatiohistoriaan. Read-only-tarkistus: cancellation_rejects_null=true, unsafe_internal_functions=0.
- Julkinen REST-kutsu sisäiseen reserve_consumer_listing_multiple_with_terms-funktioon hylättiin koodilla 42501. Kutsu ei luonut varausta.
- Capacitor core/android/ios/cli 8.7.1; iOS SwiftPM päivitetty samaan versioon. SheetJS 0.20.3 valmistajan virallisesta jakelusta. Vite 8.4.4, React-liitännäinen 5.2.0 ja korjatut aliriippuvuudet. CLI siirretty kehitysriippuvuuksiin; glob/minimatch-override rajattu CLI:n riippuvuuspuuhun. Node 24.x lukittu paikallisesti testattuun pääversioon.
- npm audit kaikille riippuvuuksille: 0 info/low/moderate/high/critical-löydöstä tarkistushetkellä. Tämä ei takaa ohjelmiston täydellistä virheettömyyttä.
- 334 testiä läpäisty päivitetyillä riippuvuuksilla. Excel-viennin luonti/luku säilytti nimet, ääkköset ja numerot, ja PDF:n muodostus onnistui.
- Web build ja molemmat Capacitor-syncit onnistuivat. Android bundleRelease/lintRelease onnistui. iOS SecurityFix-1.0.37-build38.xcarchive ja allekirjoituksen tarkistus onnistuivat. Molempien natiivikoontien 29 web-tiedostoa vastaa dist-koontia.
- Verkkoversio julkaistu Verceliin, viimeinen julkaisu `/tmp/sk-security-web-final-deploy.log`. Tuotannossa koonnin asetukset Node 24.x ja Vite 8.4.4; webpäivitys ei muuta käyttäjän asennettua natiiviversiota.
- Uusi tuotannon rollback-varauskoe estettiin automaattisessa hyväksyntätarkistuksessa, koska se muuttaisi live-tilauksia ja saldoja eikä rollbackin/triggerien vaikutuksia voitu taata. Sitä ei suoritettu. Turvallisena vaihtoehtona käytettiin paikallisia oikean PostgreSQL-funktion regressiotestejä, tuotannon määritelmien/ACL:n lukua ja estettävää anonyymiä rajapintakutsua.
- Tarkistuskoonnit säilyvät versionumerolla 1.0.37 (38), eikä niitä lähetetty kauppoihin. Seuraavaan kauppajulkaisuun tarvitaan suurempi build-numero/versionCode ja lopputestaus puhelimilla.
