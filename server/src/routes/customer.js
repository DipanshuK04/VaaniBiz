import express from "express";
import { listCustomers, getCustomer, getHistory } from "../services/ledger.js";

const router = express.Router();

router.get("/", (req, res) => {
  const data = listCustomers();
  res.json({ success: true, count: data.length, data });
});

router.get("/:id", (req, res) => {
  const customer = getCustomer(Number(req.params.id));
  res.json({ success: true, data: { ...customer, transactions: getHistory(customer.id) } });
});

export default router;
