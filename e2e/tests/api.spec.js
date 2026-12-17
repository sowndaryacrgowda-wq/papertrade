const { test, expect } = require("@playwright/test");

const API = "http://localhost:5000";
const email = `api_${Date.now()}@example.com`;
const password = "secret123";
let token;

// Run the tests in order, because each one builds on the last
test.describe.configure({ mode: "serial" });

test("register a new user with 10 lakh virtual cash", async ({ request }) => {
  const res = await request.post(`${API}/auth/register`, {
    data: { name: "API Tester", email, password },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(Number(body.balance)).toBe(1000000);
});

test("registering the same email again is rejected", async ({ request }) => {
  const res = await request.post(`${API}/auth/register`, {
    data: { name: "API Tester", email, password },
  });
  expect(res.status()).toBe(409);
});

test("login with a wrong password is rejected", async ({ request }) => {
  const res = await request.post(`${API}/auth/login`, {
    data: { email, password: "wrong-password" },
  });
  expect(res.status()).toBe(401);
});

test("login with the right password returns a token", async ({ request }) => {
  const res = await request.post(`${API}/auth/login`, { data: { email, password } });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.token).toBeTruthy();
  token = body.token;
});

test("orders cannot be placed without a login token", async ({ request }) => {
  const res = await request.get(`${API}/orders`);
  expect(res.status()).toBe(401);
});

test("buying 10 TCS shares reduces cash to 9,61,000", async ({ request }) => {
  const res = await request.post(`${API}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { stockId: 1, side: "BUY", quantity: 10 },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(Number(body.balance)).toBe(961000);
});

test("buying more than the cash allows is rejected", async ({ request }) => {
  const res = await request.post(`${API}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { stockId: 1, side: "BUY", quantity: 1000 },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error).toBe("Insufficient balance");
});

test("selling more shares than owned is rejected", async ({ request }) => {
  const res = await request.post(`${API}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { stockId: 1, side: "SELL", quantity: 50 },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error).toBe("Not enough shares to sell");
});

test("selling 4 shares returns cash to 9,76,600", async ({ request }) => {
  const res = await request.post(`${API}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { stockId: 1, side: "SELL", quantity: 4 },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(Number(body.balance)).toBe(976600);
});

test("portfolio shows 6 shares and net worth is still 10 lakh", async ({ request }) => {
  const res = await request.get(`${API}/portfolio`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.holdings[0].quantity).toBe(6);
  expect(body.netWorth).toBe(1000000);
});