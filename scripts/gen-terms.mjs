// docs/legal/terms-ja.md を単一正典として、拡張内の TERMS_BODY と
// 公開ページ landing/terms.html を生成する。生成物は手編集しないこと。
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { mdToHtml } from './md-to-html.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'docs/legal/terms-ja.md')

const GENERATED_HEADER = '// 自動生成ファイル。編集しないこと。`pnpm gen:terms` で再生成する。\n'

export function renderTermsBodyTs(markdown) {
  return `${GENERATED_HEADER}\nexport const TERMS_BODY = ${JSON.stringify(markdown)}\n`
}

export function renderTermsHtml(markdown) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>利用規約 — LETUS Task Watcher</title>
<link rel="canonical" href="https://lms.waiteu.dev/terms">
<style>
body { margin: 0; line-height: 1.8;
  font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; color: #1a1a1a; }
main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
main h1 { font-size: 24px; margin: 0 0 24px; }
main h2 { font-size: 19px; margin: 32px 0 12px; }
main h3 { font-size: 16px; margin: 24px 0 8px; }
main p { font-size: 15px; margin: 12px 0; }
main ul, main ol { font-size: 15px; margin: 12px 0; padding-left: 24px; }
main li { margin: 6px 0; }
main strong { font-weight: 700; }
main code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13.5px; background: #f2f2f4; padding: 1px 5px; border-radius: 4px; }
</style>
</head>
<body>
<!-- 自動生成ファイル。編集しないこと。pnpm gen:terms で再生成する。 -->
<main>${mdToHtml(markdown)}</main>
  <footer style="max-width:840px;margin:64px auto 0;padding:0 20px 48px;font-size:14px;line-height:1.75;color:#525252;text-align:left;">
    <nav aria-label="フッター" style="display:flex;flex-wrap:wrap;column-gap:16px;padding-bottom:8px;">
      <a href="/" style="color:#047857;padding:8px 0;text-decoration:underline;">トップページ</a>
      <a href="/terms" style="color:#047857;padding:8px 0;text-decoration:underline;">利用規約</a>
      <a href="/privacy" style="color:#047857;padding:8px 0;text-decoration:underline;">プライバシーポリシー</a>
      <a href="/transparency" style="color:#047857;padding:8px 0;text-decoration:underline;">透明性レポート</a>
      <a href="/changelog" style="color:#047857;padding:8px 0;text-decoration:underline;">アップデート履歴</a>
      <a href="https://litus.waiteu.dev/" style="color:#047857;padding:8px 0;text-decoration:underline;">スマホ版（リタス）</a>
      <a href="https://x.com/waiteu_dev" style="color:#047857;padding:8px 0;text-decoration:underline;">X</a>
      <a href="https://waiteu.dev/" style="color:#047857;padding:8px 0;text-decoration:underline;">開発者サイト</a>
    </nav>
    <p>© 2026 waiteu. 東京理科大学非公式の学生個人プロジェクトです。</p>
  </footer>
</body>
</html>
`
}

// 直接実行された時だけ生成する。import しただけで生成物を書き換えないようにするため。
// （このガードが無かったため、2026-07-19 に手で足した canonical が import 時の再生成で消えた）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const markdown = readFileSync(SOURCE, 'utf8')
  writeFileSync(join(root, 'src/legal/termsBody.ts'), renderTermsBodyTs(markdown))
  writeFileSync(join(root, 'landing/terms.html'), renderTermsHtml(markdown))
  console.log('generated: src/legal/termsBody.ts, landing/terms.html')
}
