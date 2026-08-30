import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  updateProduct,
} from "../controllers/product.controller.js";

import { verifyJWT, checkRole } from "../middleware/verifyJWT.js";
import { upload } from "../middleware/multer.middleware.js";

const router = Router();

/*
|--------------------------------------------------------------------------
| Public Product Routes
|--------------------------------------------------------------------------
*/

// Get all products
router.get("/", getAllProducts);

// Get single product
router.get("/:id", getProductById);

/*
|--------------------------------------------------------------------------
| Admin Product Routes
|--------------------------------------------------------------------------
*/

// Create product
router.post(
  "/",
  verifyJWT,
  checkRole,
  upload.array("images", 5),
  createProduct,
);

// Update product
router.patch(
  "/:id",
  verifyJWT,
  checkRole,
  upload.array("images", 5),
  updateProduct,
);

// Delete product
router.delete("/:id", verifyJWT, checkRole, deleteProduct);

export default router;
