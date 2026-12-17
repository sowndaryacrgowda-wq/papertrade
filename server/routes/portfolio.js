const express = require("express");
const pool = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Cash balance, holdings and profit/loss for the logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const userResult = await pool.query(
      "SELECT name, balance FROM users WHERE id = $1",
      [req.userId]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const holdingsResult = await pool.query(
      `SELECT s.id AS stock_id, s.symbol, s.name, h.quantity, h.avg_price, s.price AS current_price
       FROM holdings h JOIN stocks s ON s.id = h.stock_id
       WHERE h.user_id = $1
       ORDER BY s.symbol`,
      [req.userId]
    );

    let totalInvested = 0;
    let totalValue = 0;

    const holdings = holdingsResult.rows.map((h) => {
      const quantity = Number(h.quantity);
      const avgPrice = Number(h.avg_price);
      const currentPrice = Number(h.current_price);
      const invested = avgPrice * quantity;
      const value = currentPrice * quantity;
      totalInvested += invested;
      totalValue += value;

      return {
        stockId: h.stock_id,
        symbol: h.symbol,
        name: h.name,
        quantity,
        avgPrice: Number(avgPrice.toFixed(2)),
        currentPrice,
        invested: Number(invested.toFixed(2)),
        value: Number(value.toFixed(2)),
        profitLoss: Number((value - invested).toFixed(2)),
      };
    });

    const balance = Number(userResult.rows[0].balance);

    res.json({
      name: userResult.rows[0].name,
      balance,
      holdings,
      totalInvested: Number(totalInvested.toFixed(2)),
      totalValue: Number(totalValue.toFixed(2)),
      totalProfitLoss: Number((totalValue - totalInvested).toFixed(2)),
      netWorth: Number((balance + totalValue).toFixed(2)),
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;