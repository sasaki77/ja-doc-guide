// 1、2文の文章だけの節に付いた小見出し（h3以下）を検出する。
// 表、図、コード、箇条書きを含む節と、下の階層の見出しを持つ節は対象にしない。
"use strict";

const MAX_SENTENCES = 2;

function countSentences(text) {
  return text
    .split(/[。！？]|\n/)
    .filter((s) => /[^\s）」』]/.test(s)).length;
}

module.exports = function (context) {
  const { Syntax, RuleError, report, getSource } = context;
  return {
    [Syntax.Document](node) {
      const children = node.children;
      children.forEach((header, i) => {
        if (header.type !== Syntax.Header || header.depth < 3) return;
        const rest = children.slice(i + 1);
        const end = rest.findIndex((n) => n.type === Syntax.Header);
        if (end !== -1 && rest[end].depth > header.depth) return;
        const body = (end === -1 ? rest : rest.slice(0, end)).filter(
          // 検査を除外するコメントなどは、節の中身に数えない
          (n) => !(n.type === Syntax.Html && /^\s*<!--/.test(getSource(n))),
        );
        if (body.length === 0 || body.some((n) => n.type !== Syntax.Paragraph)) return;
        if (body.some((p) => p.children.some((n) => n.type === Syntax.Image))) return;
        const count = body.reduce((sum, p) => sum + countSentences(getSource(p)), 0);
        if (count > MAX_SENTENCES) return;
        report(
          header,
          new RuleError(
            `小見出しの下が${count}文だけである。小見出しを外して段落だけにするか、関係の近い節とまとめる。そこだけを探して読む人がいるときは残してよい`,
          ),
        );
      });
    },
  };
};
