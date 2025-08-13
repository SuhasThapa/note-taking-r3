import noteService from "../services/note.services.js"
import { validationResult } from "express-validator"

class NoteController {
  // Get all notes
  async getNotes(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const options = {
        page: Number.parseInt(req.query.page) || 1,
        limit: Number.parseInt(req.query.limit) || 10,
        category: req.query.category,
        search: req.query.search,
        sortBy: req.query.sortBy || "createdAt",
        sortOrder: req.query.sortOrder || "desc",
      }

      const result = await noteService.getNotes(req.user._id, options)
      res.json(result)
    } catch (error) {
      console.error("Get notes error:", error)
      res.status(500).json({
        message: error.message || "Server error while fetching notes",
      })
    }
  }

  // Get single note
  async getNote(req, res) {
    try {
      const note = await noteService.getNoteById(req.params.id, req.user._id)
      res.json(note)
    } catch (error) {
      console.error("Get note error:", error)
      if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid note ID" })
      }
      res.status(404).json({
        message: error.message || "Server error while fetching note",
      })
    }
  }

  // Create note
  async createNote(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const note = await noteService.createNote(req.user._id, req.body)

      res.status(201).json({
        message: "Note created successfully",
        note,
      })
    } catch (error) {
      console.error("Create note error:", error)
      res.status(500).json({
        message: error.message || "Server error while creating note",
      })
    }
  }

  // Update note
  async updateNote(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const note = await noteService.updateNote(req.params.id, req.user._id, req.body)

      res.json({
        message: "Note updated successfully",
        note,
      })
    } catch (error) {
      console.error("Update note error:", error)
      if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid note ID" })
      }
      res.status(404).json({
        message: error.message || "Server error while updating note",
      })
    }
  }

  // Toggle pin status
  async togglePin(req, res) {
    try {
      const note = await noteService.togglePin(req.params.id, req.user._id)

      res.json({
        message: `Note ${note.isPinned ? "pinned" : "unpinned"} successfully`,
        note,
      })
    } catch (error) {
      console.error("Toggle pin error:", error)
      if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid note ID" })
      }
      res.status(404).json({
        message: error.message || "Server error while toggling pin",
      })
    }
  }

  // Delete note
  async deleteNote(req, res) {
    try {
      await noteService.deleteNote(req.params.id, req.user._id)
      res.json({ message: "Note deleted successfully" })
    } catch (error) {
      console.error("Delete note error:", error)
      if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid note ID" })
      }
      res.status(404).json({
        message: error.message || "Server error while deleting note",
      })
    }
  }

  // Get categories
  async getCategories(req, res) {
    try {
      const categories = await noteService.getCategories(req.user._id)
      res.json({ categories })
    } catch (error) {
      console.error("Get categories error:", error)
      res.status(500).json({
        message: error.message || "Server error while fetching categories",
      })
    }
  }
}

export default new NoteController()
