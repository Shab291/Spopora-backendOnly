import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import userAuth from "../middleware/userAuth.js";
import {
  allOrders,
  placeOrderCOD,
  placeOrderStripe,
  updateStatus,
  userOrders,
  verifyStripe,
  getRevenueStats,
} from "../controllers/orderController.js";

const orderRouter = express.Router();

//For Admin
orderRouter.post("/list", adminAuth, allOrders);
orderRouter.post("/status", adminAuth, updateStatus);
orderRouter.get("/getRevenueStats", adminAuth, getRevenueStats);

//For Payments
orderRouter.post("/place/cod", placeOrderCOD); // No authentication for COD
orderRouter.post("/place/stripe", userAuth, placeOrderStripe); // Authentication required for Stripe

//For User Orders (Authenticated)
orderRouter.post("/userorders", userAuth, userOrders);

//For Verify Stripe Order
orderRouter.post("/verifyStripe", verifyStripe); // Can be used by both authenticated and guest users

export default orderRouter;
