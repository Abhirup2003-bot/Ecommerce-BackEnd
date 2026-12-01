import { Router } from "express";
import {
  getPaymentByOrder,
  confirmDemoPayment,
} from "../controllers/payment.controller.js";

import { verifyJWT } from "../middleware/verifyJWT.js";

const router = Router();

router.use(verifyJWT);

router.get("/:orderId", getPaymentByOrder);
router.post("/:orderId/confirm", confirmDemoPayment);

export default router;
