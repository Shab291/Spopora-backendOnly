import { v2 as cloudinary } from "cloudinary";

/**
 * Upload multiple images to Cloudinary
 * @param {Array} images - Array of image files from multer
 * @param {Object} options - Cloudinary upload options
 * @returns {Promise<Array>} - Array of secure URLs
 */
const uploadImagesToCloudinary = async (images, options = {}) => {
  try {
    if (!images || images.length === 0) {
      return ["https://placehold.co/600x400?text=No-Image"];
    }

    const uploadPromises = images.map(async (image) => {
      // If image is already a URL (from previous uploads), return it
      if (typeof image === "string" && image.startsWith("http")) {
        return image;
      }

      // Upload new image to Cloudinary
      const result = await cloudinary.uploader.upload(image.path, {
        resource_type: "image",
        fetch_format: "auto",
        quality: "auto",
        ...options,
      });
      return result.secure_url;
    });

    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error("Error uploading images to Cloudinary:", error);
    throw new Error("Failed to upload images");
  }
};

/**
 * Extract images from request files with dynamic field names
 * @param {Object} files - req.files object from multer
 * @param {Array} fieldNames - Array of expected field names
 * @returns {Array} - Array of image files
 */
const extractImagesFromRequest = (
  files,
  fieldNames = ["image1", "image2", "image3", "image4"]
) => {
  const images = fieldNames
    .map((field) => files?.[field]?.[0])
    .filter((item) => item !== undefined && item !== null);

  return images;
};

/**
 * Handle mixed image updates (keep existing, add new, replace specific ones)
 * @param {Array} existingImages - Current images array from database
 * @param {Array} newImages - New images from request
 * @param {Array} uploadedUrls - URLs of newly uploaded images
 * @returns {Array} - Updated images array
 */
const mergeImageArrays = (
  existingImages = [],
  newImages = [],
  uploadedUrls = []
) => {
  let updatedImages = [...existingImages];

  // Replace or add new images
  newImages.forEach((img, index) => {
    if (img && index < updatedImages.length) {
      // Replace existing image at this position
      updatedImages[index] = uploadedUrls[index];
    } else if (img) {
      // Add new image
      updatedImages.push(uploadedUrls[index]);
    }
  });

  return updatedImages;
};

export { uploadImagesToCloudinary, extractImagesFromRequest, mergeImageArrays };
