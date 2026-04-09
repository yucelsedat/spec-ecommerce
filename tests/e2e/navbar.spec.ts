import { test, expect } from "@playwright/test";

test.describe("Navbar — Guest (unauthenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // networkidle times out with HMR WebSocket; domcontentloaded is sufficient
    await page.waitForLoadState("domcontentloaded");
    // Wait for server component (Navbar) to hydrate
    await page.getByRole("link", { name: "ShopKit" }).first().waitFor();
  });

  test("T1: Logo renders and links to /", async ({ page }) => {
    const logo = page.getByRole("link", { name: "ShopKit" }).first();
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("href", "/");
  });

  test("T2: Categories button is present", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Categories" })
    ).toBeVisible();
  });

  // CategoriesMenu uses onMouseEnter to open — Playwright click() first hovers
  // (triggering open) then fires onClick (toggle → closes). Use hover() instead.
  test("T3: Categories dropdown opens on hover (aria-expanded)", async ({
    page,
  }) => {
    const btn = page.getByRole("button", { name: "Categories" });
    await btn.hover();
    await expect(btn).toHaveAttribute("aria-expanded", "true");
  });

  test("T4: Dropdown lists categories from API after hover", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Categories" }).hover();
    const menu = page.locator("[role=menu]");
    await expect(menu).toBeVisible();
    const items = page.locator("[role=menuitem]");
    await expect(items.first()).toBeVisible();
    const count = await items.count();
    expect(count).toBeGreaterThan(0);
  });

  test("T5: Category links point to /categories/:slug", async ({ page }) => {
    await page.getByRole("button", { name: "Categories" }).hover();
    const firstLink = page.locator("[role=menuitem] a").first();
    await expect(firstLink).toBeVisible();
    const href = await firstLink.getAttribute("href");
    expect(href).toMatch(/^\/categories\//);
  });

  test("T6: Clicking a category navigates to /categories/:slug", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Categories" }).hover();
    const firstLink = page.locator("[role=menuitem] a").first();
    await firstLink.click();
    await expect(page).toHaveURL(/\/categories\//);
  });

  test("T7: Escape key closes the dropdown", async ({ page }) => {
    const btn = page.getByRole("button", { name: "Categories" });
    // Open with hover
    await btn.hover();
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    // Close with Escape
    await page.keyboard.press("Escape");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  test("T8: Search bar is visible", async ({ page }) => {
    // Two SearchBars in DOM (desktop + mobile hidden). First is desktop.
    await expect(
      page.getByRole("combobox", { name: "Search" }).first()
    ).toBeVisible();
  });

  test("T9: Search form submit navigates to /search?q=", async ({ page }) => {
    // Target the desktop (first visible) search input
    const search = page.getByRole("combobox", { name: "Search" }).first();
    await search.click();
    await search.fill("headphones");
    // Press Enter → form onSubmit → router.push("/search?q=headphones")
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=headphones/, { timeout: 8000 });
  });

  test("T10: Sign In link visible and href correct", async ({ page }) => {
    const signIn = page.getByRole("link", { name: "Sign In" }).first();
    await expect(signIn).toBeVisible();
    await expect(signIn).toHaveAttribute("href", "/auth/login");
  });

  test("T11: Register link visible and href correct", async ({ page }) => {
    const register = page.getByRole("link", { name: "Register" }).first();
    await expect(register).toBeVisible();
    await expect(register).toHaveAttribute("href", "/auth/register");
  });

  test("T12: Cart icon redirects guest to login", async ({ page }) => {
    const cart = page.getByRole("link", { name: "Shopping cart" }).first();
    await expect(cart).toBeVisible();
    const href = await cart.getAttribute("href");
    expect(href).toContain("/auth/login");
  });
});

test.describe("Navbar — Mobile viewport (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await page.getByRole("button", { name: "Open menu" }).waitFor();
  });

  test("T13: Hamburger menu button visible on mobile", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Open menu" })
    ).toBeVisible();
  });

  test("T14: Desktop nav is hidden on mobile", async ({ page }) => {
    // Desktop nav has class "hidden md:flex"
    const desktopNav = page.locator(".hidden.md\\:flex");
    await expect(desktopNav).toBeHidden();
  });

  test("T15: Mobile drawer opens on hamburger click", async ({ page }) => {
    await page.getByRole("button", { name: "Open menu" }).click();
    // MobileDrawer has no role="dialog"; locate by close button or slide-in panel
    const drawer = page.locator(".fixed.inset-y-0.left-0");
    await expect(drawer).toBeVisible();
  });

  test("T16: Mobile drawer shows Sign In link", async ({ page }) => {
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.locator(".fixed.inset-y-0.left-0");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByRole("link", { name: "Sign In" })
    ).toBeVisible();
  });

  test("T17: Mobile drawer closes on overlay click", async ({ page }) => {
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator(".fixed.inset-y-0.left-0")).toBeVisible();
    // Drawer is w-72 (288px). Click to the right of it → hits overlay (z-40)
    await page.mouse.click(350, 400);
    await expect(page.locator(".fixed.inset-y-0.left-0")).not.toBeVisible();
  });
});

test.describe("Navbar — Authenticated user (admin)", () => {
  test.beforeEach(async ({ page }) => {
    // Seed has: admin@example.com / admin1234
    await page.goto("/auth/login");
    await page.waitForLoadState("domcontentloaded");
    await page.getByLabel("Email address").fill("admin@example.com");
    await page.getByLabel("Password").fill("admin1234");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("/", { timeout: 10000 });
    await page.getByRole("button", { name: "Profile menu" }).waitFor();
  });

  test("T18: Authenticated user sees profile menu avatar (no Sign In link)", async ({
    page,
  }) => {
    // Profile menu button shows initials instead of Sign In
    const profileBtn = page.getByRole("button", { name: "Profile menu" });
    await expect(profileBtn).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign In" })).not.toBeVisible();
  });

  test("T19: Cart icon goes directly to /cart when authenticated", async ({
    page,
  }) => {
    const cart = page.getByRole("link", { name: "Shopping cart" }).first();
    await expect(cart).toHaveAttribute("href", "/cart");
  });

  test("T20: Profile menu dropdown opens and shows user email", async ({
    page,
  }) => {
    const profileBtn = page.getByRole("button", { name: "Profile menu" });
    await profileBtn.click();
    const emailText = page.locator("text=admin@example.com");
    await expect(emailText).toBeVisible();
  });
});
