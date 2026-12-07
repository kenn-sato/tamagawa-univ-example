/**
 * @fileoverview 地図の左上に出す、ツアーの操作パネル。
 *
 * 自動ツアーの再生・一時停止、前後のスポットへの移動、スポットの一覧、
 * 「全スポットを表示」ボタンを並べる。
 */

import {CSSProperties} from 'react';

import {OTHER_STOPS, PLACES, TOUR_STOPS} from './places';
import {COLORS} from './theme';

/** TourPanel の props。 */
interface TourPanelProps {
  /** 自動ツアーを再生中か。 */
  running: boolean;
  /** ツアーの何番目にいるか（TOUR_STOPS の添字）。 */
  step: number;
  /** 吹き出しを開いているスポット（PLACES の添字）。無ければ null。 */
  activeIndex: number | null;
  /** 「◀」が押されたとき。 */
  onPrevious(): void;
  /** 「▶」が押されたとき。 */
  onNext(): void;
  /** 再生・一時停止ボタンが押されたとき。 */
  onToggleRunning(): void;
  /** ツアーの一覧から step 番目が選ばれたとき。 */
  onSelectTourStop(step: number): void;
  /** 「その他」の一覧からスポットが選ばれたとき。 */
  onSelectSpot(index: number): void;
  /** 「全スポットを表示」が押されたとき。 */
  onShowOverview(): void;
}

/** 地図の左上に出す、ツアーの操作パネル。 */
export function TourPanel(props: TourPanelProps) {
  const {running, step, activeIndex} = props;

  return (
    <div style={PANEL_STYLE}>
      <div style={EYEBROW_STYLE}>TAMAGAWA SPOT TOUR</div>
      <h2 style={TITLE_STYLE}>玉川大学周辺のおすすめ</h2>

      {/* 状態の表示。aria-live で読み上げソフトにも変化を伝える。 */}
      <div aria-live="polite" style={STATUS_STYLE}>
        {running ? '自動ツアー中' : 'ツアー停止中'} · {step + 1} /{' '}
        {TOUR_STOPS.length}
      </div>

      {/* ◀ 再生・一時停止 ▶ */}
      <div style={CONTROLS_STYLE}>
        <button
          onClick={props.onPrevious}
          aria-label="前のスポット"
          style={STEP_BUTTON_STYLE}
        >
          ◀
        </button>
        <button onClick={props.onToggleRunning} style={PLAY_BUTTON_STYLE}>
          {running ? '一時停止' : '自動ツアー再生'}
        </button>
        <button
          onClick={props.onNext}
          aria-label="次のスポット"
          style={STEP_BUTTON_STYLE}
        >
          ▶
        </button>
      </div>

      {/* ツアーで回るスポットの一覧。吹き出しを開いている行は色を変える。 */}
      {TOUR_STOPS.map((index, tourStep) => (
        <button
          key={index}
          onClick={() => {
            props.onSelectTourStop(tourStep);
          }}
          style={{
            ...TOUR_ITEM_STYLE,
            background:
              activeIndex === index ? ACTIVE_ITEM_BACKGROUND : 'transparent',
          }}
        >
          <span style={STEP_NUMBER_STYLE}>{tourStep + 1}</span>
          {PLACES[index].name}
        </button>
      ))}

      {/* ツアーに入れていないスポットは、たたんでおく。 */}
      <details style={OTHERS_STYLE}>
        <summary style={{cursor: 'pointer'}}>その他のカフェ・目印</summary>
        {OTHER_STOPS.map((index) => (
          <button
            key={index}
            onClick={() => {
              props.onSelectSpot(index);
            }}
            style={OTHER_ITEM_STYLE}
          >
            {PLACES[index].name}
          </button>
        ))}
      </details>

      <button onClick={props.onShowOverview} style={OVERVIEW_BUTTON_STYLE}>
        全スポットを表示
      </button>

      <p style={NOTE_STYLE}>{NOTE_TEXT}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 文言とスタイル
// ---------------------------------------------------------------------------

/**
 * パネルの下に出す注意書き。
 * （JSX の中で改行すると空白が入るので、文字列をつないで作る）
 */
const NOTE_TEXT =
  '方向転換1秒・移動は距離に応じて1〜5秒。' +
  'スポットを選ぶと自動再生を停止します。' +
  '目印は施設付近の位置で、点線は移動方向のガイドで、' +
  '実際の徒歩ルートではありません。';

/** 選ばれている行の背景色。 */
const ACTIVE_ITEM_BACKGROUND = '#eaf3ed';

const PANEL_STYLE: CSSProperties = {
  position: 'absolute',
  left: 12,
  top: 12,
  width: 250,
  maxWidth: 'calc(100% - 24px)',
  // 小さい画面では地図を隠しすぎないよう、高さを抑えてスクロールさせる。
  maxHeight: '46%',
  overflowY: 'auto',
  background: COLORS.paper,
  borderRadius: 14,
  padding: 14,
  boxSizing: 'border-box',
  boxShadow: '0 5px 25px #0002',
};

/** タイトルの上の小さな英字。 */
const EYEBROW_STYLE: CSSProperties = {
  fontSize: 10,
  letterSpacing: 2,
  color: COLORS.accent,
};

const TITLE_STYLE: CSSProperties = {
  fontSize: 18,
  margin: '6px 0',
};

const STATUS_STYLE: CSSProperties = {
  fontSize: 11,
  color: '#647067',
  margin: '8px 0',
};

const CONTROLS_STYLE: CSSProperties = {
  display: 'flex',
  gap: 6,
  marginBottom: 10,
};

const STEP_BUTTON_STYLE: CSSProperties = {
  padding: '8px',
  cursor: 'pointer',
};

const PLAY_BUTTON_STYLE: CSSProperties = {
  flex: 1,
  padding: '8px',
  background: COLORS.accent,
  color: 'white',
  border: 0,
  borderRadius: 7,
  cursor: 'pointer',
};

const TOUR_ITEM_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: '100%',
  textAlign: 'left',
  padding: '9px 4px',
  border: 0,
  borderTop: '1px solid #ece7df',
  borderRadius: 5,
  cursor: 'pointer',
  fontSize: 12,
  color: COLORS.ink,
};

/** ツアーの一覧の、丸い番号。 */
const STEP_NUMBER_STYLE: CSSProperties = {
  background: COLORS.accent,
  color: 'white',
  borderRadius: 20,
  padding: '3px 7px',
};

const OTHERS_STYLE: CSSProperties = {
  marginTop: 10,
  fontSize: 11,
};

const OTHER_ITEM_STYLE: CSSProperties = {
  display: 'block',
  marginTop: 7,
  border: 0,
  background: 'transparent',
  color: '#6e4b30',
  cursor: 'pointer',
  textAlign: 'left',
};

const OVERVIEW_BUTTON_STYLE: CSSProperties = {
  marginTop: 12,
  padding: '7px 10px',
  cursor: 'pointer',
};

const NOTE_STYLE: CSSProperties = {
  fontSize: 10,
  lineHeight: 1.6,
  color: '#7c817b',
  marginBottom: 0,
};
