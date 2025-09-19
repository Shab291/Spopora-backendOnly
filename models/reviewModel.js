import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, required: true, min: 1, max: 5 },
    name: { type: String, default: "Anonymous", required: false },
    email: { type: String, required: false, lowercase: true },
    comment: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for better query performance
reviewSchema.index({ createdAt: -1 });

const reviewModel =
  mongoose.model.review || mongoose.model("Review", reviewSchema);

export default reviewModel;
