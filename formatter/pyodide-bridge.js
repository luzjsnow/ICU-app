/**
 * Manuscript Formatter · GitHub Pages 纯静态浏览器端适配层（Pyodide WASM 透明桥接）
 *
 * 特性：
 * 1. 0.2 秒极速首屏：直接读取同源 ./bootstrap-data.json 与 ./invite-slots.json，秒出 250 本期刊库与邀请码认证；
 * 2. 零密钥泄露定时邀请码：采用构建期预编译的未来 180 期不可逆 SHA-256 哈希表 + Web Crypto API 核验，
 *    支持跨周期宽限期与到期自动重验（与本地 tools/invite_code_cli.py 算出的定时口令逐字符一致）；
 * 3. 后台无感预热 Pyodide WASM Web Worker：真实运行完整 Python 排版引擎，论文 100% 不离开用户浏览器内存；
 * 4. 预留云端后端切换开关：若设置 window.__MF_CLOUD_API_BASE__（或 localStorage.mf_cloud_api_base），
 *    自动透明转发至您部署的 Docker 云后端。
 */
(function () {
  if (!window.__MF_STATIC_WASM_MODE__) return;

  const BUILD_VER = String(window.__MF_WEB_BUILD_VER__ || '1.0.0');
  const SESSION_KEY = 'mf_static_invite_session_v1';
  const CLOUD_BASE = String(
    window.__MF_CLOUD_API_BASE__ || localStorage.getItem('mf_cloud_api_base') || ''
  ).replace(/\/+$/, '');

  const nativeFetch = window.fetch.bind(window);
  let bootstrapDataPromise = null;
  let inviteSlotsPromise = null;
  let worker = null;
  let workerReady = false;
  let workerInitError = '';
  let rpcSeq = 0;
  const pendingRpcs = new Map();

  // ---- 1. 引擎加载状态浮条（置顶右上角，绝不遮挡右下角主操作栏及邀请码弹窗，就绪后自动轻收起） ----
  let engineBarEl = null;
  let engineHideTimer = null;
  function ensureEngineBar() {
    if (engineBarEl || !document.body) return engineBarEl;
    const bar = document.createElement('div');
    bar.id = 'mfWasmEngineBar';
    bar.style.cssText =
      'position:fixed;right:16px;top:14px;z-index:880;max-width:348px;' +
      'background:rgba(11,20,32,0.93);color:#f1f5f9;border:1px solid rgba(148,163,184,0.24);' +
      'border-radius:11px;padding:8px 12px;font-size:11.5px;line-height:1.45;' +
      'box-shadow:0 12px 28px rgba(7,14,24,0.28);backdrop-filter:blur(8px);transition:opacity 0.25s;';
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;">' +
        '<span id="mfWasmDot" style="width:7.5px;height:7.5px;border-radius:50%;background:#38bdf8;flex-shrink:0;"></span>' +
        '<span id="mfWasmText" style="flex:1;">正在后台准备浏览器端 Python 排版引擎...</span>' +
        '<button type="button" id="mfWasmRetryBtn" style="display:none;background:#1e4fd6;color:#fff;border:none;border-radius:6px;padding:2.5px 8px;font-size:11px;cursor:pointer;">重试</button>' +
        '<button type="button" id="mfWasmHideBtn" title="收起提示" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:0 2px;">×</button>' +
      '</div>' +
      '<div id="mfWasmProgWrap" style="margin-top:6px;height:3.5px;background:rgba(148,163,184,0.2);border-radius:999px;overflow:hidden;">' +
        '<div id="mfWasmProgFill" style="height:100%;width:8%;background:linear-gradient(90deg,#0f766e,#2563eb);transition:width 0.3s;"></div>' +
      '</div>';
    document.body.appendChild(bar);
    const hideBtn = document.getElementById('mfWasmHideBtn');
    if (hideBtn) hideBtn.addEventListener('click', () => { bar.style.display = 'none'; });
    const retryBtn = document.getElementById('mfWasmRetryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        if (worker) {
          try { worker.terminate(); } catch (_) {}
          worker = null;
        }
        workerReady = false;
        workerInitError = '';
        retryBtn.style.display = 'none';
        const wrap = document.getElementById('mfWasmProgWrap');
        if (wrap) wrap.style.display = 'block';
        startPyodideWorker();
      });
    }
    engineBarEl = bar;
    return bar;
  }

  function updateEngineBar(percent, text, isError = false, isReady = false) {
    const bar = ensureEngineBar();
    if (!bar) return;
    if (engineHideTimer) { clearTimeout(engineHideTimer); engineHideTimer = null; }
    bar.style.display = 'block';
    bar.style.opacity = '1';
    const dot = document.getElementById('mfWasmDot');
    const txt = document.getElementById('mfWasmText');
    const fill = document.getElementById('mfWasmProgFill');
    const wrap = document.getElementById('mfWasmProgWrap');
    const retryBtn = document.getElementById('mfWasmRetryBtn');
    if (txt) txt.textContent = text;
    if (fill) fill.style.width = `${Math.max(5, Math.min(100, percent))}%`;
    if (dot) {
      dot.style.background = isError ? '#f87171' : (isReady ? '#4ade80' : '#38bdf8');
    }
    if (retryBtn) retryBtn.style.display = isError ? 'inline-block' : 'none';
    if (wrap) wrap.style.display = (isReady || isError) ? 'none' : 'block';
    if (isReady) {
      engineHideTimer = setTimeout(() => {
        if (engineBarEl && workerReady) {
          engineBarEl.style.opacity = '0';
          setTimeout(() => {
            if (engineBarEl && workerReady) engineBarEl.style.display = 'none';
          }, 260);
        }
      }, 3200);
    }
  }

  // ---- 2. 同源静态 JSON 数据加载（0.2 秒秒开首屏） ----
  function getBootstrapData() {
    if (!bootstrapDataPromise) {
      bootstrapDataPromise = nativeFetch(`./bootstrap-data.json?v=${encodeURIComponent(BUILD_VER)}`)
        .then(r => {
          if (!r.ok) throw new Error('bootstrap-data.json 加载失败');
          return r.json();
        });
    }
    return bootstrapDataPromise;
  }

  function getInviteSlots(forceFresh = false) {
    const defaultInviteReq = typeof window.__MF_INVITE_REQUIRED__ === 'boolean'
      ? window.__MF_INVITE_REQUIRED__
      : true;
    if (!inviteSlotsPromise || forceFresh) {
      const ts = Date.now();
      inviteSlotsPromise = nativeFetch(
        `./invite-slots.json?v=${encodeURIComponent(BUILD_VER)}&_t=${ts}`,
        { cache: 'no-store' }
      )
        .then(r => {
          if (!r.ok) return { invite_required: defaultInviteReq, load_error: true, slots: [] };
          return r.json();
        })
        .catch(() => ({ invite_required: defaultInviteReq, load_error: true, slots: [] }));
    }
    return inviteSlotsPromise;
  }

  // ---- 3. 定时轮换邀请码：180 期不可逆 SHA-256 哈希核验 ----
  function normalizeInviteCode(raw) {
    return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '');
  }

  async function sha256Hex(str) {
    const data = new TextEncoder().encode(str);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function readSavedSession(cfg) {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sess = JSON.parse(raw);
      if (!sess || !sess.exp || !sess.hash) return null;
      const nowSec = Date.now() / 1000;
      const graceSec = Number(cfg.grace_minutes || 15) * 60;
      if (nowSec > Number(sess.exp) + graceSec) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      // 核验保存的哈希仍存在于当前构建的槽位表中
      const match = (cfg.slots || []).find(s => s.slot_index === sess.slot_index && s.hash === sess.hash);
      if (!match) return null;
      return sess;
    } catch (_) {
      return null;
    }
  }

  function findActiveSlots(cfg, nowSec) {
    const slots = cfg.slots || [];
    const graceSec = Number(cfg.grace_minutes || 15) * 60;
    const valid = [];
    for (const s of slots) {
      if (nowSec >= s.starts_at_ts && nowSec < s.expires_at_ts) {
        valid.push({ slot: s, inGrace: false });
      } else if (nowSec >= s.expires_at_ts && nowSec < s.expires_at_ts + graceSec) {
        valid.push({ slot: s, inGrace: true });
      }
    }
    return valid;
  }

  async function handleAuthStatus() {
    const cfg = await getInviteSlots();
    const req = Boolean(cfg.invite_required);
    const sess = req ? readSavedSession(cfg) : null;
    const nowSec = Date.now() / 1000;
    const authenticated = !req || Boolean(sess);
    if (authenticated && !CLOUD_BASE) {
      startPyodideWorker();
    }
    return jsonResponse(200, {
      public_web_mode: true,
      wasm_static_mode: true,
      desktop_mode: false,
      invite_required: req,
      authenticated,
      expires_at_ts: sess ? sess.exp : null,
      expires_at_local: sess ? sess.exp_local : null,
      remaining_seconds: sess ? Math.max(0, Math.floor(sess.exp - nowSec)) : null,
      ui: cfg.ui || {
        period_label_zh: cfg.period_label_zh || '每 7 天（每周一 00:00 自动刷新）',
        retention_minutes: 0,
        privacy_label_zh: '纯浏览器本地内存运行，文稿与图片 100% 不上传服务器',
        notice: cfg.load_error
          ? '口令配置加载受阻，请检查网络连接或关闭广告拦截插件后刷新重试。'
          : '网页端基于浏览器本地 WASM 引擎运行，您的文稿与图片 100% 在本机内存处理、绝不上传至任何服务器。',
        owner_signature: '陆博士AI+应用团队 · 联系邮箱 1587664372@qq.com',
        show_qr: true,
        qr_url: './assets/official-wechat-qr.jpg',
        contact_title: '扫码免费领取当期定时邀请码',
        contact_desc: '添加官方微信小助手「Dr.Lu Ai+应用」（备注“投稿排版”），获取当期邀请码、最新 Windows 桌面 .exe 离线版及内测交流群。',
      },
    });
  }

  async function _verifyCodeAgainstConfig(cfg, norm) {
    if (!cfg.invite_required) {
      return jsonResponse(200, { ok: true, invite_required: false, message: '当前版本免邀请码直用。' });
    }
    const nowSec = Date.now() / 1000;
    const active = findActiveSlots(cfg, nowSec);
    if (!active.length) {
      return null;
    }
    const salt = String(cfg.salt || 'mf-static-v1');
    for (const item of active) {
      const s = item.slot;
      const digest = await sha256Hex(`${salt}:${s.slot_index}:${norm}`);
      if (digest === s.hash) {
        const sess = {
          slot_index: s.slot_index,
          hash: s.hash,
          exp: s.expires_at_ts,
          exp_local: s.expires_at_local,
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
        // 验证通过后立刻确保后台 Worker 启动预热
        startPyodideWorker();
        return jsonResponse(200, {
          ok: true,
          message: `验证通过！本期口令有效至 ${s.expires_at_local}。`,
          expires_at_ts: s.expires_at_ts,
          expires_at_local: s.expires_at_local,
          remaining_seconds: Math.max(0, Math.floor(s.expires_at_ts - nowSec)),
        });
      }
    }
    return null;
  }

  async function handleAuthVerify(bodyText) {
    let payload = {};
    try { payload = JSON.parse(bodyText || '{}'); } catch (_) {}
    const norm = normalizeInviteCode(payload.code);
    if (!norm || norm.length < 6) {
      return jsonResponse(401, { detail: '邀请码格式不正确，请输入完整口令（如 MF-XXXX-XXXX）。' });
    }
    let cfg = await getInviteSlots(false);
    let okResp = await _verifyCodeAgainstConfig(cfg, norm);
    if (okResp) return okResp;

    // 兜底防缓存：未命中时强制跳过浏览器缓存重拉最新 invite-slots.json 再复验一次（管理员刚换周期或重置口令后用户无需清缓存）
    cfg = await getInviteSlots(true);
    okResp = await _verifyCodeAgainstConfig(cfg, norm);
    if (okResp) return okResp;

    const nowSec = Date.now() / 1000;
    if (cfg.load_error) {
      return jsonResponse(503, { detail: '口令配置加载失败，请检查网络或关闭拦截插件后刷新重试。' });
    }
    if (!findActiveSlots(cfg, nowSec).length) {
      return jsonResponse(401, { detail: '当前网页邀请码排期已超期，请联系官方微信小助手获取最新版网页地址。' });
    }
    return jsonResponse(401, { detail: '邀请码无效或已过期，请核对当期口令或扫码获取最新一期邀请码。' });
  }

  async function ensureAuthorizedForApi(apiPath) {
    if (
      apiPath === '/api/health' ||
      apiPath === '/api/runtime-info' ||
      apiPath.startsWith('/api/auth/')
    ) {
      return null;
    }
    const cfg = await getInviteSlots();
    if (!cfg.invite_required) return null;
    const sess = readSavedSession(cfg);
    if (sess) return null;
    return jsonResponse(401, {
      code: 'INVITE_REQUIRED',
      detail: '本期定时邀请码已过期或尚未验证，请输入最新一期口令继续使用。',
    });
  }

  // ---- 4. Pyodide Web Worker 管理与 RPC ----
  function startPyodideWorker() {
    if (CLOUD_BASE) return null;
    if (worker) return worker;
    worker = new Worker(`./pyodide-worker.js?v=${encodeURIComponent(BUILD_VER)}`);
    worker.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'progress') {
        updateEngineBar(msg.percent, msg.detail, false, msg.stage === 'ready');
      } else if (msg.type === 'ready') {
        workerReady = true;
        workerInitError = '';
        updateEngineBar(100, '浏览器端 Python 引擎就绪（250 刊 · 论文 100% 本地内存处理）', false, true);
      } else if (msg.type === 'init_error') {
        workerInitError = msg.error || '引擎初始化失败';
        updateEngineBar(100, '引擎加载受阻：' + workerInitError, true, false);
      } else if (msg.type === 'rpc_result') {
        const entry = pendingRpcs.get(msg.id);
        if (entry) {
          pendingRpcs.delete(msg.id);
          entry.resolve(msg.result);
        }
      }
    };
    worker.onerror = (err) => {
      workerInitError = err?.message || 'Web Worker 运行异常';
      workerReady = false;
      try { worker?.terminate(); } catch (_) {}
      worker = null;
      updateEngineBar(100, '引擎异常：' + workerInitError, true, false);
      for (const [id, entry] of pendingRpcs.entries()) {
        pendingRpcs.delete(id);
        entry.reject(new Error(workerInitError));
      }
    };
    worker.postMessage({ type: 'init', version: BUILD_VER });
    return worker;
  }

  function callWorkerRpc(method, url, bodyText, bodyB64) {
    startPyodideWorker();
    if (!workerReady && !workerInitError) {
      updateEngineBar(35, '首次使用正在加载本地 Python 引擎（约 18MB，就绪后自动继续）...', false, false);
    }
    const id = ++rpcSeq;
    return new Promise((resolve, reject) => {
      pendingRpcs.set(id, { resolve, reject });
      worker.postMessage({
        type: 'rpc',
        id,
        method,
        url,
        bodyText: bodyText || '',
        bodyB64: bodyB64 || '',
        version: BUILD_VER,
      });
    });
  }

  function jsonResponse(status, obj) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function extractApiPath(input) {
    const raw = typeof input === 'string' ? input : (input?.url || '');
    if (!raw) return null;
    if (raw.startsWith('/api/')) return raw;
    try {
      const u = new URL(raw, window.location.href);
      if (u.origin !== window.location.origin) return null;
      const idx = u.pathname.indexOf('/api/');
      if (idx >= 0) return u.pathname.slice(idx) + u.search;
    } catch (_) {}
    return null;
  }

  // ---- 5. 拦截同源 /api/* Fetch 请求 ----
  window.fetch = async function (input, init) {
    const apiRel = extractApiPath(input);
    if (!apiRel) {
      return nativeFetch(input, init);
    }

    // 预留云端后端模式：如配置了云端地址则直接走云后端
    if (CLOUD_BASE) {
      const targetUrl = CLOUD_BASE + apiRel;
      const nextInit = { ...(init || {}), credentials: 'include' };
      return nativeFetch(targetUrl, nextInit);
    }

    const method = (init?.method || (typeof input !== 'string' ? input?.method : '') || 'GET').toUpperCase();
    const apiPath = apiRel.split('?')[0];

    // 鉴权路由直接由主线程 0.1s 响应
    if (method === 'GET' && apiPath === '/api/auth/status') {
      return handleAuthStatus();
    }
    if (method === 'POST' && apiPath === '/api/auth/verify') {
      const bt = typeof init?.body === 'string' ? init.body : '';
      return handleAuthVerify(bt);
    }
    if (method === 'POST' && apiPath === '/api/auth/logout') {
      localStorage.removeItem(SESSION_KEY);
      return jsonResponse(200, { ok: true });
    }
    if (method === 'GET' && apiPath === '/api/auth/qr') {
      return nativeFetch(`./assets/official-wechat-qr.jpg?v=${encodeURIComponent(BUILD_VER)}`);
    }

    // 检查是否通过定时邀请码认证
    const authErr = await ensureAuthorizedForApi(apiPath);
    if (authErr) return authErr;

    // 静态首屏加速接口（免等 Pyodide 加载即可秒出 250 刊库与筛选栏）
    if (method === 'GET' && apiPath === '/api/runtime-info') {
      const [boot, inv] = await Promise.all([getBootstrapData(), getInviteSlots()]);
      return jsonResponse(200, {
        version: boot.version || '1.0.0',
        frozen: false,
        desktop_mode: false,
        native_window: false,
        public_web_mode: true,
        wasm_static_mode: true,
        invite_required: Boolean(inv.invite_required),
        journal_edit_locked: true,
        retention_minutes: 0,
        max_upload_mb: 80,
        journal_count: (boot.journals || []).length,
      });
    }
    if (method === 'GET' && apiPath === '/api/journals') {
      const boot = await getBootstrapData();
      return jsonResponse(200, { journals: boot.journals || [] });
    }
    if (method === 'GET' && apiPath === '/api/ai/providers') {
      const boot = await getBootstrapData();
      return jsonResponse(200, { providers: boot.providers || [] });
    }
    if (method === 'GET' && apiPath === '/api/credit-roles') {
      const boot = await getBootstrapData();
      return jsonResponse(200, { roles: boot.credit_roles || [] });
    }
    const mJdet = apiPath.match(/^\/api\/journals\/([^/]+)$/);
    if (method === 'GET' && mJdet) {
      const boot = await getBootstrapData();
      const jid = decodeURIComponent(mJdet[1]);
      const full = boot.journal_details?.[jid];
      if (full) return jsonResponse(200, full);
    }

    // 其余排版/回写/AI/下载接口全部交给后台 Pyodide Python Worker 执行
    let bodyText = '';
    let bodyB64 = '';
    if (init && init.body !== undefined && init.body !== null) {
      if (typeof init.body === 'string') {
        bodyText = init.body;
      } else if (init.body instanceof ArrayBuffer) {
        bodyB64 = await arrayBufferToBase64(init.body);
      } else if (ArrayBuffer.isView(init.body)) {
        bodyB64 = await arrayBufferToBase64(
          init.body.buffer.slice(init.body.byteOffset, init.body.byteOffset + init.body.byteLength)
        );
      } else if (typeof Blob !== 'undefined' && init.body instanceof Blob) {
        bodyB64 = await arrayBufferToBase64(await init.body.arrayBuffer());
      } else {
        bodyText = String(init.body);
      }
    }

    const res = await callWorkerRpc(method, apiRel, bodyText, bodyB64);
    if (res.is_binary) {
      const bytes = base64ToUint8Array(res.body_b64 || '');
      const headers = new Headers();
      headers.set('Content-Type', res.content_type || 'application/octet-stream');
      if (res.filename) {
        headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(res.filename)}`);
      }
      return new Response(bytes, { status: res.status || 200, headers });
    }
    return new Response(res.body_json || '{}', {
      status: res.status || 200,
      headers: { 'Content-Type': res.content_type || 'application/json; charset=utf-8' },
    });
  };

  // 页面加载完成后：注册独立作用域 Service Worker（Worker 仅在验证通过或免密模式下由 handleAuthStatus/verify 启动，避免未验码即空耗流量与遮挡门禁）
  window.addEventListener('DOMContentLoaded', () => {
    if (!CLOUD_BASE) {
      const privHint = document.getElementById('invitePrivacyHint');
      if (privHint) privHint.textContent = '纯浏览器本地内存排版，文稿绝不上传服务器';
      const privNotice = document.getElementById('webPrivacyNoticeText');
      if (privNotice) privNotice.textContent = '纯浏览器本地内存运行，文稿与图片 100% 不上传服务器';
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
