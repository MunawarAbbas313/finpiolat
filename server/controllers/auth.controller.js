const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ChatSession = require("../models/ChatSession");
const { sendTokens, generateAccessToken } = require("../utils/generateToken");

// ─── @POST /api/auth/register ──────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user = await User.create({ name, email, passwordHash: password });
    sendTokens(res, user, 201);
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/login ─────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (new Date() >= user.usageResetDate) {
      await user.resetMonthlyUsage();
    }

    sendTokens(res, user, 200);
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/refresh ───────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: "No refresh token" });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    const accessToken = generateAccessToken(user._id);
    res.status(200).json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/logout ────────────────────────────
const logout = async (req, res, next) => {
  try {
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/auth/me ─────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, user: req.user });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/forgot-password ──────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({ success: true, message: "If that email exists, a reset link was sent" });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    const { sendResetEmail } = require("../services/emailService");

    try {
      await sendResetEmail(user.email, resetToken);
      console.log("✅ Email sent to:", user.email);
    } catch (emailErr) {
      console.error("❌ Email send failed:", emailErr.message);
      return res.status(500).json({ success: false, message: emailErr.message });
    }

    res.status(200).json({ success: true, message: "If that email exists, a reset link was sent" });
  } catch (err) {
    next(err);
  }
};

// ─── @PATCH /api/auth/reset-password/:token ───────────
const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: "Token is invalid or expired" });
    }

    user.passwordHash = req.body.password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    sendTokens(res, user, 200);
  } catch (err) {
    next(err);
  }
};

// ─── @PUT /api/auth/profile ────────────────────────────
// Updates personal info + taxes/income fields from the Profile tab.
// All fields are optional — only included fields are updated.
const updateProfile = async (req, res, next) => {
  try {
    const {
      name, email,
      dob, country, phone, address,
      employment, annualIncome, taxStatus,
    } = req.body;

    const update = {};

    // Core identity
    if (name  !== undefined) update.name  = name.trim();
    if (email !== undefined) {
      const normalised = email.trim().toLowerCase();
      // Block if another account already uses this email
      if (normalised !== req.user.email) {
        const exists = await User.findOne({ email: normalised, _id: { $ne: req.user._id } }).lean();
        if (exists) {
          return res.status(400).json({ success: false, message: "Email already in use." });
        }
      }
      update.email = normalised;
    }

    // Personal information
    if (dob     !== undefined) update.dob     = dob     || null;
    if (country !== undefined) update.country = country || null;
    if (phone   !== undefined) update.phone   = phone   || null;
    if (address !== undefined) update.address = address || null;

    // Taxes & income
    if (employment   !== undefined) update.employment   = employment   || null;
    if (annualIncome !== undefined) update.annualIncome = annualIncome != null ? Number(annualIncome) : null;
    if (taxStatus    !== undefined) update.taxStatus    = taxStatus    || null;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    ).select("-passwordHash -refreshToken -passwordResetToken -passwordResetExpires");

    if (update.memoryAssistEnabled === false) {
      await ChatSession.deleteMany({ userId: req.user._id });
    }

    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    res.status(200).json({ success: true, message: "Profile updated successfully.", user });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(err.errors).map(e => e.message).join(", "),
      });
    }
    next(err);
  }
};

// ─── @PUT /api/auth/password ───────────────────────────
// Verifies current password then saves a new hashed one.
// The pre-save hook on the User model handles the bcrypt hashing.
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword) {
      return res.status(400).json({ success: false, message: "Current password is required." });
    }
    if (!newPassword) {
      return res.status(400).json({ success: false, message: "New password is required." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "New password must be at least 6 characters." });
    }

    // passwordHash is select:false — must explicitly select it
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password is incorrect." });
    }

    // Assign plain text — the pre("save") hook will bcrypt it automatically
    user.passwordHash = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: "Password changed successfully." });
  } catch (err) {
    next(err);
  }
};

// ─── @PUT /api/auth/financial-profile ─────────────────
// Saves the AI Financial Profile tab fields.
const updateFinancialProfile = async (req, res, next) => {
  try {
    const { age, location, employment, annualIncome, riskProfile, dependents, memoryAssistEnabled } = req.body;

    const update = {};
    if (age          !== undefined) update.age          = age != null ? Number(age) : null;
    if (location     !== undefined) update.location     = location     || null;
    if (employment   !== undefined) update.employment   = employment   || null;
    if (annualIncome !== undefined) update.annualIncome = annualIncome != null ? Number(annualIncome) : null;
    if (riskProfile  !== undefined) update.riskProfile  = riskProfile  || null;
    if (dependents   !== undefined) update.dependents   = Number(dependents) || 0;
    if (memoryAssistEnabled !== undefined) update.memoryAssistEnabled = !!memoryAssistEnabled;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    ).select("-passwordHash -refreshToken -passwordResetToken -passwordResetExpires");

    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    res.status(200).json({ success: true, message: "Financial profile updated.", user });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: Object.values(err.errors).map(e => e.message).join(", "),
      });
    }
    next(err);
  }
};

// ─── @DELETE /api/auth/account ─────────────────────────
// Permanently deletes the user + all their data.
// Adjust the model names to match your actual models.
const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Delete all related collections in parallel
    // .catch(() => {}) so a missing model doesn't crash the whole handler
    const mongoose = require("mongoose");

    await Promise.all([
      mongoose.model("Transaction").deleteMany({ user: userId }).catch(() => {}),
      mongoose.model("Goal").deleteMany({ user: userId }).catch(() => {}),
      mongoose.model("Asset").deleteMany({ user: userId }).catch(() => {}),
      mongoose.model("AISession").deleteMany({ user: userId }).catch(() => {}),
    ]);

    await User.findByIdAndDelete(userId);

    // Clear the refresh token cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.status(200).json({ success: true, message: "Account deleted successfully." });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  updateProfile,
  updatePassword,
  updateFinancialProfile,
  deleteAccount,
};