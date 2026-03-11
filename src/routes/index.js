import express from "express";

import authRoutes from "./auth.js";
import transactionRoutes from "./transactions.js";
import analyticsRoutes from "./analytics.js";

import { verifyToken, allowRoles } from "../middleware/auth.js";
import { getCategories } from "../controllers/categoryController.js";
import { getUsers, updateUser, deleteUser } from "../controllers/userController.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/transactions", transactionRoutes);
router.use("/analytics", analyticsRoutes);

router.get("/categories", verifyToken, getCategories);


router.get("/users",       verifyToken, allowRoles("admin", "read-only"), getUsers);
router.put("/users/:id",   verifyToken, allowRoles("admin"), updateUser);
router.delete("/users/:id",verifyToken, allowRoles("admin"), deleteUser);

export default router;