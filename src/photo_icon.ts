/**
 * @fileoverview スポットの水彩イラストから、丸いマーカーアイコンを作る。
 *
 * 影のついた白い丸（額縁）の中に、イラストを丸く切り抜いて描く。
 */

import {ImageIcon} from '@mapconductor/js-sdk-core';

import {COLORS} from './theme';

/** 描画に使うキャンバスの一辺（ピクセル）。表示サイズより大きく描く。 */
const CANVAS_SIZE = 192;

/** 丸の中心。影が下に伸びる分、少し上に寄せている。 */
const CENTER_X = 96;
const CENTER_Y = 94;

/** 白い額縁の半径。 */
const FRAME_RADIUS = 84;

/** イラストを切り抜く丸の半径。額縁より少し小さくして白い縁を残す。 */
const PHOTO_RADIUS = 77;

/** 地図上に表示するアイコンの大きさ（ピクセル）。 */
const ICON_SIZE = 70;

/** 額縁の影。 */
const SHADOW_COLOR = 'rgba(25,35,28,0.3)';
const SHADOW_BLUR = 10;
const SHADOW_OFFSET_Y = 4;

/**
 * 読み込み済みの画像から、丸いマーカーアイコンを作る。
 *
 * キャンバスが使えない環境では null を返す（仮マーカーのままになる）。
 */
export function createPhotoIcon(image: HTMLImageElement): ImageIcon | null {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;

  // 1. 影のついた白い丸（額縁）を描く。
  context.shadowColor = SHADOW_COLOR;
  context.shadowBlur = SHADOW_BLUR;
  context.shadowOffsetY = SHADOW_OFFSET_Y;
  context.fillStyle = COLORS.paper;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, FRAME_RADIUS, 0, Math.PI * 2);
  context.fill();

  // 2. 影を消してから、内側の丸で切り抜く範囲を決める。
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
  context.save();
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, PHOTO_RADIUS, 0, Math.PI * 2);
  context.clip();

  // 3. イラストを丸いっぱいに広げて（CSS の object-fit: cover と同じ）、
  //    中央に描く。
  const diameter = PHOTO_RADIUS * 2;
  const scale = Math.max(diameter / image.width, diameter / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(
    image,
    CENTER_X - width / 2,
    CENTER_Y - height / 2,
    width,
    height,
  );
  context.restore();

  return new ImageIcon(canvas, {
    iconSize: ICON_SIZE,
    // マーカーの位置にアイコンの中心を合わせる。
    anchor: {x: 0.5, y: 0.5},
    // 吹き出しは額縁の上端から出す。
    infoAnchor: {x: 0.5, y: (CENTER_Y - FRAME_RADIUS) / CANVAS_SIZE},
  });
}
