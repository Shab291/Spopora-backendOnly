import express from "express";
import {
  createProductReview,
  getProductReviews,
} from "../controllers/productReviewController.js";
import userAuth from "../middleware/userAuth.js";

const productReviewRouter = express.Router();

productReviewRouter.post("/", userAuth, createProductReview);
productReviewRouter.get("/product/:productId", getProductReviews);

export default productReviewRouter;
