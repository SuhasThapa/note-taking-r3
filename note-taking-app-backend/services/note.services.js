import Note from "../models/note.model.js"

class NoteService {
  // Get all notes for user with filtering and pagination
  async getNotes(userId, options = {}) {
    const { page = 1, limit = 10, category, search, sortBy = "createdAt", sortOrder = "desc" } = options

    const skip = (page - 1) * limit

    // Build query
    const query = { userId }

    if (category && category !== "All") {
      query.category = category
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { content: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ]
    }

    // Build sort
    const sort = {}
    sort[sortBy] = sortOrder === "desc" ? -1 : 1

    // Add secondary sort by isPinned (pinned notes first)
    if (sortBy !== "isPinned") {
      sort.isPinned = -1
    }

    const notes = await Note.find(query).sort(sort).skip(skip).limit(limit)

    const total = await Note.countDocuments(query)

    return {
      notes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    }
  }

  // Get single note by ID
  async getNoteById(noteId, userId) {
    const note = await Note.findOne({ _id: noteId, userId })
    if (!note) {
      throw new Error("Note not found")
    }
    return note
  }

  // Create new note
  async createNote(userId, noteData) {
    const { title, content, category, tags, isPinned } = noteData

    const note = new Note({
      title,
      content,
      category: category || "General",
      tags: tags || [],
      isPinned: isPinned || false,
      userId,
    })

    await note.save()
    return note
  }

  // Update note
  async updateNote(noteId, userId, updateData) {
    const note = await Note.findOneAndUpdate({ _id: noteId, userId }, updateData, {
      new: true,
      runValidators: true,
    })

    if (!note) {
      throw new Error("Note not found")
    }

    return note
  }

  // Toggle pin status
  async togglePin(noteId, userId) {
    const note = await Note.findOne({ _id: noteId, userId })
    if (!note) {
      throw new Error("Note not found")
    }

    note.isPinned = !note.isPinned
    await note.save()

    return note
  }

  // Delete note
  async deleteNote(noteId, userId) {
    const note = await Note.findOneAndDelete({ _id: noteId, userId })
    if (!note) {
      throw new Error("Note not found")
    }
    return note
  }

  // Get categories for user
  async getCategories(userId) {
    const categories = await Note.distinct("category", { userId })
    return categories
  }
}

export default new NoteService()
