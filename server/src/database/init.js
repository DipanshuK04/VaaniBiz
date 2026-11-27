import db from "../config/database.js";

export function initializeDatabase() {
  // Times are stored in UTC. Amounts are whole rupees.
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_hi TEXT,
      tag TEXT DEFAULT 'Regular',
      phone TEXT,
      preferred_language TEXT DEFAULT 'Hindi',
      credit_limit INTEGER,
      average_delay_days INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id),
      entry_type TEXT NOT NULL CHECK (
        entry_type IN ('CREDIT', 'PAYMENT', 'CASH_SALE', 'REVERSAL')
      ),
      amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
      description TEXT,
      transcript TEXT,
      confirmation_method TEXT DEFAULT 'tap',
      reversal_of_id INTEGER UNIQUE REFERENCES ledger_entries(id),
      created_at TEXT DEFAULT (datetime('now')),
      CHECK (
        (entry_type = 'CASH_SALE' AND customer_id IS NULL)
        OR (entry_type IN ('CREDIT', 'PAYMENT') AND customer_id IS NOT NULL)
        OR entry_type = 'REVERSAL'
      ),
      CHECK ((entry_type = 'REVERSAL') = (reversal_of_id IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_ledger_customer ON ledger_entries(customer_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_created ON ledger_entries(created_at);

    -- Entries that count: not a reversal, and not reversed
    CREATE VIEW IF NOT EXISTS active_entries AS
      SELECT * FROM ledger_entries l
      WHERE l.entry_type != 'REVERSAL'
        AND NOT EXISTS (SELECT 1 FROM ledger_entries r WHERE r.reversal_of_id = l.id);

    -- Append-only: corrections must be new REVERSAL rows
    CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger_entries
    BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger_entries
    BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
  `);

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM customers").get();
  if (count > 0) return;

  // name, Devanagari name, tag, owner-set limit (null = none), avg delay, balance
  const customers = [
    ["Ramesh", "रमेश", "Gali 4", null, 12, 3200],
    ["Ramesh", "रमेश", "Tailor", null, 8, 1800],
    ["Tiwari ji", "तिवारी जी", "Regular", 3000, 45, 2200],
    ["Sunita", "सुनीता", "Regular", null, 10, 750],
    ["Sharma ji", "शर्मा जी", "Regular", null, 15, 2700],
    ["Gupta ji", "गुप्ता जी", "Regular", null, 38, 3100],
    ["Meena", "मीना", "Regular", null, 7, 1500],
    ["Amit", "अमित", "Regular", null, 34, 3500],
  ];

  const addCustomer = db.prepare(`
    INSERT INTO customers (name, name_hi, tag, credit_limit, average_delay_days)
    VALUES (?, ?, ?, ?, ?)`);
  const addEntry = db.prepare(`
    INSERT INTO ledger_entries (customer_id, entry_type, amount, description, created_at)
    VALUES (?, ?, ?, ?, datetime('now', ?))`);

  db.transaction(() => {
    for (const [name, nameHi, tag, limit, delay, balance] of customers) {
      const id = addCustomer.run(name, nameHi, tag, limit, delay).lastInsertRowid;
      if (name === "Tiwari ji") {
        // 2700 credit minus a 500 payment 20 days ago leaves 2200
        addEntry.run(id, "CREDIT", 2700, "Opening balance", "-60 days");
        addEntry.run(id, "PAYMENT", 500, "Part payment", "-20 days");
      } else {
        addEntry.run(id, "CREDIT", balance, "Opening balance", "-40 days");
      }
    }
    addEntry.run(null, "CASH_SALE", 3000, "Sample cash sale", "+0 days");
    addEntry.run(null, "CASH_SALE", 1850, "Sample cash sale", "+0 days");
  })();
}
