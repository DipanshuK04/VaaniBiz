import express from "express";
import { addEntry, reverseEntry } from "../services/ledger.js";

const router = express.Router();

router.post("/", (req, res) => {
  res.status(201).json({ success: true, data: addEntry(req.body ?? {}) });
});

router.post("/:id/reverse", (req, res) => {
  const data = reverseEntry(Number(req.params.id), req.body ?? {});
  res.status(201).json({ success: true, data });
});

export default router;
