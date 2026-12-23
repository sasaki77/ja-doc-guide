# CLAUDE.md

このリポジトリは、日本語の技術文書を AI エージェントに書かせるための Skill と、textlint による検査を提供する。
利用者向けの説明は README.md にある。

## 構成

- `skills/write-ja-doc/SKILL.md`：執筆と推敲の手順を示す Skill
- `skills/write-ja-doc/references/style.md`：Skill が読み込む、文章の書き方
- `.pre-commit-hooks.yaml`、`bin/ja-doc-lint.js`：他のリポジトリから使う pre-commit フック
- `config/`：textlint の設定と表記の辞書
- `runtime/`：textlint と規則のパッケージ。バージョンは `runtime/package-lock.json` で固定する
- `test/`：見本の文書と、検出結果を確かめるテスト
- `examples/`：Skill の有無で作った文書を比べる見本

## コマンド

次のコマンドは、リポジトリのルートで実行する。

```sh
npm run setup              # runtime/ に依存パッケージを入れる
npm test                   # 見本の文書で検出結果を確かめる
npm run lint -- <ファイル>  # 文書を検査する
```

## 守ること

### Skill

- Skill はすべて自分たちで書く。第三者の Skill を取り込まない。
- SKILL.md は1,500字程度までにする。補助のファイルは `references/style.md` だけにする。
- 必ず守る決まりと手順は SKILL.md に、文章の書き方は `references/style.md` に書く。同じ内容を両方に書かない。
- SKILL.md の「必ず守ること」にある4つの決まりは、削ったり弱めたりしない。

### Skill の確認と見本

- `style.md` を直したときは、関係する用途の文書を1回だけ作り、直したかった点を読んで確かめる。直っていないときだけ、もう1回作る。
- 見本（`examples/`）は、タグを付けるときだけ作り直す。Skill のあり・なしで1回ずつ作る。
- 採点役による採点は、指示があるときだけ行う。

### 検査の規則とパッケージ

- 規則や設定を変えたときは、`test/fixtures/` の見本の文書と `test/lint.test.js` の期待する結果を更新し、`npm test` を通す。
- 依存パッケージのバージョンは固定する。追加や更新は `npm install --prefix runtime --save-exact` で行う。
- `.pre-commit-hooks.yaml` の Node のバージョンと、README の記述をそろえる。

### 文書と公開

- 文書は自然な日本語で書き、`npm run lint` を通す。検査を通すために規則や設定を変えない。
- push、タグの作成、リポジトリの公開設定の変更は、指示があるまで行わない。
