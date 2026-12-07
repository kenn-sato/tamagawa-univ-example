/**
 * @fileoverview アプリの入口。地図エンジンの準備をして App を描画する。
 */

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {setMapLibreWorkerUrl} from '@mapconductor/react-for-maplibre';
// （モジュールのパスは途中で折り返せないので、この行だけ 80 文字を超える）
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

import '@mapconductor/react-for-maplibre/style.css';
import './index.css';

import {App} from './App';

// MapLibre GL JS v6 は ESM 専用で、Web Worker を URL から読み込む。
// その URL はバンドラ（Vite）が作るので、最初の地図を作る前に一度だけ渡す。
setMapLibreWorkerUrl(maplibreWorkerUrl);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('index.html に id="root" の要素がありません。');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
