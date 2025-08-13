import express from "express"
import { body } from "express-validator"
import authController from "../controllers/auth.controller.js"
import { authenticationMiddleware } from "../middleware/auth.middleware.js"

const router = express.Router()

// Validation rules
const registerValidation = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters long"),
  body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long"),
]

const loginValidation = [
  body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
]

// Routes
router.post("/register", registerValidation, authController.register)
router.post("/login", loginValidation, authController.login)
router.post("/logout", loginValidation, authController.logout)
router.get("/me", authenticationMiddleware, authController.getMe)

export default router
