import { useState } from "react";
import { reminderMessage, whatsappUrl } from "../services/reminders.js";
import { label } from "../services/replies.js";

function load() {
  try { return localStorage.getItem("upiId") || ""; } catch { return ""; }
}

export default function Reminders({ customers, onClose }) {
  const [upiId, setUpiId] = useState(load);

  function change(value) {
    setUpiId(value.trim());
    try { localStorage.setItem("upiId", value.trim()); } catch { /* storage blocked */ }
  }

  if (!customers.length) return null;
  const validId = /^[\w.-]+@[\w.-]+$/.test(upiId) ? upiId : "";
  return (
    <div className="card action">
      <h2>WhatsApp reminders</h2>
      <input value={upiId} onChange={(e) => change(e.target.value)}
        placeholder="Your UPI ID (optional), e.g. shop@bank" aria-label="UPI ID" />
      {customers.map((c) => (
        <div className="reminder" key={c.id}>
          <b>{label(c)}: ₹{c.outstanding_balance}</b>
          <p>{reminderMessage(c, validId)}</p>
          <a href={whatsappUrl(c, validId)} target="_blank" rel="noreferrer">Open WhatsApp</a>
        </div>
      ))}
      <button className="ghost" onClick={onClose}>Close</button>
    </div>
  );
}
