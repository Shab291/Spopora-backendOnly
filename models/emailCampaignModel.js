import mongoose from "mongoose";

const emailCampaignSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    images: [
      {
        publicId: {
          type: String,
          required: true,
        },
        alt: {
          type: String,
          default: "",
        },
        options: {
          width: { type: Number, default: 600 },
          quality: { type: String, default: "auto" },
          fetch_format: { type: String, default: "auto" },
        },
      },
    ],
    templateType: {
      type: String,
      enum: ["basic", "promotional"],
      default: "basic",
    },
    status: {
      type: String,
      enum: ["draft", "scheduled", "sending", "sent", "partial", "failed"],
      default: "draft",
    },
    scheduledFor: {
      type: Date,
    },
    sentAt: {
      type: Date,
    },
    recipients: {
      type: Number,
      default: 0,
    },
    sent: {
      type: Number,
      default: 0,
    },
    failed: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    opens: {
      type: Number,
      default: 0,
    },
    clicks: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index for better query performance
emailCampaignSchema.index({ status: 1, scheduledFor: 1 });
emailCampaignSchema.index({ createdBy: 1, createdAt: -1 });

const emailCampaignModel =
  mongoose.models.emailCampaign ||
  mongoose.model("emailCampaign", emailCampaignSchema);

export default emailCampaignModel;
