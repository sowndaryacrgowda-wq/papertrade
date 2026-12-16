CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  balance NUMERIC(14,2) NOT NULL DEFAULT 1000000.00 CHECK (balance >= 0),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE stocks (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  price NUMERIC(12,2) NOT NULL CHECK (price > 0),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  stock_id INT NOT NULL REFERENCES stocks(id),
  side VARCHAR(4) NOT NULL CHECK (side IN ('BUY', 'SELL')),
  quantity INT NOT NULL CHECK (quantity > 0),
  price NUMERIC(12,2) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'EXECUTED',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE holdings (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  stock_id INT NOT NULL REFERENCES stocks(id),
  quantity INT NOT NULL CHECK (quantity >= 0),
  avg_price NUMERIC(12,2) NOT NULL,
  UNIQUE (user_id, stock_id)
);

-- Sample simulated prices (not real market data)
INSERT INTO stocks (symbol, name, price) VALUES
  ('TCS', 'Tata Consultancy Services', 3900.00),
  ('INFY', 'Infosys', 1650.00),
  ('RELIANCE', 'Reliance Industries', 2900.00),
  ('HDFCBANK', 'HDFC Bank', 1700.00),
  ('ITC', 'ITC Limited', 450.00);