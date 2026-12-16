import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {afterEach,describe,expect,it,vi} from "vitest";
import {I18nProvider} from "../lib/i18n.jsx";
import {CatchLabelPrintModal, ReportsView, SellerBillingView} from "../App.jsx";
import PublicBatchView from "./PublicBatchView.jsx";
afterEach(()=>vi.unstubAllGlobals());
const render=(locale,child)=>{vi.stubGlobal("navigator",{language:locale});return renderToStaticMarkup(<I18nProvider>{child}</I18nProvider>);};
describe("fisher label print controls",()=>{
 it.each([["sv-FI","Skriv ut etiketter","Etikettens språk","Utskriftsmall"],["en-GB","Print labels","Label language","Print template"],["fi-FI","Tulosta etiketit","Etiketin kieli","Tulostuspohja"]])("renders controls in %s without changing the saved species",(locale,...labels)=>{
 const entry={species:"Ahven",date:"2026-12-07",batchId:"BATCH42",kilos:10,gear:"Rysä",area:"Saimaa"};
 const html=render(locale,<CatchLabelPrintModal entry={entry} profile={{company_name:"Kyläniemen Kala"}} labelCount={1} printFormat="munbyn_4x3" waterType="makea" productState="fresh" viewportWidth={1200} />);
 for(const label of labels)expect(html).toContain(label);
 expect(entry.species).toBe("Ahven");
 if(locale==="sv-FI")expect(html).toContain('<option value="Avattu">Urtagen</option>');
 if(locale==="en-GB")expect(html).toContain('<option value="Avattu">Gutted</option>');
 if(locale!=="fi-FI")for(const label of [">Kalalaji<",">Tulostuspohja<","Saalistietoon valittu"])expect(html).not.toContain(label);
 });
});
describe("buyer and fisher traceability view",()=>{
 it.each([["sv-FI","Partiets spårbarhet","Abborre","Ryssja"],["en-GB","Batch traceability","Perch","Fyke net"]])("renders known labels and species in %s while preserving seller data",(locale,title,species,gear)=>{
 const data={species:"Ahven",gear:"Rysä",seller_name:"Kyläniemen Kala",batch_id:"BATCH42"};
 const html=render(locale,<PublicBatchView data={data} />);
 for(const label of [title,species,gear,"Kyläniemen Kala","BATCH42"])expect(html).toContain(label);
 expect(html).not.toContain("Erän perustiedot");expect(data.species).toBe("Ahven");
 });
});

describe("buyer reports and fisher invoicing",()=>{
 it.each([["sv-FI","Inköpsrapporter"],["en-GB","Purchase reports"]])("renders buyer reports in %s",(locale,title)=>{
  const html=render(locale,<ReportsView entries={[]} processedEntries={[]} offers={[]} profile={{id:"buyer",role:"buyer",display_name:"Kyläniemen Kala"}} />);
  expect(html).toContain(title);
  for(const label of [">Alkupäivä<",">Loppupäivä<","Lataa ostoraportti","Päivitä raportti"])expect(html).not.toContain(label);
 });
 it.each([["sv-FI","Fakturering","Visa samlingsfaktura (PDF)"],["en-GB","Invoicing","View consolidated invoice (PDF)"]])("renders fisher invoice actions in %s",(locale,title,action)=>{
  const html=render(locale,<SellerBillingView profile={{id:"fisher",role:"member",fisher_premium_admin_enabled:true}} accountForm={{bankAccountIban:"FI0000000000000000"}} buyerOffers={[{id:"offer",seller_user_id:"fisher",buyer_company_name:"Kyläniemen Kala",buyer_email:"buyer@example.test",status:"accepted",fulfillment_status:"delivered",billing_status:"invoiced",created_at:"2026-12-01T10:00:00Z",species_summary:"Ahven: 10 kg",total_kilos:10,price_per_kg:5}]} billingFilter="all" />);
  expect(html).toContain(title);expect(html).toContain(action);expect(html).toContain("Kyläniemen Kala");
  for(const label of ["Tarkastele koontilaskua","Tarkastele laskua",">kauppaa<"])expect(html).not.toContain(label);
 });
});
