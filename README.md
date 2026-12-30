# sadamura.jp — Personal Academic Website

Astro implementation of Masahiro Sadamura's personal research website.
The design and information architecture take their cue from
[Tomoya Mukai's site](https://mukait.fool.jp/).

- **Build source (papers)**: `data/papers.bib` がビルド正本（`npm run bib` で `src/data/papers.json` を生成）。

## Quick start

```bash
npm install
npm run bib        # data/papers.bib → src/data/papers.json
npm run dev        # http://localhost:4321
npm run build      # outputs to ./dist
npm run preview    # serve ./dist locally
npm run check      # astro check (TypeScript + Astro)
npm run check:dates # after a build: the dates in the sitemap are those the pages show
npm run preflight  # bib + check + build + dates sanity check before push
```

Node 22 LTS or newer（`package.json` の `engines.node` は `>=22`、CI も Node 22）.

## Folder layout

```
sadamura-jp/
├── astro.config.mjs          ← Astro 5.x, i18n (ja default, /en and /zh prefixes), sitemap (404 除外)
├── package.json              ← scripts: dev / build / preview / bib / check / check:dates / preflight
├── tsconfig.json             ← strict + path aliases (@components, @layouts, ...)
├── .github/workflows/deploy.yml ← GitHub Pages 自動デプロイ (Node 22)
├── data/
│   └── papers.bib            ← BibTeX ビルド正本
├── public/
│   ├── CNAME                 ← sadamura.jp (custom domain)
│   ├── favicon.svg / favicon.ico       ← MS モノグラム（svg + 16/32/48 ico）
│   ├── apple-touch-icon.svg / .png     ← 180×180
│   ├── og.svg / og.png                 ← 1200×630 OGP 画像
│   ├── manifest.webmanifest            ← PWA マニフェスト
│   ├── robots.txt            ← 検索は許可。名を挙げた AI のロボット 7 種は、サービス・法定の表示・/zh/（profile を除く）だけ許可
│   └── files/                ← 公開 PDF（スライド・ポスター・大会プログラム・受賞資料）
├── scripts/
│   ├── bib2json.mjs          ← data/papers.bib → src/data/papers.json
│   ├── gen_r8_matching.mjs   ← 検証ラボの照合表（src/data/r8_matching.json）を作る
│   ├── check-dates.mjs       ← 組んだ後の検査（サイトマップと頁の「最終更新」の日）
│   └── preflight.mjs         ← push 前ローカル検証（bib / check / build / 日付）
└── src/
    ├── content/config.ts     ← `papers` collection (file loader, zod schema)
    ├── data/papers.json      ← generated; .gitignored
    ├── i18n/                 ← ja.json / en.json / zh.json / index.ts
    ├── styles/global.css     ← 藍アクセント + UD フォント + ダーク + a11y
    ├── lib/                  ← page-dates.ts（頁ごとの最終更新の日）/ publications-ld.ts（業績の JSON-LD）
    ├── layouts/BaseLayout.astro
    ├── components/
    │   ├── Header.astro      ← brand + Nav + LangSwitch
    │   ├── Nav.astro         ← 言語ごとのメニュー
    │   ├── LangSwitch.astro  ← JA / EN / ZH
    │   ├── Footer.astro      ← CC BY-NC-SA + RSS + about
    │   ├── SEO.astro         ← OGP / Twitter / JSON-LD (Person / WebSite / ProfilePage / 業績の一覧 / Breadcrumb)
    │   └── PaperEntry.astro  ← 1 引用エントリ（フィルタ用 data-attr 込）
    ├── data/zh-guide.ts      ← /zh/guide 記事メタの正本（title/headline/description/keywords）
    └── pages/                ← 各ページ（JA / EN / ZH-CN）
        ├── index.astro       ← 日本語デフォルト
        ├── profile.astro
        ├── publications.astro    ← 3 軸フィルタ（type/year/topic）
        ├── resources.astro
        ├── contact.astro
        ├── about.astro
        ├── services.astro    ← 有償サービス（Service JSON-LD 付き）
        ├── legal.astro       ← 特定商取引法に基づく表記・プライバシーポリシー（JA のみ）
        ├── lab/              ← 検証ラボ（r8-tanto / r8-tanto-kekka）
        ├── 404.astro
        ├── rss.xml.ts        ← RSS フィード（JA のみ）
        ├── en/               ← 英語版（index / profile / publications / resources / contact / about / services / lab / 404）
        └── zh/               ← 簡体字版（index / profile / services / contact / privacy + guide ハブ + 記事）
```

> `/legal` は JA のみ。EN / ZH のフッタからも同ページへリンクし、ZH の `/zh/services`
> には取引条件の要点を中国語で併記している。

## How content flows

```
researchmap (source of truth)
    │
    ▼ manual export
data/papers.bib                                  ← BibTeX ビルド正本
    │
    ▼ npm run bib  (scripts/bib2json.mjs)
src/data/papers.json                             ← Astro Content Layer fixture（生成物・.gitignored）
    │
    ▼ getCollection('papers')  (schema: src/content/config.ts)
publications.astro / en/publications.astro       ← rendered 3-axis filter list
```

業績を増やしたいときは `data/papers.bib` に entry を 1 つ足し、commit して `main` に push します。
GitHub Actions が `bib → json → build → Pages` を回します。

## Design rules

- **Pages**: 4 柱 (profile / publications / resources / contact) + top を核に、about・404・services・legal・lab を加えた構成（中国語版は top / profile / services / contact / guide / privacy）。JA / EN / ZH-CN の 3 言語。むやみに増設しない
- **Colors**: 白黒基調 + **アクセント 1 色＝藍 `#165e83`**（light。dark は `#7fb3d3`）。藍はリンク・見出しアクセント（h1 縦棒 / h2 下線）・現在地/選択状態・focus リング・検証ラボのチップなど。多色化はしない
- **Fonts**: 本文＝**UD デジタル教科書体**優先（無ければ **BIZ UDPGothic** に自動フォールバック）。見出し・ナビ・表＝**BIZ UDPGothic** のゴシック固定。Web フォントは **BIZ UDPGothic 400/700 のみ Google Fonts から読込**（`display=swap` + preconnect）。中国語の頁は、端末に在る簡体字のフォントを先頭に置く
- **Headings**: h1 左寄せ + 藍の左縦棒 / h2 藍の下線 / h3 太字のみ
- **Links / focus**: リンク＝藍・hover で下線強調・visited も藍系 / focus-visible＝藍のリング
- **No**: パララックス・カルーセル・大型顔写真・ロゴ・派手なアニメーション（画像は最小）

## Features

- レスポンシブ（mobile / tablet / desktop）
- ダークモード（`prefers-color-scheme`）
- `prefers-reduced-motion` 対応
- OGP + Twitter Card + JSON-LD Person schema
- hreflang ja / en / zh-CN + canonical
- Sitemap（`lastmod` は頁の「最終更新」と同じ日）+ RSS
- Print stylesheet
- WCAG 2.1 AA を目標（skip link / focus-visible / keyboard nav）

## Deployment

1. リポジトリを GitHub に push（`main` ブランチ）
2. Settings → Pages → Source = "GitHub Actions"
3. `.github/workflows/deploy.yml` が自動実行 → Pages 公開
4. Settings → Pages → Custom domain に `sadamura.jp` を保存
5. ドメインの管理画面で DNS:
   - `A @ → 185.199.108.153` (and 109/110/111)
   - `AAAA @ → 2606:50c0:8000::153` (and 8001 / 8002 / 8003)
   - `CNAME www → <username>.github.io`
6. GitHub Pages の "Enforce HTTPS" を ON に

## Maintenance

| 操作 | コマンド |
|---|---|
| 業績追加 | `data/papers.bib` に `@article{...}` を 1 つ足して push |
| プロフィール変更 | 該当 `.astro` を編集して push |
| 言語切替テスト | `npm run dev` → `/` / `/en/` を行き来 |
| Lighthouse 監査 | `npm run build && npm run preview` → DevTools |
| 依存更新 | `npm outdated` → `npm update` → `npm run check` で確認 |

### 頁の「最終更新」の日

- 日は git の履歴から出る（`src/lib/page-dates.ts`）。頁のファイルと、頁が `@data/…` や `getCollection` で取り込むデータの、最後のコミットの日。コミットしていない変更が在る間は出ない。
- 新しい頁は、コミットすれば日が出る。データは `@data/…` の形で取り込む（ほかの書き方は数えない）。content collection を増やす時は、`COLLECTION_SOURCES` に元のファイルを足す。
- 注・リンク・JSON-LD だけの直しは、字の直しと分けてコミットし、文に `Last-Updated: unchanged` の行を足す（そのコミットは、どの頁の日にも数えない）。
- 組んだ後に `npm run check:dates` で、サイトマップと頁の日が同じか、日の無い頁が無いかを見る。

## License

- Source code: MIT
- Site text and images, and the slides and posters in `public/files/`: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Third-party material quoted in them is not covered.
- Papers, preprints, conference programs, copies of award pages, and similar files: the terms of their original sources
