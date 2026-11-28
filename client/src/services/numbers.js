// Turns spoken Hindi / Hinglish numbers into digits
const roman = `shunya ek do teen char paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis baees teis chaubees pachees chhabbis sattais atthais untees tees ikattis battis taintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chawalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chausath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satattar athattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve`.split(" ");
const hindi = `शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे`.split(" ");

// Lowercase, drop punctuation, and unify Hindi spelling variants
export function normalize(text) {
  return text.normalize("NFD").toLowerCase()
    .replace(/़/g, "").replace(/ँ/g, "ं")
    .replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d))
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

const VALUES = new Map();
[roman, hindi].forEach((list) => list.forEach((w, i) => VALUES.set(normalize(w), i)));
const alias = { chaar: 4, panch: 5, chah: 6, che: 6, chalees: 40, pachaas: 50, bis: 20, pachis: 25, "पाँच": 5, "छः": 6, "छे": 6 };
Object.entries(alias).forEach(([w, v]) => VALUES.set(normalize(w), v));

const words = (s) => new Set(normalize(s).split(" "));
const HUNDRED = words("sau so सौ");
const THOUSAND = words("hazaar hazar hajar हज़ार हजार");
const DEDH = words("dedh डेढ़");
const DHAI = words("dhai dhaai ढाई");
const SAADHE = words("saadhe sadhe साढ़े");
const PAUNE = words("paune पौने");
const SAWA = words("sawa sava सवा");
// A number followed by one of these is a quantity or duration, not money
const UNITS = words("kilo kg litre liter packet pkt dozen gram tel din baje किलो लीटर पैकेट दर्जन ग्राम तेल दिन बजे");

const isDigit = (w) => /^\d+$/.test(w);
const isNumberWord = (w) => isDigit(w) || VALUES.has(w) ||
  [HUNDRED, THOUSAND, DEDH, DHAI, SAADHE, PAUNE, SAWA].some((s) => s.has(w));

function runValue(run) {
  let total = 0, current = 0, offset = 0;
  for (const w of run) {
    if (SAADHE.has(w)) offset = 0.5;
    else if (PAUNE.has(w)) offset = -0.25;
    else if (SAWA.has(w)) offset = 0.25;
    else if (DEDH.has(w)) current = 1.5;
    else if (DHAI.has(w)) current = 2.5;
    else if (HUNDRED.has(w) || THOUSAND.has(w)) {
      const size = HUNDRED.has(w) ? 100 : 1000;
      total += ((current || 1) + offset) * size;
      current = 0; offset = 0;
    } else current += isDigit(w) ? Number(w) : VALUES.get(w);
  }
  return total + current;
}

// All money amounts found in a sentence
export function findAmounts(text) {
  const tokens = normalize(text).split(" ");
  const amounts = [];
  for (let i = 0; i < tokens.length; i++) {
    if (!isNumberWord(tokens[i])) continue;
    let j = i;
    while (j < tokens.length && isNumberWord(tokens[j])) j++;
    const run = tokens.slice(i, j);
    const value = runValue(run);
    // Small spoken words ("ek", "do") are usually not amounts
    const looksLikeMoney = run.some(isDigit) || value >= 20;
    if (looksLikeMoney && !UNITS.has(tokens[j]) && Number.isInteger(value)) amounts.push(value);
    i = j - 1;
  }
  return amounts;
}
