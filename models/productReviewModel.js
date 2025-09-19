import mongoose from "mongoose";

const productReviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "product",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      required: true,
      trim: true,
    },
    userName: {
      type: String,
      required: true,
    },
  },

  { timestamps: true }
);

// Prevent duplicate reviews from the same user for the same product
productReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

const productReviewModel =
  mongoose.models.productReview ||
  mongoose.model("productReview", productReviewSchema);

export default productReviewModel;
