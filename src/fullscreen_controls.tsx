/**
 * @fileoverview 地図の右上に出す、全画面ボタンとエラー通知。
 */

import {CSSProperties} from 'react';

import {COLORS} from './theme';

/** FullscreenButton の props。 */
interface FullscreenButtonProps {
  /** いま全画面か。 */
  active: boolean;
  /** 切り替えの途中か。 */
  busy: boolean;
  /** ボタンが押されたとき。 */
  onClick(): void;
}

/** 全画面表示を切り替えるボタン。 */
export function FullscreenButton({
  active,
  busy,
  onClick,
}: FullscreenButtonProps) {
  let label = active ? '全画面を解除' : '全画面';
  if (busy) label = '切替中…';

  return (
    <button
      onClick={onClick}
      aria-label={active ? '全画面表示を解除' : '地図を全画面表示'}
      title={active ? '全画面表示を解除（Esc）' : '全画面表示'}
      style={BUTTON_STYLE}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={active ? EXIT_ICON_PATH : ENTER_ICON_PATH} />
      </svg>
      {label}
    </button>
  );
}

/** FullscreenError の props。 */
interface FullscreenErrorProps {
  /** 表示するメッセージ。 */
  message: string;
  /** 閉じるボタンが押されたとき。 */
  onClose(): void;
}

/** 全画面に切り替えられなかったときの通知。 */
export function FullscreenError({message, onClose}: FullscreenErrorProps) {
  return (
    <div role="status" style={ERROR_STYLE}>
      {message}
      <button
        onClick={onClose}
        aria-label="通知を閉じる"
        style={ERROR_CLOSE_STYLE}
      >
        ×
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// アイコンとスタイル
// ---------------------------------------------------------------------------

/** 全画面にするアイコン（四隅が外向き）。 */
const ENTER_ICON_PATH = 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5';

/** 全画面を解除するアイコン（四隅が内向き）。 */
const EXIT_ICON_PATH = 'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6';

/** 地図の上に浮かせる部品の影。 */
const FLOATING_SHADOW = '0 3px 14px #0002';

const BUTTON_STYLE: CSSProperties = {
  position: 'absolute',
  top: 14,
  right: 14,
  zIndex: 20,
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  padding: '10px 12px',
  background: 'rgba(255,253,249,0.96)',
  color: COLORS.ink,
  border: '1px solid #dedbd2',
  borderRadius: 10,
  boxShadow: FLOATING_SHADOW,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};

/** ボタンのすぐ下に出す。 */
const ERROR_STYLE: CSSProperties = {
  position: 'absolute',
  right: 14,
  top: 62,
  zIndex: 25,
  maxWidth: 260,
  padding: 12,
  background: COLORS.paper,
  border: '1px solid #d9c6a7',
  borderRadius: 10,
  fontSize: 12,
  boxShadow: FLOATING_SHADOW,
};

const ERROR_CLOSE_STYLE: CSSProperties = {
  marginLeft: 8,
  cursor: 'pointer',
};
