import { build } from "esbuild";
import { resolve } from "node:path";
// The adjacent Tilt UI checkout supplies React and the dependencies of its components.
// The output is self-contained; the portfolio does not need React at runtime.
await build({
  entryPoints: ["src/tilt-demos/main.tsx"],
  outfile: "public/tilt-demos/demo.js",
  bundle: true,
  minify: true,
  format: "esm",
  jsx: "automatic",
  target: "es2022",
  alias: { "@": resolve("src/tilt-demos/original") },
  nodePaths: [resolve("../tilt-ui/node_modules")],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  legalComments: "eof"
});
