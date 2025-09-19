import express from "express";
import {
  loginUser,
  registerUser,
  getAllUsers,
  forgotPassword,
  verifyOTP,
  resetPassword,
} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get("/getall", getAllUsers);

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.post("/forgotPassword", forgotPassword);
userRouter.post("/verifyOtp", verifyOTP);
userRouter.post("/resetPassword", resetPassword);

export default userRouter;
