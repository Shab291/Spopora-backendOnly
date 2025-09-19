import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/mongoDb.js";
import connectCloudinary from "./config/cloudinary.js";
import userRouter from "./routes/userRoute.js";
import adminRouter from "./routes/adminRoute.js";
import productRouter from "./routes/productRoute.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";
import newsLetterRouter from "./routes/newsLetterRoute.js";
import reviewRouter from "./routes/reviewRoute.js";
import productReviewRouter from "./routes/productReviewRoute.js";
import emailCampaignRouter from "./routes/emailCampaignRoute.js";

//App config
const app = express();
const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();

//middleware
app.use(express.json());
app.use(cors());

//api endpoints
app.use("/api/user", userRouter);
app.use("/api/admin", adminRouter);
app.use("/api/product", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);
app.use("/api/newsletter", newsLetterRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/productReviews", productReviewRouter);
app.use("/api/campaigns", emailCampaignRouter);

app.get("/", (req, res) => {
  res.send("API Working");
});

app.listen(port, () => console.log("server is running on PORT:", port));
