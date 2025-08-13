import express from "express"
import cors from "cors"
import { connectDB } from "./configurations/database.js"
import dotenv from "dotenv"

// Import routes
import authRoutes from "./routes/auth.routes.js"
import notesRoutes from "./routes/note.routes.js"
dotenv.config()
const app = express()


// Connect to MongoDB
connectDB()

// Middleware
app.use(express.json())
const PORT = process.env.PORT || 3001

const corsOptions = {
  origin: "http://localhost:4200",  // frontend URL
  credentials: true,                // allow cookies/auth headers
};

app.use(cors(corsOptions));

// Use routes
app.use("/api/auth", authRoutes)
app.use("/api/notes", notesRoutes)

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ message: "Something went wrong!" })
})

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" })
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
