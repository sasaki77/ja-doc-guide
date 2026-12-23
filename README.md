# ja-doc-guide

日本語の技術文書を AI エージェントに書かせるための共通リポジトリである。
ADR や設計文書を主な対象とし、手順書や README などの技術文書全般にも使える。

次の2つを提供する。

- Skill `write-ja-doc`：執筆と推敲の手順をエージェントに示す
- pre-commit フック `ja-doc-lint`：Markdown の文書を textlint で検査する

## 構成

次の表に、主なファイルとディレクトリの内容を示す。
他のプロジェクトから使うのは、`skills/` の Skill と、`.pre-commit-hooks.yaml` で定義したフックである。

| パス | 内容 |
| --- | --- |
| `skills/write-ja-doc/SKILL.md` | Skill の本体 |
| `skills/write-ja-doc/references/style.md` | Skill が読み込む、文章の書き方 |
| `.pre-commit-hooks.yaml` | pre-commit フックの定義 |
| `bin/ja-doc-lint.js` | 同梱の設定で textlint を実行するスクリプト |
| `config/textlintrc.json` | textlint の規則と設定 |
| `config/prh.yml` | 表記と、漢字と仮名の使い分けを統一するための辞書 |
| `runtime/` | textlint と規則のパッケージ。バージョンを `package-lock.json` で固定する |
| `test/` | 見本の文書と、検出結果を確かめるテスト |
| `examples/` | Skill の有無で作った文書を比べる見本 |

## pre-commit フックを使う

各プロジェクトの `.pre-commit-config.yaml` に次のように書く。
`rev` には、このリポジトリのタグかコミットのハッシュを書く。

```yaml
repos:
  - repo: https://github.com/sasaki77/ja-doc-guide
    rev: <タグかコミットのハッシュ>
    hooks:
      - id: ja-doc-lint
```

各プロジェクトには Node を入れなくてよい。
pre-commit が Node 26.15.1 を取得し、フック専用の環境に入れる。
必要なものは Python と pre-commit だけである。

```sh
pip install pre-commit
pre-commit install
```

対象は Markdown のファイルである。
一部のファイルを除くときは、`exclude` を使う。

```yaml
      - id: ja-doc-lint
        exclude: ^CHANGELOG\.md$
```

### 初回の実行

textlint と規則のパッケージは、フックを初めて実行したときに `npm ci` で入れる。
このため、初回の実行では npm のレジストリへ接続できる必要がある。
2回目からは、入れたパッケージを使う。

pre-commit の通常の導入方法では、依存パッケージが使う別のパッケージのバージョンを固定できない。
フックの実行時に `npm ci` で入れるのは、それらのバージョンも `runtime/package-lock.json` のとおりにそろえるためである。

### CI で使う

GitHub Actions では、次のように実行する。
pre-commit の環境をキャッシュすると、2回目からは Node とパッケージの取得を省ける。

```yaml
jobs:
  ja-doc-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - uses: actions/cache@v4
        with:
          path: ~/.cache/pre-commit
          key: pre-commit-${{ hashFiles('.pre-commit-config.yaml') }}
      - run: pip install pre-commit
      - run: pre-commit run --all-files --show-diff-on-failure
```

## 検査の内容

次の表に、検査に使う規則と、それぞれが主に検出するものを示す。
設定は `config/textlintrc.json` にある。

| 規則 | 主に検出するもの |
| --- | --- |
| textlint-rule-preset-ja-technical-writing | 文体の混在、文の長さ（120字を超える文）、読点の数、ら抜き言葉、冗長な表現 |
| @textlint-ja/textlint-rule-preset-ai-writing | 誇張した表現、太字の多用、絵文字や `**項目**:` の形の箇条書き |
| textlint-rule-prh | 表記の揺れ、仮名で書く語の漢字（`config/prh.yml`） |
| @textlint-rule/textlint-rule-pattern | 曖昧な語、「の」による名詞の連続 |

このほかに textlint-filter-rule-comments を使い、コメントで検査を除外できるようにしている。

指摘には error と warning の2種類がある。

- error があると、コミットは止まる。
- warning は表示するだけで、コミットは止めない。誤検出が多い規則と、文の長さや読点の数のように目安として使う規則を warning にしている。

文体は「である」調と「です・ます」調のどちらでもよく、混ざっているときだけ error にする。
本文と箇条書きは別々に調べるため、本文と箇条書きの文体が違っていても検出しない。
「保存する」のような文と「です・ます」調の文が混ざっていても検出しない。

### 検査を除外する

引用や固有名詞など、直すべきでない箇所はコメントで除外できる。
次の例では、製品名に含まれる感嘆符を検査から除外している。

```markdown
<!-- textlint-disable ja-technical-writing/no-exclamation-question-mark -->
製品名「Hello!」を使う。
<!-- textlint-enable ja-technical-writing/no-exclamation-question-mark -->
```

Skill では、エージェントがこのコメントを書くことを禁じている。
除外するかどうかは人が判断する。

## Skill を使う

Claude Code は、`~/.claude/skills/` か、プロジェクトの `.claude/skills/` にある Skill を読む。

個人のプロジェクトでは、このリポジトリを手元に置き、Skill のディレクトリへのシンボリックリンクを作る。
こうすると、すべてのプロジェクトで同じバージョンを使える。
次のコマンドは、このリポジトリのルートで実行する。

```sh
ln -s "$PWD/skills/write-ja-doc" ~/.claude/skills/write-ja-doc
```

共同開発のプロジェクトでは、`skills/write-ja-doc` をプロジェクトの `.claude/skills/` に複製してコミットする。
こうすると、全員が同じバージョンを使える。
このリポジトリで Skill を更新したときは、複製し直す。

Skill は仕上げに `ja-doc-lint` のフックを実行する。
Skill を使うプロジェクトには、フックも設定しておく。

Skill を使わずに作った文書と、使って作った文書の見本を `examples/` に置いた。

## 規則を追加する、調整する

1. `config/textlintrc.json` か `config/prh.yml` を変更する。
   置き換える規則は `prh.yml` に、指摘だけする規則は `textlintrc.json` の `@textlint-rule/pattern` に書く。
2. `test/fixtures/` の見本の文書と、`test/lint.test.js` の期待する結果を更新する。
3. `npm test` を実行する。

規則のパッケージを追加するときやバージョンを上げるときは、`runtime/` で npm を実行する。

```sh
npm install --prefix runtime --save-exact <パッケージ>@<バージョン>
```

## 開発

このリポジトリの開発には Node 22.12 以上が必要である。
次のコマンドで、準備とテストをし、文書を検査する。

```sh
npm run setup   # runtime/ に依存パッケージを入れる
npm test        # 見本の文書で検出結果を確かめる
npm run lint -- README.md
```

## 制約

- Windows では動作を確かめていない。
- textlint 16.1.4 は、依存する glob と minimatch について中程度の脆弱性の警告を受けている。
  どちらもファイル名のパターンを展開する処理に関するものである。
  pre-commit は、パターンではなくファイル名をそのまま渡す。

## ライセンス

MIT
