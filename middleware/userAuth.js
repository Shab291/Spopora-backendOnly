import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

const userAuth = async (req, res, next) => {
  const { token } = req.headers;

  if (!token) {
    return res.json({
      success: false,
      message: "Not Authorized please login again",
    });
  }

  try {
    const token_decode = jwt.verify(token, process.env.JWT_SECRET);

    //get User name and info
    const user = await userModel.findById(token_decode.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Add user info to both places for compatibility
    req.body.userId = user._id;
    req.user = user;
    //req.body.userId = token_decode.id;

    next();
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export default userAuth;
