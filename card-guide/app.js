/**
 * 磊伯分享｜LINE 3 頁電子名片零程式製作教學與產生器
 * - 100% 瀏覽器本機執行，不傳送任何個人資料至外部伺服器
 */
(function () {
  'use strict';

  const STORAGE_KEY_PROGRESS = 'leibo_card_guide_progress_v1';
  const STORAGE_KEY_STATE = 'leibo_card_guide_studio_v1';

  const THEMES = {
    crimson: {
      name: '經典酒紅',
      accent: '#861418',
      accentLight: '#FDF5F5',
      bgGradient: 'linear-gradient(155deg,#FCF9F4 0%,#F3ECE0 58%,#EADFCF 100%)',
      border: '#E4D8C5'
    },
    navy: {
      name: '商務深藍',
      accent: '#1B365D',
      accentLight: '#EFF4FA',
      bgGradient: 'linear-gradient(155deg,#F7FAFC 0%,#EBF1F8 58%,#DCE6F2 100%)',
      border: '#CDD9E8'
    },
    forest: {
      name: '質感墨綠',
      accent: '#1F513F',
      accentLight: '#EEF7F3',
      bgGradient: 'linear-gradient(155deg,#F6FBF8 0%,#E9F3EE 58%,#D9EAE1 100%)',
      border: '#C8DFD3'
    },
    charcoal: {
      name: '極簡炭黑',
      accent: '#232629',
      accentLight: '#F2F3F5',
      bgGradient: 'linear-gradient(155deg,#FAFAFA 0%,#F0F1F3 58%,#E4E6EA 100%)',
      border: '#D5D8DE'
    }
  };

  function getDefaultState() {
    return {
      name: '王小明',
      company: '幸福房仲顧問',
      ghUser: 'yourname',
      ghRepo: 'my-card',
      liffId: '',
      theme: 'crimson',
      version: 'v1',
      pages: {
        1: [
          {
            id: 'p1_phone',
            title: '電話撥號按鈕（右上膠囊）',
            enabled: true,
            kind: 'tel',
            label: '撥打電話',
            value: '0912-345-678',
            top: 23.0,
            left: 50.5,
            width: 45.5,
            height: 10.0
          },
          {
            id: 'p1_left',
            title: '底部左側按鈕（個人網站 / 簡介）',
            enabled: true,
            kind: 'url',
            label: '個人介紹網站',
            value: 'https://example.com',
            top: 87.4,
            left: 3.5,
            width: 45.8,
            height: 10.6
          },
          {
            id: 'p1_right',
            title: '底部右側按鈕（分享我的名片）',
            enabled: true,
            kind: 'share',
            label: '分享我的名片',
            value: '',
            top: 87.4,
            left: 50.7,
            width: 45.8,
            height: 10.6
          }
        ],
        2: [
          {
            id: 'p2_left',
            title: '底部左側按鈕（預約諮詢 / LINE 官方帳號）',
            enabled: true,
            kind: 'url',
            label: '立即預約諮詢',
            value: 'https://lin.ee/yourlineoa',
            top: 87.4,
            left: 3.5,
            width: 45.8,
            height: 10.6
          },
          {
            id: 'p2_right',
            title: '底部右側按鈕（分享我的名片）',
            enabled: true,
            kind: 'share',
            label: '分享我的名片',
            value: '',
            top: 87.4,
            left: 50.7,
            width: 45.8,
            height: 10.6
          }
        ],
        3: [
          {
            id: 'p3_left',
            title: '底部左側按鈕（FB 粉專 / IG）',
            enabled: true,
            kind: 'url',
            label: 'FB 粉專',
            value: 'https://www.facebook.com/',
            top: 87.8,
            left: 3.5,
            width: 45.6,
            height: 10.2
          },
          {
            id: 'p3_right',
            title: '底部右側按鈕（Threads / YouTube / 連結）',
            enabled: true,
            kind: 'url',
            label: 'Threads',
            value: 'https://www.threads.com/',
            top: 87.8,
            left: 50.5,
            width: 46.0,
            height: 10.2
          }
        ]
      }
    };
  }

  let state = loadSavedState();
  let activeEditPage = 1;
  let customPreviewUrls = { 1: null, 2: null, 3: null };

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STATE);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const base = getDefaultState();
      if (!parsed || !parsed.pages || !parsed.pages[1]) return base;
      return Object.assign(base, parsed);
    } catch (_) {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(state));
    } catch (_) {}
  }

  // --- Sanitizers & URL Builders ---
  function sanitizeGhUser(val) {
    return String(val || '')
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^@/, '')
      .replace(/\/.*$/, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function sanitizeGhRepo(val, user) {
    const cleaned = String(val || '')
      .trim()
      .replace(/^\/+|\/+$/g, '')
      .replace(/\s+/g, '-');
    if (!cleaned) return '';
    if (user && cleaned.toLowerCase() === `${user}.github.io`) return '';
    return cleaned;
  }

  function sanitizeLiffId(val) {
    return String(val || '')
      .trim()
      .replace(/^https?:\/\/liff\.line\.me\//i, '')
      .replace(/[?#].*$/, '')
      .replace(/\s+/g, '');
  }

  function getBaseUrl() {
    const user = sanitizeGhUser(state.ghUser) || 'yourname';
    const repo = sanitizeGhRepo(state.ghRepo, user);
    return repo
      ? `https://${user}.github.io/${repo}`
      : `https://${user}.github.io`;
  }

  function getEndpointUrl() {
    return `${getBaseUrl()}/`;
  }

  function getLiffShareUrl() {
    const id = sanitizeLiffId(state.liffId);
    return id ? `https://liff.line.me/${id}` : 'https://liff.line.me/請填入你的LIFF_ID';
  }

  function normalizeActionUri(kind, rawValue) {
    if (kind === 'share') {
      return getLiffShareUrl();
    }
    const v = String(rawValue || '').trim();
    if (!v) return getEndpointUrl();
    if (kind === 'tel') {
      if (/^tel:/i.test(v)) return v.replace(/[\s-]+/g, '');
      const digits = v.replace(/[^\d+]/g, '');
      return digits ? `tel:${digits}` : 'tel:0912345678';
    }
    if (/^(https?:|mailto:|tel:|line:)/i.test(v)) return v;
    return `https://${v}`;
  }

  function clampLabel(label, fallback) {
    const s = String(label || '').trim() || fallback || '開啟連結';
    return s.slice(0, 20);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Build Exact LINE Flex Carousel Payload ---
  function buildFlexMessage() {
    const baseUrl = getBaseUrl();
    const version = (state.version || 'v1').trim().replace(/[^a-zA-Z0-9._-]/g, '') || 'v1';
    const titlePrefix = [state.name.trim(), state.company.trim()].filter(Boolean).join('｜') || '個人';
    const altText = `${titlePrefix} 電子名片`.slice(0, 120);

    const bubbles = [1, 2, 3].map((pageNum) => {
      const spots = (state.pages[pageNum] || [])
        .filter((h) => h.enabled)
        .map((h) => ({
          type: 'box',
          layout: 'vertical',
          position: 'absolute',
          offsetTop: `${Number(h.top).toFixed(1)}%`,
          offsetStart: `${Number(h.left).toFixed(1)}%`,
          width: `${Number(h.width).toFixed(1)}%`,
          height: `${Number(h.height).toFixed(1)}%`,
          action: {
            type: 'uri',
            label: clampLabel(h.label, '開啟'),
            uri: normalizeActionUri(h.kind, h.value)
          },
          contents: []
        }));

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
              url: `${baseUrl}/card-${pageNum}.jpg?v=${version}`,
              size: 'full',
              aspectRatio: '17:27',
              aspectMode: 'cover'
            },
            ...spots
          ]
        }
      };
    });

    return {
      type: 'flex',
      altText,
      contents: {
        type: 'carousel',
        contents: bubbles
      }
    };
  }

  // --- Generate Complete Standalone index.html for Beginners ---
  function generateStandaloneHtml(options) {
    const opts = options || {};
    const flexMsg = buildFlexMessage();
    const liffId = sanitizeLiffId(state.liffId);
    const theme = THEMES[state.theme] || THEMES.crimson;
    const baseUrl = getBaseUrl();
    const version = (state.version || 'v1').trim().replace(/[^a-zA-Z0-9._-]/g, '') || 'v1';
    const displayName = state.name.trim() || '我的';
    const displayCompany = state.company.trim() || '專業電子名片';
    const fullTitle = `${displayName}｜${displayCompany} 電子名片`;
    const shareUrl = liffId ? `https://liff.line.me/${liffId}` : `${baseUrl}/`;

    // Safe JSON embedding (prevents accidental </script> breakout)
    const flexJsonSafe = JSON.stringify(flexMsg, null, 2).replace(/<\//g, '<\\/');

    // Build web-fallback cards HTML (for non-LINE browsers or clicking "預覽名片")
    const webCardsData = [1, 2, 3].map((pageNum) => {
      const imgSrc = opts.previewImages && opts.previewImages[pageNum]
        ? opts.previewImages[pageNum]
        : `./card-${pageNum}.jpg?v=${encodeURIComponent(version)}`;
      const spots = (state.pages[pageNum] || [])
        .filter((h) => h.enabled)
        .map((h) => ({
          label: clampLabel(h.label, '開啟'),
          uri: normalizeActionUri(h.kind, h.value),
          kind: h.kind,
          top: Number(h.top).toFixed(1),
          left: Number(h.left).toFixed(1),
          width: Number(h.width).toFixed(1),
          height: Number(h.height).toFixed(1)
        }));
      return { pageNum, imgSrc, spots };
    });

    const cardsMarkup = webCardsData.map((card) => {
      const spotTags = card.spots.map((s) => {
        const targetAttr = s.kind === 'tel' ? '' : ' target="_blank" rel="noopener noreferrer"';
        const shareAttr = s.kind === 'share' ? ' data-share-trigger="1"' : '';
        return `          <a class="hotspot" href="${escapeHtml(s.uri)}"${targetAttr}${shareAttr} aria-label="${escapeHtml(s.label)}" style="top:${s.top}%;left:${s.left}%;width:${s.width}%;height:${s.height}%;"></a>`;
      }).join('\n');
      return `        <div class="card-slide">
          <img src="${escapeHtml(card.imgSrc)}" alt="${escapeHtml(fullTitle)} 第 ${card.pageNum} 頁" />
${spotTags}
        </div>`;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(fullTitle)} — 3 頁滑動式 LINE 互動電子名片" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="點擊即可在 LINE 檢視並一鍵轉發 3 頁電子名片" />
  <meta property="og:image" content="${escapeHtml(`${baseUrl}/card-1.jpg?v=${version}`)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      font-family: "Noto Sans TC", -apple-system, BlinkMacSystemFont, "PingFang TC", sans-serif;
      background: ${theme.bgGradient};
      color: #1A1614;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px 16px 32px;
    }
    .share-panel {
      width: 100%;
      max-width: 370px;
      background: #FFFFFF;
      border: 1px solid ${theme.border};
      border-radius: 22px;
      padding: 26px 22px;
      box-shadow: 0 18px 44px rgba(26, 22, 20, 0.12);
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: ${theme.accentLight};
      color: ${theme.accent};
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.05em;
    }
    h1 {
      margin: 12px 0 6px;
      font-size: 21px;
      font-weight: 800;
      color: #1A1614;
    }
    .status {
      font-size: 13.5px;
      color: #5C5046;
      line-height: 1.6;
      margin-bottom: 18px;
      min-height: 42px;
    }
    .btn-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .btn {
      width: 100%;
      height: 46px;
      border-radius: 999px;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      border: none;
    }
    .btn-line { background: #06C755; color: #FFFFFF; }
    .btn-outline { background: #FFFFFF; color: ${theme.accent}; border: 1px solid ${theme.border}; }
    .web-viewer {
      display: none;
      width: 100%;
      max-width: 1040px;
      text-align: center;
    }
    .web-viewer.is-open { display: block; }
    .share-panel.is-hidden { display: none; }
    .viewer-head { margin-bottom: 18px; }
    .viewer-head p { font-size: 13.5px; color: #5C5046; margin-top: 4px; }
    .cards-row {
      display: flex;
      gap: 16px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      padding: 6px 4px 16px;
      justify-content: safe center;
    }
    .card-slide {
      flex: 0 0 min(300px, 84vw);
      scroll-snap-align: center;
      position: relative;
      border-radius: 16px;
      overflow: hidden;
      aspect-ratio: 17 / 27;
      background: #FFFFFF;
      box-shadow: 0 14px 34px rgba(26, 22, 20, 0.16);
    }
    .card-slide img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .hotspot { position: absolute; display: block; border-radius: 999px; }
    .viewer-footer {
      max-width: 340px;
      margin: 12px auto 0;
    }
  </style>
</head>
<body>
  <!-- LINE 分享中繼面板（在 LINE App 內優先顯示） -->
  <section class="share-panel" id="share-panel">
    <div class="badge">${escapeHtml(displayCompany)}</div>
    <h1>${escapeHtml(displayName)}｜電子名片</h1>
    <p class="status" id="share-status">正在準備開啟 LINE 好友選擇器…</p>
    <div class="btn-stack">
      <button type="button" class="btn btn-line" id="btn-share-now">選擇 LINE 好友分享名片</button>
      <button type="button" class="btn btn-outline" id="btn-show-preview">直接在網頁瀏覽 3 頁名片</button>
    </div>
  </section>

  <!-- 網頁版 3 頁名片預覽（非 LINE 瀏覽器或點擊預覽時顯示） -->
  <main class="web-viewer" id="web-viewer">
    <div class="viewer-head">
      <div class="badge">${escapeHtml(displayCompany)}</div>
      <h1>${escapeHtml(displayName)}｜3 頁互動電子名片</h1>
      <p>左右滑動查看 3 頁名片，直接點擊圖片上的按鈕即可聯絡</p>
    </div>
    <div class="cards-row">
${cardsMarkup}
    </div>
    <div class="viewer-footer">
      <a class="btn btn-line" id="btn-open-line" href="${escapeHtml(shareUrl)}">在 LINE 中分享此名片給好友</a>
    </div>
  </main>

  <script src="https://static.line-scdn.net/liff/edge/2/sdk.js"></script>
  <script>
    (function () {
      'use strict';
      const LIFF_ID = ${JSON.stringify(liffId)};
      const SHARE_URL = ${JSON.stringify(shareUrl)};
      const CARD_FLEX_MESSAGE = ${flexJsonSafe};

      const sharePanel = document.getElementById('share-panel');
      const webViewer = document.getElementById('web-viewer');
      const statusEl = document.getElementById('share-status');
      const shareBtn = document.getElementById('btn-share-now');
      const previewBtn = document.getElementById('btn-show-preview');

      function showWebViewer() {
        sharePanel.classList.add('is-hidden');
        webViewer.classList.add('is-open');
      }

      previewBtn.addEventListener('click', showWebViewer);

      async function invokePicker() {
        if (!LIFF_ID) {
          statusEl.textContent = '尚未填入 LINE LIFF ID，請先於網頁預覽或回教學頁補填 LIFF ID。';
          return;
        }
        if (typeof liff === 'undefined') {
          statusEl.textContent = '請於 LINE App 內開啟此連結以使用好友分享功能。';
          return;
        }
        if (!liff.isLoggedIn()) {
          statusEl.textContent = '正在導向 LINE 登入…';
          liff.login({ redirectUri: window.location.href });
          return;
        }
        if (!liff.isApiAvailable('shareTargetPicker')) {
          statusEl.textContent = '請使用最新版 LINE App 開啟此連結，即可一鍵分享 3 頁名片。';
          return;
        }
        try {
          statusEl.textContent = '請選擇要分享名片的 LINE 好友或群組…';
          const res = await liff.shareTargetPicker([CARD_FLEX_MESSAGE]);
          if (res) {
            statusEl.textContent = '✓ 已成功分享 3 頁電子名片！';
            if (liff.isInClient()) {
              setTimeout(function () { liff.closeWindow(); }, 1100);
            }
          } else {
            statusEl.textContent = '已取消分享，您可隨時點下方按鈕重新選擇好友。';
          }
        } catch (err) {
          console.error('shareTargetPicker 失敗:', err);
          statusEl.textContent = '分享啟動失敗：請確認 LINE Developers 後台已切換為 Published 並開啟 Share Target Picker。';
        }
      }

      shareBtn.addEventListener('click', function () {
        if (typeof liff === 'undefined' || !liff.isInClient()) {
          if (LIFF_ID) {
            window.location.href = SHARE_URL;
          } else {
            showWebViewer();
          }
          return;
        }
        invokePicker();
      });

      document.querySelectorAll('[data-share-trigger]').forEach(function (el) {
        el.addEventListener('click', function (e) {
          if (typeof liff !== 'undefined' && liff.isInClient() && LIFF_ID) {
            e.preventDefault();
            sharePanel.classList.remove('is-hidden');
            webViewer.classList.remove('is-open');
            invokePicker();
          }
        });
      });

      async function boot() {
        const isLineUA = /Line\\//i.test(navigator.userAgent);
        if (!LIFF_ID || (!isLineUA && !window.location.search.includes('liff'))) {
          showWebViewer();
          return;
        }
        if (typeof liff === 'undefined') {
          showWebViewer();
          return;
        }
        try {
          await liff.init({ liffId: LIFF_ID });
          if (liff.isInClient()) {
            await invokePicker();
          } else {
            showWebViewer();
          }
        } catch (err) {
          console.error('LIFF init 失敗:', err);
          statusEl.textContent = 'LIFF 初始化失敗，請確認 LIFF ID 與 Endpoint URL 設定是否正確。';
        }
      }

      boot();
    })();
  </script>
</body>
</html>
`;
  }

  // --- Canva 816 x 1296 PNG Guide Generator ---
  function downloadCanvaGuidePng(pageNum) {
    const W = 816;
    const H = 1296;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Warm base canvas
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(0, 0, W, H);

    // Subtle safe-area frame
    ctx.strokeStyle = '#D7C8AE';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.setLineDash([]);

    // Top Header Guide
    ctx.fillStyle = '#861418';
    ctx.font = 'bold 34px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`第 ${pageNum} 頁 Canva 對齊導引底圖（816 × 1296 px）`, W / 2, 92);

    ctx.fillStyle = '#6A5D4D';
    ctx.font = '24px "Noto Sans TC", sans-serif';
    ctx.fillText('請將此圖墊在最底層對齊按鈕位置，排版完成後「刪除」此圖再匯出 JPG', W / 2, 134);

    // Content guide zone
    ctx.fillStyle = 'rgba(176, 138, 71, 0.08)';
    ctx.fillRect(42, 168, W - 84, H * 0.84 - 185);
    ctx.strokeStyle = '#C8B48F';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 168, W - 84, H * 0.84 - 185);

    ctx.fillStyle = '#8C7A60';
    ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
    if (pageNum === 1) {
      ctx.fillText('左半側建議放去背人物照', W * 0.27, H * 0.56);
      ctx.fillText('右半側放姓名、職稱與核心亮點', W * 0.72, H * 0.56);
    } else if (pageNum === 2) {
      ctx.fillText('主視覺區：列出 3～5 項核心服務與專長', W / 2, H * 0.48);
      ctx.font = '24px "Noto Sans TC", sans-serif';
      ctx.fillText('（字體建議加大、留白充足，手機上更好閱讀）', W / 2, H * 0.53);
    } else {
      ctx.fillText('主視覺區：經歷、客戶見證、認證或合作品牌', W / 2, H * 0.46);
      ctx.font = '24px "Noto Sans TC", sans-serif';
      ctx.fillText('（底部紅帶上方可放你的個人社群品牌名稱）', W / 2, H * 0.52);
    }

    // Bottom footer band guide
    const footerTop = Math.round(H * 0.84);
    ctx.fillStyle = 'rgba(134, 20, 24, 0.14)';
    ctx.fillRect(0, footerTop, W, H - footerTop);
    ctx.strokeStyle = '#861418';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, footerTop);
    ctx.lineTo(W, footerTop);
    ctx.stroke();

    // Draw exact default hotspot zones from default state
    const defaults = getDefaultState().pages[pageNum];
    defaults.forEach((spot) => {
      const x = (spot.left / 100) * W;
      const y = (spot.top / 100) * H;
      const w = (spot.width / 100) * W;
      const h = (spot.height / 100) * H;
      const isShare = spot.kind === 'share';

      ctx.fillStyle = isShare ? 'rgba(6, 199, 85, 0.24)' : 'rgba(176, 31, 36, 0.22)';
      ctx.strokeStyle = isShare ? '#059B42' : '#B01F24';
      ctx.lineWidth = 5;

      // Rounded rect pill
      const r = h / 2;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h);
      ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isShare ? '#0A5E2C' : '#7D1216';
      ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(spot.label + '（按鈕畫在這裡）', x + w / 2, y + h / 2 + 10);
    });

    const link = document.createElement('a');
    link.download = `canva-guide-page-${pageNum}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // --- UI: Hero Demo Interactions ---
  function initHeroDemo() {
    const toggleBtn = document.getElementById('hero-hotspot-toggle');
    const carousel = document.getElementById('hero-carousel');
    const toast = document.getElementById('hero-demo-toast');

    if (toggleBtn && carousel) {
      toggleBtn.addEventListener('click', () => {
        const isOn = carousel.classList.toggle('show-hotspots');
        toggleBtn.classList.toggle('is-on', isOn);
        toggleBtn.setAttribute('aria-pressed', String(isOn));
        toggleBtn.textContent = isOn ? '隱藏按鈕熱區' : '顯示透明按鈕熱區';
        if (toast) {
          toast.textContent = isOn
            ? '紅框與綠框就是藏在海報上的「透明按鈕熱區」——點一下任何一格看看作用！'
            : '已恢復一般實機畫面。你也可以直接點擊圖片上的按鈕體驗效果！';
        }
      });
    }

    document.querySelectorAll('#hero-carousel .demo-hotspot').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (toast) {
          toast.textContent = btn.getAttribute('data-demo-msg') || '';
        }
      });
    });
  }

  // --- UI: Step Progress & Readiness Checklist ---
  function initProgressTracking() {
    let progress = { steps: {}, prep: {} };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PROGRESS) || 'null');
      if (saved && saved.steps) progress = saved;
    } catch (_) {}

    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(progress));
      } catch (_) {}
    }

    function renderProgress() {
      let doneCount = 0;
      for (let i = 1; i <= 5; i++) {
        const isDone = Boolean(progress.steps[i]);
        if (isDone) doneCount++;
        const card = document.querySelector(`.step-card[data-step="${i}"]`);
        const btn = document.querySelector(`[data-toggle-step="${i}"]`);
        if (card) card.classList.toggle('is-done', isDone);
        if (btn) btn.textContent = isDone ? '✓ 已完成' : '○ 標記完成';
      }

      const textEl = document.getElementById('nav-progress-text');
      const fillEl = document.getElementById('nav-progress-fill');
      if (textEl) textEl.textContent = `進度 ${doneCount} / 5`;
      if (fillEl) fillEl.style.width = `${(doneCount / 5) * 100}%`;

      document.querySelectorAll('.prep-check').forEach((chk) => {
        const key = chk.getAttribute('data-prep');
        const checked = Boolean(progress.prep[key]);
        chk.checked = checked;
        if (chk.closest('.prep-item')) {
          chk.closest('.prep-item').classList.toggle('is-checked', checked);
        }
      });
    }

    document.querySelectorAll('[data-toggle-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = btn.getAttribute('data-toggle-step');
        progress.steps[step] = !progress.steps[step];
        persist();
        renderProgress();
      });
    });

    document.querySelectorAll('.prep-check').forEach((chk) => {
      chk.addEventListener('change', () => {
        const key = chk.getAttribute('data-prep');
        progress.prep[key] = chk.checked;
        persist();
        renderProgress();
      });
    });

    renderProgress();
  }

  // --- UI: Studio Renderers ---
  function renderHotspotsForm() {
    const mount = document.getElementById('hotspots-editor-mount');
    if (!mount) return;
    const spots = state.pages[activeEditPage] || [];

    mount.innerHTML = spots.map((spot, idx) => {
      const isShare = spot.kind === 'share';
      const isTel = spot.kind === 'tel';
      const valPlaceholder = isTel
        ? '例如：0912-345-678'
        : '例如：https://...';

      return `
        <div class="hotspot-row ${spot.enabled ? '' : 'is-disabled'}" data-spot-idx="${idx}">
          <div class="hotspot-row-head">
            <label class="hotspot-toggle-label">
              <input type="checkbox" data-spot-field="enabled" ${spot.enabled ? 'checked' : ''} />
              <span>${escapeHtml(spot.title)}</span>
            </label>
            <span class="hotspot-badge ${isShare ? 'is-auto' : ''}">
              ${isShare ? '自動套用 LIFF 分享連結' : (isTel ? '手機一鍵撥號' : '外部網址')}
            </span>
          </div>

          <div class="field-grid">
            <div class="field">
              <label>按鈕名稱（無障礙提示文字）</label>
              <input type="text" data-spot-field="label" value="${escapeHtml(spot.label)}" maxlength="20" />
            </div>
            <div class="field">
              <label>${isShare ? '觸發動作' : (isTel ? '電話號碼' : '目標網址')}</label>
              ${
                isShare
                  ? `<input type="text" value="自動開啟 LINE 好友分享視窗" disabled style="background:#f3f5f7;color:#505862;" />`
                  : `<input type="${isTel ? 'tel' : 'url'}" data-spot-field="value" value="${escapeHtml(spot.value)}" placeholder="${valPlaceholder}" />`
              }
            </div>
          </div>

          <details class="coord-details">
            <summary>進階：微調按鈕熱區位置（使用 Canva 導引底圖則無須修改）</summary>
            <div class="coord-sliders">
              <label class="slider-item">
                <span>距離頂端：<strong data-val="top">${Number(spot.top).toFixed(1)}%</strong></span>
                <input type="range" min="0" max="95" step="0.2" value="${spot.top}" data-spot-field="top" />
              </label>
              <label class="slider-item">
                <span>距離左側：<strong data-val="left">${Number(spot.left).toFixed(1)}%</strong></span>
                <input type="range" min="0" max="90" step="0.2" value="${spot.left}" data-spot-field="left" />
              </label>
              <label class="slider-item">
                <span>按鈕寬度：<strong data-val="width">${Number(spot.width).toFixed(1)}%</strong></span>
                <input type="range" min="10" max="96" step="0.2" value="${spot.width}" data-spot-field="width" />
              </label>
              <label class="slider-item">
                <span>按鈕高度：<strong data-val="height">${Number(spot.height).toFixed(1)}%</strong></span>
                <input type="range" min="4" max="30" step="0.2" value="${spot.height}" data-spot-field="height" />
              </label>
            </div>
          </details>
        </div>
      `;
    }).join('');

    // Wire up listeners
    mount.querySelectorAll('.hotspot-row').forEach((row) => {
      const idx = Number(row.getAttribute('data-spot-idx'));
      const spot = state.pages[activeEditPage][idx];

      row.querySelectorAll('[data-spot-field]').forEach((input) => {
        const field = input.getAttribute('data-spot-field');
        const evt = input.type === 'checkbox' ? 'change' : 'input';
        input.addEventListener(evt, () => {
          if (field === 'enabled') {
            spot.enabled = input.checked;
            row.classList.toggle('is-disabled', !spot.enabled);
          } else if (['top', 'left', 'width', 'height'].includes(field)) {
            spot[field] = parseFloat(input.value);
            const labelEl = row.querySelector(`[data-val="${field}"]`);
            if (labelEl) labelEl.textContent = `${spot[field].toFixed(1)}%`;
          } else {
            spot[field] = input.value;
          }
          saveState();
          renderStudioOutputs();
        });
      });
    });
  }

  function renderStudioPreviewCard() {
    const titleEl = document.getElementById('preview-page-title');
    const imgEl = document.getElementById('studio-card-img');
    const layerEl = document.getElementById('studio-hotspots-layer');
    const uploadNumEl = document.getElementById('upload-page-num');
    const clearBtn = document.getElementById('btn-clear-custom-img');

    if (titleEl) titleEl.textContent = `正在預覽：第 ${activeEditPage} 頁（含按鈕熱區）`;
    if (uploadNumEl) uploadNumEl.textContent = String(activeEditPage);

    const hasCustom = Boolean(customPreviewUrls[activeEditPage]);
    if (imgEl) {
      imgEl.src = hasCustom
        ? customPreviewUrls[activeEditPage]
        : `../cards/card-${activeEditPage}.jpg`;
    }
    if (clearBtn) {
      clearBtn.style.display = hasCustom ? 'inline-flex' : 'none';
    }

    if (layerEl) {
      const spots = (state.pages[activeEditPage] || []).filter((h) => h.enabled);
      layerEl.innerHTML = spots.map((h) => {
        const isShare = h.kind === 'share';
        return `<div class="demo-hotspot ${isShare ? 'is-share' : ''}" style="top:${Number(h.top).toFixed(1)}%;left:${Number(h.left).toFixed(1)}%;width:${Number(h.width).toFixed(1)}%;height:${Number(h.height).toFixed(1)}%;pointer-events:none;">${escapeHtml(clampLabel(h.label, '按鈕'))}</div>`;
      }).join('');
    }
  }

  function renderStudioOutputs() {
    const endpoint = getEndpointUrl();
    const liffId = sanitizeLiffId(state.liffId);
    const liffUrl = liffId ? `https://liff.line.me/${liffId}` : '（請先填入步驟 3 取得的 LINE LIFF ID）';

    const outEndpoint = document.getElementById('out-endpoint-url');
    const step3Endpoint = document.getElementById('step3-endpoint-preview');
    const outLiff = document.getElementById('out-liff-url');
    const jsonPreview = document.getElementById('flex-json-preview');
    const liffHint = document.getElementById('hint-liff-id');

    if (outEndpoint) outEndpoint.textContent = endpoint;
    if (step3Endpoint) step3Endpoint.textContent = endpoint;
    if (outLiff) outLiff.textContent = liffUrl;

    if (liffHint) {
      if (!liffId) {
        liffHint.textContent = '格式通常是「10 位數字 - 8 位英數」。還沒申請可以先留空，申請好再貼上重新下載一次即可！';
        liffHint.classList.remove('field-warning');
      } else if (!/^\d{8,12}-[a-zA-Z0-9_-]{6,16}$/.test(liffId)) {
        liffHint.textContent = '提醒：這個 LIFF ID 格式看起來不太像標準的「數字-英數」，建議回 LINE Developers 再確認有沒有多複製到空白或文字。';
        liffHint.classList.add('field-warning');
      } else {
        liffHint.textContent = '✓ LIFF ID 格式正確！下載後的 index.html 已自動綁定這組分享鑰匙。';
        liffHint.classList.remove('field-warning');
      }
    }

    if (jsonPreview) {
      jsonPreview.textContent = JSON.stringify(buildFlexMessage(), null, 2);
    }

    renderStudioPreviewCard();
  }

  function showExportStatus(msg, isWarn) {
    const el = document.getElementById('export-status');
    if (!el) return;
    el.textContent = msg;
    el.style.color = isWarn ? '#8a5a00' : '#116b34';
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showExportStatus(okMsg, false),
        () => fallbackCopy(text, okMsg)
      );
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showExportStatus(okMsg, false);
    } catch (_) {
      showExportStatus('複製失敗，請手動反白複製。', true);
    }
    ta.remove();
  }

  function initStudio() {
    const fName = document.getElementById('f-name');
    const fCompany = document.getElementById('f-company');
    const fGhUser = document.getElementById('f-gh-user');
    const fGhRepo = document.getElementById('f-gh-repo');
    const fLiffId = document.getElementById('f-liff-id');
    const fVersion = document.getElementById('f-version');

    function syncInputsFromState() {
      if (fName) fName.value = state.name;
      if (fCompany) fCompany.value = state.company;
      if (fGhUser) fGhUser.value = state.ghUser;
      if (fGhRepo) fGhRepo.value = state.ghRepo;
      if (fLiffId) fLiffId.value = state.liffId;
      if (fVersion) fVersion.value = state.version;
      document.querySelectorAll('#theme-swatches .swatch-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-theme') === state.theme);
      });
    }

    syncInputsFromState();

    const bindInput = (el, key) => {
      if (!el) return;
      el.addEventListener('input', () => {
        state[key] = el.value;
        saveState();
        renderStudioOutputs();
      });
    };

    bindInput(fName, 'name');
    bindInput(fCompany, 'company');
    bindInput(fGhUser, 'ghUser');
    bindInput(fGhRepo, 'ghRepo');
    bindInput(fLiffId, 'liffId');
    bindInput(fVersion, 'version');

    // Theme swatches
    document.querySelectorAll('#theme-swatches .swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.theme = btn.getAttribute('data-theme') || 'crimson';
        document.querySelectorAll('#theme-swatches .swatch-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        saveState();
        renderStudioOutputs();
      });
    });

    // Version bump button
    const bumpBtn = document.getElementById('btn-bump-version');
    if (bumpBtn) {
      bumpBtn.addEventListener('click', () => {
        const now = new Date();
        const stamp = [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, '0'),
          String(now.getDate()).padStart(2, '0'),
          String(now.getHours()).padStart(2, '0'),
          String(now.getMinutes()).padStart(2, '0')
        ].join('');
        state.version = `v${stamp}`;
        if (fVersion) fVersion.value = state.version;
        saveState();
        renderStudioOutputs();
        showExportStatus(`✓ 已更新快取版本號為 ${state.version}，重新下載上傳即可強制 LINE 抓新圖！`, false);
      });
    }

    // Page tabs
    document.querySelectorAll('[data-edit-page]').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeEditPage = Number(tab.getAttribute('data-edit-page'));
        document.querySelectorAll('[data-edit-page]').forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', String(isActive));
        });
        renderHotspotsForm();
        renderStudioPreviewCard();
      });
    });

    // Studio hotspot visibility toggle
    const studioToggle = document.getElementById('studio-hotspot-toggle');
    const studioStage = document.getElementById('studio-card-stage');
    if (studioToggle && studioStage) {
      studioToggle.addEventListener('click', () => {
        const isOn = studioStage.classList.toggle('show-hotspots');
        studioToggle.classList.toggle('is-on', isOn);
        studioToggle.setAttribute('aria-pressed', String(isOn));
        studioToggle.textContent = isOn ? '隱藏熱區' : '顯示熱區';
      });
    }

    // Custom local image preview loader
    const fileInput = document.getElementById('studio-file-input');
    const clearImgBtn = document.getElementById('btn-clear-custom-img');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          customPreviewUrls[activeEditPage] = ev.target.result;
          renderStudioPreviewCard();
          showExportStatus(`✓ 已載入你的第 ${activeEditPage} 頁圖片！請核對紅綠框是否剛好對齊按鈕。`, false);
        };
        reader.readAsDataURL(file);
        fileInput.value = '';
      });
    }
    if (clearImgBtn) {
      clearImgBtn.addEventListener('click', () => {
        customPreviewUrls[activeEditPage] = null;
        renderStudioPreviewCard();
      });
    }

    // Copy buttons for URLs
    document.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-copy-target');
        const el = document.getElementById(targetId);
        if (!el) return;
        const txt = el.textContent.trim();
        if (txt.includes('請先填入')) {
          showExportStatus('請先在左側填寫你的 LINE LIFF ID 再複製喔！', true);
          return;
        }
        copyText(txt, `✓ 已複製：${txt}`);
      });
    });

    // Primary Download index.html
    const downloadBtn = document.getElementById('btn-download-html');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const html = generateStandaloneHtml();
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'index.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);

        const missingLiff = !sanitizeLiffId(state.liffId);
        const defaultUser = sanitizeGhUser(state.ghUser) === 'yourname';
        if (missingLiff || defaultUser) {
          showExportStatus('✓ 已下載 index.html！（溫馨提醒：正式上傳前請記得補上你的 GitHub 帳號與 LINE LIFF ID）', true);
        } else {
          showExportStatus('✓ 已下載 index.html！請回到 GitHub 專案拖拉上傳此檔案並按 Commit changes。', false);
        }
      });
    }

    // Copy Flex JSON
    const copyJsonBtn = document.getElementById('btn-copy-flex-json');
    if (copyJsonBtn) {
      copyJsonBtn.addEventListener('click', () => {
        const jsonStr = JSON.stringify(buildFlexMessage(), null, 2);
        copyText(jsonStr, '✓ 已複製完整 LINE Flex JSON（可貼至 LINE Flex Message Simulator 測試）！');
      });
    }

    // Open Live Web Preview in New Tab
    const testPreviewBtn = document.getElementById('btn-test-preview');
    if (testPreviewBtn) {
      testPreviewBtn.addEventListener('click', () => {
        const previewImages = {};
        [1, 2, 3].forEach((n) => {
          previewImages[n] = customPreviewUrls[n]
            || new URL(`../cards/card-${n}.jpg`, window.location.href).href;
        });
        const html = generateStandaloneHtml({ previewImages });
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 15000);
        showExportStatus('✓ 已在新分頁開啟你產出的網頁版名片試看！', false);
      });
    }

    // Reset Demo Data
    const resetBtn = document.getElementById('btn-reset-demo');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state = getDefaultState();
        customPreviewUrls = { 1: null, 2: null, 3: null };
        saveState();
        syncInputsFromState();
        renderHotspotsForm();
        renderStudioOutputs();
        showExportStatus('已還原為預設範例資料。', false);
      });
    }

    // Canva Guide PNG Downloads
    document.querySelectorAll('[data-download-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = Number(btn.getAttribute('data-download-guide'));
        downloadCanvaGuidePng(p);
      });
    });

    renderHotspotsForm();
    renderStudioOutputs();
  }

  // Boot
  document.addEventListener('DOMContentLoaded', () => {
    initHeroDemo();
    initProgressTracking();
    initStudio();
  });
})();
