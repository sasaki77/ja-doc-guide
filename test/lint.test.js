// 見本の文書を検査し、検出結果が期待どおりかを確かめる。
// 規則や設定を変えたときに、検出の増減をこのテストで把握する。
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const bin = path.join(__dirname, "..", "bin", "ja-doc-lint.js");

function lint(name) {
  const file = path.join(__dirname, "fixtures", name);
  const r = spawnSync(process.execPath, [bin, "-f", "json", file], {
    encoding: "utf8",
  });
  const messages = JSON.parse(r.stdout)[0].messages.map((m) => [
    m.line,
    m.ruleId,
    m.severity === 2 ? "error" : "warning",
  ]);
  return { status: r.status, messages };
}

const sort = (rows) => [...rows].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));

test("問題のない文書ではエラーが出ない", () => {
  const { status, messages } = lint("ok.md");
  assert.equal(status, 0);
  // 既知の誤検出。warningなのでコミットは止まらない。
  assert.deepEqual(sort(messages), sort([
    [20, "@textlint-ja/ai-writing/no-ai-hype-expressions", "warning"], // 完全に停止する
    [44, "ja-technical-writing/no-doubled-joshi", "warning"], // 到着が遅れる場合がある
  ]));
});

test("「です・ます」調でそろえた文書では指摘が出ない", () => {
  const { status, messages } = lint("ok-desumasu.md");
  assert.equal(status, 0);
  assert.deepEqual(messages, []);
});

test("1、2文だけの節に付いた小見出しを検出する", () => {
  const { status, messages } = lint("short-subsection.md");
  assert.equal(status, 0);
  assert.deepEqual(sort(messages), sort([
    [9, "short-subsection", "warning"], // 1文
    [13, "short-subsection", "warning"], // 段落を分けた2文
  ]));
});

test("問題を含む文書では、意図した問題をすべて検出する", () => {
  const { status, messages } = lint("ng.md");
  assert.equal(status, 1);
  assert.deepEqual(sort(messages), sort([
    [3, "@textlint-rule/pattern", "error"], // 柔軟に
    [4, "@textlint-rule/pattern", "error"], // 必要に応じて
    [4, "@textlint-rule/pattern", "error"], // 適切に
    [4, "ja-technical-writing/ja-no-redundant-expression", "error"], // することができる
    [5, "@textlint-rule/pattern", "error"], // 「の」の連続
    [6, "prh", "error"], // ユーザ
    [6, "prh", "error"], // サーバ
    [7, "ja-technical-writing/no-doubled-joshi", "warning"], // 私は〜手順は
    [8, "ja-technical-writing/no-dropping-the-ra", "error"], // 見れる
    [9, "ja-technical-writing/sentence-length", "warning"], // 132字
    [9, "@textlint-ja/ai-writing/no-ai-hype-expressions", "warning"], // 大幅に
    [9, "ja-technical-writing/max-ten", "warning"], // 読点が多い
    [10, "ja-technical-writing/ja-no-weak-phrase", "warning"], // かもしれない
    [12, "ja-technical-writing/no-doubled-conjunction", "error"], // しかし、の連続
    [12, "ja-technical-writing/no-mix-dearu-desumasu", "error"], // 少ないほうの「である」調
    [13, "ja-technical-writing/no-exclamation-question-mark", "error"], // ！
    [15, "@textlint-ja/ai-writing/no-ai-list-formatting", "error"], // **注意**:
    [15, "@textlint-ja/ai-writing/no-ai-emphasis-patterns", "error"], // **注意**
    [16, "@textlint-ja/ai-writing/no-ai-list-formatting", "error"], // 絵文字
    [16, "@textlint-ja/ai-writing/no-ai-hype-expressions", "warning"], // 次世代の
    [18, "prh", "error"], // 但し
    [18, "prh", "error"], // 出来ない
    [19, "prh", "error"], // 確認して下さい
    [20, "prh", "error"], // 承認して頂く
    [21, "ja-space-between-half-and-full-width", "error"], // は Linux
    [21, "ja-space-between-half-and-full-width", "error"], // Linux で
    [22, "ja-space-around-code", "error"], // は `config.yaml`
    [22, "ja-space-around-code", "error"], // `config.yaml` に
  ]));
});
