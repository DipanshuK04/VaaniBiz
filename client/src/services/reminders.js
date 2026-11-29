// WhatsApp reminders. The app only prepares them; the owner taps send.
const TEMPLATES = {
  Hindi: (n, a) => `नमस्ते ${n}, आपका ${a} रुपये उधार बाकी है। सुविधा हो तो भुगतान कर दीजिए। धन्यवाद।`,
  Marathi: (n, a) => `नमस्कार ${n}, तुमची ${a} रुपये उधारी बाकी आहे. सोयीनुसार पैसे द्यावेत. धन्यवाद.`,
  English: (n, a) => `Hello ${n}, Rs ${a} is pending on your account. Please pay when convenient. Thank you.`,
};

// A named customer, or else everyone more than 30 days late
export function reminderList(customers, named = []) {
  const list = named.length ? named : customers.filter((c) => c.average_delay_days > 30);
  return list.filter((c) => c.outstanding_balance > 0);
}

export function upiLink(upiId, amount) {
  const params = new URLSearchParams({ pa: upiId, pn: "Shop", am: String(amount), cu: "INR" });
  return `upi://pay?${params}`;
}

export function reminderMessage(customer, upiId) {
  const template = TEMPLATES[customer.preferred_language] || TEMPLATES.Hindi;
  const text = template(customer.name, customer.outstanding_balance);
  return upiId
    ? `${text}\nUPI: ${upiId}\n${upiLink(upiId, customer.outstanding_balance)}`
    : text;
}

// Without a saved phone number, WhatsApp asks the owner to pick the contact
export function whatsappUrl(customer, upiId) {
  const number = customer.phone ? `91${customer.phone}` : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(reminderMessage(customer, upiId))}`;
}
