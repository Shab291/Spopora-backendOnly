import userModel from "../models/userModel.js";
import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  sendOTPEmail,
  sendPasswordResetSuccessEmail,
} from "../utils/otpEmail.js";

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET);
};

//Register/Login Functionality

//Controller function for user login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User doesn't exists" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (isMatch) {
      const token = createToken(user.id);
      res.json({
        success: true,
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
        },
      });
    } else {
      res.json({ success: false, message: "Invalid Credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for user register
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    //checking if user already exists
    const exists = await userModel.findOne({ email });
    if (exists) {
      return res.json({ success: false, message: "User already exists" });
    }

    //Validate Password and checking password strength
    if (!validator.isEmail(email)) {
      return res.json({
        success: false,
        message: "Pease enter valid email address",
      });
    }

    if (password.length < 8) {
      return res.json({
        success: false,
        message: "please enter a strong Password",
      });
    }

    //Hashing User Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new userModel({
      name: name,
      email: email,
      password: hashedPassword,
    });

    const user = await newUser.save();

    const token = createToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// get user list

const getAllUsers = async (req, res) => {
  try {
    // Optional: Get query parameters for filtering
    const { filter } = req.query;
    let query = {};

    // Example: Filter by users who have cart data
    if (filter === "withCart") {
      query = { cartData: { $exists: true, $ne: {} } };
    }
    // Add more filter conditions as needed

    const userCount = await userModel.countDocuments(query);

    const latestUser = await userModel
      .findOne()
      .sort({ createdAt: -1 })
      .select("createdAt");

    const latestRegistration = latestUser ? latestUser.createdAt : null;

    res.status(200).json({
      success: true,
      count: userCount,
      latestRegistration: latestRegistration,
      filters: filter || "all",
      message: `Total users${filter ? ` (filtered)` : ""}: ${userCount}`,
      message:
        `Total users${filter ? ` (filtered)` : ""}: ${userCount}. ` +
        (latestRegistration
          ? `Latest registration: ${latestRegistration}`
          : "No users found"),
    });
  } catch (error) {
    console.error("Error getting user count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve user count",
      error: error.message,
    });
  }
};
//Forget Password Functionality
// Generate OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Controller function for forgot password - send OTP
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    // Check if user exists
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({
        success: false,
        message: "User with this email does not exist",
      });
    }

    // If user found than Generate OTP
    const otpCode = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save OTP to user
    user.otp = {
      code: otpCode,
      expiresAt: otpExpires,
    };

    await user.save({ validateBeforeSave: false });

    // Send OTP via email
    await sendOTPEmail(email, otpCode);

    res.json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: "Error sending OTP. Please try again later.",
    });
  }
};

// Controller function for OTP verification
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    // Find user by email
    const user = await userModel.findOne({ email: email.trim() });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    // Check if OTP exists
    if (!user.otp || !user.otp.code || !user.otp.expiresAt) {
      return res.json({
        success: false,
        message: "OTP has expired or is invalid",
      });
    }

    // Check if OTP has expired
    if (new Date(user.otp.expiresAt) < Date.now()) {
      user.otp = undefined;
      await user.save({ validateBeforeSave: false });
      return res.json({ success: false, message: "OTP has expired" });
    }

    // Check if OTP is correct
    if (user.otp.code !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: "OTP verified successfully" });
    // OTP is correct and not expired
    user.otp = undefined; // Clear OTP
  } catch (error) {
    console.error("OTP verification error:", error);
    res.status(500).json({ success: false, message: "Error verifying OTP" });
  }
};

// Controller function for reset password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // Validate input
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP, and new password are required",
      });
    }

    // Find user by email
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Check if OTP exists and is valid
    if (!user.otp || !user.otp.code || !user.otp.expiresAt) {
      return res.json({
        success: false,
        message: "OTP has expired or is invalid",
      });
    }

    // Check if OTP has expired
    if (new Date(user.otp.expiresAt).getTime() < Date.now()) {
      user.otp = undefined;
      await user.save({ validateBeforeSave: false });
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired" });
    }

    // Verify OTP
    if (user.otp.code !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // Validate new password
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and clear OTP
    user.password = hashedPassword;
    user.otp = undefined;
    await user.save();

    // Send success email
    await sendPasswordResetSuccessEmail(email);

    res
      .status(200)
      .json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res
      .status(500)
      .json({ success: false, message: "Error resetting password" });
  }
};

export {
  loginUser,
  registerUser,
  getAllUsers,
  forgotPassword,
  verifyOTP,
  resetPassword,
};
