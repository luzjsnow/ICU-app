/**
 * Manuscript Formatter · Pyodide WASM 后台 Web Worker
 * 在独立线程加载 Python 3.12 + lxml + Pillow + pydantic + 250 刊完整引擎，绝不阻塞主页面 UI。
 */

const PYODIDE_CDNS = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
  'https://fastly.jsdelivr.net/pyodide/v0.27.5/full/',
];

let pyodide = null;
let initPromise = null;
let bundleVersion = 'v1';

function reportProgress(stage, percent, detail) {
  self.postMessage({ type: 'progress', stage, percent, detail });
}

async function loadPyodideFromCdns() {
  let lastErr = null;
  for (let i = 0; i < PYODIDE_CDNS.length; i++) {
    const base = PYODIDE_CDNS[i];
    try {
      reportProgress('runtime', 12 + i * 5, `正在加载浏览器端 Python 运行时（节点 ${i + 1}/${PYODIDE_CDNS.length}）...`);
      importScripts(base + 'pyodide.js');
      const py = await self.loadPyodide({ indexURL: base });
      return py;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error('Pyodide 运行时加载失败，请检查网络连接或刷新重试：' + (lastErr?.message || lastErr));
}

async function ensureReady(ver) {
  if (ver) bundleVersion = ver;
  if (pyodide) return pyodide;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const py = await loadPyodideFromCdns();

    reportProgress('packages', 42, '正在加载文档与图像引擎（lxml / Pillow / pydantic，首次约 18MB，后续本地缓存秒开）...');
    await py.loadPackage(['lxml', 'pillow', 'pydantic']);

    reportProgress('bundle', 78, '正在挂载 250 本精校期刊规则与排版引擎源码...');
    const bundleUrl = new URL('./mf_app_bundle.zip?v=' + encodeURIComponent(bundleVersion), self.location.href).href;
    const resp = await fetch(bundleUrl, { cache: 'default' });
    if (!resp.ok) {
      throw new Error(`引擎核心包拉取失败（HTTP ${resp.status}）`);
    }
    const buf = await resp.arrayBuffer();
    py.unpackArchive(buf, 'zip', { extractDir: '/app' });

    reportProgress('boot', 92, '正在初始化端侧 Python 排版内核...');
    py.runPython(`
import os, sys
if '/app' not in sys.path:
    sys.path.insert(0, '/app')
os.environ['MANUSCRIPT_FORMATTER_ROOT'] = '/app'
os.environ['MANUSCRIPT_FORMATTER_DATA_DIR'] = '/tmp/mf_user_data'
from backend.api.wasm_router import handle_wasm_request, install_wasm_http_bridge
install_wasm_http_bridge()
`);

    pyodide = py;
    reportProgress('ready', 100, '浏览器端 Python 引擎就绪（250 本期刊 · 论文 100% 本地内存处理）');
    return pyodide;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

self.onmessage = async (event) => {
  const msg = event.data || {};
  if (msg.type === 'init') {
    try {
      await ensureReady(msg.version);
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'init_error', error: err?.message || String(err) });
    }
    return;
  }

  if (msg.type === 'rpc') {
    const { id, method, url, bodyText, bodyB64, version } = msg;
    try {
      const py = await ensureReady(version);
      py.globals.set('_req_method', String(method || 'GET'));
      py.globals.set('_req_url', String(url || '/'));
      py.globals.set('_req_body_text', String(bodyText || ''));
      py.globals.set('_req_body_b64', String(bodyB64 || ''));
      const outJson = py.runPython(`
import gc as _gc, json as _json
try:
    _res = handle_wasm_request(_req_method, _req_url, _req_body_text, _req_body_b64)
    _out = _json.dumps(_res, ensure_ascii=False)
finally:
    for _k in ('_req_method', '_req_url', '_req_body_text', '_req_body_b64', '_res'):
        if _k in globals():
            del globals()[_k]
    _gc.collect()
_out
`);
      py.globals.delete('_out');
      self.postMessage({ type: 'rpc_result', id, result: JSON.parse(outJson) });
    } catch (err) {
      self.postMessage({
        type: 'rpc_result',
        id,
        result: {
          status: 500,
          is_binary: false,
          content_type: 'application/json; charset=utf-8',
          body_json: JSON.stringify({ detail: '浏览器端引擎执行失败：' + (err?.message || String(err)) }),
        },
      });
    }
  }
};
