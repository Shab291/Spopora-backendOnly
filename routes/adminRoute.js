import express from "express";
import {
  adminLogin,
  createAdmin,
  updateAdminPassword,
  updateAdminProfile,
  getAdmins,
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
  getSubAdmins,
  changeSubAdminPassword,
} from "../controllers/adminController.js";
import adminAuth from "../middleware/adminAuth.js";

const adminRouter = express.Router();

//No Authentication
adminRouter.post("/login", adminLogin);

//With Authentication
adminRouter.get("/all", adminAuth, getAdmins);
adminRouter.get("/subadmins", adminAuth, getSubAdmins);

adminRouter.post("/register", adminAuth, createAdmin);
adminRouter.post("/subadmin", adminAuth, createSubAdmin);

adminRouter.put("/:adminId/profile", adminAuth, updateAdminProfile);
adminRouter.put("/:adminId/password", adminAuth, updateAdminPassword);

adminRouter.put("/subadmin/:adminId", adminAuth, updateSubAdmin);
adminRouter.delete("/subadmin/:adminId", adminAuth, deleteSubAdmin);

adminRouter.put(
  "/subAdmin/:adminId/password",
  adminAuth,
  changeSubAdminPassword
);

export default adminRouter;
