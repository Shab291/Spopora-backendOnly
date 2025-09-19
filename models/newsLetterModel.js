import mongoose from "mongoose";

const newsletterSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true, // Already creates index
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      "Please enter a valid email",
    ],
  },
  subscribedAt: {
    type: Date,
    default: Date.now,
  },
  unsubscribedAt: {
    type: Date,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  preferences: {
    promotions: { type: Boolean, default: true },
    newsletters: { type: Boolean, default: true },
    updates: { type: Boolean, default: true },
  },
});

// Only this compound index is necessary
newsletterSchema.index({ isActive: 1, subscribedAt: -1 });

const newsLetterModel =
  mongoose.models.Newsletter || mongoose.model("Newsletter", newsletterSchema);

export default newsLetterModel;
