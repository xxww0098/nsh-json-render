import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const out = join(root, "vendor");
const coreSrc = join(root, "node_modules/@json-render/core");
const zodSrc = join(root, "node_modules/zod");

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "json-render"), { recursive: true });

const entry = join(out, "entry.mjs");
writeFileSync(
  entry,
  `export * from "@json-render/core";
export { flattenToPointers } from "@json-render/core/store-utils";
export { z } from "zod";
`,
);

const built = spawnSync(
  "npx",
  [
    "--yes",
    "esbuild",
    entry,
    "--bundle",
    "--format=esm",
    "--platform=neutral",
    "--define:process.env.NODE_ENV=\"production\"",
    `--outfile=${join(out, "json-render.js")}`,
  ],
  { cwd: root, stdio: "inherit" },
);
if (built.status !== 0) process.exit(built.status ?? 1);
rmSync(entry);

function copyDts(fromDir, toDir) {
  for (const name of readdirSync(fromDir)) {
    if (name === "src" || name === "node_modules") continue;
    const from = join(fromDir, name);
    const to = join(toDir, name);
    const info = statSync(from);
    if (info.isDirectory()) {
      copyDts(from, to);
      continue;
    }
    if (!name.endsWith(".d.ts")) continue;
    mkdirSync(dirname(to), { recursive: true });
    const text = readFileSync(from, "utf8").replaceAll(
      `from "zod"`,
      `from "${relative(dirname(to), join(out, "zod/index.js")).replaceAll("\\\\", "/")}"`,
    ).replaceAll(
      `from 'zod'`,
      `from '${relative(dirname(to), join(out, "zod/index.js")).replaceAll("\\\\", "/")}'`,
    ).replaceAll(`import "zod";`, `import "${relative(dirname(to), join(out, "zod/index.js")).replaceAll("\\\\", "/")}";`)
      .replaceAll(`import 'zod';`, `import '${relative(dirname(to), join(out, "zod/index.js")).replaceAll("\\\\", "/")}';`);
    writeFileSync(to, text);
  }
}

copyDts(join(coreSrc, "dist"), join(out, "types"));
copyDts(zodSrc, join(out, "zod"));
cpSync(join(coreSrc, "LICENSE"), join(out, "json-render/LICENSE"));
cpSync(join(zodSrc, "LICENSE"), join(out, "zod/LICENSE"));

writeFileSync(
  join(out, "json-render.d.ts"),
  `export * from "./types/index.js";
export { flattenToPointers } from "./types/store-utils.js";
export { z } from "./zod/index.js";
`,
);

const js = readFileSync(join(out, "json-render.js"), "utf8");
console.log(`vendor/json-render.js ${js.length} bytes`);
