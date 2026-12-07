/**
 * @fileoverview 地図の全画面表示を切り替えるフック。
 *
 * 全画面にする方法は 2 つあり、使える方を順に試す。
 *   1. ブラウザの Fullscreen API（ふつうのページで開いたとき）。
 *   2. 埋め込み先（ホスト）に全画面表示を頼む（チャットのプレビューなど、
 *      iframe の中で Fullscreen API が許可されていないとき）。
 * 2. の場合、ホストは iframe を広げるだけなので、ページ側でも地図を
 * 画面いっぱいに広げる必要がある。それが `expanded`。
 */

import {useEffect, useState} from 'react';

/** 表示モード。inline がふつうの表示、fullscreen が全画面。 */
type DisplayMode = 'inline' | 'fullscreen';

/** ホストが窓口オブジェクトを用意している場合の型。 */
interface DisplayModeBridge {
  requestDisplayMode?(args: {
    mode: DisplayMode;
  }): Promise<{mode?: string} | undefined>;
}

/** 窓口オブジェクトを持つかもしれない window。 */
interface HostWindow extends Window {
  openai?: DisplayModeBridge;
}

/** ホストから届く「表示モードが変わった」通知。 */
interface HostContextMessage {
  method?: string;
  params?: {displayMode?: string};
}

/** ホストへの依頼に対する返事。 */
interface HostReply {
  id?: string;
  error?: unknown;
  result?: {mode?: string};
}

/** ホストの「表示モードが変わった」通知の名前。 */
const HOST_CONTEXT_CHANGED = 'ui/notifications/host-context-changed';

/** ホストに表示モードの変更を頼むメッセージの名前。 */
const REQUEST_DISPLAY_MODE = 'ui/request-display-mode';

/** ホストからの返事を待つ時間（ミリ秒）。過ぎたら失敗とみなす。 */
const HOST_REPLY_TIMEOUT_MS = 2500;

/**
 * 表示が切り替わってから地図に大きさを測り直させるまでの時間（ミリ秒）。
 * 切り替え直後はまだ大きさが変わっていないことがあるので少し待つ。
 */
const RESIZE_DELAY_MS = 150;

/** 失敗したときに出すメッセージ。 */
const MESSAGES = {
  cannotExit:
    '全画面を解除できませんでした。プレビュー側の閉じる操作をご利用ください。',
  notAllowed: 'この埋め込みプレビューでは全画面表示が許可されていません。',
  failed: '全画面表示に切り替えられませんでした。',
} as const;

/** useFullscreen が返す、全画面表示の状態と操作。 */
export interface Fullscreen {
  /** いま全画面か（ブラウザ・ホストのどちらの方法でも）。 */
  readonly active: boolean;
  /** ホストに全画面にしてもらっていて、ページ側でも広げるべきか。 */
  readonly expanded: boolean;
  /** 切り替えの途中か。 */
  readonly busy: boolean;
  /** 直前の切り替えが失敗したときのメッセージ。無ければ空文字。 */
  readonly error: string;
  /** エラーメッセージを消す。 */
  clearError(): void;
  /** 全画面とふつうの表示を切り替える。 */
  toggle(): Promise<void>;
}

/** 地図の全画面表示を切り替えるフック。 */
export function useFullscreen(): Fullscreen {
  const [documentFullscreen, setDocumentFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // ブラウザの全画面状態と、ホストからの表示モードの通知を追いかける。
  // （Esc キーなど、このページの外で解除されることもあるため）
  useEffect(() => {
    const handleFullscreenChange = () => {
      setDocumentFullscreen(document.fullscreenElement !== null);
    };
    const handleHostMessage = (event: MessageEvent<unknown>) => {
      const mode = readHostDisplayMode(event.data);
      if (mode) setExpanded(mode === 'fullscreen');
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('message', handleHostMessage);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('message', handleHostMessage);
    };
  }, []);

  // 表示が切り替わったら、地図に大きさを測り直させる。
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, RESIZE_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [documentFullscreen, expanded]);

  async function toggle(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      // ブラウザの全画面中なら、それを解除する。
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      // ホストに全画面にしてもらっているなら、元に戻すよう頼む。
      if (expanded) {
        if (await requestHostDisplayMode('inline')) {
          setExpanded(false);
        } else {
          setError(MESSAGES.cannotExit);
        }
        return;
      }
      // まずブラウザの全画面を試す。iframe の中では拒否されることがある。
      if (document.fullscreenEnabled) {
        try {
          await document.documentElement.requestFullscreen();
          return;
        } catch {
          // 拒否されたら、次のホストへの依頼に進む。
        }
      }
      // 次にホストへ全画面表示を頼む。
      if (await requestHostDisplayMode('fullscreen')) {
        setExpanded(true);
        return;
      }
      setError(MESSAGES.notAllowed);
    } catch {
      setError(MESSAGES.failed);
    } finally {
      setBusy(false);
    }
  }

  return {
    active: documentFullscreen || expanded,
    expanded,
    busy,
    error,
    clearError: () => {
      setError('');
    },
    toggle,
  };
}

/** ホストからのメッセージが表示モードの通知なら、そのモードを返す。 */
function readHostDisplayMode(data: unknown): string | undefined {
  const message = data as HostContextMessage | null;
  if (message?.method !== HOST_CONTEXT_CHANGED) return undefined;
  return message.params?.displayMode;
}

/**
 * ホストに表示モードの変更を頼み、受け入れられたら true を返す。
 *
 * ホストが窓口オブジェクト（window.openai）を用意していればそれを使い、
 * 無ければ親フレームへ JSON-RPC 形式のメッセージを送って返事を待つ。
 */
async function requestHostDisplayMode(mode: DisplayMode): Promise<boolean> {
  const bridge = (window as HostWindow).openai;
  if (bridge?.requestDisplayMode) {
    const result = await bridge.requestDisplayMode({mode});
    return result?.mode === mode;
  }

  // iframe の中でなければ、頼む相手がいない。
  if (window.parent === window) return false;

  return new Promise<boolean>((resolve) => {
    // 返事をこの依頼と結びつけるための ID。
    const id = `map-display-${Date.now()}`;

    const finish = (accepted: boolean) => {
      window.clearTimeout(timer);
      window.removeEventListener('message', receive);
      resolve(accepted);
    };
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== window.parent) return;
      const reply = event.data as HostReply | null;
      if (reply?.id !== id) return;
      finish(!reply.error && reply.result?.mode === mode);
    };

    const timer = window.setTimeout(() => {
      finish(false);
    }, HOST_REPLY_TIMEOUT_MS);
    window.addEventListener('message', receive);
    window.parent.postMessage(
      {jsonrpc: '2.0', id, method: REQUEST_DISPLAY_MODE, params: {mode}},
      '*',
    );
  });
}
