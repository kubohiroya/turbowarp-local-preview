# turbowarp-local-preview

[English](README.md) | 日本語

TurboWarp 関連の開発ツールで共有するローカルプレビュー基盤です。

このパッケージはファイル形式に依存しません。DSL4、SB3、A-Frame YAML などの形式固有処理は利用側の adapter として実装します。

## 機能

- debounce、retry、stability timeout、直列 publication、重複抑制を備えた単一ファイル watcher。
- bearer 認証、JSON route helper、イベント保持、Server-Sent Events 配信、lifecycle snapshot を備えた loopback preview host。
  route は Web `Response` を返すこともでき、その body はバッファリングせずにストリーミング配信します（クライアント切断時は元のストリームを cancel し、ストリームのエラー時はレスポンスを中断します）。
- 認証付き loopback preview URL のみを受け付ける browser launcher。

## プレビュー host のエンドポイント

`createLoopbackPreviewHost()` は次の組み込みエンドポイントを提供します。すべてのリクエストに token が必要で、`?token=...` または `Authorization: Bearer <token>` ヘッダーで渡します。なければ `401` を返します。`token` を指定すると固定でき、省略時はランダムに生成されます。

| パス | 応答 |
| --- | --- |
| `/` | `clientScript` を実行する HTML（省略時は event を console に出す既定スクリプト）。 |
| `/events` | Server-Sent Events。接続時に保持中のイベントを再送し、`host.emit(type, payload)` で新しいイベントを流します。 |
| `/api/events` | 保持中のイベントの JSON `{events}`（`eventRetentionLimit` 件まで、既定 100）。 |
| `/api/lifecycle` | JSON snapshot（`host.snapshot()` と同じ）: title、url、bindHost、port、startedAt、retainedEventCount、connectedClientCount。 |
| その他 | `routes` の該当エントリ。なければ `404`。 |

そのほかのオプション: `bindHost`（`127.0.0.1` または `::1`）、`port`（既定は空きポート）、コールバック `onConnect`・`onEvent`・`onError`。

## ブラウザ module の配信

route からプレビューページへ ES module を配信するための補助関数です。パスの解決とテキストの書き換えだけを行い、ファイルの読み込みと送信は呼び出し側で行います。

- `resolveServedBrowserModulePath({requestPath, sourceRoot, allowedDirectories, prefix})` は `/modules/<dir>/<file>.js`（`prefix` の既定は `/modules`）のようなリクエストを `sourceRoot` 配下の絶対パスに変換します。`<dir>` が `allowedDirectories` にない、`.js` でない、解決先がそのディレクトリの外に出る場合は `null` を返します。
- `resolveServedBrowserVendorModulePath({requestPath, vendorModules})` は vendor module の map（またはオブジェクト）からリクエストパスと完全一致するファイルパスを返します。なければ `null`。
- `rewriteServedBrowserModuleSource(source, replacements)` は `from '...'` と `export * from '...'` の指定子を map（またはオブジェクト）に従って置き換えます。bare import を配信パスへ向ける用途です。

## ライセンス

MPL-2.0
