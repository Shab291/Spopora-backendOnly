import { v2 as cloudinary } from "cloudinary";

const connectCloudinary = async () => {
  cloudinary.config({
    cloud_name: process.env.CLOD_NAME,
    api_key: process.env.CLOD_API_KEY,
    api_secret: process.env.CLOD_API_SECRET,
    secure: true,
  });

  // Test the connection
  try {
    await cloudinary.api.ping();
    console.log("Cloudinary connection verified");
  } catch (error) {
    console.error("Cloudinary connection failed:", error);
    throw error;
  }
};

export default connectCloudinary;
