import { Router } from "express";
import {
  deleteUser,
  getAllUser,
  updateUser,
} from "../controller/auth.controller.js";
import { verifyJWT, checkRole } from "../middleware/verifyJWT.js";
import { upload } from "../middleware/multer.middleware.js";
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  updateProduct,
} from "../controller/product.controller.js";

const router = Router();

// user routes
router.route("/get-all-users").get(verifyJWT, checkRole, getAllUser);
router.route("/delete-user/:id").post(verifyJWT, checkRole, deleteUser);
router.route("/update-user/:id").patch(verifyJWT, checkRole, updateUser);

// Product routes
router
  .route("/create-product")
  .post(verifyJWT, checkRole, upload.array("images", 5), createProduct);
router
  .route("/update-product/:id")
  .patch(verifyJWT, checkRole, upload.array("images", 5), updateProduct);
router.route("/delete-product/:id").delete(verifyJWT, checkRole, deleteProduct);
router.route("/get-all-products").get(verifyJWT, checkRole, getAllProducts);

export default router;
