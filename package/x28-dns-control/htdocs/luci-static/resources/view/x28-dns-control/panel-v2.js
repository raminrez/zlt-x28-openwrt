// SPDX-License-Identifier: GPL-2.0-only
'use strict';
'require view';
'require fs';
'require ui';
'require dom';

var BACKEND = '/usr/sbin/x28-dns-control-locked';
var STATUS = '/usr/sbin/x28-dns-control';
var CSS = [
	'.x28-dns{--x28-ink:#e5edf0;--x28-muted:#a5b6bd;--x28-line:#35454e;--x28-line-soft:#2c3c45;--x28-accent:#64c4d5;--x28-surface:#202c32;--x28-surface-soft:#1b272d;--x28-notice-bg:#213941;--x28-notice-ink:#b7dce4;--x28-green-bg:#1d3931;--x28-green-ink:#86d7ad;--x28-red-bg:#402a2b;--x28-red-ink:#f0a5a0;--x28-amber-bg:#403724;--x28-amber-ink:#e6c580;--x28-blue-bg:#213941;--x28-blue-ink:#91d5e2;color:var(--x28-ink)}',
	'.x28-dns *{box-sizing:border-box}',
	'.x28-dns button,.x28-dns input,.x28-dns select{font:inherit}',
	'.x28-dns button:focus-visible,.x28-dns input:focus-visible,.x28-dns select:focus-visible{outline:2px solid var(--x28-accent);outline-offset:2px}',
	'.x28-head{display:flex;justify-content:space-between;align-items:flex-end;gap:1em;flex-wrap:wrap;margin-bottom:1em}',
	'.x28-head h2{margin:0 0 .25em;font-size:1.8em;letter-spacing:-.03em}',
	'.x28-head p{margin:0;color:var(--x28-muted)}',
	'.x28-actions{display:flex;gap:.5em;flex-wrap:wrap}',
	'.x28-tabs{display:flex;gap:1.2em;border-bottom:1px solid var(--x28-line);margin-bottom:1.2em;overflow-x:auto}',
	'.x28-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:.5em 0;color:var(--x28-muted);white-space:nowrap;cursor:pointer}',
	'.x28-tabs button.active{color:var(--x28-accent);border-color:var(--x28-accent);font-weight:600}',
	'.x28-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:1em}',
	'.x28-card{grid-column:span 6;border:1px solid var(--x28-line);border-radius:10px;background:var(--x28-surface);color:var(--x28-ink);padding:1.2em;min-width:0;box-shadow:0 1px 2px rgba(0,0,0,.18)}',
	'.x28-card.wide{grid-column:span 12}',
	'.x28-card.third{grid-column:span 4}',
	'.x28-card h3{margin:0 0 .3em;font-size:1.05em}',
	'.x28-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:.7em;margin-bottom:1em}',
	'.x28-card-head p{margin:.2em 0 0;color:var(--x28-muted);font-size:.85em}',
	'.x28-hero{background:#173b47;color:#fff;border:0}',
	'.x28-hero p,.x28-hero .x28-muted{color:#c0d4db}',
	'.x28-status{display:inline-flex;align-items:center;gap:.35em;border-radius:99px;padding:.25em .55em;background:var(--x28-green-bg);color:var(--x28-green-ink);font-size:.78em;font-weight:600;white-space:nowrap}',
	'.x28-status:before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}',
	'.x28-status.red{background:var(--x28-red-bg);color:var(--x28-red-ink)}',
	'.x28-status.blue{background:var(--x28-blue-bg);color:var(--x28-blue-ink)}',
	'.x28-status.amber{background:var(--x28-amber-bg);color:var(--x28-amber-ink)}',
	'.x28-status.gray{background:#344149;color:#c2ced4}',
	'.x28-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:1em;margin-top:1.2em}',
	'.x28-metric{border-top:1px solid rgba(128,128,128,.25);padding-top:.6em;min-width:0}',
	'.x28-metric b{display:block;overflow-wrap:anywhere}',
	'.x28-metric small{color:var(--x28-muted)}',
	'.x28-hero .x28-metric small{color:#c0d4db}',
	'.x28-list{display:grid;gap:.6em}',
	'.x28-row{display:flex;align-items:center;gap:.7em;border:1px solid var(--x28-line-soft);border-radius:7px;padding:.65em;min-width:0}',
	'.x28-row>div{min-width:0;flex:1}',
	'.x28-row b,.x28-row small{display:block;overflow-wrap:anywhere}',
	'.x28-row small{color:var(--x28-muted);font-size:.8em}',
	'.x28-notice{padding:.75em;border-radius:7px;background:var(--x28-notice-bg);color:var(--x28-notice-ink);font-size:.85em;line-height:1.55;margin-top:.8em}',
	'.x28-notice.red{background:var(--x28-red-bg);color:var(--x28-red-ink)}',
	'.x28-notice.amber{background:var(--x28-amber-bg);color:var(--x28-amber-ink)}',
	'.x28-table{width:100%;border-collapse:collapse;table-layout:fixed}',
	'.x28-table th{text-align:left;color:var(--x28-muted);font-size:.78em;padding:.5em;border-bottom:1px solid var(--x28-line)}',
	'.x28-table th:nth-child(1){width:38%}.x28-table th:nth-child(2){width:12%}.x28-table th:nth-child(3){width:16%}.x28-table th:nth-child(4){width:16%}.x28-table th:nth-child(5){width:18%}',
	'.x28-table td{padding:.65em .5em;border-bottom:1px solid var(--x28-line-soft);vertical-align:top;overflow-wrap:anywhere}',
	'.x28-table code{overflow-wrap:anywhere}',
	'.x28-table select{max-width:100%}',
	'.x28-table .actions{text-align:right;white-space:nowrap}',
	'.x28-pagination{display:flex;align-items:center;justify-content:space-between;gap:.7em;flex-wrap:wrap;margin-top:1em;color:var(--x28-muted);font-size:.85em}',
	'.x28-pagination>div{display:flex;gap:.5em}',
	'.x28-toolbar{display:flex;gap:.6em;margin-bottom:1em}',
	'.x28-toolbar input{flex:1;min-width:0}',
	'.x28-form{display:grid;gap:.8em}',
	'.x28-form label{display:grid;gap:.3em;font-weight:600}',
	'.x28-form small{font-weight:400;color:var(--x28-muted)}',
	'.x28-form-row{display:grid;grid-template-columns:1fr 1fr;gap:.8em}',
	'.x28-check{display:flex;align-items:flex-start;gap:.6em;border:1px solid var(--x28-line);border-radius:7px;padding:.7em}',
	'.x28-check input{margin-top:.25em;accent-color:var(--x28-accent)}',
	'.x28-effective{border:1px solid var(--x28-line);border-radius:7px;background:var(--x28-surface-soft);padding:.8em;font-size:.9em}',
	'.x28-precedence{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1em;margin:0;padding:0;list-style:none}',
	'.x28-precedence li{font-size:.85em;color:var(--x28-muted)}',
	'.x28-precedence b{display:block;color:var(--x28-ink);margin-bottom:.25em}',
	'.x28-empty{text-align:center;border:1px dashed var(--x28-line);border-radius:8px;background:var(--x28-surface-soft);padding:2em 1em}',
	'.x28-empty p{max-width:45ch;margin:.5em auto 1em;color:var(--x28-muted)}',
	'.x28-loading{padding:2em;text-align:center;color:var(--x28-muted)}',
	'.x28-error{max-width:45em;margin:2em auto}',
	'.x28-code{background:#152832;color:#d8e6eb;border-radius:7px;padding:1em;font:12px/1.8 ui-monospace,SFMono-Regular,Menlo,monospace;overflow:auto}',
	'.x28-dns input,.x28-dns select{min-height:2.5em}',
	'.x28-card .btn,.x28-card .cbi-button{border-color:var(--x28-line);background:#26363e;color:var(--x28-ink)}',
	'.x28-card .cbi-button-add,.x28-card .cbi-button-save{background:#126e82;border-color:#126e82;color:#fff}',
	'.x28-card .cbi-button-remove{background:transparent;border-color:#694043;color:var(--x28-red-ink)}',
	'.x28-card input,.x28-card select,.x28-form input,.x28-form select{background:#18242a;color:var(--x28-ink);border-color:var(--x28-line)}',
	'.x28-head .cbi-button:disabled,.x28-card .cbi-button:disabled,.x28-pagination .cbi-button:disabled{opacity:1;color:#a5b6bd;border-color:var(--x28-line);background:#26363e}',
	'@media(max-width:900px){.x28-card.third{grid-column:span 6}.x28-precedence{grid-template-columns:1fr 1fr}}',
	'@media(max-width:640px){.x28-card,.x28-card.third{grid-column:span 12}.x28-head{align-items:flex-start}.x28-head .x28-actions{width:100%}.x28-head .x28-actions button{flex:1}.x28-form-row{grid-template-columns:1fr}.x28-precedence{grid-template-columns:1fr}.x28-row{flex-wrap:wrap}.x28-row>div{flex:1 1 12em}.x28-row select{flex:1 1 100%;width:100%}.x28-row>.x28-status,.x28-row>button{flex:none}.x28-table,.x28-table tbody,.x28-table tr,.x28-table td{display:block;width:100%}.x28-table thead{display:none}.x28-table tr{border:1px solid var(--x28-line);border-radius:8px;padding:.6em;margin-bottom:.7em}.x28-table td{border:0;padding:.25em}.x28-table td:first-child{font-weight:600}.x28-table .actions{position:static;text-align:right;width:auto}.x28-table .route:before{content:"Route: ";color:var(--x28-muted)}.x28-table .scope:before{content:"Scope: ";color:var(--x28-muted)}.x28-metrics{grid-template-columns:1fr 1fr}.x28-metric:last-child{grid-column:span 2}}',
	'@media(pointer:coarse){.x28-dns button,.modal button,.cbi-modal button{min-height:44px}.x28-dns input,.x28-dns select,.modal input,.modal select,.cbi-modal input,.cbi-modal select{font-size:16px;min-height:44px}}'
].join('\n');

// LuCI's dom.append() handles one array level; append nested card content directly.
function append(parent, value) {
	if (Array.isArray(value)) return value.forEach(function(item) { append(parent, item); });
	if (value === null || value === undefined || value === '') return;
	parent.appendChild(value && typeof value === 'object' && 'nodeType' in value ? value : document.createTextNode('' + value));
}

function backend(args) {
	// Status reads files without the mutation lock so it can poll a running job.
	return fs.exec(args[0] === 'status' || args[0] === 'job' ? STATUS : BACKEND, args).then(function(res) {
		var out;
		try { out = JSON.parse(res.stdout); } catch (e) {}
		if (res.code !== 0 || !out)
			throw new Error(out && out.error || res.stderr || _('The DNS Control backend returned an invalid response.'));
		if (out.error) throw new Error(out.error);
		return out;
	});
}

function badge(text, color) {
	return E('span', { 'class': 'x28-status ' + (color || '') }, text);
}

function button(text, fn, kind) {
	return E('button', { 'class': 'btn cbi-button ' + (kind || ''), 'type': 'button', 'click': fn }, text);
}

function card(title, subtitle, content, options) {
	options = options || {};
	var node = E('section', { 'class': 'x28-card ' + (options.className || '') });
	append(node, E('div', { 'class': 'x28-card-head' }, [
		E('div', [ E('h3', title), subtitle ? E('p', subtitle) : '' ]),
		options.action || ''
	]));
	append(node, content);
	return node;
}

function notice(text, kind) {
	return E('div', { 'class': 'x28-notice ' + (kind || '') }, text);
}

function empty(title, text, action, fn) {
	return E('div', { 'class': 'x28-empty' }, [
		E('h3', title), E('p', text), action ? button(action, fn, 'cbi-button-add') : ''
	]);
}

function select(value, values, fn, label) {
	return E('select', { 'class': 'cbi-input-select', 'aria-label': label || '', 'change': function(ev) { fn(ev.target.value); } }, values.map(function(v) {
		return E('option', { 'value': v, 'selected': value === v ? 'selected' : null }, v);
	}));
}

function effective(domain, state) {
	if (domain.route === 'Blocked') return { text: 'NXDOMAIN', color: 'gray', detail: _('Always returns NXDOMAIN, regardless of XODNS health.') };
	if (domain.route === 'Direct') return { text: 'Direct', color: 'blue', detail: _('Always uses direct DNS. Protection is removed because this domain does not depend on XODNS.') };
	if (!state.healthy && domain.protect && state.protection) return { text: 'NXDOMAIN', color: 'red', detail: _('XODNS is unavailable now, so this domain returns NXDOMAIN while protection is enabled.') };
	if (!state.healthy) return { text: 'TCP fallback', color: 'blue', detail: _('XODNS is unavailable now, so this domain uses independent TCP DNS fallback.') };
	if (domain.protect && state.protection) return { text: 'Protected', color: 'amber', detail: _('Uses XODNS now. Returns NXDOMAIN during an XODNS outage while protection is enabled.') };
	return { text: 'XODNS', color: '', detail: _('Uses XODNS now. Falls back to independent TCP DNS during an outage.') };
}

return view.extend({
	load: function() { return backend(['status']); },

	fail: function(e) {
		ui.addNotification(null, E('p', e.message), 'error');
	},

	call: function(args, message) {
		var self = this;
		return backend(args).then(function(state) {
			self.state = state;
			self.draw();
			if (message) ui.addNotification(null, E('p', message), 'info');
		}).catch(this.fail);
	},

	// rpcd kills a single exec after 30 s; long operations run as a background job
	// and this polls the unlocked status endpoint until it finishes.
	job: function(args, message) {
		var self = this, tries = 0;
		return backend(['job'].concat(args)).then(function() {
			var poll = function() {
				return backend(['status']).then(function(state) {
					self.state = state;
					self.draw();
					var job = state.job;
					if (!job || job.running) {
						if (++tries > 180) throw new Error(_('The operation is still running. Refresh this page to check again.'));
						return new Promise(function(resolve) { setTimeout(resolve, 1000); }).then(poll);
					}
					if (!job.ok) throw new Error(job.error || _('The operation failed.'));
					ui.addNotification(null, E('p', message), 'info');
				});
			};
			return poll();
		}).catch(this.fail);
	},

	healthCard: function() {
		var s = this.state;
		return card(_('XODNS'), _('Private DNS / SNI relay'), [
			E('p', [ E('strong', s.healthy ? _('Ready when you are.') : (s.protection ? _('Protection is active.') : _('XODNS is unavailable.'))) ]),
			E('p', { 'class': 'x28-muted' }, s.healthy ? _('Your personal profile can use XODNS now.') : (s.protection ? _('Protected domains are blocked. Ordinary traffic uses TCP fallback.') : _('Protection is paused. Ordinary traffic uses TCP fallback.'))),
			E('div', { 'class': 'x28-metrics' }, [
				E('div', { 'class': 'x28-metric' }, [ E('b', s.healthy ? s.xodnsLatency + ' ms' : _('Unavailable')), E('small', _('XODNS DoH health')) ]),
				E('div', { 'class': 'x28-metric' }, [ E('b', s.ipSync), E('small', _('Public IP sync')) ]),
				E('div', { 'class': 'x28-metric' }, [ E('b', s.fallback), E('small', _('Independent fallback')) ])
			]),
			E('div', { 'style': 'margin-top:1em' }, button(_('Refresh live health'), ui.createHandlerFn(this, function() {
				return this.call(['status', 'refresh'], _('Live DNS health refreshed.'));
			}), 'cbi-button'))
		], { className: 'x28-hero', action: badge(s.healthy ? _('Operational') : _('Outage'), s.healthy ? '' : 'red') });
	},

	wifiCard: function() {
		return card(_('Your Wi-Fi'), _('Two networks. Policy per device.'), [
			E('div', { 'class': 'x28-list' }, ['FYM 2G', 'FYM 5G'].map(function(name) {
				return E('div', { 'class': 'x28-row' }, [ E('div', [ E('b', name), E('small', _('Existing wireless network')) ]), badge(_('Active')) ]);
			})),
			notice(_('Devices keep their current Wi-Fi connection. Profiles control DNS, not the SSID.'))
		], { action: badge(_('No new SSID'), 'blue') });
	},

	deviceRows: function(limit) {
		var self = this, devices = this.state.devices.slice(0, limit || this.state.devices.length);
		if (!devices.length) return empty(_('No DHCP clients found'), _('Devices appear here after they obtain a DHCP lease. Existing host reservations are also shown.'));
		return E('div', { 'class': 'x28-list' }, devices.map(function(d) {
			return E('div', { 'class': 'x28-row' }, [
				E('div', [ E('b', { 'dir': 'auto' }, d.name), E('small', d.ip + ' · ' + (d.reserved ? _('Reserved') : _('Not reserved')) + ' · ' + d.network) ]),
				select(d.profile, ['Personal', 'Work', 'Direct'], function(value) {
					if (!d.reserved) return self.reserve(d, value);
					return self.call(['profile', String(d.id), value], _('Profile saved as a pending change. Review and apply to activate it.'));
				}, _('Profile for ') + d.name)
			]);
		}));
	},

	devicesCard: function() {
		return card(_('Device profiles'), _('Reserved DHCP identities'), this.deviceRows(4), {
			action: button(_('Manage'), ui.createHandlerFn(this, function() { this.page = 'devices'; this.draw(); }), 'cbi-button')
		});
	},

	domainRows: function(overviewLimit) {
		var self = this, query = (this.query || '').toLowerCase();
		var domains = this.state.domains.filter(function(d) { return d.name.toLowerCase().indexOf(query) !== -1; });
		if (!domains.length) return empty(this.state.domains.length ? _('No matching domains') : _('No domain rules yet'), this.state.domains.length ? _('Try a different search or clear the filter.') : _('Add a domain rule to override a device’s default DNS profile.'), this.state.domains.length ? _('Clear search') : _('Add first rule'), function() {
			if (self.state.domains.length) { self.query = ''; self.domainPage = 0; self.draw(); } else self.openDomain();
		});
		var pages = Math.max(1, Math.ceil(domains.length / 50));
		this.domainPage = Math.min(this.domainPage || 0, pages - 1);
		var shown = overviewLimit ? domains.slice(0, overviewLimit) : domains.slice(this.domainPage * 50, (this.domainPage + 1) * 50);
		var table = E('table', { 'class': 'x28-table' }, [
			E('thead', {}, E('tr', {}, [
				E('th', _('Domain')), E('th', _('Route')), E('th', _('Scope')), E('th', self.state.dirty ? _('After apply') : _('Effective now')), E('th', '')
			])),
			E('tbody', shown.map(function(d) {
				var result = effective(d, self.state);
				return E('tr', [
					E('td', {}, E('code', {}, d.name)),
					E('td', { 'class': 'route' }, select(d.route, ['XODNS', 'Direct', 'Blocked'], function(value) {
						return self.call(['domain-set', d.name, d.name, value, d.scope, value === 'XODNS' ? String(d.protect ? 1 : 0) : '0'], value === 'XODNS' ? _('Route saved as a pending change.') : _('Route updated; protection removed.'));
					}, _('Route for ') + d.name)),
					E('td', { 'class': 'scope' }, d.scope),
					E('td', {}, badge(result.text, result.color)),
					E('td', { 'class': 'actions' }, [
						button(_('Edit'), function() { self.openDomain(d); }, 'cbi-button'),
						' ', button(_('Remove'), function() { return self.call(['domain-delete', d.name], _('Rule removed from pending policy. Apply to activate the change.')); }, 'cbi-button-remove')
					])
				]);
			}))
		]);
		if (overviewLimit || domains.length <= 50) return table;
		var previous = button(_('Previous'), function() { self.domainPage--; self.refreshDomains(); }, 'cbi-button');
		var next = button(_('Next'), function() { self.domainPage++; self.refreshDomains(); }, 'cbi-button');
		previous.disabled = this.domainPage === 0;
		next.disabled = this.domainPage >= pages - 1;
		return E('div', [
			table,
			E('div', { 'class': 'x28-pagination' }, [
				E('span', _('Page %d of %d').format(this.domainPage + 1, pages) + ' · ' + domains.length.toLocaleString() + ' ' + (domains.length === 1 ? _('rule') : _('rules'))),
				E('div', [ previous, next ])
			])
		]);
	},

	domainsCard: function(full) {
		var self = this;
		return card(_('Domain policies'), full ? _('Domain rules override matching device profiles') : _('Your most specific rules'), [
			full ? E('div', { 'class': 'x28-toolbar' }, E('input', {
				'class': 'cbi-input-text', 'type': 'search', 'placeholder': _('Filter domains'), 'aria-label': _('Filter domains'), 'value': this.query || '',
				'input': function(ev) { self.query = ev.target.value; self.domainPage = 0; self.refreshDomains(); }
			})) : notice(_('Snapp/work and Iranian domains stay direct. Personal and Work devices both use XODNS by default.')),
			this.domainList = E('div', { 'class': 'x28-domain-list' }, this.domainRows(full ? 0 : 6))
		], {
			className: 'wide',
			action: full ? button(_('Add rule'), function() { self.openDomain(); }, 'cbi-button-add') : button(_('View all'), function() { self.page = 'domains'; self.draw(); }, 'cbi-button')
		});
	},

	refreshDomains: function() {
		if (this.domainList) dom.content(this.domainList, this.domainRows());
	},

	protectionCard: function() {
		var s = this.state, count = s.domains.filter(function(d) { return d.route === 'XODNS' && d.protect; }).length;
		return card(_('Domain protection'), _('Only XODNS-routed names you choose'), [
			E('label', { 'class': 'x28-check' }, [
				E('input', { 'type': 'checkbox', 'checked': s.protection ? 'checked' : null, 'change': ui.createHandlerFn(this, function(ev) {
					return this.call(['protection', ev.target.checked ? '1' : '0'], _('Protection saved as a pending change.'));
				}) }),
				E('span', [ E('b', _('Fail closed during XODNS outages')), E('small', { 'style': 'display:block' }, count + ' ' + (count === 1 ? _('protected domain') : _('protected domains')) + ' · NXDOMAIN') ])
			]),
			notice(s.healthy ? (s.protection ? _('Armed and ready. Protected XODNS domains require a healthy XODNS path.') : _('Protection is paused; ordinary fallback applies.')) : (s.protection ? _('Fail-closed active. Protected domains return NXDOMAIN.') : _('Protection is paused; ordinary fallback applies.')), s.healthy ? '' : 'red'),
			E('div', { 'style': 'margin-top:.8em' }, button(_('Review protection'), ui.createHandlerFn(this, function() { this.page = 'protection'; this.draw(); }), 'cbi-button'))
		], { className: 'third' });
	},

	snappCard: function() {
		return card(_('Snapp DNS'), _('Existing Mac integration'), [
			E('p', _('snapp-dns remains complementary to router policy.')),
			notice(_('The router cannot inspect the Mac, Cisco connection or managed scopes. No Mac health is inferred or controlled here.'), 'amber')
		], { className: 'third', action: button(_('Open'), ui.createHandlerFn(this, function() { this.page = 'mac'; this.draw(); }), 'cbi-button') });
	},

	precedenceCard: function() {
		var rules = [
			[_('1 · Blocked domain'), _('Always returns NXDOMAIN.')],
			[_('2 · Domain rule'), _('Overrides the device profile.')],
			[_('3 · XODNS outage'), _('Protected names fail; others use TCP.')],
			[_('4 · Direct rule'), _('Work and Iranian names stay direct.')],
			[_('5 · Device profile'), _('Used when no domain rule matches.')]
		];
		return card(_('How a request is resolved'), _('The first matching rule wins'), [
			E('ol', { 'class': 'x28-precedence' }, rules.map(function(r) { return E('li', [ E('b', r[0]), r[1] ]); })),
			notice(_('Client-owned VPN, DoH, or hardcoded IP connections can bypass router DNS policy.'), 'amber')
		], { className: 'wide' });
	},

	devicesPage: function() {
		var self = this, unreserved = this.state.devices.filter(function(d) { return !d.reserved; });
		return [
			card(_('Devices on FYM 2G / 5G'), _('Profiles follow stable DHCP reservations'), [
				this.deviceRows(),
				notice(_('A reservation keeps the device’s IP identity stable. It does not change its Wi-Fi network.')),
				unreserved.length ? E('div', { 'style': 'margin-top:1em' }, button(_('Reserve next unreserved device'), function() { self.reserve(unreserved[0], unreserved[0].profile); }, 'cbi-button-add')) : ''
			], { className: 'wide' }),
			this.precedenceCard()
		];
	},

	reserve: function(device, profile) {
		var self = this;
		ui.showModal(_('Reserve device'), [
			E('div', { 'class': 'x28-form' }, [
				E('p', [ E('strong', device.name), E('br'), device.ip + ' · ' + device.mac, E('br'), device.network + ' · ' + _('unchanged') ]),
				E('label', [ _('DNS profile'), select(profile, ['Personal', 'Work', 'Direct'], function(value) { profile = value; }) ]),
				notice(_('This saves a pending UCI policy. Apply creates only this device’s DHCP reservation; LAN addressing and Wi-Fi stay unchanged.')),
				E('div', { 'class': 'right' }, [
					button(_('Cancel'), function() { ui.hideModal(); self.draw(); }, 'cbi-button'), ' ',
					button(_('Reserve & assign'), function() {
						ui.hideModal();
						return self.call(['reserve', String(device.id), profile], _('Reservation saved as a pending change. Apply to activate it.'));
					}, 'cbi-button-save')
				])
			])
		]);
	},

	openDomain: function(domain) {
		var self = this, original = domain ? domain.name : '', route = domain ? domain.route : 'XODNS', scope = domain ? domain.scope : 'All devices', protect = domain ? !!domain.protect : false;
		var name = E('input', { 'class': 'cbi-input-text', 'value': original, 'placeholder': 'example.com', 'maxlength': 253, 'autocapitalize': 'none', 'spellcheck': 'false' });
		var error = E('p', { 'class': 'x28-notice red', 'style': 'display:none', 'role': 'alert' });
		var protection = E('input', { 'type': 'checkbox', 'checked': protect ? 'checked' : null, 'disabled': route !== 'XODNS' ? 'disabled' : null, 'change': function(ev) { protect = ev.target.checked; update(); } });
		var result = E('div', { 'class': 'x28-effective' });
		function update() {
			protection.disabled = route !== 'XODNS';
			if (protection.disabled) { protect = false; protection.checked = false; }
			dom.content(result, [ E('strong', _('Effective behavior')), E('p', { 'style': 'margin:.3em 0 0' }, effective({ route: route, protect: protect }, self.state).detail) ]);
		}
		update();
		ui.showModal(original ? _('Edit domain rule') : _('Add domain rule'), [
			E('div', { 'class': 'x28-form' }, [
				E('label', [ _('Domain'), name, E('small', _('One exact hostname. No URL, path, or wildcard.')) ]),
				E('div', { 'class': 'x28-form-row' }, [
					E('label', [ _('Route'), select(route, ['XODNS', 'Direct', 'Blocked'], function(value) { route = value; update(); }) ]),
					E('label', [ _('Apply to'), select(scope, ['All devices', 'Personal profile', 'Work profile'], function(value) { scope = value; }) ])
				]),
				E('label', { 'class': 'x28-check' }, [ protection, E('span', [ E('b', _('Protect during XODNS outages')), E('small', { 'style': 'display:block' }, _('Return NXDOMAIN instead of using TCP fallback. Available only for XODNS routes.')) ]) ]),
				result, error,
				E('div', { 'class': 'right' }, [
					button(_('Cancel'), ui.hideModal, 'cbi-button'), ' ',
					button(original ? _('Save rule') : _('Add rule'), function() {
						var value = name.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
						if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value)) {
							error.style.display = ''; error.textContent = _('Enter a valid domain such as example.com, without a path.'); name.focus(); return;
						}
						if (self.state.domains.some(function(d) { return d.name === value && d.name !== original; })) {
							error.style.display = ''; error.textContent = _('This domain already has a rule. Edit the existing rule instead.'); name.focus(); return;
						}
						ui.hideModal();
						return self.call(['domain-set', original, value, route, scope, route === 'XODNS' && protect ? '1' : '0'], _('Domain rule saved as a pending change.'));
					}, 'cbi-button-save')
				])
			])
		]);
	},

	protectionPage: function() {
		var self = this, list = this.state.domains.filter(function(d) { return d.route === 'XODNS' && d.protect; });
		return [
			card(_('Protected domains'), _('Blocked only when XODNS is unavailable and protection is enabled'), [
				list.length ? E('div', { 'class': 'x28-list' }, list.map(function(d) {
					return E('div', { 'class': 'x28-row' }, [
						E('div', [ E('b', {}, E('code', {}, d.name)), E('small', d.scope + ' · ' + _('fail closed on health loss')) ]),
						badge(effective(d, self.state).text, effective(d, self.state).color),
						button(_('Edit'), function() { self.openDomain(d); }, 'cbi-button')
					]);
				})) : empty(_('No protected domains'), _('Add protection to an XODNS-routed domain. Direct and blocked domains do not need it.'), _('Add domain'), function() { self.openDomain(); }),
				E('div', { 'style': 'margin-top:1em' }, button(_('Refresh live health'), ui.createHandlerFn(this, function() { return this.call(['status', 'refresh'], _('Live DNS health refreshed.')); }), 'cbi-button'))
			], { className: 'wide', action: badge(this.state.protection ? _('Protection enabled') : _('Protection paused'), this.state.protection ? '' : 'amber') }),
			card(_('Failure behavior'), '', [
				notice(_('Protected XODNS domains return NXDOMAIN while XODNS is unhealthy. Ordinary XODNS domains use independent TCP DNS. Snapp/work and Iranian domains remain direct.')),
				notice(_('DNS protection cannot stop a client using its own VPN, DoH resolver or hardcoded IP.'), 'amber')
			], { className: 'wide' })
		];
	},

	macPage: function() {
		return [
			card(_('snapp-dns'), _('Complementary integration on your Mac'), [
				notice(_('The existing snapp-dns CLI owns Mac-side Cisco DNS overrides, backups and reversible enable/disable behavior. This router panel does not execute commands on the Mac.')),
				notice(this.state.mac.visibility, 'amber')
			], { className: 'wide' })
		];
	},

	activityPage: function() {
		var s = this.state, self = this;
		return card(_('Current checks'), _('Real router DNS probes'), E('div', { 'class': 'x28-list' }, [
			[_('XODNS listener :5053'), s.listeners[0].healthy ? _('Answered LinkedIn') : _('No valid DNS answer'), s.listeners[0].healthy ? '' : 'red'],
			[_('XODNS listener :5054'), s.listeners[1].healthy ? _('Answered LinkedIn') : _('No valid DNS answer'), s.listeners[1].healthy ? '' : 'red'],
			[_('XODNS plain DNS 85.208.255.71'), s.listeners[2] && s.listeners[2].healthy ? _('Answered LinkedIn') : _('No valid DNS answer'), s.listeners[2] && s.listeners[2].healthy ? '' : 'red'],
			[_('XODNS plain DNS 85.208.255.182'), s.listeners[3] && s.listeners[3].healthy ? _('Answered LinkedIn') : _('No valid DNS answer'), s.listeners[3] && s.listeners[3].healthy ? '' : 'red'],
			[_('Independent TCP-DNS fallback'), s.fallback, s.fallback === 'Healthy' ? '' : 'red'],
			[_('Mac / Cisco / public-IP registration'), _('Not verifiable from router'), 'amber']
		].map(function(r) { return E('div', { 'class': 'x28-row' }, [ E('div', {}, E('b', {}, r[0])), badge(r[1], r[2]) ]); })), { className: 'wide' });
	},

	geositePage: function() {
		var self = this, geo = this.state.geosite;
		var source = geo.source;
		return [
			card(_('Iranian geosite database'), _('Managed separately from custom domain rules'), [
				E('div', { 'class': 'x28-metrics' }, [
					E('div', { 'class': 'x28-metric' }, [ E('b', geo.count.toLocaleString()), E('small', _('Direct domains')) ]),
					E('div', { 'class': 'x28-metric' }, [ E('b', geo.source), E('small', _('Installed source')) ]),
					E('div', { 'class': 'x28-metric' }, [ E('b', geo.updated_at ? new Date(geo.updated_at * 1000).toLocaleString() : _('Never')), E('small', _('Last validated update')) ])
				]),
				E('div', { 'class': 'x28-form', 'style': 'margin-top:1em' }, [
					E('label', { 'class': 'x28-check' }, [
						E('input', { 'type': 'checkbox', 'checked': geo.enabled ? 'checked' : null, 'change': function(ev) {
							return self.call(['geosite-set', ev.target.checked ? '1' : '0', source], _('Geosite setting saved as a pending change.'));
						} }),
						E('span', [ E('b', _('Route Iranian domains directly')), E('small', { 'style': 'display:block' }, _('Imported entries stay in their own managed store and direct-resolver policy.')) ])
					]),
					E('label', [ _('Download source'), select(source, ['lite', 'full'], function(value) { source = value; }, _('Geosite source')) ]),
					E('div', { 'class': 'x28-actions' }, [
						button(_('Download & validate'), function() { return self.job(['geosite-update', source], _('Database validated and downloaded. Apply to activate it.')); }, 'cbi-button-save'),
						(function() { var b = button(_('Restore previous'), function() { return self.job(['geosite-rollback'], _('Last-known-good database restored. Apply to activate it.')); }, 'cbi-button'); b.disabled = !geo.rollback_available; return b; })()
					])
				]),
				geo.pending ? notice(_('A validated database is staged and not active yet. Apply to activate it.'), 'amber') : '',
				notice(_('Updates accept only valid domain entries, test generated dnsmasq syntax, and retain one previous database. Apply activates the selected enable/source state.'), 'amber')
			], { className: 'wide', action: badge(geo.status === 'ready' ? _('Database ready') : _('No database'), geo.status === 'ready' ? '' : 'amber') }),
			card(_('Sample direct-domain probes'), _('Check these after applying a database update'), E('div', { 'class': 'x28-list' }, geo.samples.map(function(domain) {
				return E('div', { 'class': 'x28-row' }, [ E('div', [ E('b', {}, E('code', {}, domain)), E('small', _('Use Health & activity or dig @127.0.0.1 -p 5354 from the router.')) ]), badge(_('Direct policy'), 'blue') ]);
			})), { className: 'wide' })
		];
	},

	applyChanges: function() {
		var self = this;
		ui.showModal(_('Review & apply'), [
			E('p', _('Apply pending domain rules, DHCP reservations and DNS profiles. Existing SSIDs, LAN addressing and the default DNS chain stay unchanged.')),
			notice(_('The backend validates generated dnsmasq files before restarting DNS services. Only Direct-profile source IPs are redirected before Force-LAN-DNS; Personal and Work both use XODNS by default.'), 'amber'),
			E('div', { 'class': 'right', 'style': 'margin-top:1em' }, [
				button(_('Cancel'), ui.hideModal, 'cbi-button'), ' ',
				button(_('Apply DNS policy'), function() { ui.hideModal(); return self.job(['apply'], _('DNS policy applied.')); }, 'cbi-button-save')
			])
		]);
	},

	draw: function() {
		var self = this, s = this.state;
		var titles = { overview: [_('DNS Control'), s.healthy ? _('Per-device and per-domain DNS policy, without changing your Wi-Fi.') : _('XODNS is unavailable. Protected domains fail closed; ordinary traffic uses TCP fallback.')], devices: [_('Devices'), _('Assign a DNS profile without changing your Wi-Fi networks.')], domains: [_('Domain policies'), _('See exactly which rule wins before you change it.')], protection: [_('Protection'), _('Fail closed only for the domains that need it.')], geosite: [_('Iranian database'), _('Iranian domains resolved directly, managed separately from custom rules.')], mac: [_('Snapp DNS'), _('Your existing Mac helper, complementary to router policy.')], activity: [_('Health & activity'), _('The checks behind the current DNS state.')] };
		var content;
		if (this.page === 'overview') content = [this.healthCard(), this.wifiCard(), this.devicesCard(), this.domainsCard(false), this.protectionCard(), this.snappCard(), this.precedenceCard()];
		else if (this.page === 'devices') content = this.devicesPage();
		else if (this.page === 'domains') content = [this.domainsCard(true), this.precedenceCard()];
		else if (this.page === 'protection') content = this.protectionPage();
		else if (this.page === 'mac') content = this.macPage();
		else if (this.page === 'geosite') content = this.geositePage();
		else content = this.activityPage();

		var title = titles[this.page] || titles.overview;
		var grid = E('div', { 'class': 'x28-grid' });
		append(grid, content);
		dom.content(this.root, [
			E('div', { 'class': 'x28-head' }, [
				E('div', [ E('h2', title[0]), E('p', title[1]) ]),
				E('div', { 'class': 'x28-actions' }, [
					button(_('Refresh health'), ui.createHandlerFn(this, function() { return this.call(['status', 'refresh'], _('Live DNS health refreshed.')); }), 'cbi-button'),
					this.applyButton = button(s.dirty ? _('Review & apply') : _('No pending changes'), ui.createHandlerFn(this, 'applyChanges'), 'cbi-button-save')
				])
			]),
			E('nav', { 'class': 'x28-tabs', 'aria-label': _('DNS Control sections') }, [
				['overview', _('Overview')], ['devices', _('Devices')], ['domains', _('Domain policies')], ['protection', _('Protection')], ['geosite', _('Iranian database')], ['mac', _('Snapp DNS')], ['activity', _('Health & activity')]
			].map(function(p) { return E('button', { 'class': self.page === p[0] ? 'active' : '', 'aria-current': self.page === p[0] ? 'page' : null, 'click': function() { self.page = p[0]; if (p[0] !== 'domains') self.query = ''; self.draw(); } }, p[1]); })),
			grid
		]);
		if (this.applyButton) this.applyButton.disabled = !s.dirty;
	},

	render: function(state) {
		this.state = state;
		this.draw = this.draw.bind(this);
		this.page = 'overview';
		this.query = '';
		this.domainPage = 0;
		this.root = E('div', { 'class': 'x28-dns' });
		this.draw();
		return E('div', [ E('style', CSS), this.root ]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
