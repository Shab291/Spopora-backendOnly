import jwt from "jsonwebtoken";
import adminModel from "../models/adminModel.js";

const adminAuth = async (req, res, next) => {
  try {
    // Extract token from headers
    const { token } = req.headers;

    if (!token) {
      return res.status(404).json({
        success: false,
        message: "Not Authorized, Login failed",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find admin in database using the decoded adminId
    const admin = await adminModel.findById(decoded.adminId);

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message:
          "Not Authorized, Login failed - Admin account not found or inactive",
      });
    }

    // Add admin to request object
    req.user = {
      id: admin._id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      isAdmin: true,
    };

    next();
  } catch (error) {
    console.log("Admin auth error:", error.message);
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Not Authorized, Invalid token",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Not Authorized, Token expired",
      });
    }

    res.status(500).json({
      success: false,
      message: "Server error during authentication",
    });
  }
};

export default adminAuth;
