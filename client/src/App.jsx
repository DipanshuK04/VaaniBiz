import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "./services/api.js";
import { parseCommand, parseYesNo, findCustomers, guessName } from "./services/parser.js";
import * as say from "./services/replies.js";
import { normalize } from "./services/numbers.js";
import { useSpeech, speak } from "./hooks/useSpeech.js";
import { reminderList } from "./services/reminders.js";
import Reminders from "./components/Reminders.jsx";
import ActionCard from "./components/ActionCard.jsx";

const TYPE_NAMES = { CREDIT: "Udhaar", PAYMENT: "Payment", CASH_SALE: "Cash sale" };

export default function App() {
  const [data, setData] = useState({ dashboard: null, customers: [] });
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("माइक दबाइए और बोलिए।");
  const [pending, setPending] = useState(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [reminders, setReminders] = useState([]);
  const saving = useRef(false);

  const respond = (text) => { setReply(text); speak(text); };

  const refresh = useCallback(async () => {
    const [dashboard, customers] = await Promise.all([api.getDashboard(), api.getCustomers()]);
    setData({ dashboard, customers });
    return { dashboard, customers };
  }, []);

  useEffect(() => { refresh().catch((e) => setReply(e.message)); }, [refresh]);

  function propose(action) {
    if (action.type === "PAYMENT" && action.amount > action.customer.outstanding_balance) {
      setPending(null);
      return respond(`${say.balanceText(action.customer)} इससे ज़्यादा पेमेंट नहीं जोड़ सकते।`);
    }
    setPending(action);
    respond(say.confirmText(action));
  }

  // Continue a command once we know which customer it is about
  function forCustomer({ intent, amount, transcript }, customer) {
    if (intent === "BALANCE") { setPending(null); return respond(say.balanceText(customer)); }
    if (!amount) { setPending(null); return respond("रकम साफ़ नहीं आई। पूरा वाक्य फिर बोलिए।"); }
    if (intent === "SET_LIMIT") {
      setPending({ type: "LIMIT", amount, customer, transcript });
      return respond(`${say.label(customer)} की लिमिट ${amount} रखूं?`);
    }
    const action = { type: intent === "LEND_CHECK" ? "CREDIT" : intent, amount, customer, transcript };
    if (intent !== "LEND_CHECK") return propose(action);
    setPending(action);
    respond(`${say.lendText(customer, amount)} ${amount} उधार देना है?`);
  }

  function askNewCustomer(command) {
    setPending({ type: "NEW_CUSTOMER", name: guessName(command.transcript), command });
    respond("नया ग्राहक? नाम जांचिए, फिर हां बोलिए।");
  }

  async function confirm(method) {
    if (saving.current) return; // stops double saves
    saving.current = true; setBusy(true);
    try {
      const { type, amount, customer, transcript, entryId } = pending;
      if (type === "REMIND") {
        setReminders(pending.list);
        setPending(null);
        return respond("मैसेज तैयार हैं। भेजने के लिए WhatsApp खोलिए।");
      }
      if (type === "NEW_CUSTOMER") {
        const { name, tag, phone, command } = pending;
        const created = await api.addCustomer({ name, tag, phone, confirmationMethod: method });
        await refresh();
        setPending(null);
        // Carry on with the credit that mentioned this new name
        if (command.intent !== "NEW_CUSTOMER") return forCustomer(command, created);
        return respond(`${created.name} जुड़ गए।`);
      }
      if (type === "LIMIT") await api.setLimit(customer.id, { limit: amount, confirmationMethod: method });
      else if (type === "UNDO") await api.reverseEntry(entryId, { confirmationMethod: method, transcript });
      else await api.addEntry({ type, amount, customerId: customer?.id, transcript, confirmationMethod: method });
      setPending(null);
      await refresh();
      respond("हो गया।");
    } catch (e) {
      respond(`सेव की जांच कीजिए: ${e.message}`);
    } finally {
      saving.current = false; setBusy(false);
    }
  }

  const cancel = () => { setPending(null); respond("ठीक है, रद्द किया।"); };

  async function handle(text) {
    setHeard(text);
    try {
      if (pending?.choices) {
        const t = normalize(text);
        const number = ["1|ek|एक|पहला", "2|do|दो|दूसरा"].findIndex((w) => w.split("|").map(normalize).includes(t));
        const named = findCustomers(text, pending.choices);
        const chosen = pending.choices[number] || (named.length === 1 && named[0]);
        if (chosen) return forCustomer(pending.command, chosen);
      } else if (pending) {
        const answer = parseYesNo(text);
        if (answer === "yes") return confirm("voice");
        if (answer === "no") return cancel();
      }

      const fresh = await refresh();
      const command = parseCommand(text, fresh.customers);
      const { intent, matches, amount } = command;
      setPending(null);
      setReminders([]);

      if (intent === "REMIND") {
        const list = reminderList(fresh.customers, matches);
        if (!list.length) return respond("याद दिलाने के लिए कोई नहीं है।");
        setPending({ type: "REMIND", list });
        return respond(`${list.length} लोगों को याद दिलाऊं?`);
      }
      if (intent === "NEW_CUSTOMER") return askNewCustomer(command);

      if (intent === "SUMMARY") return respond(say.summaryText(fresh.dashboard));
      if (intent === "LATE") return respond(say.lateText(fresh.customers));
      if (intent === "MIXED") return respond("कैश बिक्री और उधार अलग-अलग बोलिए।");
      if (intent === "UNKNOWN") return respond("समझ नहीं आया। फिर बोलिए।");
      if (intent === "UNDO") {
        const last = fresh.dashboard.recentTransactions[0];
        if (!last) return respond("हटाने के लिए कुछ नहीं है।");
        setPending({ type: "UNDO", entryId: last.id, amount: last.amount, transcript: text });
        return respond(`आखिरी एंट्री, ${last.customer_name || "कैश"} ${last.amount} रुपये, हटानी है?`);
      }
      if (intent === "CASH_SALE") {
        if (!amount) return respond("रकम साफ़ नहीं आई। फिर बोलिए।");
        return propose({ type: intent, amount, transcript: text });
      }
      if (!matches.length) {
        if (["CREDIT", "LEND_CHECK"].includes(intent)) return askNewCustomer(command);
        return respond("ग्राहक का नाम नहीं मिला। फिर बोलिए।");
      }
      if (matches.length > 1) {
        setPending({ choices: matches, command });
        return respond(`कौन सा? ${matches.map((c, i) => `${i + 1}, ${c.tag}`).join("। ")}`);
      }
      forCustomer(command, matches[0]);
    } catch (e) {
      respond(e.message);
    }
  }

  const speech = useSpeech(handle, (error) =>
    setReply(`माइक काम नहीं किया (${error})। नीचे टाइप कीजिए।`));

  function submit(e) {
    e.preventDefault();
    if (typed.trim()) handle(typed.trim());
    setTyped("");
  }

  const d = data.dashboard;
  return (
    <main>
      <h1>VaaniBiz</h1>
      <section className="stats">
        <div className="card">आज कैश<b>₹{d?.cash_sales ?? "–"}</b></div>
        <div className="card">आज उधार<b>₹{d?.new_credit ?? "–"}</b></div>
        <div className="card">कुल बाकी<b>₹{d?.total_outstanding ?? "–"}</b></div>
      </section>

      <button className={`mic ${speech.listening ? "on" : ""}`} onClick={speech.toggle} disabled={!speech.supported || busy}>
        {speech.listening ? "सुन रहा हूं…" : "🎤 बोलिए"}
      </button>
      {!speech.supported && <p>Voice is not supported in this browser. Use Chrome, or type below.</p>}

      <form onSubmit={submit}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Command"
          placeholder="Sunita ne 300 diye (type or dictate)" />
        <button>Send</button>
      </form>

      {heard && <p className="heard">“{heard}”</p>}
      <p className="reply" aria-live="polite">{reply}</p>

      <Reminders customers={reminders} onClose={() => setReminders([])} />

      <ActionCard pending={pending} busy={busy} onConfirm={confirm} onCancel={cancel} onChange={setPending}
        onPick={(c) => forCustomer(pending.command, c)} />

      <section className="card">
        <h2>Recent entries</h2>
        {d?.recentTransactions.slice(0, 3).map((t) => (
          <div className="row" key={t.id}>
            <span>{t.customer_name || "Cash"} · {TYPE_NAMES[t.entry_type]}</span><b>₹{t.amount}</b>
          </div>
        ))}
      </section>
    </main>
  );
}
