import express from "express"
import { body, query } from "express-validator"
import { authenticationMiddleware } from "../middleware/auth.middleware.js"
import noteController from "../controllers/note.controller.js"

const router = express.Router()

// All routes require authentication
router.use(authenticationMiddleware)

// Validation rules
const queryValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
  query("category").optional().trim(),
  query("search").optional().trim(),
  query("sortBy").optional().isIn(["createdAt", "updatedAt", "title"]).withMessage("Invalid sort field"),
  query("sortOrder").optional().isIn(["asc", "desc"]).withMessage("Sort order must be asc or desc"),
]

const createNoteValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Content is required")
    .isLength({ max: 10000 })
    .withMessage("Content cannot exceed 10000 characters"),
  body("category").optional().trim().isLength({ max: 50 }).withMessage("Category cannot exceed 50 characters"),
  body("tags").optional().isArray().withMessage("Tags must be an array"),
  body("tags.*").optional().trim().isLength({ max: 30 }).withMessage("Each tag cannot exceed 30 characters"),
  body("isPinned").optional().isBoolean().withMessage("isPinned must be a boolean"),
]

const updateNoteValidation = [
  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Title cannot be empty")
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),
  body("content")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Content cannot be empty")
    .isLength({ max: 10000 })
    .withMessage("Content cannot exceed 10000 characters"),
  body("category").optional().trim().isLength({ max: 50 }).withMessage("Category cannot exceed 50 characters"),
  body("tags").optional().isArray().withMessage("Tags must be an array"),
  body("tags.*").optional().trim().isLength({ max: 30 }).withMessage("Each tag cannot exceed 30 characters"),
  body("isPinned").optional().isBoolean().withMessage("isPinned must be a boolean"),
]

// Routes 
router.get("/", queryValidation, noteController.getNotes)
router.get("/categories/list", noteController.getCategories)
router.get("/:id", noteController.getNote)
router.post("/", createNoteValidation, noteController.createNote)
router.put("/:id", updateNoteValidation, noteController.updateNote)
router.patch("/:id/pin", noteController.togglePin)
router.delete("/:id", noteController.deleteNote)

export default router
