// Generate src/tools.generated.ts from content/tools.json.
//
// Runs before `tsc` (src/config.ts imports the generated module), like
// scripts/build-blog-manifest.mjs. Validation failures stop the build.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToolsManifest, validateTools } from "./tools.mjs";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const source = join(root, "content", "tools.json");
const target = join(root, "src", "tools.generated.ts");

const tools = validateTools(JSON.parse(await readFile(source, "utf8")));
await writeFile(target, renderToolsManifest(tools));
console.log(`Wrote tools manifest (${tools.length} tools) → src/tools.generated.ts`);
