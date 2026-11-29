import express from "express";
import { listCustomers, getCustomer, getHistory, addCustomer, setLimit } from "../services/ledger.js";

const router = express.Router();

router.get("/", (req, res) => {
  const data = listCustomers();
  res.json({ success: true, count: data.length, data });
});

router.get("/:id", (req, res) => {
  const customer = getCustomer(Number(req.params.id));
  res.json({ success: true, data: { ...customer, transactions: getHistory(customer.id) } });
});

router.post("/", (req, res) => {
  res.status(201).json({ success: true, data: addCustomer(req.body ?? {}) });
});

router.post("/:id/limit", (req, res) => {
  res.json({ success: true, data: setLimit(Number(req.params.id), req.body ?? {}) });
});

export default router;
