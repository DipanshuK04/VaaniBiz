# VaaniBiz: voice ledger for kirana shops

Speak an entry in Hindi or Hinglish, check it, say **"haan"**, and it is saved.

**No API keys and no LLM are needed.**

**Live demo:** https://vaanibiz.onrender.com/  (first load can take about a minute; sample data resets)
(Already preloaded with sample data,you can add new data too)

## Default Sample Customers

The live demo comes preloaded with the following sample customers. You can interact with these customers using Hindi or Hinglish voice commands, or add new customers yourself.

| Customer Name | Hindi Name | Tag / Description |
|---|---|---|
| Ramesh | रमेश | Gali 4 |
| Ramesh | रमेश | Tailor |
| Tiwari ji | तिवारी जी | Regular |
| Sunita | सुनीता | Regular |
| Sharma ji | शर्मा जी | Regular |
| Gupta ji | गुप्ता जी | Regular |
| Meena | मीना | Regular |
| Amit | अमित | Regular |

**Try these voice commands:**
- "Ramesh ko 500 rupaye udhaar do"
- "Sunita ne 300 rupaye diye"
- "Tiwari ji ka balance batao"
- "Sharma ji ka hisaab dikhao"

*Note: These are preloaded demo customers. Sample data may reset when the live demo restarts. Currently login is not implemeteed for demo*

## Problem
Kirana shop owners often sell on credit (udhaar). At a busy counter, typing gets postponed, entries can be missed, and lending decisions may rely on memory.

## Features
| Feature | What it does |
|---|---|
| Voice and text input | Tap the mic, or type (or dictate) into the text box |
| Credit and payments | Records udhaar and money received |
| Cash sales | Kept separate from credit |
| Confirm before saving | Entries, reversals and limit changes need "haan" or a tap |
| Same-name choice | Asks which customer, for example Ramesh (Gali 4) or Ramesh (Tailor) |
| Balance query | Speaks what a customer owes |
| Lend check | Balance, delay, last payment and owner-set limit, with a caution when delay is 30+ days or the limit would be crossed |
| Late payers | Top three customers more than 30 days late |
| Daily summary | Today's cash sales, new credit, payments and total outstanding |
| Undo | Reverses the latest entry after confirmation |
| New customers | Add by voice, then check the name before saving |
| Credit limits | Set by voice |
| WhatsApp reminders | Prepares messages with an optional UPI ID. The owner taps send |
| Append-only ledger | The database blocks editing and deleting entries |

## Quick start with Docker
Requirements: Git and Docker (with Docker Compose).

```bash
git clone https://github.com/DipanshuK04/VaaniBiz.git
cd VaaniBiz
docker compose up --build
```

Open **http://localhost:3000** in Chrome and allow the microphone.

| Task | Command |
|---|---|
| Run in the background | `docker compose up --build -d` |
| View logs | `docker compose logs -f` |
| Stop | `docker compose down` |
| Reset to sample data (deletes your entries) | `docker compose down -v` |

If port 3000 is busy, change `"3000:5000"` in `docker-compose.yml` to another port such as `"3001:5000"`.

## Run without Docker
Requires Node.js 22. Use two terminals.

```bash
# Terminal 1: API on port 5000
cd server
npm install
node src/index.js

# Terminal 2: app on http://localhost:5173
cd client
npm install
npm run dev
```

## How to use
1. Tap the mic and say one command.
2. Read or listen to the reply.
3. For a confirm card, tap the mic and say "haan" or "nahi", or use the buttons.
4. If asked "which one?", say "ek" or "do", or tap the name.

## Tested commands
Balances and results depend on the entries made before.

| # | Command | Expected behaviour |
|---|---|---|
| 1 | सुनीता का कितना बाकी है | Sunita's balance |
| 2 | रमेश को 500 उधार दिया | Asks which Ramesh, then confirms Rs 500 credit |
| 3 | टोटल रमेश का कितना बाकी है | Asks which Ramesh, then gives that balance |
| 4 | आरएस 100 का कैश पेमेंट हुआ | Confirms a Rs 100 cash sale |
| 5 | तिवारी जी ने 100 रुपए दिए | Confirms a Rs 100 payment |
| 6 | रमेश को 500 उधर लिखो | Asks which Ramesh, then confirms credit |
| 7 | पिछला वाला गलत है | Offers to reverse the latest entry |
| 8 | टोटल रमेश का कितना बाकी है फिर | Asks which Ramesh, then gives that balance |
| 9 | तिवारी जी को 1500 और दे दूं | Lend check, then asks before adding credit |
| 10 | कौन लेट है | Lists late payers |
| 11 | Aaj ka hisaab | Today's summary |
| 12 | Sunita ne 300 diye | Confirms a Rs 300 payment |
| 13 | शर्मा जी का कितना बाकी है | Sharma ji's balance |
| 14 | Hazar रुपए का ट्रांजैक्शन कैश में हुआ | Confirms a Rs 1,000 cash sale |
| 15 | Ramesh ko 500 udhaar | Asks which Ramesh, then confirms credit |
| 16 | Ramesh ne 500 diye | Asks which Ramesh, then confirms payment |
| 17 | Gupta ji ko yaad dila do | Prepares a reminder for Gupta ji |
| 18 | Naya customer Rahul Sharma | Opens a new customer card |

More: `Tiwari ji ki limit 5000 rakho`, `Late walon ko yaad dila do`, `Mohan ko 200 udhaar`.

## How it works
```
Voice -> Browser speech recognition -> Rule-based parser -> Confirm card
      -> Express API -> SQLite -> Spoken and on-screen reply
```
- The parser handles Devanagari and Roman text, and spoken numbers such as "dedh sau" or "teen sau chalis".
- Amounts, balances and advice are calculated by code.
- In Docker, one container serves both the app and the API. Data is kept in a Docker volume.

## Tech stack
React and Vite, plain CSS, Node.js and Express, SQLite (better-sqlite3), browser speech recognition and synthesis, Docker.

## Project structure
```
VaaniBiz/
  Dockerfile              Builds the app, then runs the server
  docker-compose.yml      One-command start
  client/
    src/
      App.jsx             Main screen and conversation flow
      main.jsx            React entry point
      components/         ActionCard, Reminders
      hooks/useSpeech.js  Microphone and spoken replies
      services/
        parser.js         Detects intent and customer
        numbers.js        Spoken numbers to digits
        replies.js        Reply sentences
        reminders.js      WhatsApp and UPI links
        api.js            Server requests
      styles/app.css
    tests/parser.test.js
    vite.config.js
  server/
    src/
      index.js            Express server
      config/database.js  SQLite connection
      database/init.js    Tables, rules and sample data
      services/ledger.js  Ledger logic and validation
      routes/             customer, dashboard, entries
```

## API
| Method and path | Purpose |
|---|---|
| GET `/health` | Server status |
| GET `/api/dashboard` | Totals and recent entries |
| GET `/api/customers` | All customers with balances |
| GET `/api/customers/:id` | One customer with history |
| POST `/api/customers` | Add a customer (`name`, optional `tag`, `phone`) |
| POST `/api/customers/:id/limit` | Set a limit (`limit`) |
| POST `/api/entries` | Add `CREDIT`, `PAYMENT` or `CASH_SALE` (`type`, `amount`, `customerId`) |
| POST `/api/entries/:id/reverse` | Reverse an entry |

Every POST also needs `confirmationMethod`: `voice` or `tap`. Cash sales have no `customerId`.

## Tests
```bash
cd client
node --test tests/*.test.js
```

## Troubleshooting
| Problem | Fix |
|---|---|
| Mic does not work | Use Chrome, allow the microphone, open via `localhost` or HTTPS. You can always type |
| No Hindi voice | Your device may lack a Hindi voice. The reply is shown on screen |
| Command not understood | Use one action per sentence, with the customer's name and the amount |
| "Server is not reachable" | Check that the server or container is running |

## Current limits
- Customers, balances and payment delays are sample data. Delay is not yet calculated from history, and new customers start at 0 days.
- Spoken replies are in Hindi only.
- "Cash sale and udhaar" in one sentence must be said separately.
- A new name saved in Roman script is matched in Roman only (and the same for Devanagari). Similar names may prompt a "which one?" question.
- Payments larger than the balance are rejected.
- There is no login, offline entry or backup. Do not enter real customer data on a public demo.
- Browser speech recognition may send audio to an online service.
- The UPI link may appear as plain text in WhatsApp.

## Author
Dipanshu Katole ([DipanshuK04](https://github.com/DipanshuK04))
