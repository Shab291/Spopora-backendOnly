import nodemailer from "nodemailer";
import { v2 as cloudinary } from "cloudinary";
import newsLetterModel from "../models/newsLetterModel.js";
import emailCampaignModel from "../models/emailCampaignModel.js";
import orderModel from "../models/orderModel.js";

// Create Nodemailer transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

// Send single email
const sendEmail = async (to, subject, html) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    };

    const result = await transporter.sendMail(mailOptions);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
};

// Send bulk emails with rate limiting
const sendBulkEmails = async (
  emails,
  subject,
  html,
  batchSize = 10,
  delay = 1000
) => {
  const results = {
    sent: 0,
    failed: 0,
    details: [],
  };

  // Process emails in batches
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    const batchPromises = batch.map((email) =>
      sendEmail(email, subject, html).then((result) => {
        if (result.success) {
          results.sent++;
        } else {
          results.failed++;
        }
        results.details.push({ email, ...result });
        return result;
      })
    );

    // Wait for current batch to complete
    await Promise.all(batchPromises);

    // Add delay between batches to avoid rate limiting
    if (i + batchSize < emails.length) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  return results;
};

// Helper function to get Cloudinary image URL with transformations
const getCloudinaryImage = (publicId, options = {}) => {
  const defaultOptions = {
    width: 600,
    quality: "auto",
    fetch_format: "auto",
  };

  const transformOptions = { ...defaultOptions, ...options };
  return cloudinary.url(publicId, transformOptions);
};

// Upload images to Cloudinary
const uploadImagesToCloudinary = async (images) => {
  try {
    if (!images || images.length === 0) {
      return [{ secure_url: "https://placehold.co/600x400?text=No-Image" }];
    }

    const uploadPromises = images.map(async (image) => {
      // Check if image is already a Cloudinary URL (from previous uploads)
      if (image.secure_url) return image;

      // Upload new image to Cloudinary
      const result = await cloudinary.uploader.upload(image.path, {
        resource_type: "image",
        folder: "email_campaigns",
      });

      return {
        publicId: result.public_id,
        secure_url: result.secure_url,
        alt: image.alt || "Promotional image",
      };
    });

    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error("Error uploading images to Cloudinary:", error);
    throw new Error("Failed to upload images");
  }
};

// Generate Email template with Cloudinary image support
const generateEmailTemplate = (content, images = [], unsubscribeLink = "#") => {
  // Process content to replace image placeholders with Cloudinary URLs
  let processedContent = content;

  if (images && images.length > 0) {
    images.forEach((image, index) => {
      const cloudinaryUrl = image.secure_url;
      processedContent = processedContent.replace(
        new RegExp(`\\[image:${index}\\]`, "g"),
        `<img src="${cloudinaryUrl}" alt="${
          image.alt || "Promotional image"
        }" style="max-width: 100%; height: auto; border-radius: 8px; margin: 15px 0;" />`
      );
    });
  }

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Email Template</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 0;
          background-color: #f4f4f4;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          padding: 0;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          overflow: hidden;
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 30px 20px;
          text-align: center;
          color: white;
        }
        .header h1 {
          margin: 0;
          font-size: 28px;
          font-weight: bold;
        }
        .header p {
          margin: 10px 0 0;
          opacity: 0.9;
        }
        .content {
          padding: 30px;
        }
        .promo-section {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          color: white;
          padding: 20px;
          text-align: center;
          margin: 20px 0;
          border-radius: 8px;
        }
        .cta-button {
          display: inline-block;
          padding: 15px 30px;
          background-color: #ff6b6b;
          color: white;
          text-decoration: none;
          border-radius: 50px;
          font-weight: bold;
          margin: 20px 0;
          transition: background-color 0.3s ease;
        }
        .cta-button:hover {
          background-color: #ee5a52;
        }
        .image-container {
          text-align: center;
          margin: 25px 0;
        }
        .image-container img {
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 20px;
          margin: 30px 0;
        }
        .feature {
          text-align: center;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 8px;
        }
        .feature-icon {
          font-size: 2em;
          margin-bottom: 15px;
          color: #667eea;
        }
        .footer {
          background-color: #2d3748;
          color: #cbd5e0;
          padding: 30px;
          text-align: center;
        }
        .social-links {
          margin: 20px 0;
        }
        .social-links a {
          color: #cbd5e0;
          margin: 0 10px;
          text-decoration: none;
          font-size: 14px;
        }
        .unsubscribe {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #4a5568;
        }
        .unsubscribe a {
          color: #cbd5e0;
          text-decoration: underline;
        }
        @media (max-width: 600px) {
          .container {
            margin: 10px;
            border-radius: 0;
          }
          .content {
            padding: 20px;
          }
          .features {
            grid-template-columns: 1fr;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✨ Special Offer Inside!</h1>
          <p>Exclusive deals just for our valued subscribers</p>
        </div>
        
        <div class="content">
          <!-- Main promotional image -->
          ${
            images && images.length > 0
              ? `
            <div class="image-container">
              <img src="${images[0].secure_url}" 
                   alt="${images[0].alt || "Main promotion"}" 
                   style="max-width: 100%; height: auto;">
            </div>
          `
              : ""
          }
          
          <!-- Email content -->
          ${processedContent}
          
          <!-- Promotional section -->
          <div class="promo-section">
            <h2 style="margin: 0 0 15px 0;">🚀 Limited Time Offer!</h2>
            <p style="margin: 0; opacity: 0.9;">Don't miss out on our exclusive deals. Shop now and save big!</p>
            <a href="https://yourwebsite.com/shop" class="cta-button">Shop Now →</a>
          </div>
          
          <!-- Features grid -->
          <div class="features">
            <div class="feature">
              <div class="feature-icon">🚚</div>
              <h3>Free Shipping</h3>
              <p>On all orders over $50</p>
            </div>
            <div class="feature">
              <div class="feature-icon">💯</div>
              <h3>Quality Guarantee</h3>
              <p>30-day money back guarantee</p>
            </div>
            <div class="feature">
              <div class="feature-icon">🔒</div>
              <h3>Secure Payment</h3>
              <p>Your data is always protected</p>
            </div>
          </div>
        </div>
        
        <div class="footer">
          <div class="social-links">
            <a href="https://facebook.com/yourpage">Facebook</a> • 
            <a href="https://instagram.com/yourpage">Instagram</a> • 
            <a href="https://twitter.com/yourpage">Twitter</a>
          </div>
          <p>&copy; ${new Date().getFullYear()} Your Company Name. All rights reserved.</p>
          <p>123 Business Street, City, State 12345</p>
          <div class="unsubscribe">
            <p>
              <a href="${unsubscribeLink}">Unsubscribe from our emails</a> | 
              <a href="https://yourwebsite.com/preferences">Update preferences</a>
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Generate promotional email template with multiple images
const generatePromotionalTemplate = (promoData) => {
  const {
    title = "Special Offer!",
    subtitle = "Don't miss out on these amazing deals",
    mainContent,
    images = [],
    ctaText = "Shop Now",
    ctaLink = "https://yourwebsite.com",
    unsubscribeLink = "#",
  } = promoData;

  const mainImage = images.length > 0 ? images[0] : null;
  const additionalImages = images.slice(1);

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow: hidden; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px 20px; text-align: center; color: white; }
        .content { padding: 30px; }
        .promo-section { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
        .cta-button { display: inline-block; padding: 15px 30px; background-color: #ff6b6b; color: white; text-decoration: none; border-radius: 50px; font-weight: bold; margin: 20px 0; transition: background-color 0.3s ease; }
        .cta-button:hover { background-color: #ee5a52; }
        .image-container { text-align: center; margin: 25px 0; }
        .image-container img { border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 30px 0; }
        .feature { text-align: center; padding: 20px; background: #f8f9fa; border-radius: 8px; }
        .feature-icon { font-size: 2em; margin-bottom: 15px; color: #667eea; }
        .footer { background-color: #2d3748; color: #cbd5e0; padding: 30px; text-align: center; }
        .social-links { margin: 20px 0; }
        .social-links a { color: #cbd5e0; margin: 0 10px; text-decoration: none; font-size: 14px; }
        .unsubscribe { margin-top: 20px; padding-top: 20px; border-top: 1px solid #4a5568; }
        .unsubscribe a { color: #cbd5e0; text-decoration: underline; }
        @media (max-width: 600px) {
          .container { margin: 10px; border-radius: 0; }
          .content { padding: 20px; }
          .features { grid-template-columns: 1fr; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${title}</h1>
          <p>${subtitle}</p>
        </div>
        
        <div class="content">
          ${
            mainImage
              ? `
            <div class="image-container">
              <img src="${mainImage.secure_url}" 
                   alt="${mainImage.alt || "Main promotion"}" 
                   style="max-width: 100%; height: auto;">
            </div>
          `
              : ""
          }
          
          ${mainContent}
          
          ${
            additionalImages.length > 0
              ? `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; margin: 25px 0;">
              ${additionalImages
                .map(
                  (image, index) => `
                <img src="${image.secure_url}" 
                     alt="${image.alt || `Promo image ${index + 1}`}" 
                     style="max-width: 100%; height: auto; border-radius: 8px;">
              `
                )
                .join("")}
            </div>
          `
              : ""
          }
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${ctaLink}" class="cta-button">${ctaText} →</a>
          </div>
        </div>
        
        <div class="footer">
          <div class="social-links">
            <a href="https://facebook.com/yourpage">Facebook</a> • 
            <a href="https://instagram.com/yourpage">Instagram</a> • 
            <a href="https://twitter.com/yourpage">Twitter</a>
          </div>
          <p>&copy; ${new Date().getFullYear()} Your Company Name. All rights reserved.</p>
          <p>123 Business Street, City, State 12345</p>
          <div class="unsubscribe">
            <p>
              <a href="${unsubscribeLink}">Unsubscribe from our emails</a> | 
              <a href="https://yourwebsite.com/preferences">Update preferences</a>
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Controller functions

// Get all newsletter subscribers
const getSubscribers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;

    const query = search
      ? { email: { $regex: search, $options: "i" }, isActive: true }
      : { isActive: true };

    const subscribers = await newsLetterModel
      .find(query)
      .sort({ subscribedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await newsLetterModel.countDocuments(query);

    res.json({
      success: true,
      subscribers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Error fetching subscribers:", error);
    res
      .status(500)
      .json({ success: false, message: "Error fetching subscribers" });
  }
};

// Create email campaign with image upload to Cloudinary
const createCampaign = async (req, res) => {
  try {
    const { subject, content, scheduledFor, templateType } = req.body;

    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const userId = req.user.id;

    // Handle file uploads if any
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImagesToCloudinary(req.files);
    } else if (req.body.images) {
      // If images are already uploaded (from previous campaigns)
      images = JSON.parse(req.body.images);
    }

    const campaign = new emailCampaignModel({
      subject,
      content,
      images,
      templateType: templateType || "basic",
      scheduledFor: scheduledFor || null,
      status: scheduledFor ? "scheduled" : "draft",
      createdBy: userId,
    });

    await campaign.save();
    res.json({ success: true, campaign });
  } catch (error) {
    console.error("Error creating campaign:", error);
    res
      .status(500)
      .json({ success: false, message: "Error creating campaign" });
  }
};

// Get campaign by ID
const getCampaignById = async (req, res) => {
  try {
    const campaign = await emailCampaignModel
      .findById(req.params.id)
      .populate("createdBy", "name email");

    if (!campaign) {
      return res
        .status(404)
        .json({ success: false, message: "Campaign not found" });
    }

    res.json({ success: true, campaign });
  } catch (error) {
    console.error("Error fetching campaign:", error);
    res
      .status(500)
      .json({ success: false, message: "Error fetching campaign" });
  }
};

// Update campaign
const updateCampaign = async (req, res) => {
  try {
    const { subject, content, scheduledFor, templateType } = req.body;

    // Handle file uploads if any
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImagesToCloudinary(req.files);
    } else if (req.body.images) {
      // If images are already uploaded (from previous campaigns)
      images = JSON.parse(req.body.images);
    }

    const campaign = await emailCampaignModel.findByIdAndUpdate(
      req.params.id,
      {
        subject,
        content,
        images,
        templateType: templateType || "basic",
        scheduledFor: scheduledFor || null,
        status: scheduledFor ? "scheduled" : "draft",
      },
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return res
        .status(404)
        .json({ success: false, message: "Campaign not found" });
    }

    res.json({ success: true, campaign });
  } catch (error) {
    console.error("Error updating campaign:", error);
    res
      .status(500)
      .json({ success: false, message: "Error updating campaign" });
  }
};

// Delete campaign
const deleteCampaign = async (req, res) => {
  try {
    const campaign = await emailCampaignModel.findByIdAndDelete(req.params.id);

    if (!campaign) {
      return res
        .status(404)
        .json({ success: false, message: "Campaign not found" });
    }

    res.json({ success: true, message: "Campaign deleted successfully" });
  } catch (error) {
    console.error("Error deleting campaign:", error);
    res
      .status(500)
      .json({ success: false, message: "Error deleting campaign" });
  }
};

// Send test email
const sendTestEmail = async (req, res) => {
  try {
    const { subject, content, testEmail, templateType } = req.body;

    // Handle file uploads if any
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadImagesToCloudinary(req.files);
    } else if (req.body.images) {
      // If images are already uploaded (from previous campaigns)
      images = JSON.parse(req.body.images);
    }

    let htmlContent;

    if (templateType === "promotional" && images && images.length > 0) {
      // Use promotional template with images
      const promoData = {
        title: subject,
        subtitle: "Exclusive offer for our subscribers",
        mainContent: content,
        images: images,
        ctaText: "Shop Now",
        ctaLink: "https://yourwebsite.com",
        unsubscribeLink: "https://yourwebsite.com/unsubscribe",
      };
      htmlContent = generatePromotionalTemplate(promoData);
    } else {
      // Use basic template with image support
      htmlContent = generateEmailTemplate(
        content,
        images,
        "https://yourwebsite.com/unsubscribe"
      );
    }

    const result = await sendEmail(testEmail, subject, htmlContent);

    if (result.success) {
      res.json({ success: true, message: "Test email sent successfully" });
    } else {
      res
        .status(500)
        .json({ success: false, message: "Failed to send test email" });
    }
  } catch (error) {
    console.error("Error sending test email:", error);
    res
      .status(500)
      .json({ success: false, message: "Error sending test email" });
  }
};

// Send bulk email campaign
const sendBulkCampaign = async (req, res) => {
  try {
    const { campaignId } = req.params;

    const campaign = await emailCampaignModel.findById(campaignId);
    if (!campaign) {
      return res
        .status(404)
        .json({ success: false, message: "Campaign not found" });
    }

    // Get all active subscribers
    const subscribers = await newsLetterModel.find({ isActive: true });
    const emails = subscribers.map((sub) => sub.email);

    campaign.recipients = emails.length;
    campaign.status = "sending";
    await campaign.save();

    // Generate appropriate email content based on template type
    let htmlContent;

    if (
      campaign.templateType === "promotional" &&
      campaign.images &&
      campaign.images.length > 0
    ) {
      // Use promotional template with images
      const promoData = {
        title: campaign.subject,
        subtitle: "Exclusive offer for our subscribers",
        mainContent: campaign.content,
        images: campaign.images,
        ctaText: "Shop Now",
        ctaLink: "https://yourwebsite.com",
        unsubscribeLink: "https://yourwebsite.com/unsubscribe",
      };

      htmlContent = generatePromotionalTemplate(promoData);
    } else {
      // Use basic template with image support
      htmlContent = generateEmailTemplate(
        campaign.content,
        campaign.images,
        "https://yourwebsite.com/unsubscribe"
      );
    }

    // Send emails
    const results = await sendBulkEmails(emails, campaign.subject, htmlContent);

    // Update campaign status
    campaign.sent = results.sent;
    campaign.failed = results.failed;
    campaign.status = results.failed > 0 ? "partial" : "sent";
    campaign.sentAt = new Date();
    await campaign.save();

    res.json({
      success: true,
      message: `Campaign sent successfully. Sent: ${results.sent}, Failed: ${results.failed}`,
      results,
    });
  } catch (error) {
    console.error("Error sending bulk campaign:", error);

    // Update campaign status to failed
    await emailCampaignModel.findByIdAndUpdate(campaignId, {
      status: "failed",
      sentAt: new Date(),
    });

    res
      .status(500)
      .json({ success: false, message: "Error sending bulk campaign" });
  }
};

// Get all campaigns
const getCampaigns = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const campaigns = await emailCampaignModel
      .find()
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate("createdBy", "name email");

    const total = await emailCampaignModel.countDocuments();

    res.json({
      success: true,
      campaigns,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Error fetching campaigns:", error);
    res
      .status(500)
      .json({ success: false, message: "Error fetching campaigns" });
  }
};

// Get campaign statistics
const getStats = async (req, res) => {
  try {
    const totalSubscribers = await newsLetterModel.countDocuments({
      isActive: true,
    });
    const totalCampaigns = await emailCampaignModel.countDocuments();
    const sentCampaigns = await emailCampaignModel.countDocuments({
      status: "sent",
    });
    const campaignsWithImages = await emailCampaignModel.countDocuments({
      images: { $exists: true, $not: { $size: 0 } },
    });

    const recentCampaigns = await emailCampaignModel
      .find()
      .sort({ sentAt: -1 })
      .limit(5);

    // Calculate engagement metrics
    const totalEmailsSent = await emailCampaignModel.aggregate([
      { $match: { status: "sent" } },
      { $group: { _id: null, totalSent: { $sum: "$sent" } } },
    ]);

    res.json({
      success: true,
      stats: {
        totalSubscribers,
        totalCampaigns,
        sentCampaigns,
        campaignsWithImages,
        totalEmailsSent: totalEmailsSent[0]?.totalSent || 0,
        recentCampaigns,
      },
    });
  } catch (error) {
    console.error("Error fetching campaign stats:", error);
    res
      .status(500)
      .json({ success: false, message: "Error fetching campaign stats" });
  }
};

export {
  getSubscribers,
  createCampaign,
  sendTestEmail,
  sendBulkCampaign,
  getCampaigns,
  getStats,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  getCloudinaryImage,
  generateEmailTemplate,
  generatePromotionalTemplate,
  uploadImagesToCloudinary,
};
