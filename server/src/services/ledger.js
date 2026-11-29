import db from "../config/database.js";

export class LedgerError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const BALANCE = `COALESCE(SUM(CASE l.entry_type
  WHEN 'CREDIT' THEN l.amount WHEN 'PAYMENT' THEN -l.amount ELSE 0 END), 0)`;
// "Today" in India time
const TODAY = "date(created_at, '+330 minutes') = date('now', '+330 minutes')";

const CUSTOMERS = `
  SELECT c.*, ${BALANCE} AS outstanding_balance,
    MAX(CASE WHEN l.entry_type = 'PAYMENT' THEN l.created_at END) AS last_payment_at
  FROM customers c
  LEFT JOIN active_entries l ON l.customer_id = c.id`;

export function listCustomers() {
  return db.prepare(`${CUSTOMERS} GROUP BY c.id ORDER BY c.name, c.id`).all();
}

export function getCustomer(id) {
  const customer = db.prepare(`${CUSTOMERS} WHERE c.id = ? GROUP BY c.id`).get(id);
  if (!customer) throw new LedgerError("Customer not found", 404);
  return customer;
}

export function getHistory(id) {
  return db.prepare("SELECT * FROM ledger_entries WHERE customer_id = ? ORDER BY id DESC").all(id);
}

export const addCustomer = db.transaction(({ name, tag, phone, confirmationMethod }) => {
  checkConfirmation(confirmationMethod);
  const cleanName = String(name ?? "").trim();
  const cleanTag = String(tag ?? "").trim() || "Regular";
  const cleanPhone = String(phone ?? "").replace(/[\s-]/g, "") || null;
  if (!cleanName || cleanName.length > 60) throw new LedgerError("Name must be 1 to 60 characters");
  if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw new LedgerError("Phone must be a 10 digit mobile number");
  }
  const same = listCustomers().some((c) =>
    c.name.toLowerCase() === cleanName.toLowerCase() &&
    c.tag.toLowerCase() === cleanTag.toLowerCase());
  if (same) throw new LedgerError("Customer already exists. Add a different tag.", 409);
  const { lastInsertRowid } = db
    .prepare("INSERT INTO customers (name, tag, phone) VALUES (?, ?, ?)")
    .run(cleanName, cleanTag, cleanPhone);
  return getCustomer(lastInsertRowid);
});

export function setLimit(id, { limit, confirmationMethod } = {}) {
  checkConfirmation(confirmationMethod);
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new LedgerError("limit must be a whole number of rupees above 0");
  }
  getCustomer(id);
  db.prepare("UPDATE customers SET credit_limit = ? WHERE id = ?").run(limit, id);
  return getCustomer(id);
}

const getEntry = (id) => db.prepare("SELECT * FROM ledger_entries WHERE id = ?").get(id);

function checkConfirmation(method) {
  if (!["voice", "tap"].includes(method)) {
    throw new LedgerError("confirmationMethod must be 'voice' or 'tap'");
  }
}

export const addEntry = db.transaction((input) => {
  const { type, amount, customerId = null, description = null,
    transcript = null, confirmationMethod } = input;

  if (!["CREDIT", "PAYMENT", "CASH_SALE"].includes(type)) {
    throw new LedgerError("type must be CREDIT, PAYMENT or CASH_SALE");
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new LedgerError("amount must be a whole number of rupees above 0");
  }
  checkConfirmation(confirmationMethod);

  if (type === "CASH_SALE") {
    if (customerId !== null) throw new LedgerError("A cash sale has no customer");
  } else {
    if (!Number.isInteger(customerId)) throw new LedgerError("customerId is required");
    const { outstanding_balance } = getCustomer(customerId);
    if (type === "PAYMENT" && amount > outstanding_balance) {
      throw new LedgerError(`Payment is more than the balance of ${outstanding_balance}`);
    }
  }

  const { lastInsertRowid } = db.prepare(`
    INSERT INTO ledger_entries
      (customer_id, entry_type, amount, description, transcript, confirmation_method)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(customerId, type, amount, description, transcript, confirmationMethod);
  return getEntry(lastInsertRowid);
});

export const reverseEntry = db.transaction((id, { transcript = null, confirmationMethod } = {}) => {
  checkConfirmation(confirmationMethod);
  const original = getEntry(id);
  if (!original) throw new LedgerError("Entry not found", 404);
  if (original.entry_type === "REVERSAL") throw new LedgerError("A reversal cannot be reversed");
  if (db.prepare("SELECT 1 FROM ledger_entries WHERE reversal_of_id = ?").get(id)) {
    throw new LedgerError("Entry is already reversed", 409);
  }
  const { lastInsertRowid } = db.prepare(`
    INSERT INTO ledger_entries
      (customer_id, entry_type, amount, description, transcript, confirmation_method, reversal_of_id)
    VALUES (?, 'REVERSAL', ?, 'Reversal', ?, ?, ?)
  `).run(original.customer_id, original.amount, transcript, confirmationMethod, original.id);
  return getEntry(lastInsertRowid);
});

export function getDashboard() {
  const sumToday = (type) => `COALESCE(SUM(CASE WHEN entry_type = '${type}'
    AND ${TODAY} THEN amount END), 0)`;
  const summary = db.prepare(`
    SELECT ${sumToday("CASH_SALE")} AS cash_sales,
      ${sumToday("CREDIT")} AS new_credit,
      ${sumToday("PAYMENT")} AS payments_received,
      ${BALANCE} AS total_outstanding
    FROM active_entries l
  `).get();
  const recentTransactions = db.prepare(`
    SELECT l.id, l.entry_type, l.amount, l.description, l.created_at,
      c.name AS customer_name, c.tag AS customer_tag
    FROM active_entries l LEFT JOIN customers c ON c.id = l.customer_id
    ORDER BY l.id DESC LIMIT 5
  `).all();
  return { ...summary, recentTransactions };
}
