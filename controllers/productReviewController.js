import productReviewModel from "../models/productReviewModel.js";
import productModel from "../models/productModel.js";
import mongoose from "mongoose";

//Create a New Product Review
const createProductReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const userId = req.user._id;
    const userName = req.user.name || "Customer"; // Fallback for name

    // Check if product exists
    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product Not Found.",
      });
    }

    //Check if User already review this product
    const existingReview = await productReviewModel.findOne({
      productId,
      userId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    //Create a new Review
    const productReview = new productReviewModel({
      productId,
      userId,
      userName,
      rating,
      comment,
    });

    await productReview.save();

    // Update product rating average
    await updateProductRating(productId);

    res.status(201).json({
      success: true,
      message: "Review added successfully.",
      productReview,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// Get reviews for a product
const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const productReviews = await productReviewModel
      .find({ productId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalReviews = await productReviewModel.countDocuments({ productId });
    const averageRating = await calculateAverageRating(productId);

    res.json({
      success: true,
      productReviews,
      totalReviews,
      averageRating,
      totalPages: Math.ceil(totalReviews / limit),
      currentPage: page,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

//Updating the Product Rating Controller
const updateProductRating = async (productId) => {
  const result = await productReviewModel.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: "$productId", averageRating: { $avg: "$rating" } } },
  ]);

  const averageRating = result.length > 0 ? result[0].averageRating : 0;

  await productModel.findByIdAndUpdate(productId, {
    rating: parseFloat(averageRating.toFixed(1)),
    reviewCount: await productReviewModel.countDocuments({ productId }),
  });
};

// Calculate average rating
const calculateAverageRating = async (productId) => {
  const result = await productReviewModel.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: "$productId", averageRating: { $avg: "$rating" } } },
  ]);

  return result.length > 0 ? parseFloat(result[0].averageRating.toFixed(1)) : 0;
};

export { createProductReview, getProductReviews };
