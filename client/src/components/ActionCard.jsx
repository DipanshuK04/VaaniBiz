import { label } from "../services/replies.js";

// Shows either a "which customer?" choice or a confirm card
export default function ActionCard({ pending, busy, onPick, onChange, onConfirm, onCancel }) {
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
  const buttons = (
    <>
      <button disabled={busy} onClick={() => onConfirm("tap")}>✓ हां, Confirm</button>
      <button className="ghost" onClick={onCancel}>✗ नहीं, Cancel</button>
    </>
  );
  if (pending.type === "NEW_CUSTOMER") {
    const field = (key, text) => (
      <input value={pending[key] || ""} placeholder={text} aria-label={text}
        onChange={(e) => onChange({ ...pending, [key]: e.target.value })} />
    );
    return (
      <div className="card action">
        <h2>Naya customer</h2>
        {field("name", "Name")}
        {field("tag", "Tag, e.g. Gali 2 (optional)")}
        {field("phone", "Mobile number (optional)")}
        {buttons}
      </div>
    );
  }
  if (pending.type === "REMIND") {
    return (
      <div className="card action">
        <h2>{pending.list.length} ko yaad dilaun?</h2>
        <p>{pending.list.map(label).join(", ")}</p>
        {buttons}
      </div>
    );
  }
  const title = { CREDIT: "Udhaar", PAYMENT: "Payment received", CASH_SALE: "Cash sale", UNDO: "Reverse entry", LIMIT: "Credit limit" }[pending.type];
  return (
    <div className="card action">
      <h2>{title}</h2>
      <p className="big">₹{pending.amount}</p>
      {pending.customer && <p>{label(pending.customer)}</p>}
      {buttons}
    </div>
  );
}
