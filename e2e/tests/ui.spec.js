const { test, expect } = require("@playwright/test");

function newEmail() {
  return `ui_${Date.now()}_${Math.floor(Math.random() * 1000)}@example.com`;
}

async function signUp(page) {
  await page.goto("/");
  await page.getByText("Create an account").click();
  await page.getByPlaceholder("Your name").fill("UI Tester");
  await page.getByPlaceholder("you@example.com").fill(newEmail());
  await page.getByPlaceholder("At least 6 characters").fill("secret123");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByText("Hi, UI Tester")).toBeVisible();
}

test("login page is shown to a new visitor", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "PaperTrade" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
});

test("login with wrong credentials shows an error", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("you@example.com").fill("nobody@example.com");
  await page.getByPlaceholder("At least 6 characters").fill("wrongpass");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});

test("new user signs up and sees 10 lakh virtual cash", async ({ page }) => {
  await signUp(page);
  await expect(page.locator("p", { hasText: "Cash:" })).toContainText("₹10,00,000.00");
});

test("user buys 5 HDFCBANK shares and the portfolio updates", async ({ page }) => {
  await signUp(page);
  await page.locator("select").first().selectOption({ index: 0 });
  await page.locator('input[type="number"]').fill("5");
  await page.getByRole("button", { name: "Buy", exact: true }).click();

  await expect(page.getByText("BUY order placed successfully")).toBeVisible();
  await expect(page.locator("p", { hasText: "Cash:" })).toContainText("₹9,91,500.00");

  const holdings = page.locator(".card", { hasText: "Your holdings" });
  await expect(holdings.getByRole("row", { name: /HDFCBANK/ })).toContainText("5");
});

test("buying more than the cash allows shows an error", async ({ page }) => {
  await signUp(page);
  await page.locator('input[type="number"]').fill("1000");
  await page.getByRole("button", { name: "Buy", exact: true }).click();

  await expect(page.getByText("Insufficient balance")).toBeVisible();
  await expect(page.locator("p", { hasText: "Cash:" })).toContainText("₹10,00,000.00");
});

test("selling shares you do not own shows an error", async ({ page }) => {
  await signUp(page);
  await page.locator("select").nth(1).selectOption("SELL");
  await page.locator('input[type="number"]').fill("1");
  await page.getByRole("button", { name: "Sell", exact: true }).click();

  await expect(page.getByText("Not enough shares to sell")).toBeVisible();
});

test("logging out returns to the login page", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
});