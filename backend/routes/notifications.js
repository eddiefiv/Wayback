const express = require("express");
const pool = require("../db");
const requireAuth = require("../middleware/requireAuth");
const requireRole = requireAuth.requireRole;

const router = express.Router();

router.get("/mine", requireAuth, requireRole("community"), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM notifications
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error("Error fetching notifications:", error.message);
        res.status(500).json({ error: "Failed to retrieve notifications." });
    }
});

router.patch("/:id/read", requireAuth, requireRole("community"), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: "Invalid notification ID." });
    }

    try {
        const result = await pool.query(
            `UPDATE notifications
             SET read_at = COALESCE(read_at, NOW())
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Notification not found." });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error marking notification as read:", error.message);
        res.status(500).json({ error: "Failed to update notification." });
    }
});

module.exports = router;
