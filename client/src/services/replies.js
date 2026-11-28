// Sentences the app speaks. All numbers come from the database.
export const label = (c) => (c.tag && c.tag !== "Regular" ? `${c.name} (${c.tag})` : c.name);

export function confirmText({ type, amount, customer }) {
  if (type === "CASH_SALE") return `${amount} रुपये कैश बिक्री। ठीक है?`;
  if (type === "PAYMENT")
    return `${label(customer)} से ${amount} रुपये मिले। बाकी ${customer.outstanding_balance - amount}। ठीक है?`;
  return `${label(customer)}, ${amount} रुपये उधार। ठीक है?`;
}

export function balanceText(c) {
  return `${label(c)} के ${c.outstanding_balance} रुपये बाकी हैं।`;
}

export function lendText(c, amount, now = Date.now()) {
  let text = `${balanceText(c)} औसत देरी ${c.average_delay_days} दिन।`;
  if (c.last_payment_at) {
    const days = Math.floor((now - Date.parse(c.last_payment_at.replace(" ", "T") + "Z")) / 86400000);
    text += ` आखिरी पेमेंट ${days} दिन पहले।`;
  }
  const overLimit = c.credit_limit !== null && c.outstanding_balance + amount > c.credit_limit;
  if (overLimit) text += ` यह ${c.credit_limit} की लिमिट से ज़्यादा होगा।`;
  if (overLimit || c.average_delay_days >= 30) text += " ध्यान से दीजिए।";
  return text;
}

export function lateText(customers) {
  const late = customers
    .filter((c) => c.average_delay_days > 30 && c.outstanding_balance > 0)
    .sort((a, b) => b.average_delay_days - a.average_delay_days);
  if (!late.length) return "कोई भी 30 दिन से ज़्यादा लेट नहीं है।";
  return "सबसे लेट: " + late.slice(0, 3)
    .map((c) => `${label(c)}, ${c.outstanding_balance} रुपये, ${c.average_delay_days} दिन`).join("। ");
}

export function summaryText(d) {
  return `आज कैश बिक्री ${d.cash_sales}, नया उधार ${d.new_credit}, पेमेंट मिला ${d.payments_received}। कुल उधार ${d.total_outstanding} रुपये।`;
}
