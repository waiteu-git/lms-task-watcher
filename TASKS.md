# TASKS — Chrome Web Store 公開に向けたタスク

凡例: `[ ]` 未着手 / `[~]` 進行中 / `[x]` 完了

---

## P0: バグ修正（動作の正確性）

- [x] **background.js: lifecycleStatus の二重代入を修正**
  - `before_start` 判定が後続の `if` ブロックで上書きされる
  - 2つの代入ブロックを1つに統合し、優先順位を明確にする
  - `before_start > submitted > passed > active` の順で評価する

- [x] **background.js: onProgress で `state: 'completed'` を早期送信しない**
  - `mapWithConcurrency` の onProgress 内の `saveDeadlineScanStatus` に不完全なオブジェクト（`{ state: 'completed' }`のみ）を渡している
  - onProgress では `state: 'running'` の進捗情報のみ保存するよう修正する

- [x] **background.js: `notifyDeadlineSummary` をスキャン完了後の1回のみ呼ぶ**
  - 現在は onProgress（候補件数分）呼ばれており通知がスパムになる
  - `scanDeadlinesInBackground` の完了後（`mapWithConcurrency` 後）に1回だけ呼ぶ

---

## P1: Chrome Web Store 審査要件

- [x] **アイコンPNGの用意**
  - `public/favicon.svg` から sharp で 16/32/48/128px PNG を生成
  - `public/icons/` および `dist/icons/` に配置済み

- [x] **プライバシーポリシーの作成**
  - `privacy-policy.md` として作成済み
  - ストアに掲載するURLが必要（GitHub Pages または GitHub README の raw URL）

- [x] **ストア掲載情報の整備**
  - [x] 説明文（short / long）→ `store-listing.md` に記載済み
  - [x] プロモーション画像（440×280）→ `store-promo.png` 生成済み
  - [x] スクリーンショット（1280×800）→ `images/screenshots-1280x800-editable/` にスライド1〜5.PNG として準備済み

- [x] **`host_permissions` の最小化確認**
  - `https://letus.ed.tus.ac.jp/*` のみで最小限。`store-listing.md` に理由を記載済み

- [x] **manifest.jsonの `description` フィールドを改善**
  - 変更後: `"Never miss a LETUS assignment deadline. Automatically scans your courses and shows upcoming due dates with browser notifications."`（128文字）

---

## P2: コース登録フローの実装

- [x] **Content Scriptの作成**
  - `public/content.js` として作成（background.jsと同様にバニラJS）
  - `https://letus.ed.tus.ac.jp/*` 全ページで動作、`/course/view.php?id=XXXX` 形式のリンクを収集
  - `enabled: false` で登録（ユーザーがダッシュボードで手動でONにする）

- [x] **manifest.jsonに content_scripts を追加**
  - `matches: https://letus.ed.tus.ac.jp/*`、`run_at: document_idle`

- [x] **background.jsで `UPSERT_COURSES` メッセージを処理**
  - `upsertCourses` 関数と `saveCourses` 関数を追加
  - 既存コースのname/url/updatedAtのみ更新し `enabled` 状態は保持

---

## P3: background.jsのTypeScript化

- [x] **`src/background/index.ts` を作成**
  - `src/core/types.ts`・`src/core/scanStatus.ts` の型を再利用
  - P0バグ修正済みのロジックを型安全に再実装
  - `resolveLifecycleStatus()` として優先順位判定を独立した関数に分離

- [x] **`src/content/courseDetector.ts` を作成**
  - `Course` 型を利用した型安全な実装

- [x] **`vite.config.ts` のマルチエントリー設定**
  - `background` と `content` をエントリに追加
  - background は `"type": "module"` のサービスワーカーとして ES 形式で出力

- [x] **manifest.jsonに `"type": "module"` を追加**（background service worker）

- [x] **`public/background.js` と `public/content.js` を削除**
  - `pnpm build` で `dist/` に生成されるため不要

---

## P4: 通知・UX改善

- [x] **通知タイミングの拡張（24h前を追加）**
  - `notifiedDeadlineKeys` に `{id}:24h` を追加
  - background と App.tsx の両方で 1h → 3h → 24h の順に `else if` で排他判定

- [x] **Popupを開かなくても更新される仕組み**
  - `chrome.alarms` で2時間ごとに `runAutoScan()` を実行
  - `onInstalled` / `onStartup` でアラームを登録
  - manifest.jsonの `permissions` に `"alarms"` を追加

---

## P5: コード品質

- [x] **TypeScript型エラーがゼロであることの確認**
  - `pnpm tsc --noEmit` でエラーなし

- [x] **ESLintエラーがゼロであることの確認**
  - `pnpm lint` でエラーなし（PremiumGate.tsx の set-state-in-effect を修正）

- [x] **`src/core/assignmentScanner.ts` の整理**
  - background/index.ts に全ロジックが実装済みでどこからも import されていないため削除

---

## P6: v1.1.xリリース前QA

- [x] resetAllDataで手動課題も削除されるよう修正
- [x] 手動追加フォームの送信後にコース選択をリセット
- [x] ウィジェット表示をコースページ・課題提出ページに限定
- [x] コースページに課題ごとのインラインバッジ（締切+提出状況）を追加
- [x] 手動課題に提出済みトグルを追加
- [x] ダッシュボードのタイムラインに手動課題を統合（独立セクション廃止）
- [x] 締切通知（1h/3h/24h前）に手動課題を統合（popup側・background側）
- [x] 手動課題削除にUndoトーストを追加
- [x] content scriptのimport残存によるSyntaxErrorを修正（コース検出・手動課題ウィジェットが実機で完全に機能停止していた重大バグ）

---

## 完了済み

- [x] Popup UI（24時間以内・次の課題・ミニサマリ）
- [x] Dashboard UI（全セクション・コース選択・非表示管理）
- [x] 課題候補スキャン（scanLevel: strict/standard/broad）
- [x] 締切スキャン（HTML本文の正規表現パース）
- [x] 提出状況・ライフサイクル状態の判定（バグあり → P0参照）
- [x] 1h/3h前の締切通知（重複防止あり）
- [x] データ陳腐化通知（2h経過で自動更新）
- [x] 通知クリックで課題URLを開く
- [x] 非表示機能（Undo付き）
- [x] データ管理機能（削除・リセット）

---

## v1.2.0（2026-07-06 スコープ変更: 無料開放＋CLASS連携/シラバス/更新通知）

スコープ変更設計: `docs/superpowers/specs/2026-07-06-v1.2.0-scope-change-design.md`。無料開放（旧フェーズ1.5）とCLASS連携（フェーズ2）を **v1.2.0として一括リリース**する。`host_permissions` 追加で再審査になるため同じ機会にまとめる。Phase C（Web Store申請）は下記完了後。各機能の詳細設計は実装フェーズで個別に brainstorming → plan する。

- [x] **entitlement変更の実装**（完了: コミット `dfea278`・`f4efd46`）
  - 詳細設計: `docs/superpowers/specs/2026-07-04-free-first-entitlement-design.md`
  - 実装計画: `docs/superpowers/plans/2026-07-04-free-first-entitlement.md`
  - メモ・優先度・テーマのサブスクゲートを撤去（無料開放）、`PremiumGate.tsx`（未使用）を削除、`ProBanner`の機能リストをカスタム通知ルール・Discordのみに更新 — 全て適用済み・テーマは常時表示の `displaySettings` ブロックへ移動済み
  - バックエンド変更なし（同期は既に無料アカウント対応済み）

- [x] **CLASS時間割 収集＋グリッド表示**（実装計画: `docs/superpowers/plans/2026-07-07-class-timetable-integration.md`）
  - [x] パーサ移植: リタス `src/parsers/timetable.ts` → 拡張 `src/core/timetable.ts`（`node-html-parser`踏襲でlitusと同一・テスト/フィクスチャ同梱・13件通過）
  - [x] `manifest.json` の `host_permissions` に `https://class.admin.tus.ac.jp/*` を追加
  - [x] Content Scriptで時間割ページ `Kmd008` を取得（passive dumb grabber `src/content/classTimetable.ts`）→ `chrome.storage.local` に生HTML保存 → ダッシュボードで `parseTimetable` してグリッド表示（`TimetableSection`）
  - [x] 収集範囲は `table.classTable` と時限時刻のみに厳格限定（成績等は除外）
  - 実CLASS DOMでの疎通はユーザー環境で手動確認（WORKLOG記載の手順）

- [x] **科目連携（課題↔時間割の自動ひも付け）**
  - CLASS 7桁科目コード ↔ LETUSコース名埋込コードで突合（統合コースは複数コード対応）: `src/core/timetableLink.ts` の `linkAssignmentsToSlots`・課題カードに教室/時限/シラバスのチップ表示

- [x] **シラバス埋め込み表示**（設計: `docs/superpowers/specs/2026-07-07-v1.2.0-no3-syllabus-embed-design.md`、実装計画: `docs/superpowers/plans/2026-07-07-syllabus-embed.md`）
  - [x] URL生成移植: リタス `src/links/syllabus.ts` → 拡張 `src/core/syllabus.ts`（学年暦＋URL生成・テスト同梱・通過）。年度直接指定の `buildSyllabusUrlByYear` を追加
  - [x] CLASS静的HTMLシラバス（`SyllabusHtml.{年度}.{7桁コード}.html`、直リンク可）を fetch → パース（`src/core/syllabusParse.ts`、`.rowStyle`のラベル→値を汎用抽出）→ ダッシュボードのモーダル（`SyllabusModal.tsx`）で整形表示。無期限キャッシュ＋手動リフレッシュ。導線=時間割コマ📖＋課題チップ、ポップアップは新規タブフォールバック

- [x] **コース内容の更新通知（定義A）**（設計: `docs/superpowers/specs/2026-07-07-v1.2.0-no4-course-update-notification-design.md`、実装計画: `docs/superpowers/plans/2026-07-07-course-update-notification.md`）
  - [x] `/mod/*/view.php` リンク集合をコースごとにスナップショット（`courseSignature:{courseId}`）→ 既存スキャンのfetch済みHTMLから差分検知 → **追加のみ** Chrome通知＋ダッシュボードの項目履歴（`CourseUpdatesSection`）
  - [x] シグネチャ/差分（`src/core/courseUpdates.ts`: `computeCourseSignature`/`diffCourseSignature`/`computeCourseUpdate`）はリタス `src/updates/courseUpdates.ts` の双子。初回ベースライン・skipSaveガード（ログイン切れ時のベースライン破壊防止）
  - [x] `letusLinks`（リンク抽出）を拡張の `src/background/index.ts` から共有モジュール `src/core/letusLinks.ts`＋`src/core/htmlText.ts` へ抽出（挙動不変・既存テスト緑）＝設計書の言う「突き合わせ」を完了

- [x] **時間割UI改善＋コース自動選択＋ウェルカムガイド改訂**（2026-07-08、設計: `docs/superpowers/specs/2026-07-08-v1.2.0-release-timetable-onboarding-design.md`、実装計画: `docs/superpowers/plans/2026-07-08-v1.2.0-timetable-onboarding.md`、feature/v1.2.0-timetable-onboarding）
  - [x] 締切の緊急度カラーバッジ（当日=赤/今日を除く7日以内=橙、カレンダー日基準）＝`deadlineTier`（`src/utils/date.ts`）＋`linkAssignmentsToSlots`の`courseCodeUrgency`集計（scan＋手動課題、提出済/期限切れ/開始前除外、today>week>none）。件数チップ廃止（`courseCodeCounts`削除）
  - [x] ポップアップに「今日の時間割」を常設（`TodayTimetable.tsx`、週末→翌月曜=`resolveDisplayDay`）。ポップアップ幅390→440px
  - [x] コース内容に更新があるコマ／課題に**NEWバッジ**（未読更新コースの科目コード=`newBadgeCodes`をTimetableSection・TodayTimetableへ）
  - [x] 時間割にある科目のコース自動選択（`selectCoursesByTimetable`＋`Course.userToggled`、background `applyAutoSelect`をUPSERT_COURSESと`storage.onChanged('timetable:')`に配線。片方コード一致でON・手動トグル尊重・自動DISABLEなし・手動締切課題も緊急度判定に含む）
  - [x] ウェルカムガイドをCLASS先行→LETUS自動選択フローに改訂（`public/welcome.html`）
  - [x] テストTZをAsia/Tokyoに固定（`vitest.setup.ts`、日時テストの非JSTランナー移植性）
  - [x] 品質: tsc -b緑・vite build成功・vitest 190/190緑（実src）。opus最終whole-branchレビュー=READY TO MERGE（Critical/Importantなし）

- [x] **v1.2.1 バグ修正**（2026-07-10）
  - [x] 科目ID（コース番号）に英字を含むコース（`9975A06`/`9960S01`/`9960E09` 等）が時間割からのコース自動選択に載らない不具合。旧 `\d{7}` 固定を共有モジュール `src/core/courseCode.ts`（`\d{4}[0-9A-Z]{3}`）へ集約し `timetable.ts`（セルのパース）・`timetableLink.ts`（LETUSコース名）を差し替え。litus `src/parsers/courseCode.ts` の双子。セル全文は要素間が連結される（`9973337`+`2.0単位`）ため、科目IDのdiv完全一致を主・境界なし走査をフォールバックにする
  - [x] 課題提出後にLETUSページ上のバッジが「未提出」のまま更新されない不具合。真因＝content scriptが起動時のストレージ・スナップショットで一度だけ描画し `storage.onChanged` を購読していなかった（popup/dashboardは購読済み）。状態決定を純粋層 `src/core/badgeState.ts` に切り出し、`manualTaskWidget.ts` を差分再描画＋`storage.onChanged`／bfcache `pageshow` 購読に変更。課題ページ右下の表示も「登録済み」→ 実提出状態へ
  - [x] content script が popup と実行時モジュールを共有すると Rollup が共有チャンクへ切り出し `content.js` に `import` 文が残る（classic scriptなので全機能が死ぬ）。vite.config.ts にビルド時ガードを追加

- [x] **`already_running` を無害な状態として扱う**（2026-07-13・実機検証で発見）
  - ポップアップ／ダッシュボードは開くたびに自動更新をトリガーするため、ポップアップ→ダッシュボードのように併用すると2つ目の `START_ASSIGNMENT_SCAN` に background が `already_running` を返す。旧 `updateNow` は `not_logged_in`／`network_error` のみ早期returnし、それ以外を `throw` していたため、無害なこのレースが catch に落ちて **①`console.error` で chrome://extensions のエラー欄を汚す ②「更新中にエラーが発生しました」の偽通知を出す** 二次被害を招いていた（機能破壊はなし）
  - 応答分類を純粋層 `src/utils/scanResponse.ts`（`classifyScanStartResponse` → proceed/abort/error）に切り出し、`already_running` を `not_logged_in`／`network_error` と同格の abort（案内メッセージのみ・throwなし）に。想定外 reason だけ error（従来どおり throw＋通知）にフォールバック。`App.tsx` の inline 分岐を差し替え

- [x] **後期の時間割が自動取込されない不具合**（2026-08-01・統合管理ハブ経由のユーザー指摘で発覚）
  - 症状: 前期に時間割を取り込んだ利用者は、後期になっても前期の時間割・コース連携が表示され続け、促しも出ない
  - 真因1: `classTimetable.ts`の`detectSemester()`はCLASSページの学期セレクタの現在値をそのまま読むだけで、CLASSが前期のまま初期表示される限り後期は取り込まれない
  - 真因2: `resolveSemester()`は取得済みキャプチャがあれば`capturedAt`最新のものを無条件に返し、日付を見て古さを判定しない
  - 真因3: `timetableImportNotified`が単一のグローバルbooleanで、一度通知したら二度と立たない（前期の「取り込みました」通知後、後期の取込を通知できない）＝2026-07-15設計仕様の非目標「学期別の初回通知はYAGNI」を、後期開始という新しい非対称UXの発生を理由に撤回
  - 修正: `timetableLink.ts`に日付ベースの「あるべき学期」判定(`calendarSemester`・2026年度後期開始日9/11を確定値テーブルで保持)と、取得済みと突き合わせる`findMissingCurrentSemester`を追加。`resolveSemester`の表示挙動（stale許容）自体は変えない、純粋な追加シグナル。ダッシュボード(`TimetableSection`)とポップアップ(`TodayTimetable`)に`.warningCard`で「CLASSを開く→」ボタン付きの案内を追加（CLASSのフォームを裏で操作することはしない）。`timetableImportNotified`を`{year}:{semester}`文字列の配列へ移行（`notifiedDeadlineKeys`と同型）し、`handleInstalled`の移行バックフィルを冪等化（旧実装は更新のたびに再計算し、後期分の通知履歴を消しうる潜在バグだった）
  - 出典: `docs/superpowers/SPEC-2026-08-01-v1.4.x-semester-transition.md`（ローカル限定）⚠**2026-09-02時点で ~/dev 配下に実在しない**（find 0件）。「同年度prefの維持」が設計上の非目標として決まったのか実装の副作用の追認かを確かめる一次資料が欠落している
- [x] **年度をまたぐと表示学期の保存設定が誤適用される不具合**（2026-08-30発見・2026-09-02コミット。v1.4.1の後続）
  - 症状: 前年度に学期タブを明示選択した利用者は、年度が替わっても当時の学期が既定表示に採用され続ける（例: 2025年度後期を選んだまま2026年度前期を迎えると、2026年度「後期」＝未取得の空表示になる）
  - 真因: `resolveViewSemester()` が `pref?.semester ?? …` と学期だけを見ており、`getPreferredView()` が併せて保存している `year` を照合していなかった。保存側 `setPreferredView(year, semester)` は導入時（`ddc6fa4`）から `{year, semester}` 形で書いており、読む側だけが年を捨てていた
  - 修正: `if (pref?.year === year) return pref.semester` の年ガードを追加。年度が一致しない pref は捨て、既存の「取得済み最新 > 日付判定」へフォールバックする
  - 適用範囲: 呼び出し側3箇所（`App.tsx`・`TodayTimetable.tsx`・`TimetableSection.tsx`）はいずれも `11a2c1f` で共有関数 `resolveViewSemester` 経由に統一済みのため、**各コンポーネント側の修正は不要**（`TimetableSection.tsx` は `8750917` 時点では同じ式をインラインで持っていたが `11a2c1f` で解消済み）。`year` は全呼び出し側が `academicYear(now)` を渡すため、pref側の `year` と同じ「年度」で比較される
  - 非変更: 同年度内の明示選択は後期開始後も維持する（`表示選択 > 取得済み最新 > 日付判定` の優先順は不変）。**2026-09-02にこの「意図的」という位置づけが争点化したが、B＋Fで実害を塞いだため反転は不要と裁定（2026-09-03）。詳細は下のエントリ**
  - テスト: `src/core/timetableView.test.ts` に8件（別年度prefの無視×2＝年ガード未適用だと落ちる回帰、後期開始日2026-09-11の境界×2、取得済み最新優先、同年度prefの維持、年度跨ぎ2027-01の採用）

- [x] **同年度prefが後期開始後も維持される件＝裁定済み（B＋F採用、A却下）**（2026-09-02上申 → 2026-09-03ユーザー裁定・同日実装）
  - 症状: v1.4.1の督促カードの指示に従って後期を取り込むと、状態が取り込む前より悪くなる。`findMissingCurrentSemester`（`timetableLink.ts:63-67`）は「現学期が captured に有るか」しか見ず**表示中の学期を見ていない**ため、取込でカードが消える。一方 `resolveViewSemester` は pref を返し続けるので**表示は前期のまま**＝指示に従った行動そのものが唯一の警告を消す
  - pref の母集団は広い: アクティブ側の学期タブが disabled でないため（`TimetableSection.tsx:153-163` の押下ガードは `disabled={!captured.includes(s)}` のみ）、**表示が何も変わらないクリック1回で pref が永続保存される**（同 105-108）。「意図的に固定した人」に限らない
  - 最も現実的な生成経路では督促カードすら出ない: 8月にCLASSで後期を先に開いて自動取込→表示が後期へ飛ぶ→正当に「前期」タブで戻す。この場合 kouki は既に captured で、9/11以降カードは一度も出ない
  - 波及: `App.tsx:159-175` の `assignmentSlotMap` も同じ resolver 経由＝後期科目の課題カードから曜限・教室・シラバスが消える。background は前期∪後期の和集合（`background/index.ts:326-336`）なので後期課題の通知は鳴る＝「通知は後期・画面は前期」。取込時のOS通知は「後期の時間割を登録しました。ダッシュボードで確認できます」と言い、遷移先が前期を表示する
  - 脱出手段なし: `resetAllData`（`App.tsx:1034-1047`）の remove 一覧に `timetableView` は含まれず、初期化しても解除されない。ポップアップには学期ラベルも切替UIも無い（`setPreferredView` の呼び出しは全リポで `TimetableSection.tsx:107` の1箇所）。拡張本体にキルスイッチ／リモートフラグも無い＝外した弾の撤回はストア審査
  - 選択肢: A=resolver修正で既定を直す（+9/-3行・UI無変更）／B=表示規則据え置き＋「後期は取込済みだが表示は前期」カードと1タップ切替を両画面に追加／D=9/11観測後に決める／F=学期トグル3択化（前期・後期・**自動**。クォーターUIに同じ実装が既存＝新規設計ゼロ）／H=コードを触らずLPで告知（ストア審査を迂回できる唯一の伝達路）
  - ⚠**A＋Bの同梱は不可**: resolver修正と `TimetableSection.tsx:43` の依存拡大（`[year]`→`[year, courses]`）を同時に入れると courses が毎秒再生成されるため毎秒 `setSemester` が走り、学期タブが押しても即戻って使用不能になる
  - ⚠**案A単独の既知欠陥2件**: ①`KOUKI_START_DATES` は2026の1件のみで未登録年度のフォールバックは**9月を前期扱い**（`timetableLink.ts:41`）＝案Aだと**2027-09に同じ症状を自分で作る**（現行コードは capturedAt 最新で正しく後期にする）。年次更新は一回性タスクとして未登録＝§8-⑥の「無言で落ちる予定」。②`capture()` は `table.classTable` の有無しか見ず（`classTimetable.ts:74-77`）、`listCapturedSemesters` はキーの存在しか見ない（`timetableStore.ts:23-29`）＝**履修未確定の空の後期表**を最優先で選び、完全な前期表を空の後期に置き換えうる
  - 締切の実態: **9/11必達ではない**。保存データの破壊でなく描画時判定なので、遅れて着地しても放置された利用者を含め全員が遡って是正される。一方 `store-submission-v1.4.1.md:40` に「Edge審査は数日〜2週間の実績」と自己記録があり9/11に両ストアが揃う見込みは低い ⇒「9月中旬までに確実に、壊さずに出す」が正しい締切
  - 製品横断: Litus は同じ問題を先に踏み**逆の設計**を実機検証つきで採用済み（`litus/src/collect/semester.ts` は境界を遠隔配信の学年暦から取り「**ここで固定値を作らない**」と明記）。境界もズレる（LTW=9/11固定、Litus=学年暦があれば8/6と9/11の中点＝**8/24**）＝同じ学生が両方使うと8月下旬〜9月上旬に製品間で表示学期が食い違う
  - ⚠別件で発見（本件より悪い）: `detectSemester`（`classTimetable.ts:34-46`）は学期セレクタに当たらない場合 `document.body.textContent` に「後期」が含まれれば kouki を返す（「前期」より先に判定）。**セレクタの name/id が変わるだけで前期の表が `timetable:2026:kouki` に保存され**、督促カードが「後期取込済み」と誤判定して永久に消える。Litus は同画面で見出しの正規表現方式に切替済み
  - 全文（ローカル限定・gitignore済み）: `docs/superpowers/ESCALATION-2026-09-02-timetable-view-semester.md`
  - 裁定（2026-09-03・統合ハブ経由でユーザー「go」）: **B＋F＋H**を採用。A（resolver修正）は不採用——上の「案A単独の既知欠陥2件」のうち①未登録年度は9月を前期扱いへ回帰し2027-09に同じ症状を自作する、②空の後期表を最優先しうる欠陥がよりによって9/11の履修未確定期に最悪化する、の2点が理由。同年度prefの優先順位そのものを反転する案も不採用＝B＋Fで「指示に従うと警告が消えて表示は放置される」実害を塞いだため、優先順位を変える理由が無くなった（line 198の「非変更（意図的）」は据え置き）
  - 実装:
    - B: `timetableLink.ts`に`findStaleDisplayedSemester(now, captured, displayed)`を追加（`findMissingCurrentSemester`の逆＝取得済みなのに表示が古い場合に切替先を返す純関数）。`TimetableSection`・`TodayTimetable`の両方に「◯期の時間割は取込済みです」＋1タップ切替ボタンの`.warningCard`を追加
    - F: 学期トグルを前期/後期/**自動**の3択に拡張（クォーターUIの`Quarter | null`パターンを踏襲）。`setPreferredView`が`semester: Semester | null`を受け付けるよう変更し、nullで`VIEW_KEY`をremove（`setCurrentQuarter`のnull解除と同型）。「自動」選択時は`resolveSemester(now, captured)`で即時再評価する
    - H: LP（lms.waiteu.dev）告知はコピー未確定のためユーザーと文言協議中。コミットするがpushはしない
  - テスト: `timetableLink.test.ts`に`findStaleDisplayedSemester`5件、`timetableStore.test.ts`に`setPreferredView(year, null)`の解除確認1件を追加。既存736件＋新規6件、tsc/vite build/eslint（0 errors、既存4警告は変化なしと確認済み）すべて通過
  - ⚠️別件で発見された次の2件は本裁定のスコープ外として下記の別エントリに分離した（起票のみ・未着手）

- [x] **案A欠陥①（未登録年度フォールバックの穴）を単独で修正（2026-09-29・統合ハブ経由の本人裁定）**
  - 症状: 上の「案A単独の既知欠陥2件」①そのもの。`KOUKI_START_DATES`は2026の1件のみで、未登録年度（2027以降）は旧実装だと「4-9月=前期」という月境界へ丸ごとフォールバックしていた。実際の後期開始日（例年9月上旬〜中旬）を過ぎても9月いっぱい前期のまま判定され、`findMissingCurrentSemester`の督促カードが10/1まで出ない＝2027年度に同じ症状を自分で作る穴だった（origin/main＝配信中の1.4.3で確認）
  - 要件（本人裁定）: ①年1回の手動更新に依存しない形にする ②2027の後期開始日を推測で確定値の表に入れない ③「早い側へ倒す」案は`capture()`が`table.classTable`の有無しか見ない既知欠陥（②・下記「起票のみ・未着手」）と組み合わさり、履修未確定の空の後期表を完全な前期表の上に掴ませうる＝評価してから選ぶ ④Litusの学年暦を読む形にする場合は設計1枚を先に統合ハブへ。本件はLTW単体で閉じたため設計1枚は不要と判断
  - 修正: `timetableLink.ts`の`calendarSemester`を、月境界フォールバックから「未登録年度は`KOUKI_START_DATES`のうち最も新しい確定年度の月日を推定値として流用する」方式へ変更（`estimatedKoukiStart()`追加）。**当初この行に「9/11は履修登録が固まった後という安全マージン込みで選ばれた」と書いたのは誤り**（統合ハブの指摘・9/30訂正。同じ記録の214行は「9/11の履修未確定期」と書いており、322行の「9/11時点でCLASSが空/部分の表を返すか」は未観測のまま。9/11は後期の授業開始日そのもの）。言えるのは「2026年度と同じ日付で督促するので、空の表を掴ませるリスクは2026年度と同程度（増減なし）。**欠陥②は未解消**」まで。推定日は実際の開始日と一致する保証がなく、実際が推定(9/11)より遅い年は開始前に督促が出る＝2026年度より少し悪くなり、早い年はその日から9/11までが未督促（旧実装の9月いっぱいよりは短い）。表の更新（新しい確定年度の追記）は無くても壊れない＝①を満たす。2027への推測値の書き込みは行っていない＝②を満たす
  - テスト: `timetableLink.test.ts`に、未登録年度(2027)の推定境界（9/10=zenki・9/11=kouki・9月末・10月）4件、確定年度(2026)が推定ロジック導入後も変わらないことを示す負の対照2件、`findMissingCurrentSemester`が推定日から督促を出すことを示す回帰1件（従来は10/1まで出なかった穴の直接確認）を追加。既存747件（旧736+B/F+H由来6+旧未登録年度テスト分の差し替え）すべて通過、tsc/eslint 0 errors
  - リリース: v1.4.4準備中のものへ相乗り。push・ストア提出は本人操作（`~/dev/CLAUDE.md`§2・§6）
  - 統合ハブ側の対応: メモリ`ltw-state-and-backlog`の学期境界の節へ裁定を追記済み、定期タスク`ltw-koki-observation-2027-backstop`（2027-08-25）の先頭に「修正がストア配信版に載っているかを実物で確認」を追加済み（本裁定の消費者管理は統合ハブ所管）

- [ ] **問い合わせフォーム報告（2026-09-30）:「対象コースの選択」に前期の授業しか表示されない**（原因未確定・実機の観察で当初仮説を否定）
  - 実装の事実（コード読み）: 一覧は`courses`ストレージをそのまま表示（`App.tsx:1707`・学期/年度の絞り込みも高さ制限も削除も無い）＝**後期の授業が並ばない＝後期のコースが一度も検出・保存されていない**。発見経路は**LETUSダッシュボード（`/my/`・`/my/courses.php`）を開いた時のcontent scriptのDOM走査だけ**（`courseDetector.ts`→`UPSERT_COURSES`・保存は追加のみ）。背景からコース一覧を取る経路は無い
  - 🔴**当初の仮説①（コース概要のページ送り・絞り込み・遅延描画で1ページ分しか読めない）は否定**（2026-09-30・開発者本人のLETUSを読み取り専用で観察）: TUSのLETUS（「LETUS 2026」）の`/my/`には**block_myoverview自体が無い**。コースは左の**「マイコース」ナビツリー（block_tree）にサーバー描画**され、**生HTMLの`/my/`に`course/view.php`アンカーが履修コース数ぶん（数十件）すべて含まれる**＝初回の単発スキャンで全履修コースが取れる。ページ送り・絞り込みに依存しない。一般のMoodle（[[ltw-v130-moodle-resilience-scout]]の(A)）の話をTUSに当てはめたのが誤り
  - **開発者の環境では後期科目は4月から一覧にある**: 2026年度分の科目は前期用・後期用がまとめて3/31に作成され、終了日は未設定。`core_course_get_enrolled_courses_by_timeline_classification`（classification=all）の取得結果は、進行中・過去のコースが混在し、未来・非表示は0件。過去年度の科目も混在する
  - 残る仮説（可能性は判別不能）: ①報告者のLETUSに後期科目がまだ無い（選択科目の履修反映が遅い等・拡張では直せない）②9/11以降にダッシュボードを開いておらず未発見（発見が受動的）③ON/OFFの見え方（自動選択は取り込み済み時間割の科目コードに一致するものだけ・後期の時間割が未取込なら後期はOFF）④一覧が長く（開発者の環境でも数十件・学期の区別なし）後期が見つけにくい
  - 未確認: 開発者の環境の拡張機能の一覧（ブラウザ自動操作では`chrome-extension://`を開けない＝URLが`https://`に書き換わる）。content scriptのコンソール出力も自動操作では取れなかった
  - 次: 報告者に返信して切り分け（LETUS左の「マイコース」に後期の科目があるか／拡張の一覧に後期の科目名があるか・チェックがON/OFFか／拡張の版数）。**原因が特定できるまで検出ロジックは変えない**（走査の限界ではないと分かったため(a)(b)の対処案は不要になった）。低コストの改善候補＝一覧を時間割の学期でグルーピング／現在の学期を先頭に（要・本人と文言・仕様の相談）
  - 方針: 「単発の報告は動かさない」（7/23の裁定）は学期の変わり目には当てはまらないが、今回は原因がまだ特定できていないので動かさない
  - **報告者に返信できる連絡先は無い（本人確認・10/1）＝切り分けの質問は送れず、原因は特定不能のまま**。検出ロジックは変えない。**代わりに、どの仮説でも害がなく効きうる1文を「対象コースの選択」の説明（`App.tsx:1682`の`courseSelectNote`）へ足す案**（文言は本人と決める・v1.4.4に相乗り・本人承認待ち）: 「コースの一覧は、LETUSのマイページ（ダッシュボード）を開いたときに読み取ります。後期の科目が見当たらないときは、マイページを一度開いてから、この画面を開き直してください。LETUSに科目がまだ無い場合は、追加された後に同じ操作をしてください。」＝仮説②（未訪問）と①（LETUS側に未登録）に直接効く。承認されなければ、この項目は「原因不明・再現条件なし」で閉じ、同種の報告が来たら本人から私に渡す（その時は連絡先の有無を先に確認する）

- [x] **土曜日の授業が時間割に表示されない（2026-10-08発見・同日、問い合わせで実際の報告を受けて修正・v1.4.4に同梱）**
  - 事実（コード読み）: ①パーサは土曜を取り込んでいる（`timetable.ts`の`DAY_ORDER`に`sat`・実構造のfixtureは月〜土の6列・`td.colYobi`の位置で曜日を決める）。保存・LETUS自動選択（全曜日の科目コードを使う）・課題カードの曜限表示（`AssignmentCard`に「土」）は土曜を含めて動いていた。②**ダッシュボードの時間割グリッドは月〜金の5列固定**（旧`TimetableSection.tsx:14`の`DAYS`）＝土曜の授業が描画されなかった。「今日」の強調も土曜が無かった（旧`JS_DAY_TO_DOW`）。③**ポップアップは土曜に「月曜」を出していた**（旧`timetableView.ts`の`WEEKDAY`に6が無く、`resolveDisplayDay`が土日を翌月曜にする設計・テストが「土日は翌月曜」を固定）
  - 修正（`6931660`）: `timetableView.ts`に`dayOfWeekOf`／`hasSaturdayClasses`／`visibleDays`を追加し、重複していた曜日の対応表を1つに統合（土曜を追加）。グリッドは**土曜に授業が1件でもあるときだけ**6列目に土曜を足す（授業が無い人の5列の見た目は不変）。`resolveDisplayDay(now, slots)`は、土曜に授業がある時間割なら土曜は当日（授業が無い人の土曜と日曜は翌月曜・平日は当日のまま）。`TodayTimetable`は時間割を読んだ後に曜日を決める
  - 検証: テスト767件通過（+19＝純関数12・**実コンポーネントをjsdomで描画する7**）。修正前のコードで実コンポーネントのテスト3件が落ちることを確認してから実装（負の対照4件は修正前から通る＝既存の挙動を固定）。実ブラウザで、土曜の授業あり（1280px・760px）が6列・土曜当日の強調・ポップアップ「今日（土）の時間割」、土曜の授業なしが5列のまま（不変）を目視。ビルド成果物（共有チャンク）に新ロジックが入っていることも確認
  - ⚠未検証: 土曜に授業がある学生の**実際のCLASS時間割**（報告者の時間割は未入手）。報告の文面と、直した2症状（グリッドに土曜が出ない／土曜のポップアップが月曜）が一致するかも未確認
  - 付随: クォーター科目・時限数の行（`maxPeriod`）は変更なし（土曜だけに6・7限があると、土曜の列が出るので行は正しく足りる）

- [ ] **`detectSemester`のセレクタ脆弱性**（2026-09-02発見。v1.4.2以降の候補として起票のみ・未着手）
  - 症状: `classTimetable.ts:34-46`の`detectSemester`は、学期セレクタに当たらない場合`document.body.textContent`に「後期」が含まれればkoukiと判定する（「前期」より先に判定するフォールバック）。CLASSのセレクタのname/idが変わるだけで、前期の時間割表が`timetable:{year}:kouki`として誤保存されうる
  - 波及: 誤保存後は督促カード（`findMissingCurrentSemester`）が「後期は取込済み」と判定し、二度と正しい取込を促さなくなる。本物の後期データは一度も取り込まれないまま埋もれる
  - 参考: Litusは同じ画面を見出しの正規表現方式に切替済み（`litus/src/collect/semester.ts`相当）

- [ ] **製品横断の学期境界不整合（LTW固定日 vs Litus学年暦）**（2026-09-02発見。評価・裁定は統合ハブの担当＝本リポでは起票のみ）
  - 症状: LTWは後期開始日を年度ごとの確定値テーブルで固定管理（`KOUKI_START_DATES`、2026年度=9/11）。Litusは遠隔配信の学年暦から境界を導出し、学年暦が無ければ8/6と9/11の中点＝8/24を使う。同じ学生が両方使うと8月下旬〜9月上旬に表示学期が食い違いうる
  - 対応: 本リポ単体では解決しない設計判断（どちらかに合わせる／両方を学年暦ベースに統一する、等）。評価・裁定は統合ハブが担当。本リポでは実装しない

- [x] **v1.4.2が両ストアで公開されたら、lms.waiteu.devの一時告知を撤去する**（2026-09-04追加・同日完了。commit `642995b`で追加した一時告知の受け皿）
  - 発火（2026-09-04・統合ハブ実測: Chrome/Edgeとも掲載版1.4.2。自分でもEdgeのAPIで直接確認）→ 対象2箇所（トップ告知バー・v1.4.1エントリの3件目のブレット）を撤去し`eeb2971`でコミット。合わせてヒーローピル・changelogエントリ・transparency/privacy.htmlの対象版数もv1.4.2へ追随（版数追随チェックリスト＝[[litus-webpages-state]]）

- [x] **アイコン刷新（Vite由来の意匠・配色を置き換え）＝v1.4.3としてChrome/Edge両ストア提出完了**（2026-09-10開発本部回付・2026-09-11意匠確定・09-11実装・09-12両ストア提出）
  - ✅決定・実装済み: 「足つきT」＝朱`#CF4E2A`の角丸容器に白のT（LとTの合字）。座標は開発本部の手計算（フォント・既存ロゴ・アイコンセット・画像生成AI不使用）。出所記録は`docs/brand-mark.md`（ローカル限定）
  - ✅反映済み（コミット`0fdc90c`・`42eab9d`）:
    - `public/icons/icon-16/32/48/128.png`（manifest参照）
    - `landing/favicon.svg`・`public/favicon.svg`・`landing/favicon-16/32/48.png`・`landing/icon-128.png`・`landing/apple-touch-icon.png`（grep調査で当初見落としていた参照先＝login/register/mypage/forgot-password/reset-password.htmlのfavicon、index/privacy/transparency.htmlのヘッダーicon-128.pngも対象漏れと判明・追加済み）
    - `store-assets/logo-300x300.svg`・`.png`（Edgeストアロゴ）、`store-assets/icon-128.png`（CWS掲載アイコン余白版）、`store-assets/stripe-icon.png`
    - `store-assets/promo-tile-440x280(.html/-en.html)`・`-large-1400x560(.html/-en.html)`・`screenshot-640x400(.html/-en.html)`・`x-card-v140-calendar-1200x675(.html/@2x.png)`＝稲妻pathを正規表現で一括置換（計13箇所）、render.shで再生成、代表画像を目視確認
    - `scripts/gen-promo.mjs`（`store-promo.png`生成元。稲妻path+`#863bff`3箇所を新意匠+朱色へ）
    - `landing/og-image.png`（og:image等で配信中・専用ソース無しだったが`store-assets/promo-tile-large-1400x560.png`と寸法・内容が完全一致と判明しコピーで解決）
  - ✅ステップ⑤完了（コミット`6af9e76`）: 差替え済み全PNG（アイコン16/32/48/128・favicon一式・apple-touch-icon・Edgeロゴ・stripe-icon・store-assets掲載アイコン・promo-tile/screenshot/x-card全種・og-image）をRead toolで目視確認。**1件の再生成漏れを発見・修正済み**＝`store-assets/x-card-v140-calendar-2400x1350@2x.png`が左上1200x675にしか描画されず残り半分が白のままだった（`render.sh`は`--force-device-scale-factor=1`固定のため、2400x1350をウィンドウ幅にそのまま渡すとHTML側の1200px固定レイアウトがキャンバス半分にしか収まらない）。`--force-device-scale-factor=2`・`window-size=1200,675`で再描画し、刷新前コミット(`b1a43dc`)と同一レイアウトになることを確認して解決。**⚠教訓＝@2xアセットをrender.shで作り直す時は倍サイズを直接渡さず、原寸+scale-factor=2で描くこと**
  - ⚠️未対応のまま据え置き（低優先度・現行の能動的なストア提出フローでは不使用と確認済み）: `store-assets/store-shot1/2/3.png`・`promo-marquee-1400x560.png`・`promo-small-440x280.png`（いずれも`store-submission-v1.2.x`のみが参照する旧世代アセット・現行の`store-submission-v1.4.2.md`は不使用）、`store-assets/stripe-logo.png`・`product-final.png`（参照元ゼロの孤立ファイル）。いずれもソースHTML/SVGが無く、`promo-marquee`/`promo-small`は`.pptx`のみ（編集ツール無し）。再開時は新規にHTML化するか手動編集が必要
  - ✅版数方針: v1.4.3（保守モードの範囲内・パッチ扱い）＝`public/manifest.json`反映済み（コミット`d0c4ce8`）
  - ✅changelog: LICENSE修正と同じ非対称開示＝コミットメッセージ(`0fdc90c`・`42eab9d`)には商標由来の経緯を詳述、`public/changelog.html`・`store-assets/description(.txt/-en.txt)`の利用者向け文言は「アイコン・ブランディングを刷新しました」の中立表現に留めた（コミット`d0c4ce8`・`80b2c06`）
  - ✅ステップ⑧全検証（2026-09-11）: `vitest run src`＝50 files/742 passed、`tsc -b`＝エラー0、`lint`＝エラー0（既存exhaustive-deps warning 4件のみ）、`build`＝成功・`dist/manifest.json`のversionが1.4.3・`dist/icons/*`が新意匠であることを確認
  - ✅ステップ⑨: `letus-task-watcher-1.4.3.zip`作成（`dist/`を zip 化・24エントリ・backslashなし・importなし・約208KB）、旧v1.4.2 zipは`_SUPERSEDED_`へ改名、`store-submission-v1.4.3.md`作成済み
  - 審査期間の実績: Chromeは速い（当日〜数日）。Edgeはばらつきあり（v1.4.2は当日、v1.2.1は2週間以上の実績）。両ストア同日申請の保守モード方針を継続
  - ✅push完了（2026-09-11・ユーザー承認後）: `develop` を `47694d2..c714893` でpush済み（リタスのマーク刷新コミット`c009b2e`込み）。guard-public-push.shドライラン出力なし（許可）。lms.waiteu.devの実配信を認証なしcurlで確認: `favicon.svg`に新意匠(`CF4E2A`)含み旧Vite色(`863bff`)0件、`updates.html`/`og-app.html`とも新リタスマーク片(`341.683,280.059`)を含み旧Lパス(`M5.914,0 H7.526`)0件、`favicon-litus-48.png`はローカルとバイト同一。負の対照（実在しないパス）は別内容の200を返す別ページと確認済み
  - ✅サイレントアップデート化のpush（2026-09-11）: `develop` を `c714893..4b4d303` で追加push済み（`SILENT_UPDATE_VERSIONS`実装＋changelog/description差戻し）
  - ✅Edge Partner Center 下書き提出（2026-09-11〜12・ユーザー指示「販促タイルも直す」への対応込み）:
    - v1.4.3パッケージをアップロード・検証済み（"Your current package has been verified"）。host_permissions・権限は不変を確認
    - 「拡張機能のロゴ」（300x300）を英語・日本語の両店舗掲載でRead tool目視確認済みの新T意匠へ差替え（Chrome側のアイコンと別管理の掲載用ロゴ）
    - ⚠️発見・訂正: 「小型の販促用タイル」「スクリーンショット」「大型プロモタイル」はEdge側で`store-shot1/2/3.png`・`promo-marquee-1400x560.png`という**ファイル名で実際に使用中**と判明（DOM調査で確認）。本ファイルの前の版で「現行の能動的な提出フローでは不使用」と書いたのは誤り＝リポジトリのファイル名と実際にEdgeへアップロード済みの資産は別物（アップロード時点のバイト列がそのまま残り、リポジトリの現在のファイル内容とは連動しない）
    - 小型販促タイル（440x280）: 実際のライブ版はリポジトリのどの版の`promo-tile-440x280.html`とも文言が一致しない別デザイン（「課題の締切と時間割を、ひとつに。」）と判明。さらに目視で再訂正＝アイコンは旧稲妻ではなく汎用チェックマークバッジだった（最初の遠目の確認は誤り）。SAS付き画像URLはJS読み取りがCookie/クエリ保護でブロックされ直接取得不可のため、zoomスクリーンショットから配色・レイアウトを目視で再現し、アイコン部分のみ新T意匠に置換したPNGを作成（`store-assets/promo-tile-440x280-edge-live-reconstruction.png`）。文言・レイアウトは変更なし
    - ⚠️自動アップロードがこの1ファイルのみauto mode分類器に拒否され続けた（ロゴは3回成功）。ユーザー本人が手動でEdge管理画面からアップロードし、英語・日本語の両方に反映済みであることをBrowserペインで目視確認済み
    - ✅大型プロモタイル（`promo-marquee-1400x560.png`）とスクリーンショット3枚（`store-shot1/2/3.png`）を目視確認済み（2026-09-12・zoomスクリーンショット）：**いずれも旧稲妻ロゴは含まれていなかった**。4点とも共通の紫/白イラストのアプリモックアップ様式で、ヘッダーに小さな汎用アイコン（チェックマーク系バッジ）が入っているが、実際の拡張機能アイコン（稲妻／新T）とは別の装飾用プレースホルダーと判明。商標由来の緊急対応は不要＝上記「未対応のまま」は取り下げ。ブランド統一の観点で汎用アイコンを新T意匠へ差し替える余地はあるが優先度低・未着手（4点とも元HTML無し・再現には個別の労力が要る）
  - ⚠️Chrome Web Store: `chrome.google.com/webstore`系ドメインはブラウザ自体がスクリプト実行・読み取りを一切拒否（"The extensions gallery cannot be scripted"）＝Claude in Chromeからは完全に触れない。ユーザー本人による手動提出が必須
  - ✅Edge提出完了（2026-09-12・ユーザー承認「おす」後）: 「Notes for certification」欄に検証用アカウント無しでの評価可否・LETUS/CLASSログインが必要な理由を記入（571/2000字）、「Publish」実行。**"UPDATE - LETUS Task Watcher Version 1.4.3" は "In review"**（"Expect to hear back from us in 7 business days."と表示）。v1.4.2は"Live"のまま並行稼働中
  - ✅Chrome Web Store提出済み（2026-09-12・ユーザー本人が手動提出。私からはこのドメインを一切操作・確認できないため詳細は未確認）
  - **両ストアとも提出完了＝v1.4.3リリース作業のこのハブでの担当分は完了**。残るのは審査結果待ち（Edgeは目安7営業日）と、大型プロモタイル・スクリーンショット3枚の新T意匠への差替え（優先度低・保留のまま）

- [x] **リタスのマークを応急の「L」から「カタカナ三画」へ刷新（landing/内のリタス関連ページのみ）**（2026-09-11 開発本部回付・同日実装・コミット`c009b2e`）
  - 所管の切り分け: マークの定義・出所の正典は`waiteu-git/litus`側の`docs/brand-mark.md`・`assets/brand/litus-mark.svg`（開発本部の担当）。本ハブの担当はLTWリポジトリ`landing/`内でリタスに言及するページの反映のみ
  - 素材配布元: `/Users/waiteu/dev/waiteu-brand/litus-2026-09/`（`litus-store-assets/tools/make_mark.py`の生成物、README付き）。独立審査済み（ブロッカー0）
  - 反映済み: `landing/favicon-litus.svg`・`favicon-litus-16/32/48.png`・`apple-touch-icon-litus.png`／`landing/og-app.html`（ヘッダーmark・起動画面boot-markの2箇所のインラインsvg、boot-mark CSSの高さを新svgに合わせ84px→88pxへ調整）／`landing/app-og.png`（og-app.htmlを1200x630で描画済みのものを受領）／`landing/updates.html`（ヘッダーロゴのインラインsvg、23x22→23x23、faviconリンク3箇所に`?v=20260911`付与）
  - 検証: 置き換え前に`landing/og-app.html`と配布元コピーの差分が意匠svg2箇所のみであることを確認してから採用（他の差分なし）。置き換え後`git grep 'M5.914,0 H7.526' landing/`が0件であることを確認。新旧全PNG・updates.htmlのBrowserペイン表示・app-og.pngの両マーク箇所をRead tool/目視で確認、崩れなし
  - ⚠️既知の制約（開発本部の独立審査より）: `favicon-litus-16.png`は16px描画で交差部が潰れて塊になる（16px専用の画素合わせ版は未作成）。ただし`landing/updates.html`は`sizes="16x16"`のlinkを持たず32/48+SVGのみ参照しているため実害なし（このリポでは対応不要と確認済み）
  - `landing/index.html`等LTW本体の見た目には影響なし（このマークが出るのはリタスに言及する`landing/updates.html`と`og-app.html`のみ）。LTW自身のアイコン刷新（足つきT・v1.4.3）と同じpushに載せて構わないと開発本部から回付済み
  - リタス本体（アプリ本体・ビルド214）と`litus-site`は開発本部側が別途ユーザー承認を得てpushする（本ハブの担当外）

- [x] **統合ハブ横断監査（2026-09-18・10エージェント）でLTW関連4件、独立検証のうえ対応**
  - ✅**①runAutoScanの偽成功記録**: `runManualUpdate`は失敗時に`lastSuccessfulRefreshAt`更新をスキップし「偽の成功を作らない」と明記しているのに対し、`runAutoScan`は結果に関わらず常に更新していた実バグ。diagnosticsStateが別経路で既に検知しているのではと疑って確認したが、**diagnosticsStateはネットワーク障害等を意図的に「中立」扱いし記録しないため2つの安全網は補完関係**＝runAutoScan側の不具合でポップアップに依存しない唯一の能動的stale検知（App.tsxの経過時間チェック）が実質機能停止していたと確認。`runManualUpdate`と同じ契約に揃えて修正、再現テスト付きでコミット済み（`2b867ca`・745テスト緑・tsc/lint/build成功）。**ユーザー裁定＝次回の機能リリースに併設**（単独パッチ出しはしない）
  - ✅**②transparency.htmlの技術的誤り**: 「host_permissionsにより技術的に他ドメインへ送信不可能」はMV3の実際の仕様と食い違う（host_permissionsが制御するのは主にクロスオリジンのレスポンス読み取り・コンテンツスクリプト注入で、送信自体を塞ぐものではない）。`public-profile-claims-need-repo-proof`の同型4件目。ユーザー確認のうえ「ソースコード全文公開による検証可能性」に差し替えてコミット済み（`54a813d`）。版数表記（v1.4.2のまま）は別件で「対象外・据え置き」済みにつき今回は不可侵
  - ✅**③実機確認未チェックのまま出荷**: `store-submission-v1.4.1.md:30`・`v1.4.2.md:29`とも「実機確認」が`- [ ]`のまま両ストアへ出荷済みと確認。遡ってチェックを付けることはせず、正直に「未実施のまま出荷」の記録として残す。要求する検証（CLASS実ログインでの学期表示挙動）は9/11の実機観測タスク（下記）と同根の制約＝ユーザー本人にしかできない
  - ⏸️**今後の運用方針（本人未確認・統合ハブの指示によりMichizureデプロイ完了の合図まで保留）**。選択肢だけ用意しておく：**A=実機確認を必須ゲート化**（確認が取れるまで提出しない・品質最優先でリリース速度は犠牲）／**B=リスク別サンプリング**（影響範囲に応じて必須/スキップ可を項目ごとに仕分け、軽微なものは未確認のまま出す代わりに正直にログする）／**C=チェックリストから分離**（要実機確認の項目は別トラックで可視化を続けるが、通常のstore-submission提出ゲートには含めない＝提出は止めない）
  - ✅**④letus-apiのCORS設定（ACAOが存在しないchrome-extension://オリジンにも応答）**: LTW側は無関係と確認（現行manifest/コードに`api.waiteu.dev`参照は一切無し・以前の「サブスク・認証UI撤去」で完全削除済み）。ラズパイ／letus-api管理セッションへ共有依頼のみ、本ハブでの対応なし
  - 上記①②とも統合ハブへ検証結果を報告済み（2026-09-18）

- [~] **統合ハブ公開面棚卸し（2026-09-25・リタス両OS製品版配信開始に伴うLTW側の古い記述6件）**＝独立検証のうえ対応中
  - ✅**検証**: 6件とも実在を確認（develop `origin/develop`・`origin/main`のwelcome.html452-455／og-app.html:46／origin/mainのchangelog／updates.html／未push分）。**ハブ指摘のうち訂正2点**＝①上流とされた`waiteu-brand/litus-2026-09/og-app.html`はmake_mark.pyの生成物ではなくLTW `landing/og-app.html`の写し（同READMEにも「写し」と明記・make_mark.pyはog-appに触れない）＝真の出所はLTW側 ②welcome.htmlは拡張パッケージ同梱なのでdevelopにpushしても既存の利用者には届かない（届くのは次のストア版から）
  - ✅**1 welcome.html**: 「開発中／事前登録はこちら」→「配信中／iOS・Androidどちらでも配信中です／リタスを見る」（`4183b1d`・既存changelog.htmlと同じ表現に揃えた）。**利用者への到達には次のストア版（v1.4.4想定）が必要**。runAutoScan修正(`2b867ca`)と同梱する案（本人の「次回機能リリースに併設」裁定と整合）
  - ✅**2・3 og-app.html／app-og.png**: バッジを「iOS ・ Android 配信中」へ、render.shで再生成し旧画像と目視比較（バッジ以外の差なし）（`fbb2b4e`）。`waiteu-brand`側の写しは開発本部の所管のため未編集
  - ✅**4 mainの古いchangelog／manifest(1.4.0)＝過小な記述。実態は「公開mainに旧マーク一式（Viteロゴ由来の稲妻＋Vite色`#863bff`）が残っている＝商標の是正でもある」**: 公開main(`fa6cb6b`)は旧マークのファイルを残したまま（統合ハブの未認証実測＋私のgrep=テキスト13本にシグネチャ・favicon/アイコンPNG/logo-300x300/store-promo等のPNGを含め約29ファイル・未認証curlで200）。⚠**ローカル`~/dev/lms-task-watcher-main`のgrepは「綺麗」と誤判定する**（ローカルは`a00deff`まで進むが、そのコミットは公開リポに存在しない＝判定は未認証curl／`git ls-remote`＋`origin/main`で）。developの現ツリーをそのまま採る再同期コミットを作成済み（親=旧同期`a00deff`+develop。**developへコミットを足すたびに作り直す＝ブランチ`sync-main-candidate`に保持・承認依頼時に現行SHAを確認**）。**✅2026-09-25に本人が`13b6f8f`をmainへpush済み**（未認証実測＝公開mainのAPI sha一致・旧PNG 404・旧マークのシグネチャ0件・manifest 1.4.3）
  - ✅**5 transparency.html**: 修正は`54a813d`・`b5235f9`。**origin/develop・origin/mainの両方に入っている**（9/25にpush済み・lms.waiteu.devで反映確認）
  - ⏸️**6 landing/updates.html**: 手書き修正は不可。`ops/litus-devlog`の半自動パイプライン（スケジュールタスク`litus-devlog-report`・毎週火曜・enabled）が出力するページで、state.jsonのlastRunAtが9/15で止まっているのは、9/22の実行が下書きをDiscordへ出してレビュー待ち（公開はレビュー後の手動publish）のため。次回9/29火曜。1.1.0出荷を反映した新エントリの公開はその流れに乗せる
  - ⚠**pushガードが新たに1件**: develop pushのドライランで`src/background/index.test.ts`に「sesskeyの値」を検出。私の新規テストが既存と同じ架空のフィクスチャ`AbCd012345`を流用した3行が原因で、同じ文字列は既に公開中のテストコードに26箇所ある（誤検知と判断・規定どおり本人に確認し、9/25に本人がdevelopをpush済み）
  - ✅**LP heroの版数バッジを外した**（`c798333`）: 「LPに版数を書かない」裁定と同じ構造（更新主体が居らず、サイレント更新で外部の更新契機が発生しない）。統合ハブも同意。**リタス側2ページ（waiteu.dev:143／litus.waiteu.dev:263）の「v1.4.2」は実測でChrome・Edgeとも1.4.3＝古い。Webページ管理の所管**（LTW側は触らない）。Edge版数の機械取得は公開API `getproductdetailsbycrxid/<crxid>`（JSON）
  - ℹ**ストア説明欄「v1.4.2の新機能」は意図した状態**（v1.4.3は機能変更ゼロのサイレント更新）。ただしJP見出し「このバージョンの新機能（v1.4.2）」は版固定の言い方へ直す価値あり＝**次に説明欄を触る時（v1.4.4想定）に同梱**。統合ハブの「1世代古い」指摘は同ハブ自身が誤りと訂正済み
  - 🔴**別件・9/18から未回答のまま**: landing/terms.htmlの「提供者はサーバーを運用していません」と、公開中のlogin/register/mypage等（api.waiteu.dev稼働・サイト内リンクなし）の矛盾の対応方針

- [~] **旧マーク（Vite稲妻＋Vite由来の紫）の取りこぼし洗い出し（2026-09-25・統合ハブ依頼）**
  - ✅**ココナラのポートフォリオ画像「LETUS Task Watcher」カード**＝生成元を新規作成（`~/dev/waiteu-brand/coconala-portfolio-2026-09/ltw-card.html`・README追記）→`ltw-card-1200x1200.png`を描画して目視済み。旧カードは罫線が`#843aff`（=Vite色`#863bff`のJPEG丸め）・強調/ワードマーク/背景も紫系＝**マークだけでなく色も全部替えた**（マーク=`ltw-final.svg`原本の埋め込み・朱`#CF4E2A`／背景=暖色生成り／紫系画素0個を計数）。**✅ココナラへは2026-09-25夜にアップロード済み**（統合ハブ経由のBHが10/1に公開プロフィールの画像を実測・私も同日に独立確認＝LTWカードは手元の`ltw-card-1200x1200.png`との平均差1.07・紫系画素8個はノイズ）
  - ✅**LTWリポ（PUBLIC）に旧マークのPNGが2枚残存していた→追跡から外した**（`git rm`・リポ内の参照ゼロを確認）: `store-assets/product-final.png`（512²・Stripe「Premium」商品画像・巨大な稲妻）／`store-assets/stripe-logo.png`（680×128・稲妻＋「LETUS Task Watcher」）。7/2以降無編集・9/11の差し替え対象表が`stripe-icon.png`だけを数えていて漏れていた＝「同じ資産が何製品に入っているか」の数え漏れ。**追跡から外しても公開の履歴には残る（履歴の書き換えは人間のみ・既定はやらない）**。Stripe側の旧マーク3か所は2026-09-27に差し替え完了（Premium画像もT-markで作り直し済み）
  - ✅**`~/dev/waiteu-brand/x-shots-2026-07/ltw/x-card-v140-calendar-{1200x675,2400x1350@2x}.png`**（左上に紫の稲妻が残っていた）→LTWリポの再生成済みPNG（T-mark・`6af9e76`）で置換（md5一致・目視済み）。ソースはリポのHTML＝正典はリポ側
  - ✅**`store-assets/logo-300x300.svg`とpngの食い違い**（svgは背景グラデ＋ワードマーク付きの旧構図・pngは原本のマークのみ＝「svgから焼き直すと別物になる」罠）→svgを原本`ltw-final.svg`のマークに揃えて書き直し、Chromeで描画してpngと画素差を計測（最大差20・>24の画素0）
  - ℹ`store-assets/promo-marquee-1400x560.png`・`promo-small-440x280.png`・`store-shot1〜3.png`は稲妻ではないが**旧デザインの残り**（7/10以降無編集・生成元なし・カレンダーチェック型アイコン＋紫）。参照元はstore-submission-v1.2.1.mdのみ。稲妻ではなく`#863bff`の系統かは未測定。ストアに実際に掲載されている画像は別（`promo-tile-large-1400x560.png`＝T-mark・9/11再生成済み）
  - 追跡中テキストの`#863bff`はTASKS.mdとstore-submission-v1.4.3.mdの記述（是正の記録）のみ・稲妻パスのシグネチャは0件

- [ ] **v1.4.4 準備の持ち越し一覧（2026-09-25時点・develop/main は `1549e21`/`13b6f8f` で公開済み）**
  - 同梱する変更（すでにdevelopにある）: `runAutoScan`の偽成功記録の修正（`2b867ca`）／`public/welcome.html`のリタス紹介「配信中」（`4183b1d`・**同梱welcome.htmlは次のストア版からしか利用者に届かない**）。`SILENT_UPDATE_VERSIONS`に1.4.4を入れるかは、機能変更を含むので**入れない**方向（changelog.htmlを出す）で本人と決める
  - 日本語ストア説明欄の見出し「このバージョンの新機能（v1.4.2）」→「v1.4.2 で追加した新機能」のように版に固定した言い方へ（説明欄だけの更新でも両ストアの再審査が要る＝v1.4.4に同梱）
  - `landing/transparency.html`の「対象: v1.4.2」→v1.4.3（v1.4.2→v1.4.3の差分がアイコンとサイレント更新の判定のみで通信に関わる変更が無いことを再確認してから）
  - Dependabot open 18件（high5/medium10/low3・2026-10-08に`gh api`で実測・全て`development`スコープ。10/1の13件から増えた分は、lockを変えていない＝GitHubのアドバイザリ追加に伴う新規アラートと見る）は全て`pnpm-lock.yaml`のdevelopmentスコープ（browserslist/postcss/sharp/undici/vitest系・拡張に同梱されない）。依存更新を見る（急がない）
  - ⏳**同期ツリーの画像39点の目視監査は未実施**（分類器に止められて途中まで・回避していない）。公開mainの重い4本（logo-300x300.svg・favicon 3本）の署名0件と、アイコン/apple-touch/logo pngのmd5照合は済み。やる時は本人の許可を取る
  - ✅Stripeの旧マーク3か所＋紫のブランドカラーは2026-09-27に差し替え完了（統合ハブが本人許可のもとブラウザで実施・案A・保存後リロードとCheckoutプレビュー/商品サムネイルで実測。私は独立確認できていない）。ココナラのLTWカードは9/25夜にアップロード済み（上記）＝**本人操作待ちのリポ外作業は無い**
  - 本人裁定待ち: terms.htmlの「提供者はサーバーを運用していません」と公開中のlogin/register/mypage等の矛盾（9/18から）（ココナラLTWカードの配色は、アップロード済みのため確認済み扱い）
  - ✅**v1.4.4の提出日＝2026-10-10(土)・決め事は10/8(木)までに揃える（2026-10-01・本人「全部推奨で」で裁定）**。10/8 9:30に一回性タスク`ltw-v144-presubmit-check-1008`（提出前の読み取り確認＋本人へ1画面で報告・遅れる場合は新しい日付を提案して置き直す）を設置済み（§8⑥）。サイレント更新（`SILENT_UPDATE_VERSIONS`に1.4.4）
  - ✅**2026-10-08 16時台: v1.4.4 を Chrome・Edge の両方へ審査に提出済み（本人の申告）**。提出物の指紋＝`store-submission-v1.4.4.sha256`・公開の確認＝`scripts/verify-published-package.py`（公開中の1.4.3で正の対照を取って確認済み）・見張り＝定期タスク`ltw-v144-publication-watch`（毎日9:30）。次＝公開の確認（中身の一致）→`main`再同期（push本人）→報告者への返信案→メモリの「配信済み」更新
  - ✅**2026-10-09 09:34: v1.4.4 の公開を中身で確認**（見張りタスク・`verify-published-package.py` exit 0＝Chrome・Edgeとも版1.4.4・19ファイルが提出物と完全一致）。`main`再同期の候補＝ローカルブランチ`sync-main-candidate`（push本人）。残り＝mainのpush・報告者への返信（本人）
  - ✅**2026-10-08 土曜表示の修正を v1.4.4 に同梱**（本人「修正して出そう」・実際の問い合わせを受けて）: 上の「土曜日の授業が時間割に表示されない」を参照（`6931660`）。zipを作り直し（24ファイル・209,579バイト・distと完全一致・成果物に新ロジックが入っていることを確認）、`store-submission-v1.4.4.md`に「0-c」を追加。**サイレント更新は維持。ストアの「新機能」欄は土曜の修正に触れる文言で確定（✅本人裁定10/8＝案A・統合ハブ経由）**。準備が済んでいるので、提出は10/10を待たず本人が出せる日でよい。この変更で、10/8 9:30の提出前確認タスクの結果（748件・旧zip）は古くなった（上書きした事実は`store-submission-v1.4.4.md`と本記録）
  - ✅**v1.4.4を準備済み**: manifest 1.4.4・サイレント対象に1.4.4（テストは1.4.3/1.4.4の2版・748件通過・tsc/lint 0 errors）・`letus-task-watcher-1.4.4.zip`（24エントリ・約209KB・gitignore）・`store-submission-v1.4.4.md`（貼り付け用文言つき）。成果物の確認＝distに追記した1文・welcome「配信中」が入り、旧マークの署名は0件
  - ✅**決め事5点のうち4点を実装**（本人「全部推奨で」）: ①コース選択の説明に1文（`2908e03`）②welcome.htmlは現行文のまま（`4183b1d`）③日本語説明欄の見出し「v1.4.2 で追加した新機能」（`3c45e10`）⑤v1.4.4の準備（`ed84d0e`）
  - ✅**④認証ページ5枚の削除は本人がローカルで実施・コミット（`bf47528`）し、2026-10-01に`54bdbeb`までpush済み**。🔴**ただし公開面ではまだ消えていない**（push直後の実測）: `/login`・`/register`・`/mypage`・`/forgot-password`・`/reset-password`の5本が**`cache-control: public, s-maxage=604800`（最大7日・age約11時間）の旧キャッシュから旧ページを返している**（`/terms`・存在しないパスは`max-age=0`で即時反映・`/app`の301も効く）。判定は`<title>`で行う（`type="password"`は3本だけ1・2本は0）。自然に切れて10/8頃。**ゾーンのpurge（URL指定）は効かなかった**（統合ハブが10/1に実行・受付済み表示・2分以上待って3回取り直しても旧ページのまま）＝`cf-cache-status: DYNAMIC`でゾーンのキャッシュを通っていないため。**原因＝Cloudflare Pagesの「Asset retention」**（公式: 「We will insert assets into the cache on a per-data center basis. Assets have a time-to-live (TTL) of one week but can also disappear at any time. If you do a new deploy, the assets could exist in that data center up to one week.」＝`developers.cloudflare.com/pages/configuration/serving-pages/`）。同じ症状の公開報告あり（旧HTMLが`s-maxage=604800`＋`x-robots-tag: noindex`で200・クエリ付きURLは404）。**案**: `landing/_redirects`に5本（`.html`付きも）の301を足す（公式「Redirects are always followed, regardless of whether or not an asset matches the incoming request」＝`.../pages/configuration/redirects/`）。**ローカルブランチ`proposal/auth-redirects`の`52aa470`に作成し、本人が`c5f1588`としてdevelopへ適用・push済み（10/1）。✅実測＝効いた**: 5本（`.html`付き計10本）がプレーンなURLで3回連続・初回から`301 → /`・旧ページのキャッシュヘッダーも消え、辿った先の`type="password"`は0（`/terms`=200・`/app`=301・存在しないパス=200は不変）。⚠`_redirects`冒頭の旧コメント「静的ファイルを優先するため…効かない」は誤りだった（公式とも実測とも食い違う・7/16の`f6b3cf9`・測定の記録なし）＝コメントを訂正。露出は削除前と同じで悪化はしていない。10/8の確認タスクが再確認する。経緯: 自動モードの分類器が私の`git rm`を「Modify Shared Resources」で止めたため回避せず本人に渡した。実行したコマンド: `git rm landing/login.html landing/register.html landing/mypage.html landing/forgot-password.html landing/reset-password.html` → commit。⚠**削除前に知っておくこと**: `~/dev/letus-api`が参照している＝`routes/auth.js:122`（パスワード再設定メールのリンク`reset-password.html`）・`routes/discord.js:70,73`と`routes/subscription.js:97`（`mypage.html`への戻り先）。いずれもPremiumのアカウント系で休眠中。削除後はトップへフォールバックする。**削除しない場合の代案＝`landing/terms.html`の「提供者はサーバーを運用していません」を実態に合わせて直す**（文言は本人と決める）
  - ✅**10/6 提出準備の再検証を完了**（`store-submission-v1.4.4.md`の「0-b」「2-b」「2-c」）: HEADで748件通過・fresh buildとzipが完全一致・v1.4.3→HEADにネットワーク/ストレージ/権限の追加コード0件・説明欄の主張は日本語見出し1行以外変更不要・個人情報検査通過。**本人の作業は提出（Chrome/Edgeにzipをアップロード＋説明欄の見出し1行）だけ**。提出後の作業＝mainの再同期（push本人）・配信版に2027学期境界の修正が載ったことの実物確認
  - 🔹**v1.5以降の候補（今回は入れない＝10/10に間に合わせるため）**: `detectSemester`のセレクタ脆弱性（本文の「後期」で後期と誤判定しうる）／空の後期表の取込（欠陥②）／依存の更新（Dependabot 13件はdevelopmentスコープ・dist・拡張に同梱されない）／`terms.html`の「提供者はサーバーを運用していません」の文言（拡張の通信については正確。ただしapi.waiteu.dev（リタス用）を運用している事実とは字面で食い違う。直す場合は`scripts/gen-terms.mjs`・`TERMS_VERSION`＝再同意の要否を先に確認）／Edge掲載画像のブランド不統一（大型タイル・スクショ3枚は旧世代の紫）／🆕**リタスへの導線（2026-10-09 本人裁定・統合ハブ経由）**: ポップアップか`welcome.html`に「スマホ版リタスあります」1行＋LP（litus.waiteu.dev）へのリンク。外部リソース不可（MV3 CSP）・外部送信は増やさない・大学への接触なし。設計1枚→文言は本人と一緒に決める（publish-gate）。v1.4.4公開直後で急がない
  - ✅**`waiteu.dev/shots/ltw.png`用の画像を現行マークで再生成（10/6）**: 生成元HTML`store-assets/store-shot3.html`を新規作成（旧PNGを目視で再現しマークだけ足つきTへ）・`store-shot3.png`を置換（`793ecf3`）・差し替え用680×425は`~/dev/waiteu-brand/ltw-2026-09/shots/ltw-680x425.png`（所管＝Webページ管理・統合ハブ経由で渡す。`?v=`を上げる）。ポップアップの見た目は7月の旧画像の再現で、v1.4.4の実UIとの一致は未検証。**`store-shot1.png`・`store-shot2.png`（同世代・旧アイコン・生成元なし）は未対応**。以下は着手前の記述: ストア素材（低優先・統合ハブ依頼）: `waiteu.dev/shots/ltw.png`（元画像`store-assets/store-shot3.png`）が旧・紫のまま。`store-shot1〜3.png`は生成元が無い（7/10以降無編集）＝現行マーク（足つきT・朱）で撮り直す場合は生成元HTMLから作る。v1.4.4のストア素材更新に相乗り。済んだら統合ハブへ一言（Webページ管理へは統合ハブから流す）

- [ ] **2026-09-11（後期開始日）に実機観測する**＝日付の一回性タスク（§8-⑥: 条件に紐づけると無言で落ちるので日付で持つ）
  - ✅**9/11朝、スケジュールタスク`ltw-koki-first-class-observation`が配信版チェックを自動実施済み（人手不要な部分）**: Chrome掲載版=1.4.2（更新日2026-09-04・curl実測）／Edge掲載版=1.4.2（Edge API実測・lastUpdateDate同時期）。**両ストアとも226b96c（年ガード修正）を含む1.4.2以降＝直っているはずの版が両方に届いている。** CLASSへのログインが要る実機観測（下記項目）はユーザー本人待ち＝未実施
  - 🔴**観測前に必ず「どのブラウザで見たか」＋そのブラウザにインストール済みの拡張機能バージョンを記録すること**（統合ハブ2026-09-04指摘）。Edgeは審査に2週間かかった実績があり（v1.2.1=7/14提出→7/29時点も掲載1.2.1のまま）、v1.4.2をChrome/Edge同日提出しても**9/11時点でChromeだけv1.4.2・Edgeはv1.4.1のまま**の状態があり得る。この場合B+F（学期表示が古いまま検知・修正）はEdge側に入っていない。バージョン記録が無いと「直っていない」のか「まだEdgeに届いていない」のかを後から切り分けられない
  - 掲載版数はcurlで無認証確認可能（本ファイル内既出の恒久知見）: Chromeは掲載HTMLに`>Version</div><div class="nBZElf">`、Edgeは`https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/femdjgdgelnbdpgnfehacobmpbfmbdoa`のJSON`version`
  - CLASSが9/11時点で後期時間割表を返すか。履修登録未確定で**空/部分**にならないか（上の案A欠陥②の前提）
  - pref 保持状態（DevToolsで `chrome.storage.local` の `timetableView` を確認）でポップアップの「今日の時間割」が何を出すか
  - 後期科目の課題カードに曜限・教室・シラバスが出るか
  - ⚠ `store-submission-v1.4.1.md:30` の「実機確認」は**未チェックのまま v1.4.1 が公開されている**。督促カード・取込通知・後期ページでの `detectSemester` は一度も実機で踏まれていない
  - 🔴**2026-09-23時点の結論＝取れなかった。** 統合ハブの棚卸しで未記録と指摘され確認したが、上記CLASSログイン必須の項目（後期時間割表・pref保持・課題カードの曜限/教室/シラバス）はTASKS.md上もそれ以外の記録場所にも一切残っていない＝本人は実施していない、または実施したが記録されなかったかのいずれか判別不能。**学期境界の観測機会（年1回・後期開始日）は2026年分はもう過ぎている**ため今回分は取得不能で終了。次の機会は2027年の後期開始日（この時点で学期境界のLitusとの食い違い＝統合ハブ所管・未裁定の材料にできるかは、その時まで持ち越し）
- [x] **純粋ロジックのlitus逆流**（2026-07-08 判定: **不要**）
  - litus `src/assignments/buckets.ts`（within24h/tomorrow/thisWeek/…）が拡張の新`deadlineTier`（当日/今週）より高機能で先行＝逆流でもたらす改善なし
  - `selectCoursesByTimetable`（enable管理連動）・`resolveDisplayDay`（popup今日）は拡張固有で単体完結アーキのlitusに非マップ
  - 既存の parser/差分/シラバスURL は本リリースで未変更（前回逆流済みのまま）
  - 注: litusの`within24h`/`thisWeek`はrolling-msだが設計doc準拠の意図的仕様（別件・scope外）

- [x] **changelog本文の書き換え**（v1.2.0、commit 6959f02）
  - `public/changelog.html` を「v1.2.0にアップデートしました」＋7機能＋リタス事前登録導線 https://lms.waiteu.dev/app に更新。ロードマップのフェーズ1.5クローズ/フェーズ2オープンも整合。manifestは既に1.2.0（`public/manifest.json`、class.admin権限あり）
  - ⚠️ 残: `store-listing.md` のLong-description本文がv1.0.5のまま→ストア申請前に要更新（追跡タスク化済み）

- [ ] **Phase C: Chrome Web Storeへv1.2.0を申請**
  - 上記完了後、付加価値機能込みで一括申請

### 後回し（バックログ・バージョン未割当）

- **v1.2.0の4機能はすべて無料開放**（課金ゲートなし）。**サブスク有料化の検討自体をリタス初版公開（2026年9月）まで凍結**する
- **パス型決済**（買い切り型、コンビニ・PayPay対応を想定）: 上記凍結対象。価格を含む具体案は非公開メモで管理する。リタス公開後まで検討しない。前提調査（決済事業者のPayPay・コンビニ決済対応）も凍結解除後に
- **統計・振り返り機能／スヌーズ**（任意、後ろ倒し可）

---

## モバイルアプリ「リタス」（旧v2.0.0 → 2026-07-06 独立リポジトリへ移管）

**アプリ本体の開発・タスク管理は `C:\dev\litus`（独立リポジトリ、v1.0.0系列）へ移管した。** 本リポジトリ `feature/v2.0.0` ブランチの `app/` は凍結。アプリ側タスクは `litus/TASKS.md`、引継ぎは `litus/docs/handover.md` を参照。

本リポジトリに残るリタス関連タスク:

- [ ] バックエンド: `POST /api/devices/token`（Expoプッシュトークン登録）・`PUT /api/v2/assignments/state`（見張り番の判定材料）
- [ ] LP・changelog: 以降のchangelogにリタス関連情報を掲載（CLAUDE.md参照）

以下は移管前の記録（参照用に残置）:

## （移管済み・参照用）v2.0.0: モバイルアプリ単体完結（2026-07-04 アーキテクチャ全面改定）

**旧「拡張=収集エンジン、アプリ=ビューア」構成、および旧v1.3.0（データ同期基盤の独立バージョン化）は廃止。** 新方針はアプリ単体完結（B案）: アプリ内WebViewでLETUS/CLASSにSSOログインし、アプリ側で直接収集する。拡張機能は「PC派の収集源＋PCダッシュボード」というサブ機能に再定位される。

詳細設計: `docs/superpowers/specs/2026-07-04-free-first-strategy-design.md`（上位方針）、`docs/superpowers/specs/2026-07-04-v2.0.0-mobile-app-initial-design.md`（初版実装設計、CLASS時間割ページの実地調査結果を含む）。

**背景（重要）:** 同種のモバイルアプリを開発している他の学生がいることが分かった。モバイルプッシュ通知を早期に届けることを優先する。

**タイムライン:** 2026年9月（後期開始）までに初版公開 → 後期で実デバッグ・安定化 → 2027年4月に新入生へ本格展開。

### 初版スコープ（最小コア、「課題通知＋時間割閲覧＋見張り番プッシュ」に限定）

- [ ] React Native（Expo managed・TypeScript）プロジェクトのセットアップ（モノレポ`app/`ディレクトリ）
- [ ] LETUS収集: WebViewのSSOセッションCookie→fetch＋HTMLパース（`background.js`の収集ロジックをTS移植）
- [ ] CLASS収集: 非表示WebViewでメニュー遷移→時間割ページ（`Kmd008`）をDOMパース（付録Aのセレクタ・時限時刻表を使用）
- [ ] ローカルDB（expo-sqlite）・期限前ローカル通知＋朝まとめ（無料はローカル予約、サブスクはサーバープッシュ）
- [ ] 見張り番プッシュ（サブスクのみ、未提出のみ24h→6h→1hエスカレーション、提出検知で自動停止）
- [ ] バックエンド: `POST /api/devices/token`（Expoプッシュトークン登録）・`PUT /api/v2/assignments/state`（サブスクのみ、見張り番の判定材料）
- [ ] 画面: 課題一覧・時間割グリッド・設定（購入導線はWebのlms.waiteu.devへ誘導、Apple IAP回避）

### v2.0.x以降へ先送り（初版に含めない、確定済み）

- 手動課題追加・優先度/メモ編集・拡張↔アプリ同期・ホーム画面ウィジェット・スヌーズ・統計・カスタム通知ルールのモバイル移植

### 実装前の要検証事項

- LETUS/大学SSOのCookie寿命（WebView再ログイン体験）
- モバイルUAでCLASSがスマホ版へ誘導される場合の挙動（PC版UA固定 or スマホ版パーサーの判断）
- Expo Push実機疎通（APNs/FCM）
- LETUS収集ロジックのTS移植時、React Native環境での動作可否（DOMParser代替の要否）
- ✅2026-10-12 土曜表示の報告者への返信: **送らない**（連絡手段なし・本人裁定）。下書きは `.claude/reporter-reply-draft.md`（gitignore）に残置。
- ✅2026-10-12 「v1.4送り」5点の棚卸し（新バージョンLTW開発ハブ）:
  - ④ **実装済み（未push）**: `KNOWN_UNSCANNED_MODULE_TYPES` に `bigbluebuttonbn`・`subsection` を追加（Moodle 4.5 コアの mod/ 全24型と照合＝GitHub MOODLE_405_STABLE。この2型だけ未登録で、コースに1つあれば現行LETUS(4.5.8)でも未対応モジュールの info ノートが出続ける穴だった）。コア全型を未知にしないテストを追加。
  - ① BS5 lenient parse 切替: 判断は不要・**条件待ち**（TUS の LETUS が Moodle 5.x 化したら即時レーン。無認証カナリアが検知）。実5.x の画面データ無しでは書けない。
  - ② feedback/choice の締切ラベル補完: **要る判断＝TUS のコースで feedback/choice を締切つきで使っているかの実物確認**（実画面の採取が要る）。使われていなければ見送りでよい。
  - ③ quiz/feedback の fixture テスト固定: 元の fixture（`docs/fixtures-capture/`）は Mac 移行で消失。**要る判断＝LETUS 実画面の再採取（本人の操作）をするか**。個人情報を含むためスクラブが必須。
  - ⑤ 締切スキャンのログアウト中断の非対称性: **実装済み（2026-10-13・未push）**。調べると「実害なし」は誤りで、締切スキャンの途中でログインが切れると、未ログインHTMLから「締切なし・状態不明」を作って既存の締切と提出状態を空で上書きする経路があった（課題スキャン側にだけ中断の保護があった）。検知したら残りを取得せず何も書かずに中断し、ログインエラーを返すよう揃えた。再現テスト1件を追加（赤→緑）。
- 🆕2026-10-14 時間割のQR書き出し案（設計メモのみ・実装しない）: 要るデータ・1枚に収まるか・個人情報を含めない形・工数約2日を `docs/timetable-qr-export-memo.md`（docs/ は gitignore のためローカルのみ）に整理。学期の終了日と休講・補講は LTW が持っていない。v1.5 以降の候補。
- 🆕2026-10-21 `UPSERT_COURSES` が書き込み前に応答する件（統合ハブの気づき・確認済み）: `src/background/index.ts` の `handleCollectingMessage` は `upsertCourses` の完了前に `sendResponse({ok:true})` を返す。**実害は無い**: 応答の受け手は `courseDetector.ts` の `sendDetectedCourses`（ダッシュボードでのみ動く）だけで、受けた後に呼ぶ `initManualTaskWidget()` は課程ページ/課題ページでしか動かず、ダッシュボードでは最初の1行で戻る＝古い状態を読む経路が無い。ただし2点の食い違いが残る: ①コメント「ストレージ書き込み完了後に再試行（初回訪問時の競合対策）」は実際には何もしない（再試行になっていない）②書き込みが失敗しても `ok:true` を返す。**直すなら**: 書き込みと自動選択の後に応答する（非同期応答＝`return true`）か、コメントと応答の意味を実態に合わせる。v1.5候補（小）。副次の限界: コース一覧が空の状態で課程ページを先に開くと手動タスクのウィジェットは出ず、ダッシュボードを開いた後も、すでに開いている課程ページは再読み込みするまで出ない。

