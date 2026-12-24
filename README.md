# ja-doc-guide

日本語の文書をAIエージェントに書かせるための共通リポジトリである。
報告書、お知らせ、スライドなど、文書の種類を問わずに使える。
ADR、設計文書、手順書、READMEなどの技術文書には、専用の書き方も用意している。

次の2つを提供する。

- Skill `write-ja-doc`：執筆と推敲の手順をエージェントに示す
- pre-commitフック`ja-doc-lint`：Markdownの文書をtextlintで検査する

Skillは、pre-commitやフックのない環境でも使える。
両方がそろった環境では、SkillがMarkdownの文書の仕上げにフックを実行する。

Skillを使わずに作った文書と、使って作った文書の見本を`examples/`に置いた。

## Skillの使い方

Claude Codeは、`~/.claude/skills/`か、プロジェクトの`.claude/skills/`にあるSkillを読む。

個人のプロジェクトでは、このリポジトリを手元に置き、Skillのディレクトリへのシンボリックリンクを`~/.claude/skills/`に作る。
こうすると、すべてのプロジェクトで同じバージョンを使える。
次のコマンドは、このリポジトリのルートで実行する。

```sh
ln -s "$PWD/skills/write-ja-doc" ~/.claude/skills/write-ja-doc
```

共同開発のプロジェクトでは、`skills/write-ja-doc`をプロジェクトの`.claude/skills/`に複製してコミットする。
こうすると、全員が同じバージョンを使える。
このリポジトリでSkillを更新したときは、複製し直す。

### textlintを使うかどうかの選択

Skillがtextlintを実行するかどうかは、プロジェクトごと、環境ごとに選べる。

| 選び方 | 設定 |
| --- | --- |
| 使う | プロジェクトに`ja-doc-lint`のフックを設定し、環境にpre-commitを入れる |
| プロジェクト全体で使わない | フックを設定しない |
| 自分の環境でpre-commitを使わない | pre-commitを入れない |
| pre-commitは使い、textlintだけ使わない | 環境変数`SKIP`に`ja-doc-lint`を指定する |

使わない環境では、Skillは検査を省き、検査していないことを報告する。
pre-commitやtextlintを自分で導入することはない。

`SKIP`は、指定したフックを飛ばすための[pre-commitの環境変数](https://pre-commit.com/#temporarily-disabling-hooks)である。
複数のフックを飛ばすときは、IDをコンマで区切る。

Claude Codeでは、[設定ファイルの`env`](https://code.claude.com/docs/en/settings)に環境変数を書ける。
自分のすべてのプロジェクトで使わないなら`~/.claude/settings.json`に、1つのプロジェクトだけなら`.claude/settings.local.json`に、次のように書く。

```json
{
  "env": {
    "SKIP": "ja-doc-lint"
  }
}
```

この設定は、Claude Codeが実行するコミットにも効く。
自分でコミットするときもフックを飛ばすなら、シェルの設定ファイルに`export SKIP=ja-doc-lint`と書く。

## pre-commitフックの使い方

### フックの設定

フックを使うには、Pythonとpre-commitが必要である。
Nodeは、pre-commitがNode 26.15.1を取得してフック専用の環境に入れるので、各プロジェクトに入れなくてよい。

1. 各プロジェクトの`.pre-commit-config.yaml`に、フックの設定を書く。
   `rev`には、このリポジトリのタグかコミットのハッシュを書く。

   ```yaml
   repos:
     - repo: https://github.com/sasaki77/ja-doc-guide
       rev: <タグかコミットのハッシュ>
       hooks:
         - id: ja-doc-lint
   ```

2. pre-commitを入れ、コミットのときにフックが動くようにする。

   ```sh
   pip install pre-commit
   pre-commit install
   ```

フックは、Markdownのファイルを検査する。
一部のファイルを除くときは、`exclude`を使う。
次の例では、`CHANGELOG.md`を検査から除いている。

```yaml
      - id: ja-doc-lint
        exclude: ^CHANGELOG\.md$
```

### 初回の実行

textlintと規則のパッケージは、フックを初めて実行したときに`npm ci`で入れる。
そのため、初回の実行ではnpmのレジストリへ接続できる必要がある。
2回目からは、入れたパッケージを使う。

pre-commitの通常の導入方法では、依存パッケージが使う別のパッケージのバージョンを固定できない。
フックの実行時に`npm ci`で入れるのは、それらのバージョンも`runtime/package-lock.json`のとおりにそろえるためである。

### CIでの実行

次の例は、GitHub Actionsですべてのファイルを検査する設定である。
pre-commitの環境をキャッシュしているので、2回目からはNodeとパッケージの取得を省ける。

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

### 検査の規則

次の表に、検査に使う規則と、それぞれが主に検出するものを示す。
設定は`config/textlintrc.json`にある。

| 規則 | 主に検出するもの |
| --- | --- |
| textlint-rule-preset-ja-technical-writing | 文体の混在、文の長さ（120字を超える文）、読点の数、ら抜き言葉、冗長な表現 |
| @textlint-ja/textlint-rule-preset-ai-writing | 誇張した表現、太字の多用、絵文字や`**項目**:`の形の箇条書き |
| textlint-rule-ja-space-between-half-and-full-width | 日本語と半角英数字の間に入れた空白 |
| textlint-rule-ja-space-around-code | 文中のコードの前後に入れた空白 |
| textlint-rule-prh | 表記の揺れ、仮名で書く語の漢字（`config/prh.yml`） |
| @textlint-rule/textlint-rule-pattern | 曖昧な語、「の」による名詞の連続 |
| textlint-rule-short-subsection（`rules/`にある自作の規則） | 1、2文の文章だけの節に付いた小見出し（`###`以下） |

このほかにtextlint-filter-rule-commentsを使い、コメントで検査を除外できるようにしている。

文体は「である」調と「です・ます」調のどちらでもよく、混ざっているときだけerrorにする。
ただし、次の場合は、文体が違っていても検出しない。

- 本文と箇条書きの文体が違う場合。本文と箇条書きは別々に調べる。
- 「保存する」のような文と、「です・ます」調の文が混ざっている場合

### 指摘の種類

指摘にはerrorとwarningの2種類がある。

- error：コミットを止める。
- warning：表示するだけで、コミットは止めない。

warningにしているのは、誤検出が多い規則と、目安として使う規則である。
目安として使う規則には、文の長さ、読点の数、短い節の小見出しがある。

### 検査の除外

引用や固有名詞など、直すべきでない箇所はコメントで除外できる。
次の例では、製品名に含まれる感嘆符を検査から除外している。

```markdown
<!-- textlint-disable ja-technical-writing/no-exclamation-question-mark -->
製品名「Hello!」を使う。
<!-- textlint-enable ja-technical-writing/no-exclamation-question-mark -->
```

Skillでは、エージェントがこのコメントを書くことを禁じている。
除外するかどうかは人が判断する。

## Windowsでの動作と脆弱性の警告

Windowsでは動作を確かめていない。

textlint 16.1.4は、依存するglobとminimatchについて、中程度の脆弱性の警告を受けている。
どちらの脆弱性も、ファイル名のパターンを展開する処理に関するものである。
pre-commitは、パターンではなくファイル名をそのまま渡す。

## このリポジトリの開発

### 開発の準備とコマンド

開発にはNode 22.12以上が必要である。
次のコマンドは、依存パッケージの準備、テスト、文書の検査に使う。
どれも、このリポジトリのルートで実行する。

```sh
npm run setup              # runtime/に依存パッケージを入れる
npm test                   # 見本の文書で検出結果を確かめる
npm run lint -- README.md  # 文書を検査する
```

### 規則の追加と調整

1. `config/textlintrc.json`か`config/prh.yml`を変更する。
   置き換える規則は`prh.yml`に、指摘だけする規則は`textlintrc.json`の`@textlint-rule/pattern`に書く。
2. `test/fixtures/`の見本の文書と、`test/lint.test.js`の期待する結果を更新する。
3. `npm test`を実行する。

規則のパッケージを追加するときや、バージョンを上げるときは、このリポジトリのルートで次のコマンドを実行する。

```sh
npm install --prefix runtime --save-exact <パッケージ>@<バージョン>
```

### ファイルの構成

次の表に、主なファイルとディレクトリの内容を示す。
他のプロジェクトから使うのは、`skills/`のSkillと、`.pre-commit-hooks.yaml`で定義したフックである。

| パス | 内容 |
| --- | --- |
| `skills/write-ja-doc/SKILL.md` | Skillの本体 |
| `skills/write-ja-doc/references/content.md` | 新しく書くときと、構成も直すときに使う、内容と構成の書き方 |
| `skills/write-ja-doc/references/style.md` | どの文書にも使う、文と表記の書き方 |
| `skills/write-ja-doc/references/technical.md` | 技術文書だけに使う書き方 |
| `skills/write-ja-doc/references/formats.md` | Markdown、HTML、スライドの、形式ごとの書き方 |
| `.pre-commit-hooks.yaml` | pre-commitフックの定義 |
| `bin/ja-doc-lint.js` | 同梱の設定でtextlintを実行するスクリプト |
| `config/textlintrc.json` | textlintの規則と設定 |
| `rules/` | 自作したtextlintの規則 |
| `config/prh.yml` | 表記と、漢字と仮名の使い分けを統一するための辞書 |
| `runtime/` | textlintと規則のパッケージ。バージョンを`package-lock.json`で固定する |
| `test/` | 見本の文書と、検出結果を確かめるテスト |
| `examples/` | Skillの有無で作った文書を比べる見本 |

## 参考にした資料

文章の書き方と`config/prh.yml`の辞書の一部は、次の資料を参考にした。

- 本多勝一『新装版 日本語の作文技術』（講談社）
- 藤沢晃治『「分かりやすい表現」の技術』（講談社ブルーバックス）
- 石黒圭『文章は接続詞で決まる』（光文社新書）
- 文化審議会[「公用文作成の考え方（建議）」](https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/93657201.html)（2022年1月7日）と、付属の解説
- 内閣訓令第1号[「公用文における漢字使用等について」](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/sanko/koyobun/index.html)（2010年11月30日）
- [yomiyasu](https://github.com/nanaism/yomiyasu)

## ライセンス

MIT
