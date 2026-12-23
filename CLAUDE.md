# CLAUDE.md

このリポジトリは、日本語の技術文書をAIエージェントに書かせるためのSkillと、textlintによる検査を提供する。
利用者向けの説明はREADME.mdにある。

## 構成

- `skills/write-ja-doc/SKILL.md`：執筆と推敲の手順を示すSkill
- `skills/write-ja-doc/references/`：Skillが読み込む、文章の書き方
  - `content.md`：新しく書くときと、構成も直すときに使う、内容と構成の書き方
  - `style.md`：どの文書にも使う、文と表記の書き方
  - `technical.md`：技術文書の書き方
  - `formats.md`：ファイル形式ごとの書き方
- `.pre-commit-hooks.yaml`、`bin/ja-doc-lint.js`：他のリポジトリから使うpre-commitフック
- `config/`：textlintの設定と表記の辞書
- `rules/`：自作したtextlintの規則
- `runtime/`：textlintと規則のパッケージ。バージョンは`runtime/package-lock.json`で固定する
- `test/`：見本の文書と、検出結果を確かめるテスト
- `examples/`：Skillの有無で作った文書を比べる見本

## コマンド

次のコマンドは、リポジトリのルートで実行する。

```sh
npm run setup              # runtime/に依存パッケージを入れる
npm test                   # 見本の文書で検出結果を確かめる
npm run lint -- <ファイル>  # 文書を検査する
```

## 守ること

### Skill

- Skillはすべて自分たちで書く。第三者のSkillを取り込まない。
- SKILL.mdは1,500字程度までにする。補助のファイルは`references/`に置き、SKILL.mdから直接リンクする。
- 書き方の決まりは、特定の文書の種類や形式だけに当てはまるものを`technical.md`か`formats.md`に書く。それ以外は、1つの文を見て直せるものを`style.md`に、文書の全体や材料を見ないと決められないものを`content.md`に書く。
- 文書の種類（ADR、手順書など）ごとのファイルは、その種類だけの決まりがたまってから作る。
- 必ず守る決まりと手順はSKILL.mdに、文章の書き方は`references/`に書く。同じ内容を2つ以上のファイルに書かない。
- SKILL.mdの「必ず守ること」にある4つの決まりは、削ったり弱めたりしない。

### Skillの確認と見本

- `references/`のファイルを直したときは、関係する用途の文書を1回だけ作り、直したかった点を読んで確かめる。直っていないときだけ、もう1回作る。
- 見本（`examples/`）は、タグを付けるときだけ作り直す。Skillのあり・なしで1回ずつ作る。
- 採点役による採点は、指示があるときだけ行う。

### 検査の規則とパッケージ

- 規則や設定を変えたときは、`test/fixtures/`の見本の文書と`test/lint.test.js`の期待する結果を更新し、`npm test`を通す。
- 依存パッケージのバージョンは固定する。追加や更新は`npm install --prefix runtime --save-exact`で行う。
- `.pre-commit-hooks.yaml`のNodeのバージョンと、READMEの記述をそろえる。

### 文書と公開

- 文書は自然な日本語で書き、`npm run lint`を通す。検査を通すために規則や設定を変えない。
- タグを付ける前に、`package.json`のバージョンをタグにそろえる。
- push、タグの作成、リポジトリの公開設定の変更は、指示があるまで行わない。
