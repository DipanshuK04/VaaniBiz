import express from "express";
import { getDashboard } from "../services/ledger.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json({ success: true, data: getDashboard() });
});

export default router;
