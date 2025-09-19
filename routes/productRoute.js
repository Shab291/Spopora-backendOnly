import express from "express";
import {
  addProduct,
  updateProduct,
  removeProduct,
  listProducts,
  singleProduct,
  productsByCategory,
} from "../controllers/productController.js";
import upload from "../middleware/multer.js";
import adminAuth from "../middleware/adminAuth.js";

const productRouter = express.Router();

// Add product (Admin only)
productRouter.post(
  "/add",
  adminAuth,
  upload.fields([
    { name: "image1", maxCount: 1 },
    { name: "image2", maxCount: 1 },
    { name: "image3", maxCount: 1 },
    { name: "image4", maxCount: 1 },
  ]),
  addProduct
);

// Update product (Admin only)
productRouter.put(
  "/update",
  adminAuth,
  upload.fields([
    { name: "image1", maxCount: 1 },
    { name: "image2", maxCount: 1 },
    { name: "image3", maxCount: 1 },
    { name: "image4", maxCount: 1 },
  ]),
  updateProduct
);

// Remove product (Admin only)
productRouter.post("/remove", adminAuth, removeProduct);

// Get single product (Public)
productRouter.post("/single", singleProduct);
productRouter.get("/single/:id", singleProduct);

// List all products (Public)
productRouter.get("/list", listProducts);

// Get products by category with filtering (Public)
productRouter.get("/category/:category", productsByCategory);

export default productRouter;
