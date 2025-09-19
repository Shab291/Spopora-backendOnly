import express from "express";
import {
  createReview,
  getReviews,
  getReviewStats,
} from "../controllers/reviewController.js";

const reviewRouter = express.Router();

reviewRouter.post("/", createReview);
reviewRouter.get("/", getReviews);
reviewRouter.get("/stats", getReviewStats);

export default reviewRouter;
