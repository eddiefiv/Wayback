const express = require("express");
const pool = require("../db");
const requireAuth = require("../middleware/requireAuth");
const requireRole = requireAuth.requireRole;

const router = express.Router();

router.get("/matches/staff", requireAuth, requireRole("security_staff"), async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                item_matches.*,
                lost.title AS lost_title,
                found.title AS found_title
            FROM item_matches
            JOIN items AS lost ON lost.id = item_matches.lost_item_id
            JOIN items AS found ON found.id = item_matches.found_item_id
            ORDER BY item_matches.match_score DESC, item_matches.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error("Error fetching staff matches:", error.message);
        res.status(500).json({ error: "Failed to retrieve automatic matches." });
    }
});

router.get("/matches/mine", requireAuth, requireRole("community"), async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                item_matches.*,
                lost.title AS lost_title,
                found.title AS found_title
            FROM item_matches
            JOIN items AS lost ON lost.id = item_matches.lost_item_id
            JOIN items AS found ON found.id = item_matches.found_item_id
            WHERE lost.posted_by = $1 OR found.posted_by = $1
            ORDER BY item_matches.match_score DESC, item_matches.created_at DESC
        `, [req.user.id]);
        res.json(result.rows);
    } catch (error) {
        console.error("Error fetching user matches:", error.message);
        res.status(500).json({ error: "Failed to retrieve item matches." });
    }
});

function words(value) {
    return new Set(String(value || "").toLowerCase().match(/[a-z0-9]+/g) || []);
}

function matchingScore(lost, found) {
    let score = 0;
    if (lost.category && found.category && lost.category.toLowerCase() === found.category.toLowerCase()) score += 20;
    if (lost.color && found.color && lost.color.toLowerCase() === found.color.toLowerCase()) score += 15;
    if (lost.brand && found.brand && lost.brand.toLowerCase() === found.brand.toLowerCase()) score += 20;
    if (lost.location_text && found.location_text &&
        lost.location_text.toLowerCase().trim() === found.location_text.toLowerCase().trim()) score += 15;
    if (lost.event_date && found.event_date &&
        new Date(lost.event_date).toISOString().slice(0, 10) === new Date(found.event_date).toISOString().slice(0, 10)) score += 10;

    const lostWords = words(`${lost.title} ${lost.description}`);
    const foundWords = words(`${found.title} ${found.description}`);
    let overlap = 0;
    for (const word of lostWords) {
        if (word.length > 2 && foundWords.has(word)) overlap += 1;
    }
    score += Math.min(20, overlap * 4);
    return Math.min(100, score);
}

router.post("/:id/match", requireAuth, requireRole("security_staff"), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: "Invalid item ID." });
    }

    let client;
    try {
        client = await pool.connect();
        await client.query("BEGIN");
        const sourceResult = await client.query(
            "SELECT * FROM items WHERE id = $1 AND deleted_at IS NULL",
            [id]
        );
        const source = sourceResult.rows[0];
        if (!source) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Active item not found." });
        }

        const oppositeType = source.item_type === "lost" ? "found" : "lost";
        const candidates = await client.query(
            `SELECT * FROM items
             WHERE item_type = $1 AND status = 'open' AND deleted_at IS NULL
             ORDER BY created_at DESC`,
            [oppositeType]
        );

        const createdMatches = [];
        for (const candidate of candidates.rows) {
            const score = matchingScore(
                source.item_type === "lost" ? source : candidate,
                source.item_type === "found" ? source : candidate
            );
            if (score < 30) continue;

            const lost = source.item_type === "lost" ? source : candidate;
            const found = source.item_type === "found" ? source : candidate;
            const matchResult = await client.query(
                `INSERT INTO item_matches (lost_item_id, found_item_id, match_score)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (lost_item_id, found_item_id)
                 DO UPDATE SET match_score = EXCLUDED.match_score,
                               status = CASE WHEN item_matches.status = 'dismissed'
                                             THEN 'suggested' ELSE item_matches.status END
                 RETURNING *`,
                [lost.id, found.id, score]
            );
            const match = matchResult.rows[0];
            createdMatches.push(match);

            const posterIds = await client.query(
                "SELECT posted_by FROM items WHERE id = ANY($1::int[])",
                [[lost.id, found.id]]
            );
            for (const row of posterIds.rows) {
                await client.query(
                    `INSERT INTO notifications (user_id, item_match_id, message)
                     SELECT $1, $2, $3
                     WHERE NOT EXISTS (
                         SELECT 1 FROM notifications
                         WHERE user_id = $1 AND item_match_id = $2
                     )`,
                    [row.posted_by, match.id,
                        `A possible match was found between "${lost.title}" and "${found.title}" (score ${score}%).`]
                );
            }
        }

        await client.query("COMMIT");
        res.json({
            message: createdMatches.length
                ? `Automatic matching found ${createdMatches.length} possible match(es).`
                : "Automatic matching finished; no plausible matches were found.",
            matches: createdMatches
        });
    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("Error running automatic match:", error.message);
        res.status(500).json({ error: "Failed to run automatic matching." });
    } finally {
        client?.release();
    }
});

module.exports = router;
