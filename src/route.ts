/**
 * @fileoverview スポット間を移動するときの「ルート」の計算。
 *
 * ルートは実際の道ではなく、出発地から目的地へゆるくカーブする曲線。
 * 緯度・経度の計算はすべて MapConductor の Spherical に任せている。
 */

import {GeoPoint, Spherical} from '@mapconductor/js-sdk-core';

/** 曲線を何区間に分けて長さを測るか。多いほど等速に近づく。 */
const SAMPLE_COUNT = 200;

/** 曲線のふくらみ。2 点間の距離に対する、横へずらす距離の割合。 */
const BULGE_RATIO = 0.24;

/** これより短いルートは長さ 0 とみなす（メートル）。 */
const MIN_ROUTE_METERS = 0.01;

/** 地図に描く点線の、点（線分）の数。 */
const DASH_COUNT = 28;

/** 移動にかける時間の最短・最長（ミリ秒）。 */
const MIN_DURATION_MS = 1000;
const MAX_DURATION_MS = 5000;

/** 移動時間が最短・最長になる距離（メートル）。この間は距離に比例。 */
const SHORT_DISTANCE_METERS = 100;
const LONG_DISTANCE_METERS = 2000;

/** 曲線ルート。進み具合 progress は 0（出発）から 1（到着）まで。 */
export interface Route {
  /**
   * 進み具合 progress の地点。
   * progress は「進んだ距離の割合」なので、一定の速さで動かせる。
   */
  point(progress: number): GeoPoint;
  /** progress の地点で、進行方向を画面の上にするカメラの向き。 */
  bearing(progress: number): number;
}

/**
 * from から to を向いたとき、その方向を画面の上にするカメラの向き。
 *
 * カメラの bearing はコンパス方位の符号を反対にしたものなので、
 * computeHeading の結果にマイナスをつける。
 */
export function headsUpBearing(from: GeoPoint, to: GeoPoint): number {
  return -Spherical.computeHeading(from, to);
}

/**
 * from から to まで移動するのにかける時間（ミリ秒）。
 *
 * 100 m 以下なら 1 秒、2000 m 以上なら 5 秒、その間は距離に比例する。
 */
export function durationForDistance(from: GeoPoint, to: GeoPoint): number {
  const meters = Spherical.computeDistanceBetween(from, to);
  const ratio = clamp01(
    (meters - SHORT_DISTANCE_METERS) /
      (LONG_DISTANCE_METERS - SHORT_DISTANCE_METERS),
  );
  return Math.round(
    MIN_DURATION_MS + (MAX_DURATION_MS - MIN_DURATION_MS) * ratio,
  );
}

/**
 * from から to へ、進行方向の左側へ少しふくらむ曲線ルートを作る。
 *
 * 曲線は 2 次ベジェ曲線で、制御点は「中間点から左へ距離の 24% ずらした点」。
 */
export function createRoute(from: GeoPoint, to: GeoPoint): Route {
  const length = Spherical.computeDistanceBetween(from, to);
  const control = Spherical.computeOffset({
    origin: lerp(from, to, 0.5),
    distance: length * BULGE_RATIO,
    // 進行方向から 90 度左
    heading: Spherical.computeHeading(from, to) - 90,
  });

  // 2 次ベジェ曲線は、線形補間（lerp）を 2 段重ねると得られる。
  const curve = (t: number) =>
    lerp(lerp(from, control, t), lerp(control, to, t), t);

  // ベジェ曲線の t は距離に比例しないので、曲線を細かい点列にして
  // 出発地からの累積距離を記録しておき、距離から位置を引けるようにする。
  const samples: GeoPoint[] = [];
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    samples.push(curve(i / SAMPLE_COUNT));
  }
  const distances = [0];
  for (let i = 1; i < samples.length; i++) {
    const step = Spherical.computeDistanceBetween(samples[i - 1], samples[i]);
    distances.push(distances[i - 1] + step);
  }
  const total = distances[distances.length - 1];

  const point = (progress: number): GeoPoint => {
    // 出発地と目的地がほぼ同じなら、目的地をそのまま返す。
    if (total < MIN_ROUTE_METERS) return to;

    // 進んだ距離が入る区間 [i - 1, i] を探し、その中で補間する。
    const distance = clamp01(progress) * total;
    let i = 1;
    while (i < samples.length - 1 && distances[i] < distance) i++;
    const span = distances[i] - distances[i - 1];
    const fraction = span > 0 ? (distance - distances[i - 1]) / span : 0;
    return lerp(samples[i - 1], samples[i], fraction);
  };

  // 到着地点ちょうどでは向きが決まらないので、少し手前から目的地を見る。
  const bearing = (progress: number): number =>
    headsUpBearing(point(Math.min(progress, 0.999)), to);

  return {point, bearing};
}

/**
 * ルートを点線として描くための、短い線分の一覧。
 *
 * ルートを DASH_COUNT 個に区切り、それぞれの前半分だけを線にする。
 * 線分は 3 点で表し、短い区間でも曲線に沿うようにしている。
 */
export function createRouteDashes(route: Route): GeoPoint[][] {
  const dashes: GeoPoint[][] = [];
  for (let i = 0; i < DASH_COUNT; i++) {
    const start = i / DASH_COUNT;
    const end = (i + 0.5) / DASH_COUNT;
    dashes.push([
      route.point(start),
      route.point((start + end) / 2),
      route.point(end),
    ]);
  }
  return dashes;
}

/** from と to の間で、割合 fraction の位置。 */
function lerp(from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint {
  return Spherical.interpolate({from, to, fraction});
}

/** value を 0 から 1 の範囲に収める。 */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}
