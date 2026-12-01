import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/order.controller.js";

import { verifyJWT, checkRole } from "../middleware/verifyJWT.js";

const router = Router();

router.use(verifyJWT);

router.post("/create", createOrder);
router.get("/my-orders", getMyOrders);
router.get("/admin/all", checkRole, getAllOrders);
router.patch("/admin/:id/status", checkRole, updateOrderStatus);
router.get("/:id", getOrderById);
router.patch("/:id/cancel", cancelOrder);

export default router;
