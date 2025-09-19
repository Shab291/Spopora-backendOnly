import express from "express";
import {
  addToCart,
  updateCart,
  removeFromCart,
  getUserCart,
  clearCart,
} from "../controllers/cartController.js";
import userAuth from "../middleware/userAuth.js";

const cartRouter = express.Router();

// Add to cart (User only)
cartRouter.post("/add", userAuth, addToCart);

// Update cart (User only)
cartRouter.post("/update", userAuth, updateCart);

// Remove from cart (User only)
cartRouter.post("/remove", userAuth, removeFromCart);

// Get user cart (User only)
cartRouter.post("/get", userAuth, getUserCart);

// Clear cart (User only)
cartRouter.post("/clear", userAuth, clearCart);

export default cartRouter;
