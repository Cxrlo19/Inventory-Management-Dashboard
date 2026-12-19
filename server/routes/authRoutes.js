import express from "express";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const router = express.Router();

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, inviteCode } = req.body;

    // Check that all required fields are provided
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof inviteCode !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !inviteCode
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Validate the email format
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Invalid email address",
      });
    }

    // Require a sufficiently strong password
    if (password.length < 12 || password.length > 72) {
      return res.status(400).json({
        message: "Password must contain between 12 and 72 characters",
      });
    }

    // Verify the invitation code
    const expectedCode = process.env.INVITE_CODE;

    if (!expectedCode) {
      return res.status(500).json({
        message: "Registration is not configured",
      });
    }

    // Compare the actual codes using a timing-safe comparison
    const submittedCode = Buffer.from(inviteCode);
    const validCode = Buffer.from(expectedCode);

    if (
      submittedCode.length !== validCode.length ||
      !timingSafeEqual(submittedCode, validCode)
    ) {
      return res.status(403).json({
        message: "Invalid invitation code",
      });
    }

    // Check whether the email is already registered
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }


    const passwordHash = await bcrypt.hash(password, 12);

    // Create the user in MongoDB
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    return res.status(201).json({
      message: "Account registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Registration failed",
    });
  }
});


// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    // Check that both fields are provided
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // Find the user by email
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    // Verify the password against the stored hash
    // Use the same error for invalid emails and passwords
    const validPassword = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !validPassword) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Make sure JWT signing is configured
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication is not configured",
      });
    }

    // Generate a signed token that expires in one hour
    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "1h",
      }
    );

    // Return the token and basic user information
    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
});

export default router;