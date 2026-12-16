// Regenerates docs/public/img/tx_history_*.png from the Wallet UI Kit's
// Storybook, so the Transaction History screenshots follow each release.
//
//   1. In zerodev-wallet-sdk:
//        pnpm -C packages/wallet-react-ui exec storybook dev -p 6007 --no-open --ci
//   2. Here:
//        node scripts/tx-history-screenshots.mjs <path to zerodev-wallet-sdk>
//
// Playwright is resolved from the SDK checkout, which already depends on it.
// It drives the installed Chrome, so no browser download is needed.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const STORYBOOK = process.env.STORYBOOK_URL ?? "http://localhost:6007";
const OUT = fileURLToPath(new URL("../docs/public/img/", import.meta.url));

// name -> story id, and an optional step to run before the shot.
const SHOTS = [
  { name: "list", story: "history-txhistoryview--all-operations" },
  { name: "loading", story: "history-txhistoryview--loading" },
  { name: "empty", story: "history-txhistoryview--empty" },
  { name: "error", story: "history-txhistoryview--error-state" },
  {
    name: "details",
    story: "history-txhistoryview--all-operations",
    before: (page) => page.getByText("Success").first().click(),
  },
];

const sdk = process.argv[2];
if (!sdk) {
  console.error(
    "usage: node scripts/tx-history-screenshots.mjs <path to zerodev-wallet-sdk>",
  );
  process.exit(1);
}
const require = createRequire(resolve(sdk, "package.json"));
const { chromium } = require("@playwright/test");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 520, height: 760 },
  deviceScaleFactor: 2,
});
for (const { name, story, before } of SHOTS) {
  await page.goto(`${STORYBOOK}/iframe.html?id=${story}&viewMode=story`);
  await page.getByText("History").first().waitFor();
  await page.waitForLoadState("networkidle");
  await before?.(page);
  await page.waitForTimeout(600);
  await page
    .locator("#storybook-root > div")
    .first()
    .screenshot({ path: `${OUT}tx_history_${name}.png` });
  console.log(`tx_history_${name}.png`);
}
await browser.close();
