const express = require("express");
const pool = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

const fail = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Place a BUY or SELL order
router.post("/", auth, async (req, res) => {
  const { stockId, side, quantity } = req.body;
  const qty = Number(quantity);

  if (!stockId || !["BUY", "SELL"].includes(side) || !Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({
      error: "stockId, side (BUY or SELL) and a positive whole quantity are required",
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock this user's row so two orders can't change the balance at the same time
    const userResult = await client.query(
      "SELECT balance FROM users WHERE id = $1 FOR UPDATE",
      [req.userId]
    );
    if (userResult.rows.length === 0) throw fail(404, "User not found");

    const stockResult = await client.query("SELECT price FROM stocks WHERE id = $1", [stockId]);
    if (stockResult.rows.length === 0) throw fail(404, "Stock not found");

    const balance = Number(userResult.rows[0].balance);
    const price = Number(stockResult.rows[0].price);
    const total = price * qty;

    if (side === "BUY") {
      if (balance < total) throw fail(400, "Insufficient balance");

      await client.query("UPDATE users SET balance = balance - $1 WHERE id = $2", [total, req.userId]);

      await client.query(
        `INSERT INTO holdings (user_id, stock_id, quantity, avg_price)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, stock_id) DO UPDATE SET
           avg_price = ((holdings.avg_price * holdings.quantity) + (EXCLUDED.avg_price * EXCLUDED.quantity))
                       / (holdings.quantity + EXCLUDED.quantity),
           quantity = holdings.quantity + EXCLUDED.quantity`,
        [req.userId, stockId, qty, price]
      );
    } else {
      const holdingResult = await client.query(
        "SELECT quantity FROM holdings WHERE user_id = $1 AND stock_id = $2 FOR UPDATE",
        [req.userId, stockId]
      );
      if (holdingResult.rows.length === 0 || holdingResult.rows[0].quantity < qty) {
        throw fail(400, "Not enough shares to sell");
      }

      await client.query(
        "UPDATE holdings SET quantity = quantity - $1 WHERE user_id = $2 AND stock_id = $3",
        [qty, req.userId, stockId]
      );
      await client.query(
        "DELETE FROM holdings WHERE user_id = $1 AND stock_id = $2 AND quantity = 0",
        [req.userId, stockId]
      );
      await client.query("UPDATE users SET balance = balance + $1 WHERE id = $2", [total, req.userId]);
    }

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, stock_id, side, quantity, price)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, stockId, side, qty, price]
    );

    const newBalance = await client.query("SELECT balance FROM users WHERE id = $1", [req.userId]);

    await client.query("COMMIT");
    res.status(201).json({ order: orderResult.rows[0], balance: newBalance.rows[0].balance });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  } finally {
    client.release();
  }
});

// Order history for the logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.id, s.symbol, o.side, o.quantity, o.price, o.status, o.created_at
       FROM orders o JOIN stocks s ON s.id = o.stock_id
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;