const express = require("express");
const pool = require("../db");

const router = express.Router();

// Get all stocks
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, symbol, name, price FROM stocks ORDER BY symbol"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
