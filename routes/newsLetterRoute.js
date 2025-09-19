import express from "express";
import { subscribe, unsubscribe } from "../controllers/newsLetterController.js";

const newsLetterRouter = express.Router();

newsLetterRouter.post("/subscribe", subscribe);
newsLetterRouter.post("/unsubscribe", unsubscribe);

export default newsLetterRouter;
