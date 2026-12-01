import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const fixture = mkdtempSync(join(tmpdir(), "pstack-harness-test-"));
const tree = join(fixture, "harness", "pstack", "github-copilot");
const read = (path) => readFileSync(join(tree, path), "utf8");
const generate = (...args) => spawnSync(process.execPath, [
  join(fixture, "scripts", "generate-pstack-harness-trees.mjs"), ...args,
], { encoding: "utf8" });

before(() => {
  cpSync(join(root, "pstack"), join(fixture, "pstack"), { recursive: true });
  cpSync(join(root, "scripts"), join(fixture, "scripts"), { recursive: true });
  // Windows checkouts can mix LF-tracked sources with CRLF files created by an editor.
  const setup = join(fixture, "pstack", "docs", "harness", "github-copilot-setup.md");
  writeFileSync(setup, readFileSync(setup, "utf8").replace(/\r?\n/g, "\r\n"));
  const result = generate();
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

after(() => rmSync(fixture, { recursive: true, force: true }));

test("every Copilot skill loads a resolvable local adapter, including CRLF setup sources", () => {
  const source = join(fixture, "pstack", "skills");
  const skills = readdirSync(source).filter((name) => existsSync(join(source, name, "SKILL.md")));
  for (const name of skills) {
    const text = read(`skills/${name}/SKILL.md`);
    const href = text.match(/\[the GitHub Copilot CLI adapter\]\(([^)]+)\)/)?.[1];
    assert.ok(href, `${name} has no adapter directive`);
    assert.ok(existsSync(resolve(tree, "skills", name, href)), `${name} has a broken adapter link`);
    assert.match(text, new RegExp(`^---\\nname: ${name}\\n`));
  }
  assert.match(read("skills/setup-pstack/SKILL.md"), /~\/\.copilot\/pstack-models\.md/);
  assert.doesNotMatch(read("skills/setup-pstack/SKILL.md"), /claude-opus-5-5|alwaysApply: true/);
  assert.doesNotMatch(read("skills/poteto-mode/SKILL.md"), /the Claude Code adapter/);
});

test("Agent Plugins 1.0 agents use native locations and inherit host model defaults", () => {
  const manifest = JSON.parse(read("plugin.json"));
  assert.equal(manifest.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  const names = readdirSync(join(fixture, "pstack", "agents")).filter((name) => name.endsWith(".md"));
  for (const name of names) {
    const text = read(`com.github.copilot/agents/${name.replace(/\.md$/, ".agent.md")}`);
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)?.[1];
    assert.ok(frontmatter);
    assert.doesNotMatch(frontmatter, /^(model|is_background):/m);
    assert.match(text, /the GitHub Copilot CLI adapter/);
    const href = `com.github.copilot/agents/${name.replace(/\.md$/, ".agent.md")}`;
    assert.ok(read("README.md").includes(`](${href})`), `README link to ${name} was not relocated`);
  }
  assert.equal(existsSync(join(tree, "agents")), false);
  const claude = readFileSync(join(fixture, "harness/pstack/claude-code/agents/poteto-agent.md"), "utf8");
  assert.match(claude, /^model: claude-/m);
  assert.match(readFileSync(join(fixture, "harness/pstack/claude-code/skills/poteto-mode/SKILL.md"), "utf8"), /the Claude Code adapter/);
});

test("--check accepts deterministic output and rejects a stale Copilot tree", () => {
  let result = generate("--check");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const path = join(tree, "skills", "setup-pstack", "SKILL.md");
  writeFileSync(path, readFileSync(path, "utf8") + "\nStale output\n");
  result = generate("--check");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /github-copilot\/skills\/setup-pstack\/SKILL\.md/);
});
