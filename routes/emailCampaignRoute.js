import express from "express";
import {
  getSubscribers,
  createCampaign,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  sendTestEmail,
  sendBulkCampaign,
  getCampaigns,
  getStats,
} from "../controllers/emailCampaignController.js";
import adminAuth from "../middleware/adminAuth.js";
import upload from "../middleware/multer.js";

const emailCampaignRouter = express.Router();

// Campaign routes
emailCampaignRouter.get("/getAll", adminAuth, getCampaigns); // Get all campaigns
emailCampaignRouter.post(
  "/create",
  adminAuth,
  upload.array("images", 5),
  createCampaign
); // Create new campaign with image upload
emailCampaignRouter.get("/getStats", adminAuth, getStats); // Get campaign statistics

// Subscriber routes
emailCampaignRouter.get("/getSubscribers", adminAuth, getSubscribers); // Get all subscribers

emailCampaignRouter.get("/:id", adminAuth, getCampaignById); // Get campaign by ID
emailCampaignRouter.put(
  "/update",
  adminAuth,
  upload.array("images", 5),
  updateCampaign
); // Update campaign with image upload
emailCampaignRouter.delete("/:id", adminAuth, deleteCampaign); // Delete campaign
emailCampaignRouter.post("/:campaignId/send", adminAuth, sendBulkCampaign); // Send bulk campaign

emailCampaignRouter.post(
  "/sendTest",
  adminAuth,
  upload.array("images", 5),
  sendTestEmail
); // Send test email with image upload

export default emailCampaignRouter;
