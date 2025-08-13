import User from "../models/user.model.js";
import jwt from "jsonwebtoken";

class AuthService {
  // Generate JWT token
  generateToken(user) {

    return jwt.sign(
      {
        userId: user._id,
        name: user.name,
        email: user.email
      },
      process.env.SECRET_KEY,
      {
        expiresIn: "7d",
      }
    );

  }

  // Register new user
  async register(userData) {
    const { name, email, password } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error("User already exists with this email");
    }

    // Create new user
    const user = new User({ name, email, password });
    await user.save();

    //generate access token
    const token = this.generateToken(user);

    return {
      message: "Registration Success!!",
      token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    };
  }

  // Login user
  async login(req, res) {
    // Find user
    const {email, password} = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error("Invalid email or password");
    }

    // Generate token
    const token = this.generateToken(user);

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    };
  }

  // Get user by ID
  async getUserById(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    return {
      id: user._id,
      name: user.name,
      email: user.email,
    };
  }

  async logout(req, res) {
    res.clearCookie("access_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  }
}

export default new AuthService();
