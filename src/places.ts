/**
 * @fileoverview 地図に表示するスポットのデータと、ツアーの順番。
 *
 * スポットを増やすときは PLACES に 1 件足し、必要なら TOUR_STOPS か
 * OTHER_STOPS にその番号（PLACES の添字）を加える。
 */

import {createGeoPoint, GeoPoint} from '@mapconductor/js-sdk-core';

import {COLORS} from './theme';

// 吹き出しとマーカーに使う水彩イラスト（AI で生成したもの）。
// Vite が画像ファイルとして出力し、その URL を返す。
import coffeeImage from './images/coffee.jpg';
import doutorImage from './images/doutor.jpg';
import fineImage from './images/fine.jpg';
import forestImage from './images/forest.jpg';
import kodomoImage from './images/kodomo.jpg';
import museumImage from './images/museum.jpg';
import stationImage from './images/station.jpg';
import universityImage from './images/university.jpg';
import whiskerImage from './images/whisker.jpg';

/** カフェのマーカーの色。 */
const CAFE_COLOR = '#b86725';
/** 駅のマーカーの色。 */
const STATION_COLOR = '#2563eb';
/** 見どころ（博物館・公園など）のマーカーの色。 */
const SIGHT_COLOR = '#7056a3';

/** 地図に表示するスポット 1 件分の情報。 */
export interface Place {
  /** スポット名。 */
  readonly name: string;
  /** マーカーを置く位置。施設付近のおおよその位置。 */
  readonly position: GeoPoint;
  /** 住所（駅は路線名）。 */
  readonly address: string;
  /** 店舗・施設の案内ページ。 */
  readonly url: string;
  /** 参考写真のページ。 */
  readonly photoUrl?: string;
  /** 水彩イラストの URL。無ければ名前入りの仮のカードを出す。 */
  readonly image?: string;
  /** 吹き出しに出す説明文。 */
  readonly description?: string;
  /** イラストの元になった資料の出典。 */
  readonly credit?: string;
  /** イラストを読み込むまでの仮マーカーの色。 */
  readonly markerColor: string;
  /** 仮マーカーに書く 1 文字。 */
  readonly markerLabel: string;
}

/** 地図に表示するすべてのスポット。 */
export const PLACES: readonly Place[] = [
  // 0
  {
    name: 'ドトールコーヒーショップ 玉川学園店',
    position: createGeoPoint({latitude: 35.562923, longitude: 139.463379}),
    address: '玉川学園2-21-37',
    url: 'https://shop.doutor.co.jp/doutor/spot/detail?code=1012008',
    photoUrl: 'https://www.jalan.net/gourmet/tow_132090016/g2_3g140/',
    image: doutorImage,
    markerColor: CAFE_COLOR,
    markerLabel: '1',
  },
  // 1
  {
    name: '玉川珈琲倶楽部',
    position: createGeoPoint({latitude: 35.562416, longitude: 139.462372}),
    address: '玉川学園2-7-13',
    url: 'https://coffeeclub.free.makeshop.jp/view/company',
    photoUrl: 'https://tabelog.com/tokyo/A1327/A132701/13049226/',
    image: coffeeImage,
    description: '自家焙煎コーヒーで、散策の合間にひと休み。',
    markerColor: CAFE_COLOR,
    markerLabel: '2',
  },
  // 2
  {
    name: 'うぃすかあ',
    position: createGeoPoint({latitude: 35.565525, longitude: 139.465591}),
    address: '玉川学園7-11-13',
    url: 'https://tabelog.com/tokyo/A1327/A132701/13016446/',
    photoUrl: 'https://tabelog.com/tokyo/A1327/A132701/13016446/',
    image: whiskerImage,
    description: 'コーヒーや洋食を楽しめる、落ち着いた喫茶店。',
    markerColor: CAFE_COLOR,
    markerLabel: '3',
  },
  // 3
  {
    name: 'ファインエステート',
    position: createGeoPoint({latitude: 35.564602, longitude: 139.464706}),
    address: '玉川学園7-8-9',
    url: 'https://www.enjoytokyo.jp/spot/l_20008608/',
    photoUrl: 'https://tabelog.com/tokyo/A1327/A132701/13076072/',
    image: fineImage,
    markerColor: CAFE_COLOR,
    markerLabel: '4',
  },
  // 4
  {
    name: '玉川大学',
    position: createGeoPoint({latitude: 35.5681, longitude: 139.4674}),
    address: '玉川学園6-1-1',
    url: 'https://www.tamagawa.jp/access/',
    photoUrl:
      'https://www.tamagawa.jp/campus/gallery/sh/gallery_sh-30.html',
    image: universityImage,
    credit: 'イラスト：STREAM Hall 2019',
    markerColor: COLORS.accent,
    markerLabel: '大',
  },
  // 5
  {
    name: '玉川学園前駅',
    position: createGeoPoint({latitude: 35.5633, longitude: 139.4637}),
    address: '小田急線',
    url: 'https://www.tamagawa.jp/access/',
    photoUrl: 'https://odapedia.org/archives/2030734.html',
    image: stationImage,
    description: '小田急線・玉川学園前駅。イラストは北口の外観です。',
    markerColor: STATION_COLOR,
    markerLabel: '駅',
  },
  // 6
  {
    name: '玉川大学教育博物館',
    position: createGeoPoint({latitude: 35.5690624, longitude: 139.4725675}),
    address: '玉川大学・玉川学園キャンパス内',
    url: 'https://www.tamagawa.jp/campus/institutions/museum/',
    photoUrl:
      'https://www.tamagawa.jp/introduction/history/detail_19837.html',
    image: museumImage,
    description:
      '昔の教材や学校の歴史を見学。' +
      '開館日は公式カレンダーをご確認ください。',
    markerColor: SIGHT_COLOR,
    markerLabel: '博',
  },
  // 7
  {
    name: 'かしの木山自然公園',
    position: createGeoPoint({latitude: 35.549793, longitude: 139.467041}),
    address: '町田市西成瀬3丁目9番',
    url: 'https://www.city.machida.tokyo.jp/bunka/park/shisetu/park10.html',
    photoUrl: 'https://keeponloving-machida.com/enjoy/park2/',
    image: forestImage,
    description:
      '雑木林や尾根道を散策。' +
      '野鳥観察や丹沢の山並みを楽しめる自然公園。' +
      '目印は住所に基づく概略位置です。',
    markerColor: SIGHT_COLOR,
    markerLabel: '森',
  },
  // 8
  {
    name: 'こどもの国',
    position: createGeoPoint({latitude: 35.564674, longitude: 139.487976}),
    address: '横浜市青葉区奈良町700',
    url: 'https://www.kodomonokuni.org/access/',
    photoUrl: 'https://www.kodomonokuni.org/info/detail.html?id=68',
    image: kodomoImage,
    description:
      '広い園内で自然散策やピクニック。' +
      '半日ほどゆっくり過ごしたい日に。' +
      '目印は敷地の概略位置です。',
    markerColor: SIGHT_COLOR,
    markerLabel: '遊',
  },
];

/** 自動ツアーで回るスポット（PLACES の添字）を、回る順に並べたもの。 */
export const TOUR_STOPS: readonly number[] = [6, 1, 2, 7, 8];

/** ツアーには入れず、「その他のカフェ・目印」に並べるスポット。 */
export const OTHER_STOPS: readonly number[] = [0, 3, 4, 5];
