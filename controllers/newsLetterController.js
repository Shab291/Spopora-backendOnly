import newsLetterModel from "../models/newsLetterModel.js";

//Subscribe to the newsLetter
const subscribe = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email presence
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    //Check existing subscriber if available
    const existingSubscriber = await newsLetterModel.findOne({
      email: email.toLowerCase().trim(),
    });

    if (existingSubscriber) {
      return res.status(409).json({
        success: false,
        message: "This email is already subscribed to our newsletter.",
      });
    }

    // Create new subscriber
    const subscriber = new newsLetterModel({ email });
    await subscriber.save();

    res.status(201).json({
      success: true,
      message: "Successfully subscribed to newsletter!",
    });
  } catch (error) {
    console.error("Newsletter subscription error:", error);

    // Handle duplicate key error (in case unique constraint fails)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already subscribed.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Server error. Please try again later.",
    });
  }
};

// Unsubscribe from newsletter
const unsubscribe = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email presence
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const subscriber = await newsLetterModel.findOneAndUpdate(
      { email: email.toLowerCase().trim(), active: true },
      { active: false },
      { new: true }
    );

    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message:
          "Email not found in our newsletter list or already unsubscribed.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Successfully unsubscribed from newsletter.",
    });
  } catch (error) {
    console.error("Newsletter unsubscribe error:", error);
    res.status(500).json({
      success: false,
      message: "Server error. Please try again later.",
    });
  }
};

export { subscribe, unsubscribe };
