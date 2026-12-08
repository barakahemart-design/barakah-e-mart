const fs = require("node:fs");
const path = require("node:path");

const sourcePath = path.join(process.cwd(), "server.ts");
const outputPath = path.join(process.cwd(), ".vercel-serverless.ts");
let source = fs.readFileSync(sourcePath, "utf8");

const viteImport = 'import { createServer as createViteServer } from "vite";';
if (source.split(viteImport).length !== 2) {
  throw new Error("[serverless-entry] Expected exactly one Vite import in server.ts; refusing to generate an unsafe entry.");
}
source = source.replace(viteImport, "");

const viteDevBranch = /if \(process\.env\.NODE_ENV !== "production"\) \{\s*const vite = await createViteServer\([\s\S]*?app\.use\(vite\.middlewares\);\s*\} else \{/;
const replacement = 'if (process.env.NODE_ENV === "production") {';
if (!viteDevBranch.test(source)) {
  throw new Error("[serverless-entry] Expected local Vite middleware block was not found; refusing to generate an unsafe entry.");
}
source = source.replace(viteDevBranch, replacement);

if (/createViteServer|from ["']vite["']/.test(source)) {
  throw new Error("[serverless-entry] Vite reference remains in generated serverless source.");
}

fs.writeFileSync(
  outputPath,
  "// Generated from server.ts after prebuild safety patches. Do not edit directly.\n" + source,
  "utf8"
);
console.log("[serverless-entry] Generated .vercel-serverless.ts without the local-only Vite dependency.");
