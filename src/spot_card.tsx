/**
 * @fileoverview 吹き出しの中に出す、スポットのカード。
 *
 * カード全体に水彩イラストを敷き、下に名前を出す。名前をタップすると
 * 住所・説明・リンクが開く（HTML の details 要素）。
 */

import {CSSProperties} from 'react';

import {Place} from './places';

/** カードの高さの下限と上限（ピクセル）。 */
const MIN_CARD_HEIGHT = 100;
const MAX_CARD_HEIGHT = 300;

/** 地図の高さから引く分。上のパネルや余白のための場所。 */
const RESERVED_HEIGHT = 160;

/**
 * 地図の高さに合わせたカードの高さ。
 *
 * 地図が低いときはカードも低くして、画面からはみ出さないようにする。
 * カメラ位置の計算（use_spot_navigation.ts）でも同じ値を使う。
 */
export function spotCardHeight(mapHeight: number): number {
  return Math.max(
    MIN_CARD_HEIGHT,
    Math.min(MAX_CARD_HEIGHT, mapHeight - RESERVED_HEIGHT),
  );
}

/** SpotCard の props。 */
interface SpotCardProps {
  /** 表示するスポット。 */
  place: Place;
  /** カードの高さ（ピクセル）。 */
  height: number;
  /** 閉じるボタンが押されたとき。 */
  onClose(): void;
}

/** 吹き出しの中に出す、スポットのカード。 */
export function SpotCard({place, height, onClose}: SpotCardProps) {
  const hasImage = place.image !== undefined;
  const cardStyle: CSSProperties = {
    ...CARD_STYLE,
    height,
    background: hasImage ? IMAGE_BACKGROUND : PLACEHOLDER_BACKGROUND,
  };

  return (
    <div style={cardStyle}>
      {/* イラスト。無いときは名前を大きく書いた仮のカードにする。 */}
      {hasImage ? (
        <img
          src={place.image}
          alt={`${place.name}の水彩イラスト`}
          style={IMAGE_STYLE}
        />
      ) : (
        <div style={PLACEHOLDER_STYLE}>
          {place.name}
          <div style={PLACEHOLDER_CAPTION_STYLE}>おすすめスポット</div>
        </div>
      )}

      <button
        aria-label="吹き出しを閉じる"
        onClick={onClose}
        style={CLOSE_BUTTON_STYLE}
      >
        ×
      </button>

      {hasImage && <span style={BADGE_STYLE}>WATERCOLOR · AIイラスト</span>}

      {/* 名前をタップすると詳しい情報が開く。 */}
      <details style={DETAILS_STYLE}>
        <summary style={SUMMARY_STYLE}>{place.name}</summary>
        <div style={DETAILS_BODY_STYLE}>
          <div style={DIVIDER_STYLE} />
          <p style={ADDRESS_STYLE}>
            {place.address}
            {place.credit && (
              <>
                <br />
                {place.credit}
              </>
            )}
          </p>
          {place.description && (
            <p style={DESCRIPTION_STYLE}>{place.description}</p>
          )}
          <div style={LINKS_STYLE}>
            <a
              href={place.url}
              target="_blank"
              rel="noreferrer"
              style={LINK_STYLE}
            >
              店舗・施設情報 ↗
            </a>
            {place.photoUrl && (
              <a
                href={place.photoUrl}
                target="_blank"
                rel="noreferrer"
                style={LINK_STYLE}
              >
                参考写真 ↗
              </a>
            )}
          </div>
        </div>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------------------
// スタイル
// ---------------------------------------------------------------------------

/** イラストを読み込むまでの背景色。 */
const IMAGE_BACKGROUND = '#e9e2d4';

/** イラストが無いときの背景（淡い緑のグラデーション）。 */
const PLACEHOLDER_BACKGROUND =
  'linear-gradient(145deg,#d9e6d9,#eef1df 55%,#b3c9bf)';

/** 暗い半透明の背景（ボタンやバッジに使う）。 */
const DARK_GLASS = 'rgba(32,38,34,0.68)';

const CARD_STYLE: CSSProperties = {
  width: 280,
  maxWidth: '72vw',
  position: 'relative',
  overflow: 'hidden',
  borderRadius: 12,
};

const IMAGE_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

const PLACEHOLDER_STYLE: CSSProperties = {
  position: 'absolute',
  top: 48,
  left: 20,
  right: 20,
  color: '#3c5c4a',
  fontSize: 24,
  fontWeight: 700,
  lineHeight: 1.4,
};

const PLACEHOLDER_CAPTION_STYLE: CSSProperties = {
  fontSize: 12,
  fontWeight: 400,
  marginTop: 7,
};

const CLOSE_BUTTON_STYLE: CSSProperties = {
  position: 'absolute',
  right: 9,
  top: 9,
  zIndex: 2,
  width: 28,
  height: 28,
  borderRadius: 20,
  border: '1px solid #ffffff88',
  background: DARK_GLASS,
  color: 'white',
  fontSize: 18,
  cursor: 'pointer',
};

const BADGE_STYLE: CSSProperties = {
  position: 'absolute',
  left: 10,
  top: 11,
  fontSize: 9,
  color: 'white',
  background: 'rgba(32,38,34,0.65)',
  borderRadius: 12,
  padding: '4px 7px',
};

/** 詳しい情報の枠。イラストの上に重ねる、すりガラス風の黒い板。 */
const DETAILS_STYLE: CSSProperties = {
  position: 'absolute',
  bottom: 10,
  left: 10,
  right: 10,
  maxHeight: 'calc(100% - 20px)',
  overflowY: 'auto',
  background: 'rgba(24,34,29,0.77)',
  backdropFilter: 'blur(5px)',
  WebkitBackdropFilter: 'blur(5px)',
  border: '1px solid rgba(255,255,255,0.45)',
  borderRadius: 12,
  color: '#fff',
  boxShadow: '0 3px 14px #0003',
  textShadow: '0 1px 2px #0005',
};

const SUMMARY_STYLE: CSSProperties = {
  padding: '12px',
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: 13,
  lineHeight: 1.6,
  overflowWrap: 'anywhere',
};

const DETAILS_BODY_STYLE: CSSProperties = {
  padding: '0 12px 12px',
  fontSize: 12,
};

const DIVIDER_STYLE: CSSProperties = {
  height: 1,
  background: '#ffffff40',
  marginBottom: 10,
};

const ADDRESS_STYLE: CSSProperties = {
  margin: '0 0 10px',
  lineHeight: 1.6,
};

const DESCRIPTION_STYLE: CSSProperties = {
  fontSize: 11,
  lineHeight: 1.6,
  margin: '0 0 10px',
};

const LINKS_STYLE: CSSProperties = {
  display: 'flex',
  gap: 8,
  flexWrap: 'wrap',
  fontSize: 11,
};

const LINK_STYLE: CSSProperties = {
  color: 'white',
  padding: '5px 7px',
  background: '#ffffff20',
  border: '1px solid #ffffff50',
  borderRadius: 6,
};
