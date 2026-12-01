
const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const pool = require("./db");
const itemRoutes = require("./routes/items");
const matchRoutes = require("./routes/matches");
const authRoutes = require("./routes/auth");
const claimRoutes = require("./routes/claims");
const adminRoutes = require("./routes/admin");
const notificationRoutes = require("./routes/notifications");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173"
}));

app.use((req, res, next) => {
    res.removeHeader("Server");
    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'"
    );
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
});

app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Item API routes
app.use("/api/items", matchRoutes);
app.use("/api/items", itemRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// Test
app.get("/api/health", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database"
        );

        res.json({
            message: "WayBack API is running!",
            database: result.rows[0].database
        });

    } catch (error) {
        console.error("Database connection failed:", error.message);

        res.status(500).json({
            error: "Could not connect to the database."
        });
    }
});

app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "Each evidence file must be 5 MB or smaller." });
        }
        if (error.code === "LIMIT_FILE_COUNT") {
            return res.status(400).json({ error: "You can upload up to 5 evidence files." });
        }
        return res.status(400).json({ error: "Unsupported evidence upload." });
    }
    next(error);
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`WayBack API running at http://localhost:${PORT}`);
    });
}

module.exports = app;
