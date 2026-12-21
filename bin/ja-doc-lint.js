#!/usr/bin/env node
// 同梱した設定と規則で textlint を実行する。引数はそのまま textlint に渡す。
//
// 依存パッケージは runtime/ に置き、runtime/package-lock.json で版を固定する。
// pre-commit は依存の依存の版を固定できない方法でパッケージを導入するため、
// 依存は初回の実行時に npm ci で入れる。
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const runtimeDir = path.join(root, "runtime");
const modulesDir = path.join(runtimeDir, "node_modules");
const markerFile = path.join(modulesDir, ".ja-doc-lint-installed");
const lockDir = path.join(runtimeDir, ".installing");
const LOCK_TIMEOUT_MS = 10 * 60 * 1000;

function lockfileHash() {
  const data = fs.readFileSync(path.join(runtimeDir, "package-lock.json"));
  return crypto.createHash("sha256").update(data).digest("hex");
}

function isInstalled(hash) {
  try {
    return fs.readFileSync(markerFile, "utf8") === hash;
  } catch {
    return false;
  }
}

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// pre-commit はファイルを分けて複数のプロセスで同時に実行することがある。
// 導入は1つのプロセスだけが行い、ほかのプロセスは終わるのを待つ。
function acquireLock() {
  const start = Date.now();
  for (;;) {
    try {
      fs.mkdirSync(lockDir);
      return;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
    let age = 0;
    try {
      age = Date.now() - fs.statSync(lockDir).mtimeMs;
    } catch {
      continue;
    }
    if (age > LOCK_TIMEOUT_MS) {
      // 中断された導入が残したロックとみなして消す
      fs.rmSync(lockDir, { recursive: true, force: true });
      continue;
    }
    if (Date.now() - start > LOCK_TIMEOUT_MS) {
      throw new Error(`依存パッケージの導入を待つ時間が上限を超えた: ${lockDir}`);
    }
    sleep(500);
  }
}

function ensureRuntime() {
  const hash = lockfileHash();
  if (isInstalled(hash)) return;
  acquireLock();
  try {
    if (isInstalled(hash)) return;
    console.error("ja-doc-lint: 依存パッケージを導入する（初回のみ）");
    const win = process.platform === "win32";
    const r = spawnSync(
      win ? "npm.cmd" : "npm",
      ["ci", "--prefix", runtimeDir, "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"],
      // 導入の出力は標準エラー出力に回し、検査結果と混ぜない
      { stdio: ["ignore", process.stderr, process.stderr], shell: win },
    );
    if (r.error || r.status !== 0) {
      throw new Error(`npm ci が失敗した: ${r.error ? r.error.message : `終了コード ${r.status}`}`);
    }
    fs.writeFileSync(markerFile, hash);
  } finally {
    fs.rmSync(lockDir, { recursive: true, force: true });
  }
}

try {
  ensureRuntime();
} catch (e) {
  console.error(`ja-doc-lint: ${e.message}`);
  process.exit(2);
}

const cli = path.join(modulesDir, "textlint", "bin", "textlint.js");
const result = spawnSync(
  process.execPath,
  [
    cli,
    "--config",
    path.join(root, "config", "textlintrc.json"),
    "--rules-base-directory",
    modulesDir,
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
if (result.error) {
  console.error(`ja-doc-lint: ${result.error.message}`);
  process.exit(2);
}
process.exit(result.status ?? 2);
