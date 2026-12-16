// Writes the supported-chains tables of the Transaction History reference page
// from DATA_API_CHAINS in @zerodev/data-api-contract, so the page cannot drift
// from the chain list the SDK ships.
//
//   node scripts/data-api-chains.mjs <path to an installed @zerodev/data-api-contract>
//
// The package comes with @zerodev/wallet-data, for example
// node_modules/@zerodev/data-api-contract in an app that uses the SDK.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const PAGE = new URL(
  "../docs/pages/wallets/transaction-history/reference.mdx",
  import.meta.url,
);
const START = /\{\/\* chains:start[^\n]*\*\/\}\n/;
const END = "{/* chains:end */}";

const packageDir = process.argv[2];
if (!packageDir) {
  console.error(
    "usage: node scripts/data-api-chains.mjs <path to @zerodev/data-api-contract>",
  );
  process.exit(1);
}

const { version } = JSON.parse(
  readFileSync(resolve(packageDir, "package.json"), "utf8"),
);
const { DATA_API_CHAINS } = await import(
  pathToFileURL(resolve(packageDir, "dist/_esm/index.js")).href
);

function table(environment) {
  const rows = Object.entries(DATA_API_CHAINS)
    .filter(([, chain]) => chain.environment === environment)
    .map(([id, chain]) => `| \`${id}\` | ${chain.eip155ChainId} |`);
  return [
    `### ${environment === "mainnet" ? "Mainnet" : "Testnet"} (${rows.length})`,
    "",
    "| `chainIds` value | Chain ID |",
    "| --- | --- |",
    ...rows,
  ].join("\n");
}

const generated = `${table("mainnet")}\n\n${table("testnet")}\n\nFrom \`@zerodev/data-api-contract\` ${version}.\n\n`;

const page = readFileSync(PAGE, "utf8");
const start = page.match(START);
const end = page.indexOf(END);
if (!start || end === -1) {
  console.error("chains:start or chains:end marker not found in reference.mdx");
  process.exit(1);
}
const head = page.slice(0, start.index + start[0].length);
writeFileSync(PAGE, `${head}\n${generated}${page.slice(end)}`);
console.log(
  `wrote ${Object.keys(DATA_API_CHAINS).length} chains from ${version}`,
);
