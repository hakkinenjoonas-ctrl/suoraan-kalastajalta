import {describe,expect,it} from "vitest";
import {tradeUiText} from "./tradeUiText.js";
import {displayCatchText,displayCatchTemplate} from "./i18n.jsx";

describe("fisher and buyer UI translations",()=>{
  it("provides Swedish and English text and preserves every Finnish source",()=>{
    const keys=tradeUiText.map(([fi])=>fi);
    expect(new Set(keys).size).toBe(keys.length);
    for(const [fi,sv,en] of tradeUiText){
      expect(sv).toBeTruthy();expect(en).toBeTruthy();
      expect(displayCatchText(fi,"fi")).toBe(fi);
      expect(displayCatchText(fi,"sv")).toBe(sv);
      expect(displayCatchText(fi,"en")).toBe(en);
      const tokens=text=>(text.match(/\{\d+\}/g)||[]).sort();
      expect(tokens(sv)).toEqual(tokens(fi));expect(tokens(en)).toEqual(tokens(fi));
    }
  });
  it("keeps dynamic amounts and user messages intact in translated errors",()=>{
    const value="Kyläniemi: $& {0}";
    expect(displayCatchTemplate("sv","Kalaerän muokkaus epäonnistui: {0}",value)).toBe(`Det gick inte att redigera fiskpartiet: ${value}`);
    expect(displayCatchTemplate("en","Toimitushinta puuttuu kohteille: {0}","Turku, Helsinki")).toBe("Delivery pricing is missing for: Turku, Helsinki");
    expect(displayCatchTemplate("fi","Lasku {0} lähetetty asiakkaalle PDF-liitteenä.{1}","INV-42"," Kopio."))
      .toBe("Lasku INV-42 lähetetty asiakkaalle PDF-liitteenä. Kopio.");
  });
});
