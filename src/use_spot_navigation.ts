/**
 * @fileoverview スポットへカメラを動かすフック。
 *
 * スポットを選ぶと、カメラは次の順に動く。
 *   1. （自動ツアーのときだけ）その場で目的地の方を向く。
 *   2. 曲線ルートに沿って、進行方向を画面の上にしたまま進む。
 *   3. 吹き出しが見える位置まで少しずらして止まる。
 *   4. 止まったら吹き出しを開く。
 *
 * ズームは DEFAULT_ZOOM から始め、ユーザーが地図を操作してズームを
 * 変えたら、以後はその値を使う。
 */

import {RefObject, useEffect, useRef, useState} from 'react';
import {
  createGeoPoint,
  createMapCameraPosition,
  GeoPoint,
  MapCameraPosition,
} from '@mapconductor/js-sdk-core';

import {PLACES} from './places';
import {
  createRoute,
  createRouteDashes,
  durationForDistance,
  Route,
} from './route';
import {spotCardHeight} from './spot_card';

/** スポットを見るときのズームの初期値。 */
export const DEFAULT_ZOOM = 18;

/** 目的地の方を向くのにかける時間（ミリ秒）。 */
export const TURN_DURATION_MS = 1000;

/** 移動の最後に、吹き出しが見える位置へずらす時間（ミリ秒）。 */
const SETTLE_DURATION_MS = 350;

/** スポットを見るときのカメラの傾き（度）。 */
const SPOT_TILT = 70;

/** 「全スポットを表示」のカメラ。すべてのスポットが入る位置。 */
const OVERVIEW_CENTER = createGeoPoint({latitude: 35.5605, longitude: 139.476});
const OVERVIEW_ZOOM = 13.7;
const OVERVIEW_DURATION_MS = 1400;

/** 地図の大きさがまだ測れないときに使う仮の大きさ（ピクセル）。 */
const FALLBACK_WIDTH = 700;
const FALLBACK_HEIGHT = 500;

/** この幅以上なら、左のパネルを避けてスポットを右に寄せる（ピクセル）。 */
const WIDE_LAYOUT_MIN_WIDTH = 640;

/** カメラの余白（ピクセル）。余白を除いた範囲の中心にスポットが来る。 */
interface Paddings {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * このフックが地図の state に求める機能。
 * useMapLibreViewState が返す state はこれを満たす。
 */
export interface CameraHost {
  readonly cameraPosition: MapCameraPosition;
  moveCameraTo(camera: MapCameraPosition, durationMillis?: number): void;
}

/** useSpotNavigation が返す、移動の状態と操作。 */
export interface SpotNavigation {
  /** 吹き出しを開いているスポット（PLACES の添字）。無ければ null。 */
  readonly activeIndex: number | null;
  /** 地図に描く、移動ルートの点線。 */
  readonly routeDashes: GeoPoint[][];
  /**
   * index のスポットへ移動を始め、移動にかかる時間（ミリ秒）を返す。
   * turnFirst が true なら、先にその場で目的地の方を向く。
   */
  travelTo(index: number, turnFirst?: boolean): number;
  /** 移動をやめ、ルートと吹き出しを消す。 */
  stop(): void;
  /** 移動をやめ、すべてのスポットが見える位置までカメラを引く。 */
  showOverview(): void;
  /** 「向きを変えてから進む」の、まだ始まっていない「進む」を取り消す。 */
  cancelPendingWalk(): void;
  /** 地図の onCameraMoveStart に渡す。 */
  handleCameraMoveStart(): void;
  /** 地図の onCameraMoveEnd に渡す。 */
  handleCameraMoveEnd(camera: MapCameraPosition): void;
}

/**
 * スポットへカメラを動かすフック。
 *
 * 返す関数は ref と state の setter しか使わないので、古い描画のときに
 * 受け取った関数を呼んでも正しく動く。
 *
 * @param mapState 地図の state。
 * @param rootRef 地図を囲む要素。余白の計算に大きさを使う。
 */
export function useSpotNavigation(
  mapState: CameraHost,
  rootRef: RefObject<HTMLElement | null>,
): SpotNavigation {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [routeDashes, setRouteDashes] = useState<GeoPoint[][]>([]);

  // 常に最新の state を使うための ref。
  const mapStateRef = useRef(mapState);
  mapStateRef.current = mapState;

  /** ルートに沿って進むアニメーションの requestAnimationFrame の ID。 */
  const animationFrame = useRef<number | undefined>(undefined);
  /** 「向きを変えてから進む」の、「進む」を始めるタイマー。 */
  const walkTimer = useRef<number | undefined>(undefined);
  /**
   * 到着を待っているスポット。moving は、吹き出し位置へずらす最後の
   * カメラ移動が始まったかどうか。
   */
  const arrival = useRef<{index: number; moving: boolean} | null>(null);
  /** スポットを見るときのズーム。ユーザーが変えたらその値になる。 */
  const spotZoom = useRef(DEFAULT_ZOOM);
  /** プログラムから最後に指示したズーム。ユーザー操作と見分けるため。 */
  const requestedZoom = useRef(DEFAULT_ZOOM);

  // 画面を離れるときは、動いているアニメーションを止める。
  useEffect(() => cancelMovement, []);

  /** すべてのカメラ移動はここを通す（指示したズームを覚えるため）。 */
  function moveCamera(camera: MapCameraPosition, durationMs: number) {
    // MapLibre 版 SDK は指示したズームを整数に丸めて適用するので、
    // 比べるときも丸めた値を使う。
    requestedZoom.current = Math.round(camera.zoom);
    mapStateRef.current.moveCameraTo(camera, durationMs);
  }

  /** 進行中のアニメーションと到着待ちをすべて取り消す。 */
  function cancelMovement() {
    if (animationFrame.current !== undefined) {
      cancelAnimationFrame(animationFrame.current);
    }
    window.clearTimeout(walkTimer.current);
    animationFrame.current = undefined;
    arrival.current = null;
  }

  /** 地図を囲む要素の大きさ。まだ測れなければ仮の大きさ。 */
  function mapSize(): {width: number; height: number} {
    const rect = rootRef.current?.getBoundingClientRect();
    return {
      width: rect?.width || FALLBACK_WIDTH,
      height: rect?.height || FALLBACK_HEIGHT,
    };
  }

  /**
   * スポットに着いたときのカメラ。
   *
   * 吹き出しはマーカーの上に出るので、その分だけ上の余白を取って
   * スポットを画面の下寄りに置く。画面が広ければ、左のパネルに
   * 隠れないよう右にも寄せる。
   */
  function spotCamera(
    index: number,
    bearing = mapStateRef.current.cameraPosition.bearing,
  ): MapCameraPosition {
    const {width, height} = mapSize();
    const top = Math.max(
      0,
      Math.min(height - 80, spotCardHeight(height) + 60),
    );
    const left =
      width >= WIDE_LAYOUT_MIN_WIDTH ? Math.min(270, width - 330) : 0;
    return createMapCameraPosition({
      position: PLACES[index].position,
      zoom: spotZoom.current,
      tilt: SPOT_TILT,
      bearing,
      paddings: {top, bottom: 40, left, right: 0},
    });
  }

  /** ルート上の progress の地点で、進行方向を向いたカメラ。 */
  function cameraOnRoute(
    route: Route,
    progress: number,
    paddings: Paddings,
  ): MapCameraPosition {
    return createMapCameraPosition({
      position: route.point(progress),
      zoom: spotZoom.current,
      tilt: SPOT_TILT,
      bearing: route.bearing(progress),
      paddings,
    });
  }

  function travelTo(index: number, turnFirst = false): number {
    cancelMovement();
    setActiveIndex(null);

    const from = mapStateRef.current.cameraPosition.position;
    const to = PLACES[index].position;
    const route = createRoute(from, to);
    const duration = durationForDistance(from, to);
    setRouteDashes(createRouteDashes(route));

    // 移動中は、行く先が見えるよう上を広めに空ける。
    // 左右の余白を同じにして、進む方向が画面の真ん中を通るようにする。
    const {height} = mapSize();
    const movingPaddings: Paddings = {
      top: Math.min(160, height * 0.32),
      bottom: 20,
      left: 0,
      right: 0,
    };

    /** ルートに沿って進み、最後に吹き出しの見える位置で止まる。 */
    const walk = () => {
      const startedAt = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        moveCamera(cameraOnRoute(route, progress, movingPaddings), 0);
        if (progress < 1) {
          animationFrame.current = requestAnimationFrame(step);
          return;
        }
        animationFrame.current = undefined;
        // 最後の移動を出す直前に到着待ちを登録し、その移動の
        // カメライベントだけを待つ（handleCameraMoveEnd を参照）。
        arrival.current = {index, moving: false};
        moveCamera(spotCamera(index, route.bearing(1)), SETTLE_DURATION_MS);
      };
      animationFrame.current = requestAnimationFrame(step);
    };

    if (turnFirst) {
      // その場で目的地の方を向いてから進む。
      moveCamera(
        createMapCameraPosition({
          position: from,
          zoom: spotZoom.current,
          tilt: SPOT_TILT,
          bearing: route.bearing(0),
          paddings: movingPaddings,
        }),
        TURN_DURATION_MS,
      );
      walkTimer.current = window.setTimeout(walk, TURN_DURATION_MS);
    } else {
      walk();
    }
    return duration;
  }

  function stop() {
    cancelMovement();
    setRouteDashes([]);
    setActiveIndex(null);
  }

  function showOverview() {
    stop();
    // 傾きと向きは指定せず、今のまま引く。
    moveCamera(
      createMapCameraPosition({
        position: OVERVIEW_CENTER,
        zoom: OVERVIEW_ZOOM,
        paddings: {top: 0, bottom: 0, left: 0, right: 0},
      }),
      OVERVIEW_DURATION_MS,
    );
  }

  function cancelPendingWalk() {
    window.clearTimeout(walkTimer.current);
  }

  // ルートを進む途中のカメラ移動も同じイベントを出すので、
  // 「最後の移動が始まって、終わった」ときだけ到着とみなす。
  function handleCameraMoveStart() {
    if (arrival.current) arrival.current.moving = true;
  }

  function handleCameraMoveEnd(camera: MapCameraPosition) {
    // 指示したズームと違う値で止まった＝ユーザーがズームを変えた。
    if (Math.abs(camera.zoom - requestedZoom.current) > 0.01) {
      spotZoom.current = camera.zoom;
      requestedZoom.current = camera.zoom;
    }

    const request = arrival.current;
    if (!request?.moving) return;
    arrival.current = null;
    setRouteDashes([]);
    setActiveIndex(request.index);
  }

  return {
    activeIndex,
    routeDashes,
    travelTo,
    stop,
    showOverview,
    cancelPendingWalk,
    handleCameraMoveStart,
    handleCameraMoveEnd,
  };
}
