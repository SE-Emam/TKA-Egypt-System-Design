// Accessibility and keyboard gate (DS-4).
//
// Runs axe (WCAG 2.2 A/AA) against the built showcase in four states - light and dark,
// LTR and RTL - and then drives the keyboard paths the component docs promise: dialog
// focus trap and restore, tab arrow keys, menu arrows and Escape, tooltip on focus.
// A human still has to look at the page; this gate is what stops a regression reaching one.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { ROOT } from "../documents/src/tokens.mjs";

const page_url = "file://" + resolve(ROOT, "site/index.html");
const failures = [];
const checks = [];

function record(name, ok, detail = "") {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

if (!existsSync(resolve(ROOT, "site/index.html"))) {
  console.error("site/index.html is missing; run npm run showcase:build first");
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await page.goto(page_url);
  await page.evaluate(() => document.fonts.ready);

  const states = [
    { name: "light-ltr", theme: "light", dir: "ltr" },
    { name: "light-rtl", theme: "light", dir: "rtl" },
    { name: "dark-ltr", theme: "dark", dir: "ltr" },
    { name: "dark-rtl", theme: "dark", dir: "rtl" },
  ];
  for (const state of states) {
    await page.evaluate(({ theme, dir }) => {
      document.documentElement.dataset.theme = theme;
      document.documentElement.dir = dir;
      document.documentElement.lang = dir === "rtl" ? "ar" : "en";
    }, state);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"])
      .analyze();
    const violations = results.violations.filter((violation) => violation.impact !== "minor");
    record(
      "axe " + state.name + " has no serious or critical violations",
      violations.length === 0,
      violations.map((violation) => violation.id + " (" + violation.nodes.length + ")").join(", "),
    );
    const minor = results.violations.filter((violation) => violation.impact === "minor");
    if (minor.length) console.log("note: minor axe findings in " + state.name + ": " + minor.map((v) => v.id).join(", "));
  }

  // Reset to light LTR for the keyboard paths.
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
    document.documentElement.dir = "ltr";
    document.documentElement.lang = "en";
  });

  // 1. Skip link receives focus first and shows a visible ring.
  await page.keyboard.press("Tab");
  const firstFocus = await page.evaluate(() => {
    const active = document.activeElement;
    const style = getComputedStyle(active);
    return { text: active?.textContent?.trim(), outlineWidth: style.outlineWidth, outlineStyle: style.outlineStyle };
  });
  record("first Tab reaches the skip link", /skip/i.test(firstFocus.text ?? ""), JSON.stringify(firstFocus));
  record("skip link shows a visible focus ring", parseFloat(firstFocus.outlineWidth) >= 2 && firstFocus.outlineStyle !== "none", JSON.stringify(firstFocus));

  // 2. Dialog: opens, contains focus, Escape closes, focus returns to the trigger.
  await page.locator("[data-dialog-open]").first().focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(120);
  const dialogOpen = await page.evaluate(() => {
    const dialog = document.getElementById("dialog-demo");
    return { open: dialog.open, inside: dialog.contains(document.activeElement) };
  });
  record("dialog opens on Enter with focus inside", dialogOpen.open && dialogOpen.inside, JSON.stringify(dialogOpen));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  const dialogClosed = await page.evaluate(() => {
    const dialog = document.getElementById("dialog-demo");
    const opener = document.querySelector("[data-dialog-open]");
    return { open: dialog.open, restored: document.activeElement === opener };
  });
  record("Escape closes the dialog and restores focus to the trigger", !dialogClosed.open && dialogClosed.restored, JSON.stringify(dialogClosed));

  // 3. Tabs: ArrowRight moves and selects.
  await page.locator("#tab-1").focus();
  await page.keyboard.press("ArrowRight");
  const tabs = await page.evaluate(() => ({
    active: document.activeElement?.id,
    selected: document.querySelector('[role="tab"][aria-selected="true"]')?.id,
    panelHidden: document.getElementById("panel-1").hidden,
  }));
  record("ArrowRight moves tab focus and selection", tabs.active === "tab-2" && tabs.selected === "tab-2" && tabs.panelHidden, JSON.stringify(tabs));

  // 4. Menu: ArrowDown opens on the first item, Escape closes back to the trigger.
  await page.locator("#menu-trigger").focus();
  await page.keyboard.press("ArrowDown");
  const menuOpen = await page.evaluate(() => ({
    expanded: document.getElementById("menu-trigger").getAttribute("aria-expanded"),
    itemFocused: document.activeElement?.getAttribute("role") === "menuitem",
  }));
  record("ArrowDown opens the menu on its first item", menuOpen.expanded === "true" && menuOpen.itemFocused, JSON.stringify(menuOpen));
  await page.keyboard.press("Escape");
  const menuClosed = await page.evaluate(() => ({
    expanded: document.getElementById("menu-trigger").getAttribute("aria-expanded"),
    restored: document.activeElement?.id === "menu-trigger",
  }));
  record("Escape closes the menu and returns focus to the trigger", menuClosed.expanded === "false" && menuClosed.restored, JSON.stringify(menuClosed));

  // 5. Tooltip appears on keyboard focus and dismisses on Escape.
  await page.locator("[data-tooltip]").first().focus();
  const tooltipShown = await page.evaluate(() => !document.getElementById("tip-1").hidden);
  await page.keyboard.press("Escape");
  const tooltipHidden = await page.evaluate(() => document.getElementById("tip-1").hidden);
  record("tooltip shows on focus and hides on Escape", tooltipShown && tooltipHidden, JSON.stringify({ tooltipShown, tooltipHidden }));

  // 6. Controls keep the 44px target the docs promise.
  const targets = await page.evaluate(() =>
    [...document.querySelectorAll(".tka-button, .tka-field, .tka-select__select, .tka-tabs__tab")]
      .filter((node) => node.getClientRects().length > 0) // skip controls inside the closed dialog
      .map((node) => ({
        tag: node.tagName.toLowerCase(),
        height: Math.round(node.getBoundingClientRect().height),
      })),
  );
  const tooSmall = targets.filter((target) => target.height < 40);
  record("compact controls keep their documented 40px floor", tooSmall.length === 0, JSON.stringify(tooSmall.slice(0, 5)));
  const defaults = await page.evaluate(() =>
    [...document.querySelectorAll(".tka-button--size_md, .tka-button--size_lg, .tka-field, .tka-select__select")]
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => ({ tag: node.tagName.toLowerCase(), height: Math.round(node.getBoundingClientRect().height) })),
  );
  const underTarget = defaults.filter((target) => target.height < 44);
  record("default-size controls are at least 44px tall", underTarget.length === 0, JSON.stringify(underTarget.slice(0, 5)));

  await context.close();
} finally {
  await browser.close();
}

for (const check of checks) console.log((check.ok ? "PASS " : "FAIL ") + check.name + (check.ok ? "" : " -> " + check.detail));
if (failures.length) {
  console.error("\nTKA accessibility and keyboard gate FAILED (" + failures.length + "):");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("\nTKA accessibility and keyboard gate passed (" + checks.length + " checks).");
