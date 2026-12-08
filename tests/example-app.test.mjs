import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

const root = new URL("..", import.meta.url).pathname;
const appDir = root + "examples/minimal-app/";
const dist = appDir + "dist/index.html";

test("the minimal example app builds from the package preset", () => {
  const build = spawnSync(process.execPath, [appDir + "build.mjs"], { encoding: "utf8", timeout: 120000 });
  assert.equal(build.status, 0, build.stderr || build.stdout);
  assert.ok(existsSync(dist), "the example build did not produce dist/index.html");
  const page = readFileSync(dist, "utf8");
  assert.match(page, /class="tka-button tka-button--variant_primary tka-button--size_md"/);
  assert.match(page, /class="tka-alert tka-alert--tone_warning"/);
  assert.match(page, /data-theme="light"/);
  assert.match(page, /root\.dataset\.theme = dark \? "dark" : "light"/);
  assert.doesNotMatch(page.replace(/<style>[\s\S]*?<\/style>/g, ""), /#[0-9a-f]{6}/i);
});

test("the example app renders in Arabic RTL and the theme switch flips the semantic roles", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 800 } });
    await page.goto("file://" + dist);
    const before = await page.evaluate(() => ({
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      theme: document.documentElement.dataset.theme,
      background: getComputedStyle(document.body).backgroundColor,
      buttonHeight: Math.round(document.querySelector(".tka-button").getBoundingClientRect().height),
    }));
    assert.equal(before.dir, "rtl");
    assert.equal(before.lang, "ar");
    assert.equal(before.theme, "light");
    assert.ok(before.buttonHeight >= 44, "the default button keeps the 44px target, got " + before.buttonHeight);
    await page.click("#theme");
    const after = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      background: getComputedStyle(document.body).backgroundColor,
      pressed: document.getElementById("theme").getAttribute("aria-pressed"),
    }));
    assert.equal(after.theme, "dark");
    assert.equal(after.pressed, "true");
    assert.notEqual(after.background, before.background, "the dark theme must change the canvas colour");
  } finally {
    await browser.close();
  }
});
