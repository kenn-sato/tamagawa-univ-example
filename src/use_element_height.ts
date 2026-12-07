/**
 * @fileoverview 要素の高さを追いかけるフック。
 */

import {RefObject, useEffect, useState} from 'react';

/**
 * ref が指す要素の高さ（ピクセル）を返す。
 *
 * ウィンドウの大きさや全画面表示が変わると、新しい高さで再描画される。
 *
 * @param ref 高さを測る要素。
 * @param initialHeight 要素を測れるようになるまでに使う高さ。
 */
export function useElementHeight(
  ref: RefObject<HTMLElement | null>,
  initialHeight: number,
): number {
  const [height, setHeight] = useState(initialHeight);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setHeight(element.clientHeight);
    });
    observer.observe(element);
    setHeight(element.clientHeight);
    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return height;
}
