import express from "express";
import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction
} from "../controllers/transactionController.js";

import { verifyToken,allowRoles } from "../middleware/auth.js";
import { transactionLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.get("/",verifyToken,getTransactions);

router.post(
  "/",
  verifyToken,
  allowRoles("admin","user"),
  transactionLimiter,
  addTransaction
);

router.put(
  "/:id",
  verifyToken,
  allowRoles("admin","user"),
  updateTransaction
);

router.delete(
  "/:id",
  verifyToken,
  allowRoles("admin","user"),
  deleteTransaction
);

export default router;