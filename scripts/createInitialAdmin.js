import mongoose from "mongoose";
import bcrypt from "bcrypt";
import adminModel from "../models/adminModel.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const createInitialAdmin = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB successfully");

    // Check if admin already exists using env variable
    const existingAdmin = await adminModel.findOne({
      email: process.env.ADMIN_EMAIL,
    });

    if (existingAdmin) {
      console.log("✅ Admin already exists:", existingAdmin.email);
      process.exit(0);
    }

    // Validate that env variables exist
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASS) {
      console.error(
        "❌ Error: ADMIN_EMAIL or ADMIN_PASS not found in .env file"
      );
      process.exit(1);
    }

    // Hash the Password manually
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASS, salt);

    // Create initial admin using env variables
    const admin = new adminModel({
      email: process.env.ADMIN_EMAIL,
      password: hashedPassword,
      name: process.env.ADMIN_NAME || "Super Admin",
      role: "superadmin",
    });

    await admin.save();

    console.log("✅ Initial admin created successfully:");
    console.log("📧 Email:", process.env.ADMIN_EMAIL);
    console.log("🔑 Password:", process.env.ADMIN_PASS);
    console.log("👤 Name:", process.env.ADMIN_NAME || "Super Admin");
    console.log("🎯 Role: superadmin");
    console.log("\n⚠️  IMPORTANT: Change the password after first login!");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating admin:", error.message);
    process.exit(1);
  }
};

createInitialAdmin();
