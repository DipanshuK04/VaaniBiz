# VaaniBiz

A voice-first udhaar (credit) ledger for kirana shops. Speak in Hindi or Hinglish, check the confirm card, then say "haan".

## Run it
Requires Docker. No API keys are needed.

    docker compose up --build

Open http://localhost:3000 in Chrome and allow the microphone. If voice is unavailable, type in the text box.

## Try these
| Say or type | What happens |
|---|---|
| Ramesh ko 340 udhaar | Asks which Ramesh, then confirms |
| Sunita ne 300 diye | Records a payment |
| Tiwari ji ko 1500 aur de doon? | Shows balance, delay and limit |
| 500 cash sale | Records a cash sale |
| Kaun late hai? | Lists late payers |
| Aaj ka hisaab | Today's summary |
| Galat hai | Reverses the last entry, after confirmation |

## How it works
Browser speech recognition, then a rule-based parser (no LLM), then a confirm step, an Express API and SQLite. Replies use browser speech synthesis. The ledger is append-only: corrections are new reversal entries.

Customers and balances are sample data. Browser speech recognition may send audio to the browser vendor's online service.

## Current limits
Replies are in Hindi only. Adding customers, setting limits by voice and reminders are not built yet.

## Development
    cd server && npm install && node src/index.js
    cd client && npm install && npm run dev
    cd client && node --test tests/*.test.js

To reset the sample data in Docker: `docker compose down -v`
