/**
 * 磊伯電子名片 — 自建 LIFF 轉發處理器（?share=card）
 * ----------------------------------------------------------------------------
 * - 僅於網址含 ?share=card（或透過 https://liff.line.me/2009266406-AIRzbqhE?share=card 開啟）時啟動
 * - 一般瀏覽 https://cyjonas0612.github.io/ 時完全不影響首頁與原本的「分享網站」按鈕
 */
(function () {
  'use strict';

  const LIFF_ID = '2009266406-AIRzbqhE';
  const CARD_VERSION = '20261213v2';
  const BASE_URL = 'https://cyjonas0612.github.io';
  const SHARE_CARD_LIFF_URL = `https://liff.line.me/${LIFF_ID}?share=card`;

  function buildHotspot(topPct, leftPct, widthPct, heightPct, label, uri) {
    return {
      type: 'box',
      layout: 'vertical',
      position: 'absolute',
      offsetTop: topPct,
      offsetStart: leftPct,
      width: widthPct,
      height: heightPct,
      action: {
        type: 'uri',
        label: label,
        uri: uri
      },
      contents: []
    };
  }

  function buildPosterBubble(imageFile, hotspots) {
    return {
      type: 'bubble',
      size: 'mega',
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '0px',
        contents: [
          {
            type: 'image',
            url: `${BASE_URL}/cards/${imageFile}?v=${CARD_VERSION}`,
            size: 'full',
            aspectRatio: '17:27',
            aspectMode: 'cover'
          },
          ...hotspots
        ]
      }
    };
  }

  const LEIBO_CARD_FLEX_MESSAGE = {
    type: 'flex',
    altText: '陳晏綜｜權宇勞基顧問有限公司 電子名片',
    contents: {
      type: 'carousel',
      contents: [
        // 第 1 頁：個人形象、數據與核心理念
        buildPosterBubble('card-1.jpg', [
          buildHotspot('23.0%', '50.5%', '45.5%', '10.0%', '撥打電話', 'tel:0918589592'),
          buildHotspot('87.4%', '3.5%', '45.8%', '10.6%', '個人介紹網站', `${BASE_URL}/`),
          buildHotspot('87.4%', '50.7%', '45.8%', '10.6%', '分享我的名片', SHARE_CARD_LIFF_URL)
        ]),
        // 第 2 頁：專業服務領域
        buildPosterBubble('card-2.jpg', [
          buildHotspot('87.4%', '3.5%', '45.8%', '10.6%', '立即預約諮詢', 'https://lin.ee/p9fFjdA'),
          buildHotspot('87.4%', '50.7%', '45.8%', '10.6%', '分享我的名片', SHARE_CARD_LIFF_URL)
        ]),
        // 第 3 頁：授課經驗與磊伯勞資充電站社群
        buildPosterBubble('card-3.jpg', [
          buildHotspot('87.8%', '3.5%', '45.6%', '10.2%', 'FB 粉專', 'https://www.facebook.com/lrstation56'),
          buildHotspot('87.8%', '50.5%', '46.0%', '10.2%', 'Threads', 'https://www.threads.com/@lr.station')
        ])
      ]
    }
  };

  window.LEIBO_CARD_FLEX_MESSAGE = LEIBO_CARD_FLEX_MESSAGE;

  function isShareCardRequested() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('share') === 'card') return true;
      const liffState = params.get('liff.state') || '';
      if (liffState.includes('share=card')) return true;
    } catch (_) {}
    return false;
  }

  if (!isShareCardRequested()) {
    return;
  }

  // 通知首頁略過重複 liff.init，並確保零閃現樣式已套用
  window.__LEIBO_SHARE_CARD_ACTIVE__ = true;
  document.documentElement.classList.add('share-card-mode');

  function createOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'leibo-share-overlay';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99999',
      'background:linear-gradient(155deg,#FCF9F4 0%,#F3ECE0 58%,#EADFCF 100%)',
      'display:flex', 'align-items:center', 'justify-content:center',
      'padding:24px', 'font-family:"Noto Sans TC",-apple-system,BlinkMacSystemFont,sans-serif'
    ].join(';');

    overlay.innerHTML = `
      <div style="width:100%;max-width:360px;background:#FFFFFF;border:1px solid #E4D8C5;border-radius:20px;padding:24px 20px;box-shadow:0 18px 42px rgba(26,22,20,0.12);text-align:center;">
        <div style="display:inline-block;padding:3px 12px;border-radius:999px;background:#FDF5F5;color:#861418;font-size:12px;font-weight:700;letter-spacing:0.06em;">權宇勞基顧問有限公司</div>
        <h2 style="margin:12px 0 4px;font-size:20px;font-weight:800;color:#1A1614;">陳晏綜｜電子名片分享</h2>
        <p id="leibo-share-status" style="margin:0 0 18px;font-size:13.5px;color:#5C5046;line-height:1.6;">正在開啟 LINE 好友選擇器…</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button id="leibo-share-retry" type="button" style="height:44px;border:none;border-radius:999px;background:#06C755;color:#FFFFFF;font-size:14.5px;font-weight:700;cursor:pointer;">選擇 LINE 好友分享名片</button>
          <button id="leibo-share-close" type="button" style="height:42px;border:1px solid #D6C7B0;border-radius:999px;background:#FFFFFF;color:#861418;font-size:13.5px;font-weight:700;cursor:pointer;">瀏覽個人介紹網站</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  async function runShareFlow() {
    const overlay = createOverlay();
    const statusEl = document.getElementById('leibo-share-status');
    const retryBtn = document.getElementById('leibo-share-retry');
    const closeBtn = document.getElementById('leibo-share-close');

    closeBtn.addEventListener('click', () => {
      document.documentElement.classList.remove('share-card-mode');
      overlay.remove();
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    });

    async function invokePicker() {
      if (typeof liff === 'undefined') {
        statusEl.textContent = '請於 LINE App 內開啟此連結以使用好友轉發功能。';
        return;
      }
      if (!liff.isLoggedIn()) {
        statusEl.textContent = '正在導向 LINE 登入…';
        liff.login({ redirectUri: window.location.href });
        return;
      }
      if (!liff.isApiAvailable('shareTargetPicker')) {
        statusEl.textContent = '請使用最新版 LINE App 開啟此連結以轉發 3 頁電子名片。';
        return;
      }

      try {
        statusEl.textContent = '請選擇要分享名片的 LINE 好友或群組…';
        const res = await liff.shareTargetPicker([LEIBO_CARD_FLEX_MESSAGE]);
        if (res) {
          statusEl.textContent = '✓ 已成功分享新版 3 頁電子名片！';
          if (liff.isInClient()) {
            setTimeout(() => liff.closeWindow(), 1100);
          }
        } else {
          statusEl.textContent = '已取消分享，您可隨時點下方按鈕重新選擇好友。';
        }
      } catch (err) {
        console.error('shareTargetPicker 失敗:', err);
        statusEl.textContent = '轉發啟動失敗，請確認已於 LINE Developers 開啟 Share Target Picker，或點下方重試。';
      }
    }

    retryBtn.addEventListener('click', () => {
      if (typeof liff === 'undefined' || !liff.isInClient()) {
        window.location.href = SHARE_CARD_LIFF_URL;
        return;
      }
      invokePicker();
    });

    if (typeof liff === 'undefined') {
      statusEl.textContent = '請點下方按鈕於 LINE App 開啟並轉發 3 頁電子名片。';
      return;
    }

    try {
      await liff.init({ liffId: LIFF_ID });
      await invokePicker();
    } catch (err) {
      console.error('LIFF init 失敗:', err);
      statusEl.textContent = 'LIFF 初始化失敗，請點下方按鈕於 LINE 中重新開啟。';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runShareFlow);
  } else {
    runShareFlow();
  }
})();
