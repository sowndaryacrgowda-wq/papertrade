import { useEffect, useState } from "react";
import { api } from "./api";

const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard({ onLogout }) {
  const [portfolio, setPortfolio] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stockId, setStockId] = useState("");
  const [side, setSide] = useState("BUY");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAll() {
    try {
      const [p, s, o] = await Promise.all([api("/portfolio"), api("/stocks"), api("/orders")]);
      setPortfolio(p);
      setStocks(s);
      setOrders(o);
      if (!stockId && s.length > 0) setStockId(String(s[0].id));
    } catch (err) {
      setError(err.message);
      if (err.message.includes("token") || err.message.includes("Login")) onLogout();
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function placeOrder() {
    setError("");
    setSuccess("");
    try {
      await api("/orders", {
        method: "POST",
        body: { stockId: Number(stockId), side, quantity: Number(quantity) },
      });
      setSuccess(side + " order placed successfully");
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!portfolio) {
    return (
      <div className="container">
        <p>Loading...</p>
      </div>
    );
  }

  const plClass = portfolio.totalProfitLoss >= 0 ? "profit" : "loss";

  return (
    <div className="container">
      <div className="topbar">
        <h1>PaperTrade</h1>
        <div>
          <span className="muted">Hi, {portfolio.name} </span>
          <button className="secondary" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Your account</h2>
        <p>Cash: <b>{money(portfolio.balance)}</b></p>
        <p>Invested: <b>{money(portfolio.totalInvested)}</b></p>
        <p>Current value: <b>{money(portfolio.totalValue)}</b></p>
        <p>
          Profit / Loss: <span className={plClass}>{money(portfolio.totalProfitLoss)}</span>
        </p>
        <p>Net worth: <b>{money(portfolio.netWorth)}</b></p>
      </div>

      <div className="card">
        <h2>Place an order</h2>
        <div className="row">
          <div style={{ flex: 2 }}>
            <label>Stock</label>
            <select value={stockId} onChange={(e) => setStockId(e.target.value)}>
              {stocks.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.symbol} - {s.name} ({money(s.price)})
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label>Side</label>
            <select value={side} onChange={(e) => setSide(e.target.value)}>
              <option value="BUY">Buy</option>
              <option value="SELL">Sell</option>
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label>Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <button className={side === "SELL" ? "sell" : ""} onClick={placeOrder}>
          {side === "BUY" ? "Buy" : "Sell"}
        </button>
      </div>

      <div className="card">
        <h2>Your holdings</h2>
        {portfolio.holdings.length === 0 ? (
          <p className="muted">You don't own any shares yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Stock</th>
                <th>Qty</th>
                <th>Avg price</th>
                <th>Current</th>
                <th>P/L</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.holdings.map((h) => (
                <tr key={h.stockId}>
                  <td>{h.symbol}</td>
                  <td>{h.quantity}</td>
                  <td>{money(h.avgPrice)}</td>
                  <td>{money(h.currentPrice)}</td>
                  <td className={h.profitLoss >= 0 ? "profit" : "loss"}>{money(h.profitLoss)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Order history</h2>
        {orders.length === 0 ? (
          <p className="muted">No orders yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Stock</th>
                <th>Side</th>
                <th>Qty</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{new Date(o.created_at).toLocaleString("en-IN")}</td>
                  <td>{o.symbol}</td>
                  <td className={o.side === "BUY" ? "profit" : "loss"}>{o.side}</td>
                  <td>{o.quantity}</td>
                  <td>{money(o.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}