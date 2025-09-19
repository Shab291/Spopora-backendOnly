import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import adminModel from "../models/adminModel.js";

//Controller function for user admin login
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find admin in database (include password for verification)
    const admin = await adminModel
      .findOne({ email: email.toLowerCase() })
      .select("+password");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials.",
      });
    }

    // Check if admin is active
    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated. Please contact administrator.",
      });
    }

    // Manual password comparison using bcrypt
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials.",
      });
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    // Generate JWT token
    const token = jwt.sign(
      {
        adminId: admin._id.toString(),
        email: admin.email,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Remove password from response
    const adminWithoutPassword = admin.toObject();
    delete adminWithoutPassword.password;

    res.json({
      success: true,
      message: "Login successful",
      token,
      admin: adminWithoutPassword,
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during login.",
    });
  }
};

//Controller function for user admin Registration
const createAdmin = async (req, res) => {
  try {
    const { email, password, name, role } = req.body;

    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and name are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    // Check if admin already exists
    const adminExist = await adminModel.findOne({ email: email.toLowerCase() });
    if (adminExist) {
      return res.status(400).json({
        success: false,
        message: "Admin with this email already exists",
      });
    }

    // Hash password in controller
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new admin
    const admin = new adminModel({
      email: email.toLowerCase(),
      password: hashedPassword,
      name,
      role: role || "admin",
    });

    await admin.save();

    // Remove password from response
    const adminResponse = admin.toObject();
    delete adminResponse.password;

    res.status(201).json({
      success: true,
      message: "Admin created successfully",
      admin: adminResponse,
    });
  } catch (error) {
    console.error("Create admin error:", error);
    res.status(500).json({
      success: false,
      message: "Server error creating admin",
    });
  }
};

//Controller Function for Updating the Admin Password
const updateAdminPassword = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    // Find admin with password
    const admin = await adminModel.findById(adminId).select("+password");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      admin.password
    );
    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update admin with hashed password
    admin.password = hashedPassword;

    await admin.save();

    // Remove password from response
    const adminResponse = admin.toObject();
    delete adminResponse.password;

    res.json({
      success: true,
      message: "Password updated successfully",
      admin: adminResponse,
    });
  } catch (error) {
    console.error("Update password error:", error);
    res.status(500).json({
      success: false,
      message: "Server error updating password",
    });
  }
};

//Controller Function for Updating the Admin Profile
const updateAdminProfile = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { name, email } = req.body;

    // Validate input
    if (!email && !name) {
      return res.status(400).json({
        success: false,
        message: "At least one field (email or name) is required to update",
      });
    }

    // Check if admin exists
    const admin = await adminModel.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    // Check if email is being updated and if it already exists (excluding current admin)
    if (email && email !== admin.email) {
      const emailExists = await adminModel.findOne({
        email: email.toLowerCase(),
        _id: { $ne: adminId },
      });

      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: "Email already exists",
        });
      }
    }

    // Prepare update object
    const updateData = {};
    if (email) updateData.email = email.toLowerCase();
    if (name) updateData.name = name;

    // Update admin
    const updatedAdmin = await adminModel
      .findByIdAndUpdate(adminId, updateData, {
        new: true,
        runValidators: true,
      })
      .select("-password");

    res.status(200).json({
      success: true,
      message: "Admin updated successfully",
      admin: updatedAdmin,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error updating admin",
      error: error.message,
    });
    console.error("Update admin error:", error);
  }
};

//Controller Function for  Get all admins (without passwords)
const getAdmins = async (req, res) => {
  try {
    const admins = await adminModel.find().select("-password");

    res.json({
      success: true,
      admins,
    });
  } catch (error) {
    console.error("Get admins error:", error);
    res.status(500).json({
      success: false,
      message: "Server error fetching admins",
    });
  }
};

//Create sub-Admin/Moderator/Agent
const createSubAdmin = async (req, res) => {
  try {
    const { name, email, password, role, permissions } = req.body;
    const createdBy = req.user?.id; //From all Admin Auth middleware

    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: "Email, Password, and name are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    //Check if sub-Admin already exist
    const adminExist = await adminModel.findOne({ email: email.toLowerCase() });

    if (adminExist) {
      return res.status(400).json({
        success: false,
        message: "Admin with this email already exists",
      });
    }

    // Only super-admin can create other admins
    const requestingAdmin = await adminModel.findById(createdBy);

    if (!requestingAdmin) {
      return res.status(404).json({
        success: false,
        message: "Requesting admin not found",
      });
    }

    if (requestingAdmin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Only superAdmin can create sub-admins",
      });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new sub-admin
    const subAdmin = new adminModel({
      email: email.toLowerCase(),
      password: hashedPassword,
      name,
      role: role || "admin",
      createdBy,
      permissions: permissions || {},
      isSubAdmin: true,
    });

    await subAdmin.save();

    // Remove password from response
    const adminResponse = subAdmin.toObject();
    delete adminResponse.password;

    res.status(201).json({
      success: true,
      message: "Sub-Admin created Successfully",
      admin: adminResponse,
    });
  } catch (error) {
    console.error("Create sub-admin error:", error);
    res.status(500).json({
      success: false,
      message: "Server error creating sub-admin",
    });
  }
};

// Controller Function for Updating Sub-Admin/Agent
const updateSubAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { name, email, role, permissions, isActive } = req.body;
    const updatedBy = req.user.id;

    //Validate input
    if (!name && !email && !role && !permissions && isActive === undefined) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update",
      });
    }

    // Check if admin exists and is a sub-admin
    const admin = await adminModel.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    if (!admin.isSubAdmin) {
      return res.status(400).json({
        success: false,
        message: "Cannot update non sub-admin accounts",
      });
    }

    // Check permissions - only super-admin can update
    const requestingAdmin = await adminModel.findById(updatedBy);
    if (requestingAdmin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Only superadmin can update sub-admins",
      });
    }

    // Check if email is being updated and if it already exists
    if (email && email !== admin.email) {
      const emailExist = await adminModel.findOne({
        email: email.toLowerCase(),
        _id: { $ne: adminId },
      });

      if (emailExist) {
        return res.status(400).json({
          success: false,
          message: "Email already exists",
        });
      }
    }

    // Prepare update object
    const updateData = {};
    if (email) updateData.email = email.toLowerCase();
    if (name) updateData.name = name;
    if (role) updateData.role = role;
    if (permissions) updateData.permissions = permissions;
    if (isActive !== undefined) updateData.isActive = isActive;

    // Update admin
    const updatedAdmin = await adminModel
      .findByIdAndUpdate(adminId, updateData, {
        new: true,
        runValidators: true,
      })
      .select("-password");

    res.status(200).json({
      success: true,
      message: "Sub-admin updated successfully",
      admin: updatedAdmin,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error updating sub-admin",
      error: error.message,
    });
    console.error("Update sub-admin error:", error);
  }
};

// Controller Function for Deleting Sub-Admin/Agent
const deleteSubAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;
    const deletedBy = req.user.id;

    //Check if admin exists and is a sub-admin
    const admin = await adminModel.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    if (!admin.isSubAdmin) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete non sub-admin accounts",
      });
    }

    // Check permissions - only superadmin can delete
    const requestingAdmin = await adminModel.findById(deletedBy);
    if (requestingAdmin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Only superadmin can delete sub-admins",
      });
    }

    // Prevent self-deletion
    if (adminId.toString() === deletedBy.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete your own account",
      });
    }

    // Delete admin
    await adminModel.findByIdAndDelete(adminId);

    res.status(200).json({
      success: true,
      message: "Sub-admin deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error deleting sub-admin",
      error: error.message,
    });
    console.error("Delete sub-admin error:", error);
  }
};

// Controller Function for Getting All Sub-Admins

const getSubAdmins = async (req, res) => {
  try {
    const adminId = req.user.id;

    const requestingAdmin = await adminModel.findById(adminId);

    //Only super-admin can view all sub-admins
    if (requestingAdmin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Only superadmin can view sub-admins",
      });
    }

    const subAdmins = await adminModel
      .find({ isSubAdmin: true })
      .select("-password")
      .populate("createdBy", "name email");

    res.json({
      success: true,
      subAdmins,
    });
  } catch (error) {
    console.error("Get sub-admins error:", error);
    res.status(500).json({
      success: false,
      message: "Server error fetching sub-admins",
    });
  }
};

// Controller Function for Changing Sub-Admin Password (by superadmin)
const changeSubAdminPassword = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { newPassword } = req.body;
    const updatedBy = req.user.id;

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password is required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    // Check if admin exists and is a sub-admin
    const admin = await adminModel.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    if (!admin.isSubAdmin) {
      return res.status(400).json({
        success: false,
        message: "Cannot change password for non sub-admin accounts",
      });
    }

    // Check permissions - only superadmin can change passwords
    const requestingAdmin = await adminModel.findById(updatedBy);
    if (requestingAdmin.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Only superadmin can change sub-admin passwords",
      });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    admin.password = hashedPassword;
    await admin.save();

    res.json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change sub-admin password error:", error);
    res.status(500).json({
      success: false,
      message: "Server error changing password",
    });
  }
};

export {
  adminLogin,
  createAdmin,
  updateAdminPassword,
  getAdmins,
  updateAdminProfile,
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
  getSubAdmins,
  changeSubAdminPassword,
};
