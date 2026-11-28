import { label } from "../services/replies.js";

// Shows either a "which customer?" choice or a confirm card
export default function ActionCard({ pending, busy, onPick, onConfirm, onCancel }) {
  if (!pending) return null;
  if (pending.choices) {
    return (
      <div className="card action">
        <h2>कौन सा? Which one?</h2>
        {pending.choices.map((c, i) => (
          <button key={c.id} onClick={() => onPick(c)}>
            {i + 1}. {label(c)}: ₹{c.outstanding_balance}
          </button>
        ))}
        <button className="ghost" onClick={onCancel}>Cancel</button>
      </div>
    );
  }
  const title = { CREDIT: "Udhaar", PAYMENT: "Payment received", CASH_SALE: "Cash sale", UNDO: "Reverse entry" }[pending.type];
  return (
    <div className="card action">
      <h2>{title}</h2>
      <p className="big">₹{pending.amount}</p>
      {pending.customer && <p>{label(pending.customer)}</p>}
      <button disabled={busy} onClick={() => onConfirm("tap")}>✓ हां, Confirm</button>
      <button className="ghost" onClick={onCancel}>✗ नहीं, Cancel</button>
    </div>
  );
}
