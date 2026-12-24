// SPDX-License-Identifier: GPL-2.0-only
// Native LuCI view against stubs of LuCI's E()/dom/ui/fs; no browser or router needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../package/x28-dns-control/htdocs/luci-static/resources/view/x28-dns-control/panel-v2.js'), 'utf8');
const flat = c => [].concat(c == null ? [] : c).flat(Infinity).flatMap(x => x && x.nodeType === 11 ? flat(x.children) : [x]).filter(x => x !== '' && x != null);
const E = (tag, attrs, children) => {
	if (typeof attrs != 'object' || Array.isArray(attrs)) { children = attrs; attrs = {}; }
	return {tag, attrs: attrs || {}, children: flat(children), style: {}, value: attrs && attrs.value || '', disabled: false, textContent: '', nodeType: 1, focus() {}, appendChild(n) { this.children.push(n); }, click() { return this.attrs.click && this.attrs.click({target: this}); }};
};
const text = n => typeof n == 'string' ? n : Array.isArray(n) ? n.map(text).join('') : (n.textContent || '') + (n.children || []).map(text).join('');
const find = (n, test, out = []) => { if (typeof n != 'string') { if (Array.isArray(n)) n.forEach(c => find(c, test, out)); else { if (test(n)) out.push(n); (n.children || []).forEach(c => find(c, test, out)); } } return out; };
const cls = name => n => (n.attrs.class || '').split(' ').includes(name);
let state = {
	production: 1, healthy: 1, protection: 1, enabled: 1, dirty: 0, job: null, xodnsLatency: 740,
	fallback: 'Healthy', ipSync: 'Not verifiable from router', mac: {visibility: 'Router cannot inspect the Mac.'},
	listeners: [{port: 5053, healthy: true, latency: 740}, {port: 5054, healthy: true, latency: 800}, {server: '85.208.255.71', port: 53, healthy: true, latency: 700}, {server: '85.208.255.182', port: 53, healthy: true, latency: 750}],
	devices: [
		{id: 'lease-1', name: 'Work MacBook', ip: '192.168.70.42', mac: '02:00:00:00:00:01', profile: 'Work', reserved: 1, network: 'LAN / FYM networks'},
		{id: 'lease-2', name: 'Personal iPhone', ip: '192.168.70.57', mac: '02:00:00:00:00:02', profile: 'Personal', reserved: 1, network: 'LAN / FYM networks'},
		{id: 'lease-3', name: 'Living room TV', ip: '192.168.70.81', mac: '02:00:00:00:00:03', profile: 'Direct', reserved: 0, network: 'LAN / FYM networks'}
	],
	domains: [
		{name: 'linkedin.com', route: 'XODNS', scope: 'Personal profile', protect: 1},
		{name: 'www.linkedin.com', route: 'XODNS', scope: 'Personal profile', protect: 1},
		{name: 'api.openai.com', route: 'XODNS', scope: 'Personal profile', protect: 1},
		{name: 'models.dev', route: 'XODNS', scope: 'Personal profile', protect: 0},
		{name: 'snapp.tech', route: 'Direct', scope: 'All devices', protect: 0},
		{name: 'snapp.ir', route: 'Direct', scope: 'All devices', protect: 0},
		{name: 'digikala.com', route: 'Direct', scope: 'All devices', protect: 0}
	],
	geosite: {enabled: true, source: 'lite', status: 'ready', count: 41108, updated_at: 1798000000, rollback_available: 1, samples: ['digikala.com', 'snapp.ir', 'shaparak.ir']}
};
let modal = [];
const fmt = 'String.prototype.format = function() { var a = arguments, i = 0; return this.replace(/%d|%s/g, function() { return a[i++]; }); };';
const view = vm.runInNewContext(fmt + '(function(){' + script + '\n})()', {
	_: s => s, E, Date, setTimeout, document: {querySelector: () => null, createDocumentFragment: () => ({children: [], appendChild(n) { this.children.push(n); }}), createTextNode: text => String(text)},
	view: {extend: o => o}, dom: {content: (n, c) => { n.children = flat(c); }},
	ui: {
		createHandlerFn: (self, fn) => (...args) => (typeof fn == 'string' ? self[fn] : fn).apply(self, args),
		addNotification() {}, showModal: (_title, children) => { modal = children; }, hideModal() {}
	},
	fs: {exec: (_bin, args) => {
		assert.equal(_bin, args[0] === 'status' || args[0] === 'job' ? '/usr/sbin/x28-dns-control' : '/usr/sbin/x28-dns-control-locked');
		if (args[0] === 'job') {
			const inner = args.slice(1);
			if (inner[0] === 'apply') state.dirty = 0;
			if (inner[0] === 'geosite-update') state.geosite.source = inner[1];
			state.job = {running: 0, ok: 1};
			return Promise.resolve({code: 0, stdout: JSON.stringify(state)});
		}
		if (args[0] === 'domain-set') {
			const [, original, name, route, scope, protect] = args;
			state.domains = state.domains.filter(d => d.name !== original);
			state.domains.push({name, route, scope, protect: Number(protect)});
			state.dirty = 1;
		}
		if (args[0] === 'reserve') { const d = state.devices.find(d => d.id === args[1]); d.reserved = 1; d.profile = args[2]; state.dirty = 1; }
		if (args[0] === 'profile') { const d = state.devices.find(d => d.id === args[1]); d.profile = args[2]; state.dirty = 1; }
		if (args[0] === 'apply') state.dirty = 0;
		if (args[0] === 'geosite-set') state.geosite.enabled = args[1] === '1';
		if (args[0] === 'status') { if (args[1] === 'refresh') Object.assign(state, {healthy: 1}); }
		assert.doesNotMatch(args[0], /scenario|dataset|outage|cisco|overrides/);
		return Promise.resolve({code: 0, stdout: JSON.stringify(state)});
	}}
});

(async () => {
	const root = view.render(state);
	state = view.state;
	assert.doesNotMatch(text(root), /LOCAL MOCK PREVIEW|Prototype scenario|Dataset|Simulate outage/);
	assert.match(text(root), /linkedin.com/);
	assert.match(text(root), /FYM 2G/);
	assert.match(text(root), /How a request is resolved/);
	assert.equal(find(root, cls('x28-card')).length, 7);
	assert.doesNotMatch(text(root), /HTMLParagraphElement|HTMLDivElement|HTMLOListElement/);
	assert.equal(find(root, cls('x28-precedence')).length, 1);
	assert.equal(find(root, cls('x28-metrics')).length, 1);
	assert.equal(find(root, n => n.tag === 'code' && text(n) === 'linkedin.com').length > 0, true);
	assert.equal(find(root, n => n.tag === 'td' && find(n, cls('x28-status')).some(b => text(b) === 'Protected')).length > 0, true);
	assert.equal(find(root, n => n.tag === 'tbody')[0].children.length, 6, 'overview caps domain rules at six');
	assert.doesNotMatch(text(root), /Cisco connected|30 active|30 \/ 30 PASS/);

	const demoDomains = state.domains;
	state.domains = Array.from({length: 120}, (_, i) => ({name: `service-${String(i + 1).padStart(4, '0')}.example.test`, route: 'XODNS', scope: 'Personal profile', protect: 0}));
	view.page = 'domains'; view.domainPage = 0; view.draw();
	assert.equal(find(root, n => n.tag === 'tbody')[0].children.length, 50);
	assert.match(text(find(root, cls('x28-pagination'))[0]), /Page 1 of 3 · 120 rules/);
	const next = () => find(root, n => n.tag === 'button' && text(n) === 'Next')[0];
	next().click(); assert.equal(view.domainPage, 1);
	next().click(); assert.equal(view.domainPage, 2);
	assert.equal(find(root, n => n.tag === 'tbody')[0].children.length, 20);
	assert.equal(next().disabled, true);
	state.domains = demoDomains; view.domainPage = 0; view.draw();
	view.query = '';
	view.page = 'domains'; view.draw();
	assert.match(text(root), /Domain rules override matching device profiles/);
	view.openDomain();
	const name = find(modal, n => n.tag === 'input' && n.attrs.placeholder === 'example.com')[0];
	const save = find(modal, n => n.tag === 'button' && text(n) === 'Add rule')[0];
	name.value = 'not a domain'; save.click();
	assert.match(text(modal), /Enter a valid domain/);
	name.value = 'api.openai.com'; save.click();
	assert.match(text(modal), /already has a rule/);
	name.value = 'Example.COM'; save.click();
	await new Promise(resolve => setImmediate(resolve));
	assert.equal(state.domains.at(-1).name, 'example.com');
	assert.equal(state.dirty, 1);

	view.page = 'devices'; view.draw();
	const device = state.devices.find(d => !d.reserved);
	view.reserve(device, 'Personal');
	const reserve = find(modal, n => n.tag === 'button' && text(n) === 'Reserve & assign')[0];
	reserve.click(); await new Promise(resolve => setImmediate(resolve));
	assert.equal(device.reserved, 1); assert.equal(device.profile, 'Personal');
	assert.match(text(root), /LAN \/ FYM networks/);

	view.page = 'geosite'; view.draw();
	assert.match(text(root), /Iranian geosite database/);
	assert.match(text(root), /41,108/);
	assert.match(text(root), /Download & validate/);
	assert.match(text(root), /Restore previous/);
	assert.doesNotMatch(find(root, cls('x28-table')).map(text).join(''), /site1\.example/);

	view.page = 'activity'; view.draw();
	assert.match(text(root), /Real router DNS probes/);
	assert.match(text(root), /XODNS plain DNS 85.208.255.71/);
	assert.match(text(root), /XODNS plain DNS 85.208.255.182/);
	assert.match(text(root), /Not verifiable from router/);
	view.state.healthy = 0; view.state.listeners.forEach(l => l.healthy = false); view.draw();
	assert.match(text(root), /No valid DNS answer/);
	view.state.healthy = 1; view.state.listeners.forEach(l => l.healthy = true);
	view.applyChanges();
	const apply = find(modal, n => n.tag === 'button' && text(n) === 'Apply DNS policy')[0];
	apply.click(); await new Promise(resolve => setImmediate(resolve));
	assert.equal(state.dirty, 0);
	console.log('x28-dns-control luci: ok');
})().catch(e => { console.error(e); process.exit(1); });
