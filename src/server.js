import express from "express";
import cors from "cors";
import scanRoutes from "./backend/routes/ScanRoutes.js";
import bulkScanRoutes from "./backend/routes/BulkScanRoutes.js";

const app = express();

// Middleware
app.use(cors({
  origin: "*", // allow all origins
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test route
app.get("/", (req, res) => {
  res.send("Server is working ✅");
});

// Routes
app.use("/", scanRoutes);
app.use("/", bulkScanRoutes);

// Port
const PORT = 5000;

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});