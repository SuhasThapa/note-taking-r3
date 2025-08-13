import authService from "../services/auth.services.js";
import { validationResult } from "express-validator";

class AuthController {
  // Register user
  async register(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const result = await authService.register(req.body);

      res.status(201).json({
        message: "User registered successfully",
        ...result,
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(400).json({
        message: error.message || "Server error during registration",
      });
    }
  }

  // Login user
  async login(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const result = await authService.login(req, res);

      res.json({
        message: "Login successful",
        ...result,
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({
        message: error.message || "Server error during login",
      });
    }
  }

  async logout(req, res) {
    await authService.logout(req, res);
    res.json({
      message: "Logout successful",
      ...result,
    });
  }
  catch(error) {
    console.error("Logout error:", error);
    res.status(400).json({
      message: error.message || "Server error !!",
    });
  }

  // Get current user
  async getMe(req, res) {
    try {
      const user = await authService.getUserById(req.user._id);
      res.json({ user });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({
        message: error.message || "Server error",
      });
    }
  }
}

export default new AuthController();
