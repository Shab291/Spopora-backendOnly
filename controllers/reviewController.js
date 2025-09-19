import reviewModel from "../models/reviewModel.js";

// Get all reviews with sorting options
const createReview = async (req, res) => {
  try {
    const { rating, name, email, comment } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({
        success: false,
        message: "Rating and comment are required",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const review = new reviewModel({
      rating,
      name: name || "Anonymous",
      email,
      comment,
    });

    await review.save();
    res.status(201).json({
      success: true,
      data: review,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// Get all reviews with sorting options
const getReviews = async (req, res) => {
  try {
    const { sortBy = "createdAt", order = "desc" } = req.query;
    const sortOptions = {};
    sortOptions[sortBy] = order === "desc" ? -1 : 1;

    const reviews = await reviewModel.find().sort(sortOptions);

    res.json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// Get review statistics
const getReviewStats = async (req, res) => {
  try {
    const stats = await reviewModel.aggregate([
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
          ratingDistribution: {
            $push: "$rating",
          },
        },
      },
    ]);

    if (stats.length === 0) {
      return res.json({
        success: true,
        data: {
          averageRating: 0,
          totalReviews: 0,
          ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        },
      });
    }

    //Formate Rating Distribution
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    stats[0].ratingDistribution.forEach((rating) => {
      distribution[rating]++;
    });

    res.json({
      success: true,
      data: {
        averageRating: stats[0].averageRating.toFixed(1),
        totalReviews: stats[0].totalReviews,
        ratingDistribution: distribution,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

export { createReview, getReviews, getReviewStats };
