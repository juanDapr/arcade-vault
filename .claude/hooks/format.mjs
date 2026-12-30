// PostToolUse hook (Write|Edit): pasa Prettier y ESLint --fix sobre el archivo tocado.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let input;
try {
  input = JSON.parse(raw);
} catch {
  process.exit(0);
}

const file = input?.tool_response?.filePath ?? input?.tool_input?.file_path;
if (!file || !existsSync(file)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const rel = path.relative(root, file).split(path.sep).join("/");
if (rel.startsWith("..") || /^(node_modules|\.next|references|\.claude)\//.test(rel)) {
  process.exit(0);
}

const isLintable = /\.(tsx?|jsx?|mjs|cjs)$/.test(rel);
const isFormattable = isLintable || /\.(md|mdx|json|css)$/.test(rel);
if (!isFormattable) process.exit(0);

const run = (bin, args) =>
  spawnSync(process.execPath, [path.join(root, "node_modules", bin), ...args], {
    cwd: root,
    encoding: "utf8",
  });

const messages = [];

// 1) Prettier (formatea primero)
const prettier = run("prettier/bin/prettier.cjs", ["--write", "--log-level", "warn", rel]);
if (prettier.status !== 0) messages.push(`Prettier:\n${prettier.stderr || prettier.stdout}`);

// 2) ESLint --fix (solo código); lo que no se pueda autocorregir se reporta a Claude
if (isLintable) {
  const eslint = run("eslint/bin/eslint.js", ["--fix", rel]);
  if (eslint.status !== 0) messages.push(`ESLint:\n${eslint.stdout || eslint.stderr}`);
}

if (messages.length) {
  process.stderr.write(`Problemas de formato/lint en ${rel}:\n${messages.join("\n")}`);
  process.exit(2); // exit 2 → el mensaje llega a Claude para que lo corrija
}
