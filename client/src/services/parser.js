// Rule-based intent detection. No LLM or API key needed.
import { normalize, findAmounts } from "./numbers.js";

function has(text, list) {
  const padded = ` ${text} `;
  return list.split("|").some((w) => padded.includes(` ${normalize(w)} `));
}

const W = {
  remind: "yaad dila|yaad dilao|yaad dilaun|remind|reminder|याद दिला|याद दिलाओ|रिमाइंडर",
  limit: "limit|लिमिट",
  newCustomer: "naya customer|new customer|naya grahak|नया कस्टमर|नया ग्राहक",
  undo: "galat|galat hai|wapas karo|undo|cancel last|गलत|वापस करो",
  summary: "hisaab|hisab|summary|kamai|हिसाब|कमाई",
  who: "kaun|kon|kiska|kis kis|who|कौन|किसका",
  late: "late|der|लेट|देर",
  lend: "de doon|de du|de dun|dedu|de dein|de sakta|दे दूं|दे दू|दे सकता",
  cash: "cash|nakad|nagad|कैश|नकद|नगद",
  ask: "kitna|kitne|how much|कितना|कितने",
  paid: "jama|mile|mila|chuka|chukaya|wapas diye|payment|paid|जमा|मिले|मिला|चुका|चुकाया|वापस दिए|पेमेंट",
  gave: "diye|diya|दिए|दिये|दिया",
  credit: "udhaar|udhar|udhari|baaki|baki|likho|credit|उधार|उधारी|बाकी|लिखो",
};

export function findCustomers(text, customers) {
  const t = normalize(text);
  const matches = customers.filter((c) =>
    [c.name, c.name_hi].filter(Boolean).some((name) => {
      const short = normalize(name).replace(/ (ji|जी)$/, "");
      return ` ${t} `.includes(` ${short} `);
    })
  );
  if (matches.length < 2) return matches;
  // Same name: narrow down using the tag, e.g. "Gali 4" or "Tailor"
  const tagged = matches.filter((c) =>
    has(t, { "Gali 4": "gali|गली", Tailor: "tailor|darzi|टेलर|दर्जी" }[c.tag] || c.tag));
  return tagged.length ? tagged : matches;
}

// Best guess for an unknown customer's name. The owner can edit it before saving.
export function guessName(text) {
  const clean = text.replace(/[,.?!।]/g, " ").replace(/\s+/g, " ").trim();
  const found =
    clean.match(/(?:naya customer|new customer|naya grahak|नया कस्टमर|नया ग्राहक) (.+)/i) ||
    clean.match(/^(.+?) (?:ko|ne|ka|ki|को|ने|का|की)(?: |$)/i);
  if (!found) return "";
  return found[1]
    .replace(/^(aaj|आज) /i, "")
    .replace(/ (jodo|add karo|जोड़ो)$/i, "")
    .split(" ").slice(0, 3).join(" ");
}

// Reply to "haan / nahi" while a confirm card is open
export function parseYesNo(text) {
  const t = normalize(text);
  if (t.split(" ").length > 4) return null;
  if (has(t, "nahi|nahin|no|mat|cancel|नहीं|नही|मत")) return "no";
  if (has(t, "haan|han|ha|yes|theek|thik|confirm|de do|हां|हा|ठीक|दे दो")) return "yes";
  return null;
}

export function parseCommand(text, customers) {
  const t = normalize(text);
  const amounts = findAmounts(text);
  const base = {
    amount: amounts.length === 1 ? amounts[0] : null,
    matches: findCustomers(text, customers),
    transcript: text,
  };
  const result = (intent) => ({ ...base, intent });

  if (has(t, W.undo)) return result("UNDO");
  if (has(t, W.remind)) return result("REMIND");
  if (has(t, W.newCustomer)) return result("NEW_CUSTOMER");
  if (has(t, W.limit)) return result("SET_LIMIT");
  if (has(t, W.who) && has(t, W.late)) return result("LATE");
  if (has(t, W.lend)) return result("LEND_CHECK");
  // "500 cash sale aur 200 udhaar" has two entries: record them one at a time
  if (has(t, W.cash) && has(t, W.credit)) return result("MIXED");
  if (has(t, W.summary)) return result("SUMMARY");
  if (has(t, W.cash)) return result("CASH_SALE");
  if (has(t, W.ask)) return result("BALANCE");
  if (has(t, W.paid)) return result("PAYMENT");
  if (has(t, W.credit)) return result("CREDIT");
  if (has(t, W.gave) && has(t, "ne|ने")) return result("PAYMENT");
  return result("UNKNOWN");
}
