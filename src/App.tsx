/**
 * @fileoverview 玉川大学周辺のおすすめスポットを巡る地図アプリ。
 *
 * 画面の部品とファイルの対応:
 *   - 地図、マーカー、吹き出し、ルートの点線 … このファイル
 *   - 吹き出しの中身（スポットのカード） … spot_card.tsx
 *   - 左上のツアーパネル … tour_panel.tsx
 *   - 右上の全画面ボタン … fullscreen_controls.tsx
 * 動きの仕組み:
 *   - スポットへのカメラ移動 … use_spot_navigation.ts
 *   - 移動ルートの計算 … route.ts
 *   - 全画面の切り替え … use_fullscreen.ts
 */

import {CSSProperties, useEffect, useMemo, useRef, useState} from 'react';
import {
  ColorDefaultIcon,
  createGeoPoint,
  createMapCameraPosition,
  createMarkerState,
} from '@mapconductor/js-sdk-core';
import {InfoBubble, Markers, Polyline} from '@mapconductor/js-sdk-react';
import {
  MapLibreDesign,
  MapLibreMapView2D,
  useMapLibreViewState,
} from '@mapconductor/react-for-maplibre';

import {FullscreenButton, FullscreenError} from './fullscreen_controls';
import {createPhotoIcon} from './photo_icon';
import {PLACES, TOUR_STOPS} from './places';
import {spotCardHeight, SpotCard} from './spot_card';
import {COLORS} from './theme';
import {TourPanel} from './tour_panel';
import {useElementHeight} from './use_element_height';
import {useFullscreen} from './use_fullscreen';
import {
  DEFAULT_ZOOM,
  TURN_DURATION_MS,
  useSpotNavigation,
} from './use_spot_navigation';

/** 最初に表示する場所。玉川学園前駅の北、大学とのあいだあたり。 */
const INITIAL_CENTER = createGeoPoint({latitude: 35.565, longitude: 139.465});

/** 最初のカメラの傾き（度）。斜めから見下ろす。 */
const INITIAL_TILT = 70;

/** 自動ツアーで、スポットに着いてから次へ進むまでの時間（ミリ秒）。 */
const TOUR_PAUSE_MS = 4850;

/** 地図の高さを測れるようになるまでに使う高さ（ピクセル）。 */
const INITIAL_MAP_HEIGHT = 500;

/** ルートの点線の太さ（ピクセル）。 */
const ROUTE_WIDTH = 5;

/** 地図アプリ本体。 */
export function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const mapHeight = useElementHeight(rootRef, INITIAL_MAP_HEIGHT);
  const fullscreen = useFullscreen();

  const mapState = useMapLibreViewState({
    mapDesignType: MapLibreDesign.OsmBrightJa,
    cameraPosition: createMapCameraPosition({
      position: INITIAL_CENTER,
      zoom: DEFAULT_ZOOM,
      tilt: INITIAL_TILT,
    }),
  });
  const navigation = useSpotNavigation(mapState, rootRef);

  /** 地図の読み込みが終わったか。終わるまでツアーを始めない。 */
  const [mapReady, setMapReady] = useState(false);
  /** 自動ツアーを再生中か。 */
  const [tourRunning, setTourRunning] = useState(true);
  /** ツアーの何番目にいるか（TOUR_STOPS の添字）。 */
  const [tourStep, setTourStep] = useState(0);

  /** スポットを選ぶ。ユーザーが選んだら自動ツアーは止める。 */
  function selectSpot(index: number) {
    setTourRunning(false);
    navigation.travelTo(index);
  }

  /** ツアーの一覧から step 番目を選ぶ。 */
  function selectTourStop(step: number) {
    setTourStep(step);
    selectSpot(TOUR_STOPS[step]);
  }

  /** ツアーを delta だけ進める（-1 で前、1 で次）。 */
  function stepTour(delta: number) {
    const count = TOUR_STOPS.length;
    selectTourStop((tourStep + delta + count) % count);
  }

  function closeSpot() {
    setTourRunning(false);
    navigation.stop();
  }

  function showOverview() {
    setTourRunning(false);
    navigation.showOverview();
  }

  // マーカーは一度だけ作る。クリックされたときは ref を通して
  // 最新の selectSpot を呼ぶ。
  const selectSpotRef = useRef(selectSpot);
  selectSpotRef.current = selectSpot;
  const markers = useMemo(
    () =>
      PLACES.map((place, index) =>
        createMarkerState({
          id: `poi-${index}`,
          position: place.position,
          // イラストを読み込むまでの仮のマーカー。
          icon: new ColorDefaultIcon({
            fillColor: place.markerColor,
            label: place.markerLabel,
          }),
          onClick: () => {
            selectSpotRef.current(index);
          },
        }),
      ),
    [],
  );

  // イラストを読み込んだら、マーカーを丸いイラストのアイコンに替える。
  useEffect(() => {
    let cancelled = false;
    PLACES.forEach((place, index) => {
      if (!place.image) return;
      const image = new Image();
      image.onload = () => {
        if (cancelled) return;
        const icon = createPhotoIcon(image);
        if (icon) markers[index].setIcon(icon);
      };
      image.src = place.image;
    });
    return () => {
      cancelled = true;
    };
  }, [markers]);

  // 自動ツアー：スポットへ移動し、着いて少し見せたら次のスポットへ進む。
  // （tourStep が変わると、この effect がもう一度動いて次へ移動する）
  useEffect(() => {
    if (!mapReady || !tourRunning) return;
    const duration = navigation.travelTo(TOUR_STOPS[tourStep], true);
    const timer = window.setTimeout(
      () => {
        setTourStep((step) => (step + 1) % TOUR_STOPS.length);
      },
      TURN_DURATION_MS + duration + TOUR_PAUSE_MS,
    );
    return () => {
      window.clearTimeout(timer);
      // 向きを変えている途中で止めたら、その先の移動も始めない。
      navigation.cancelPendingWalk();
    };
    // navigation は描画のたびに作り直されるが、中身は ref を使うので
    // 依存に入れなくてよい（入れると描画のたびにツアーがやり直しになる）。
  }, [mapReady, tourRunning, tourStep]);

  const activeIndex = navigation.activeIndex;

  return (
    <div
      ref={rootRef}
      style={fullscreen.expanded ? EXPANDED_ROOT_STYLE : ROOT_STYLE}
    >
      <MapLibreMapView2D
        state={mapState}
        onMapLoaded={() => {
          setMapReady(true);
        }}
        onCameraMoveStart={navigation.handleCameraMoveStart}
        onCameraMoveEnd={navigation.handleCameraMoveEnd}
      >
        {/* 移動ルートの点線。 */}
        {navigation.routeDashes.map((dash, index) => (
          <Polyline
            key={`route-${index}`}
            points={dash}
            strokeColor={COLORS.accent}
            strokeWidth={ROUTE_WIDTH}
          />
        ))}

        <Markers states={markers} />

        {/* 選んだスポットの吹き出し。 */}
        {activeIndex !== null && (
          <InfoBubble
            marker={markers[activeIndex]}
            bubbleColor={COLORS.paper}
            borderColor="rgba(255,255,255,0.8)"
            cornerRadius={16}
          >
            {/* key を変えて、スポットごとに詳細の開閉状態を戻す。 */}
            <SpotCard
              key={activeIndex}
              place={PLACES[activeIndex]}
              height={spotCardHeight(mapHeight)}
              onClose={closeSpot}
            />
          </InfoBubble>
        )}
      </MapLibreMapView2D>

      <FullscreenButton
        active={fullscreen.active}
        busy={fullscreen.busy}
        onClick={() => {
          void fullscreen.toggle();
        }}
      />
      {fullscreen.error && (
        <FullscreenError
          message={fullscreen.error}
          onClose={fullscreen.clearError}
        />
      )}

      <TourPanel
        running={tourRunning}
        step={tourStep}
        activeIndex={activeIndex}
        onPrevious={() => {
          stepTour(-1);
        }}
        onNext={() => {
          stepTour(1);
        }}
        onToggleRunning={() => {
          setTourRunning((running) => !running);
        }}
        onSelectTourStop={selectTourStop}
        onSelectSpot={selectSpot}
        onShowOverview={showOverview}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// スタイル
// ---------------------------------------------------------------------------

/** ふだんの表示。親要素いっぱいに広がる。 */
const ROOT_STYLE: CSSProperties = {
  height: '100%',
  width: '100%',
  position: 'relative',
  background: COLORS.paper,
  fontFamily: 'sans-serif',
  color: COLORS.ink,
};

/** ホストに全画面にしてもらったとき。画面全体を覆う。 */
const EXPANDED_ROOT_STYLE: CSSProperties = {
  ...ROOT_STYLE,
  height: '100dvh',
  width: '100vw',
  position: 'fixed',
  inset: 0,
  zIndex: 99999,
};
