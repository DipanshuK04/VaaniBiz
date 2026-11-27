import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { initializeDatabase } from "./database/init.js";
import { LedgerError } from "./services/ledger.js";
import customerRoutes from "./routes/customer.js";
import dashboardRoutes from "./routes/dashboard.js";
import entryRoutes from "./routes/entries.js";

dotenv.config();
initializeDatabase();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Welcome to VaaniBiz API", status: "Running" });
});

app.use("/api/customers", customerRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/entries", entryRoutes);

// Errors thrown in any route end up here
app.use((error, req, res, next) => {
  const status = error instanceof LedgerError ? error.status : error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    success: false,
    message: status >= 500 ? "Something went wrong" : error.message,
  });
});

// Server startup
app.listen(PORT, () => {
  console.log(`VaaniBiz server running on port ${PORT}`);
});
