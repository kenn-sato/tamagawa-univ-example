# map-demo

MapConductor Studio から書き出した MapConductor のサンプルです。もとは `src/App.tsx` 1 ファイルに Studio で書いたコードが入っていましたが、読みやすくするために `src/` の中で複数のファイルに分けています（下の「中身」を参照）。

サンプル「はじめの地図」から書き出しました。

## MapConductor とは

MapConductor は、たくさんの地図エンジンの上にかぶせた 1 つの地図 API です。同じコードが MapLibre、Google Maps、Mapbox、HERE、ArcGIS、TomTom、MapTiler などの上で地図を描きます。プロバイダの変更は依存関係の差し替えであって、書き直しではありません。

Web（React）、Android（Jetpack Compose）、iOS（SwiftUI）の 3 つにあり、考え方は同じ、名前もほとんど同じです。地図はどこでも 3 つの部品でできています — state と、カメラと、state を渡すビューです。

## 必要なもの

- Node.js 20 以上（npm 同梱）。
- ブラウザ。最近のものなら何でも構いません。

## インストールと実行

1. 依存パッケージを入れます。

   ```sh
   npm install
   ```

2. 開発サーバーを起動し、表示された URL（http://localhost:5173）を開きます。

   ```sh
   npm run dev
   ```

3. 配布用にビルドします。出力は `docs/` に入ります（中身はビルドのたびに作り直されます）。

   ```sh
   npm run build
   ```

## 中身

```
README.md
docs/                     ビルド結果（npm run build で作られる）
index.html
mapconductor-studio.json
package.json
src/
  main.tsx                入口。地図エンジンを準備して App を描画する
  App.tsx                 画面全体。地図・マーカー・吹き出し・ツアー
  places.ts               スポットのデータとツアーの順番
  images/*.jpg            スポットの水彩イラスト
  route.ts                スポット間の曲線ルートの計算
  use_spot_navigation.ts  スポットへのカメラ移動
  spot_card.tsx           吹き出しの中のカード
  tour_panel.tsx          左上のツアーパネル
  fullscreen_controls.tsx 右上の全画面ボタンとエラー通知
  use_fullscreen.ts       全画面表示の切り替え
  use_element_height.ts   要素の高さを追いかけるフック
  photo_icon.ts           イラストから丸いマーカーアイコンを作る
  theme.ts                共通の色
  index.css
tsconfig.json
vite.config.ts
```

`src/` が地図アプリのコードです。ほかはふつうのプロジェクト設定なので、好きに書き換えて構いません。コードは幅 80 文字・[Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html) に沿って書いています。

`mapconductor-studio.json` は、このプロジェクトを MapConductor Studio でもう一度開くためのファイルです。フォルダを zip にして Studio の「インポート」から読み込めます。プロジェクトをコピーするときは、このファイルも一緒にコピーしてください。ただし Studio が読み込むのは `src/App.tsx` だけなので、ファイルを分けた今の形のままでは Studio で正しく開けない可能性があります。

サンプルが最初に使うデザインは公開の OpenStreetMap スタイルなので、API キーなしで地図が出ます。公開するときは自前のタイルか、キーを持っているプロバイダにデザインを向け直し、そのプロバイダの利用条件を確認してください。

## 地図を公開する

- **git を使わない GitHub Pages**: `docs/` はこの地図をビルド済みにしたもので、React、MapConductor、`src/` のコードが入っています。github.com でリポジトリを作り、「uploading an existing file」からこのフォルダの中身をドロップしてコミットします。あとは Settings → Pages で「Deploy from a branch」、`main`、`/docs` を選ぶだけです。`src/` を変えたら `npm run build` で `docs/` を作り直し、新しい `docs/` をアップロードしてください。Cesium を使う地図では、Cesium は jsDelivr から読み込まれます。

公開した地図は誰でも見られ、タイルの読み込みもそこから行われます。公開する前に、上のタイルについての注意を読んでください。

## 地図エンジンを変える

`package.json` の `@mapconductor/react-for-maplibre` を `@mapconductor/react-for-googlemaps`、`-mapbox`、`-here`、`-arcgis`、`-tomtom`、`-maptiler` … に差し替え、import も合わせます。`MapLibre*` という名前が新しいプロバイダの接頭辞に変わるだけで、state・カメラ・マーカーといった残りはそのままです。

## リンク

- [MapConductor — ドキュメントとセットアップ手順](https://mapconductor.com/ja/)
- [MapConductor Studio — このプロジェクトの出どころ](https://studio.mapconductor.com/)
- [React SDK 本体と、その README](https://github.com/MapConductor/react-sdk)
