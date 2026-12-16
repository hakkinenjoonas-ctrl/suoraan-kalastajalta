// Translate validator output only when showing it; identifiers and report data stay unchanged.
const swedishIssues = {
  "pyyntipäivä": "fångstdatum saknas",
  "ICES-osa-alue": "ICES-delområde saknas",
  "tilastoruutu": "statistikruta saknas",
  "meripyydyskoodi": "redskapskod för havsområdet saknas",
  "aluksen pituusluokka": "fartygets längdklass saknas",
  "aluksen rekisteritunnus": "fartygets registreringsnummer saknas",
  "vahvistettu FAO-lajikoodi": "bekräftad FAO-artkod saknas",
  "lohi ja turska ilmoitetaan purkamisilmoituksella": "lax och torsk anmäls med landningsdeklaration",
  "pyydysten lukumäärän pitää olla positiivinen kokonaisluku": "antal redskap ska vara ett positivt heltal",
  "pyyntipäivien määrän pitää olla suurempi kuin nolla": "antal fiskedagar ska vara större än noll",
  "kalastusaikaa ei ilmoiteta rysäkalastuksessa": "fisketid anges inte vid fiske med ryssja",
  "kalastusajan pitää olla suurempi kuin nolla tuntia": "fisketiden ska vara större än noll timmar",

  "kalastuspäivä": "fiskedatum saknas", "kalastamisalue": "fiskeområde saknas", "paikkakunta": "ort saknas", "purkamispaikka": "landningsplats saknas", "alus tai kalastus ilman alusta -valinta": "fartyg eller val av fiske utan fartyg saknas",
  "valitse voimassa oleva sisävesien pyydys": "välj ett giltigt insjöfiskeredskap", "pyydysten määrä puuttuu": "antal redskap saknas", "pyydysten määrän pitää olla positiivinen kokonaisluku": "antal redskap ska vara ett positivt heltal",
  "pyyntiaika puuttuu": "fisketid saknas", "pyyntipäivät puuttuvat": "fiskedagar saknas", "pyyntipäivien pitää olla positiivinen luku": "antal fiskedagar ska vara positivt", "pyyntiaika annetaan muodossa hh:mm": "ange fisketiden som tt:mm",
  "vetonopeus puuttuu": "draghastighet saknas", "vetonopeuden pitää olla positiivinen luku": "draghastigheten ska vara positiv", "vedon pituus puuttuu": "dragets längd saknas", "vedon pituuden pitää olla positiivinen luku": "dragets längd ska vara positiv",
  "solmuväli puuttuu": "maskstorlek saknas", "korkeus puuttuu": "höjd saknas", "pituus puuttuu": "längd saknas", "leveys puuttuu": "bredd saknas", "solmuväli pitää olla positiivinen luku": "maskstorleken ska vara positiv", "korkeus pitää olla positiivinen luku": "höjden ska vara positiv", "pituus pitää olla positiivinen luku": "längden ska vara positiv", "leveys pitää olla positiivinen luku": "bredden ska vara positiv", "kerro, mikä muu pyydys on kyseessä": "ange vilket annat redskap som används",
  "lajilta vaaditaan sekä kilot että kappaleet": "arten kräver både kilogram och antal",
};

const englishIssues = {
  "pyyntipäivä": "catch date missing",
  "ICES-osa-alue": "ICES subdivision missing",
  "tilastoruutu": "statistical rectangle missing",
  "meripyydyskoodi": "marine gear code missing",
  "aluksen pituusluokka": "vessel length class missing",
  "aluksen rekisteritunnus": "vessel registration identifier missing",
  "vahvistettu FAO-lajikoodi": "verified FAO species code missing",
  "lohi ja turska ilmoitetaan purkamisilmoituksella": "salmon and cod are reported using a landing declaration",
  "pyydysten lukumäärän pitää olla positiivinen kokonaisluku": "the number of fishing gear must be a positive integer",
  "pyyntipäivien määrän pitää olla suurempi kuin nolla": "the number of fishing days must be greater than zero",
  "kalastusaikaa ei ilmoiteta rysäkalastuksessa": "fishing hours are not reported for fyke-net fishing",
  "kalastusajan pitää olla suurempi kuin nolla tuntia": "fishing hours must be greater than zero",

  "kalastuspäivä": "fishing date missing", "kalastamisalue": "fishing area missing", "paikkakunta": "municipality missing", "purkamispaikka": "landing place missing", "alus tai kalastus ilman alusta -valinta": "vessel or fishing without a vessel selection missing",
  "valitse voimassa oleva sisävesien pyydys": "select valid inland fishing gear", "pyydysten määrä puuttuu": "number of fishing gear missing", "pyydysten määrän pitää olla positiivinen kokonaisluku": "number of fishing gear must be a positive integer",
  "pyyntiaika puuttuu": "fishing time missing", "pyyntipäivät puuttuvat": "fishing days missing", "pyyntipäivien pitää olla positiivinen luku": "number of fishing days must be positive", "pyyntiaika annetaan muodossa hh:mm": "enter fishing time as hh:mm",
  "vetonopeus puuttuu": "towing speed missing", "vetonopeuden pitää olla positiivinen luku": "towing speed must be positive", "vedon pituus puuttuu": "haul length missing", "vedon pituuden pitää olla positiivinen luku": "haul length must be positive",
  "solmuväli puuttuu": "mesh size missing", "korkeus puuttuu": "height missing", "pituus puuttuu": "length missing", "leveys puuttuu": "width missing", "solmuväli pitää olla positiivinen luku": "mesh size must be positive", "korkeus pitää olla positiivinen luku": "height must be positive", "pituus pitää olla positiivinen luku": "length must be positive", "leveys pitää olla positiivinen luku": "width must be positive", "kerro, mikä muu pyydys on kyseessä": "specify the other gear used",
  "lajilta vaaditaan sekä kilot että kappaleet": "this species requires both kilograms and a piece count",
};

export function displayCatchReportIssue(issue, locale) {
  if (locale !== "sv" && locale !== "en") return issue;
  const text = String(issue ?? "");
  const separator = text.indexOf(": ");
  if (separator < 0) return text;
  const identifier = text.slice(0, separator);
  const details = text.slice(separator + 2);
  // One validation message itself contains a comma, so translate it before splitting the list.
  const escaped = details.replace("kerro, mikä muu pyydys on kyseessä", "kerro mikä muu pyydys on kyseessä");
  const translated = escaped.split(", ").map((item) => {
    const normalized = item === "kerro mikä muu pyydys on kyseessä" ? "kerro, mikä muu pyydys on kyseessä" : item;
    const translations = locale === "sv" ? swedishIssues : englishIssues;
    if (translations[normalized]) return translations[normalized];
    const match = normalized.match(/^(.+)-pyydyksen määrän pitää olla 1$/);
    if (match) return locale === "sv" ? `antalet redskap (${match[1]}) ska vara 1` : `number of gear (${match[1]}) must be 1`;
    return item;
  });
  return `${identifier}: ${translated.join(", ")}`;
}
