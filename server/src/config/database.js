import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// server/data, kept apart from source code so a Docker volume can be mounted here
const dataDir = path.join(__dirname, "../../data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "vaanibiz.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export default db;
