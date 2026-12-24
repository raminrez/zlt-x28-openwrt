#!/usr/bin/env python3
"""Serve the native LuCI DNS Control view with static, read-only sample data.

No backend, UCI access, router connection or network reconfiguration.
Run: python3 tools/dev_dns_control_preview.py [--port 8080]
"""
import argparse
import json
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent.parent
PANEL = ROOT / 'package/x28-dns-control/htdocs/luci-static/resources/view/x28-dns-control/panel-v2.js'
STATE = {
    'production': 1, 'healthy': 1, 'protection': 1, 'enabled': 1, 'dirty': 0,
    'xodnsLatency': 740, 'fallback': 'Healthy', 'ipSync': 'Not verifiable from router',
    'mac': {'visibility': 'Static preview: the router cannot inspect the Mac, Cisco connection or managed scopes.'},
    'listeners': [{'port': 5053, 'healthy': True, 'latency': 740}, {'port': 5054, 'healthy': True, 'latency': 800}],
    'devices': [
        {'id': 'lease-1', 'name': 'Work MacBook', 'ip': '192.168.70.42', 'mac': '02:00:00:00:00:01', 'profile': 'Work', 'reserved': 1, 'network': 'LAN / FYM networks'},
        {'id': 'lease-2', 'name': 'Personal iPhone', 'ip': '192.168.70.57', 'mac': '02:00:00:00:00:02', 'profile': 'Personal', 'reserved': 1, 'network': 'LAN / FYM networks'},
    ],
    'domains': [
        {'name': 'linkedin.com', 'route': 'XODNS', 'scope': 'Personal profile', 'protect': 1},
        {'name': 'www.linkedin.com', 'route': 'XODNS', 'scope': 'Personal profile', 'protect': 1},
        {'name': 'models.dev', 'route': 'XODNS', 'scope': 'Personal profile', 'protect': 0},
        {'name': 'snapp.tech', 'route': 'Direct', 'scope': 'All devices', 'protect': 0},
        {'name': 'digikala.com', 'route': 'Direct', 'scope': 'All devices', 'protect': 0},
    ],
    'geosite': {'enabled': True, 'source': 'lite', 'status': 'ready', 'count': 41108, 'updated_at': 1798000000, 'rollback_available': 1, 'samples': ['digikala.com', 'snapp.ir', 'shaparak.ir']},
}
STUBS = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DNS Control — static LuCI preview</title>
<style>
:root{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#172026;background:#f6f7f9}
body{margin:0}button,input,select{font:inherit}.preview-nav{background:#15252d;color:#fff;padding:18px 24px;display:flex;align-items:center;gap:16px}
.preview-nav strong{font-size:17px}.preview-nav span{color:#a5b6bd;font-size:12px}.preview-wrap{max-width:1320px;margin:auto;padding:26px 22px 60px}
.btn{border:1px solid #d9e0e4;border-radius:5px;background:#fff;padding:6px 10px;cursor:pointer}.cbi-button-save{background:#126e82;color:#fff;border-color:#126e82}.cbi-button-add{background:#126e82;color:#fff;border-color:#126e82}.cbi-button-remove{color:#b3261e}
.cbi-input-text,.cbi-input-select{border:1px solid #d9e0e4;border-radius:5px;background:#fff;padding:7px 9px;color:#172026}.cbi-button:disabled{opacity:.5;cursor:not-allowed}
.luci-modal-backdrop{position:fixed;inset:0;background:#10232b80;display:grid;place-items:center;padding:18px;z-index:20}.luci-modal{background:#fff;border-radius:10px;padding:22px;width:min(540px,100%);max-height:90dvh;overflow:auto;box-shadow:0 16px 60px #10232b44}.luci-modal h2{margin-top:0}.right{text-align:right}.x28-notice[role=alert]{display:block}
.preview-notice{position:fixed;right:18px;bottom:18px;background:#152832;color:#fff;padding:10px 14px;border-radius:7px;max-width:min(420px,calc(100vw - 36px));z-index:30}
@media(max-width:640px){.preview-wrap{padding:16px 12px 45px}.preview-nav{padding:14px}}
</style></head><body>
<header class="preview-nav"><strong>Route</strong><span>Services / DNS Control · static read-only preview</span></header>
<main class="preview-wrap" id="root"></main><div id="modal"></div><div id="notifications"></div>
<script>
function E(tag, attrs, children) {
  if (attrs == null || typeof attrs !== 'object' || Array.isArray(attrs) || attrs instanceof Node) { children = attrs; attrs = {}; }
  const el = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([key,value]) => {
    if (value == null) return;
    if (key === 'class') el.className = value;
    else if (key === 'style') el.style.cssText = value;
    else if (['click','change','input'].includes(key)) el.addEventListener(key,value);
    else if (['checked','selected','disabled'].includes(key)) el[key] = Boolean(value) && value !== '0' && value !== 0;
    else if (key === 'value' && 'selectedOptions' in el && el.options.length) el.value = value;
    else if (key in el && !key.startsWith('aria-')) el[key] = value;
    else el.setAttribute(key,value === '' ? key : value);
  });
  const add = child => {
    if (child == null || child === '') return;
    if (Array.isArray(child)) return child.forEach(add);
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  };
  add(children);
  if (tag === 'select') { const selected = el.querySelector('option[selected]'); if (selected) el.value = selected.value; }
  return el;
}
const _ = text => text;
const view = { extend: object => object };
const dom = { content(node,children) { node.replaceChildren(); (Array.isArray(children) ? children : [children]).forEach(child => { if (child != null && child !== '') node.append(child instanceof Node ? child : document.createTextNode(String(child))); }); } };
const ui = {
  createHandlerFn(self,fn) { return (...args) => (typeof fn === 'string' ? self[fn] : fn).apply(self,args); },
  addNotification(_title,node) { const box=document.createElement('div'); box.className='preview-notice'; box.append(node); document.getElementById('notifications').append(box); setTimeout(()=>box.remove(),2600); },
  showModal(title,children) { const body=document.createElement('div'); (Array.isArray(children)?children:[children]).forEach(child=>body.append(child)); const dialog=E('div',{class:'luci-modal'},[E('h2',title),body]); const backdrop=E('div',{class:'luci-modal-backdrop'},dialog); const host=document.getElementById('modal'); host.replaceChildren(backdrop); ui.hideModal=()=>host.replaceChildren(); },
  hideModal() { document.getElementById('modal').replaceChildren(); }
};
const fs = { async exec() { throw new Error('Static preview: live backend actions are disabled.'); } };
'''
PANEL_FOOT = '''
const panel = (function(){ PANEL_SOURCE
})();
Promise.resolve(STATE).then(state => document.getElementById('root').replaceChildren(panel.render(state))).catch(error => {
  document.getElementById('root').replaceChildren(E('div',{class:'x28-notice red'},error.message));
});
</script></body></html>'''


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(fmt % args)

    def do_GET(self):
        if self.path not in ('/', '/index.html'):
            self.send_error(404)
            return
        source = PANEL.read_text()
        source = source.replace("'require view';", '').replace("'require fs';", '').replace("'require ui';", '').replace("'require dom';", '')
        page = STUBS + 'const STATE = ' + json.dumps(STATE) + ';\n' + PANEL_FOOT.replace('PANEL_SOURCE', source)
        body = page.encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1', help='Listen address (default: local machine only)')
    parser.add_argument('--port', type=int, default=8080)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f'DNS Control static preview: http://{args.host}:{args.port}/')
    print('Read-only sample data; no backend or router connection. Press Ctrl+C to stop.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
