import { Router } from "express";

import {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "../controller/cart.controller.js";

import { verifyJWT } from "../middleware/verifyJWT.js";

const router = Router();

router.use(verifyJWT);

router
  .route("/")
  .get(getCart)
  .post(addToCart)
  .delete(clearCart);

router
  .route("/:productId")
  .patch(updateCartItem)
  .delete(removeCartItem);

export default router;