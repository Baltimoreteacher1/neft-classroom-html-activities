// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ ((e) => typeof require < "u" ? require : typeof Proxy < "u" ? new Proxy(e, { get: (e, t) => (typeof require < "u" ? require : e)[t] }) : e)(function(e) {
	if (typeof require < "u") return require.apply(this, arguments);
	throw Error("Calling `require` for \"" + e + "\" in an environment that doesn't expose the `require` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.");
}), u = Object.create, d = Object.defineProperty, f = Object.getOwnPropertyDescriptor, p = Object.getOwnPropertyNames, m = Object.getPrototypeOf, h = Object.prototype.hasOwnProperty, g = (e, t) => () => (e && (t = e(e = 0)), t), _ = (e, t) => () => (t || (e((t = { exports: {} }).exports, t), e = null), t.exports), v = (e, t, n, r) => {
	if (t && typeof t == "object" || typeof t == "function") for (var i = p(t), a = 0, o = i.length, s; a < o; a++) s = i[a], !h.call(e, s) && s !== n && d(e, s, {
		get: ((e) => t[e]).bind(null, s),
		enumerable: !(r = f(t, s)) || r.enumerable
	});
	return e;
}, y = (e, t, n) => (n = e == null ? {} : u(m(e)), v(t || !e || !e.__esModule ? d(n, "default", {
	value: e,
	enumerable: !0
}) : n, e)), b = /* @__PURE__ */ ((e) => l === void 0 ? typeof Proxy < "u" ? new Proxy(e, { get: (e, t) => (l === void 0 ? e : l)[t] }) : e : l)(function(e) {
	if (l !== void 0) return l.apply(this, arguments);
	throw Error("Calling `require` for \"" + e + "\" in an environment that doesn't expose the `require` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.");
});
function x(e) {
	"@babel/helpers - typeof";
	return x = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, x(e);
}
function S(e, t) {
	if (x(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (x(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function C(e) {
	var t = S(e, "string");
	return x(t) == "symbol" ? t : t + "";
}
function w(e, t, n) {
	return (t = C(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
var T = class {
	constructor(e) {
		w(this, "rootKey", void 0), this.rootKey = e;
	}
}, E = Object.seal({}), D = class extends T {
	constructor(e) {
		super(e), w(this, "root", void 0), this.root = [];
	}
	prepForXml(e) {
		e.stack.push(this);
		let t = this.root.map((t) => t instanceof T ? t.prepForXml(e) : t).filter((e) => e !== void 0);
		return e.stack.pop(), { [this.rootKey]: t.length ? t.length === 1 && t[0]?._attr ? t[0] : t : E };
	}
	addChildElement(e) {
		return this.root.push(e), this;
	}
}, O = class extends D {
	constructor(e, t) {
		super(e), w(this, "includeIfEmpty", void 0), this.includeIfEmpty = t;
	}
	prepForXml(e) {
		let t = super.prepForXml(e);
		if (this.includeIfEmpty || t && (typeof t[this.rootKey] != "object" || Object.keys(t[this.rootKey]).length)) return t;
	}
};
function k(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function A(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? k(Object(n), !0).forEach(function(t) {
			w(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : k(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
var j = class extends T {
	constructor(e) {
		super("_attr"), w(this, "root", void 0), w(this, "xmlKeys", void 0), this.root = e;
	}
	prepForXml(e) {
		let t = {};
		return Object.entries(this.root).forEach(([e, n]) => {
			if (n !== void 0) {
				let r = this.xmlKeys && this.xmlKeys[e] || e;
				t[r] = n;
			}
		}), { _attr: t };
	}
}, M = class extends T {
	constructor(e) {
		super("_attr"), w(this, "root", void 0), this.root = e;
	}
	prepForXml(e) {
		return { _attr: Object.values(this.root).filter(({ value: e }) => e !== void 0).reduce((e, { key: t, value: n }) => A(A({}, e), {}, { [t]: n }), {}) };
	}
}, N = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			val: "w:val",
			color: "w:color",
			fill: "w:fill",
			space: "w:space",
			sz: "w:sz",
			type: "w:type",
			rsidR: "w:rsidR",
			rsidRPr: "w:rsidRPr",
			rsidSect: "w:rsidSect",
			w: "w:w",
			h: "w:h",
			top: "w:top",
			right: "w:right",
			bottom: "w:bottom",
			left: "w:left",
			header: "w:header",
			footer: "w:footer",
			gutter: "w:gutter",
			linePitch: "w:linePitch",
			pos: "w:pos"
		});
	}
}, P = /* @__PURE__ */ _(((e, t) => {
	var n = typeof Reflect == "object" ? Reflect : null, r = n && typeof n.apply == "function" ? n.apply : function(e, t, n) {
		return Function.prototype.apply.call(e, t, n);
	}, i = n && typeof n.ownKeys == "function" ? n.ownKeys : Object.getOwnPropertySymbols ? function(e) {
		return Object.getOwnPropertyNames(e).concat(Object.getOwnPropertySymbols(e));
	} : function(e) {
		return Object.getOwnPropertyNames(e);
	};
	function a(e) {
		console && console.warn && console.warn(e);
	}
	var o = Number.isNaN || function(e) {
		return e !== e;
	};
	function s() {
		s.init.call(this);
	}
	t.exports = s, t.exports.once = y, s.EventEmitter = s, s.prototype._events = void 0, s.prototype._eventsCount = 0, s.prototype._maxListeners = void 0;
	var c = 10;
	function l(e) {
		if (typeof e != "function") throw TypeError("The \"listener\" argument must be of type Function. Received type " + typeof e);
	}
	Object.defineProperty(s, "defaultMaxListeners", {
		enumerable: !0,
		get: function() {
			return c;
		},
		set: function(e) {
			if (typeof e != "number" || e < 0 || o(e)) throw RangeError("The value of \"defaultMaxListeners\" is out of range. It must be a non-negative number. Received " + e + ".");
			c = e;
		}
	}), s.init = function() {
		(this._events === void 0 || this._events === Object.getPrototypeOf(this)._events) && (this._events = Object.create(null), this._eventsCount = 0), this._maxListeners = this._maxListeners || void 0;
	}, s.prototype.setMaxListeners = function(e) {
		if (typeof e != "number" || e < 0 || o(e)) throw RangeError("The value of \"n\" is out of range. It must be a non-negative number. Received " + e + ".");
		return this._maxListeners = e, this;
	};
	function u(e) {
		return e._maxListeners === void 0 ? s.defaultMaxListeners : e._maxListeners;
	}
	s.prototype.getMaxListeners = function() {
		return u(this);
	}, s.prototype.emit = function(e) {
		for (var t = [], n = 1; n < arguments.length; n++) t.push(arguments[n]);
		var i = e === "error", a = this._events;
		if (a !== void 0) i = i && a.error === void 0;
		else if (!i) return !1;
		if (i) {
			var o;
			if (t.length > 0 && (o = t[0]), o instanceof Error) throw o;
			var s = /* @__PURE__ */ Error("Unhandled error." + (o ? " (" + o.message + ")" : ""));
			throw s.context = o, s;
		}
		var c = a[e];
		if (c === void 0) return !1;
		if (typeof c == "function") r(c, this, t);
		else for (var l = c.length, u = g(c, l), n = 0; n < l; ++n) r(u[n], this, t);
		return !0;
	};
	function d(e, t, n, r) {
		var i, o, s;
		if (l(n), o = e._events, o === void 0 ? (o = e._events = Object.create(null), e._eventsCount = 0) : (o.newListener !== void 0 && (e.emit("newListener", t, n.listener ? n.listener : n), o = e._events), s = o[t]), s === void 0) s = o[t] = n, ++e._eventsCount;
		else if (typeof s == "function" ? s = o[t] = r ? [n, s] : [s, n] : r ? s.unshift(n) : s.push(n), i = u(e), i > 0 && s.length > i && !s.warned) {
			s.warned = !0;
			var c = /* @__PURE__ */ Error("Possible EventEmitter memory leak detected. " + s.length + " " + String(t) + " listeners added. Use emitter.setMaxListeners() to increase limit");
			c.name = "MaxListenersExceededWarning", c.emitter = e, c.type = t, c.count = s.length, a(c);
		}
		return e;
	}
	s.prototype.addListener = function(e, t) {
		return d(this, e, t, !1);
	}, s.prototype.on = s.prototype.addListener, s.prototype.prependListener = function(e, t) {
		return d(this, e, t, !0);
	};
	function f() {
		if (!this.fired) return this.target.removeListener(this.type, this.wrapFn), this.fired = !0, arguments.length === 0 ? this.listener.call(this.target) : this.listener.apply(this.target, arguments);
	}
	function p(e, t, n) {
		var r = {
			fired: !1,
			wrapFn: void 0,
			target: e,
			type: t,
			listener: n
		}, i = f.bind(r);
		return i.listener = n, r.wrapFn = i, i;
	}
	s.prototype.once = function(e, t) {
		return l(t), this.on(e, p(this, e, t)), this;
	}, s.prototype.prependOnceListener = function(e, t) {
		return l(t), this.prependListener(e, p(this, e, t)), this;
	}, s.prototype.removeListener = function(e, t) {
		var n, r, i, a, o;
		if (l(t), r = this._events, r === void 0 || (n = r[e], n === void 0)) return this;
		if (n === t || n.listener === t) --this._eventsCount === 0 ? this._events = Object.create(null) : (delete r[e], r.removeListener && this.emit("removeListener", e, n.listener || t));
		else if (typeof n != "function") {
			for (i = -1, a = n.length - 1; a >= 0; a--) if (n[a] === t || n[a].listener === t) {
				o = n[a].listener, i = a;
				break;
			}
			if (i < 0) return this;
			i === 0 ? n.shift() : _(n, i), n.length === 1 && (r[e] = n[0]), r.removeListener !== void 0 && this.emit("removeListener", e, o || t);
		}
		return this;
	}, s.prototype.off = s.prototype.removeListener, s.prototype.removeAllListeners = function(e) {
		var t, n = this._events, r;
		if (n === void 0) return this;
		if (n.removeListener === void 0) return arguments.length === 0 ? (this._events = Object.create(null), this._eventsCount = 0) : n[e] !== void 0 && (--this._eventsCount === 0 ? this._events = Object.create(null) : delete n[e]), this;
		if (arguments.length === 0) {
			var i = Object.keys(n), a;
			for (r = 0; r < i.length; ++r) a = i[r], a !== "removeListener" && this.removeAllListeners(a);
			return this.removeAllListeners("removeListener"), this._events = Object.create(null), this._eventsCount = 0, this;
		}
		if (t = n[e], typeof t == "function") this.removeListener(e, t);
		else if (t !== void 0) for (r = t.length - 1; r >= 0; r--) this.removeListener(e, t[r]);
		return this;
	};
	function m(e, t, n) {
		var r = e._events;
		if (r === void 0) return [];
		var i = r[t];
		return i === void 0 ? [] : typeof i == "function" ? n ? [i.listener || i] : [i] : n ? v(i) : g(i, i.length);
	}
	s.prototype.listeners = function(e) {
		return m(this, e, !0);
	}, s.prototype.rawListeners = function(e) {
		return m(this, e, !1);
	}, s.listenerCount = function(e, t) {
		return typeof e.listenerCount == "function" ? e.listenerCount(t) : h.call(e, t);
	}, s.prototype.listenerCount = h;
	function h(e) {
		var t = this._events;
		if (t !== void 0) {
			var n = t[e];
			if (typeof n == "function") return 1;
			if (n !== void 0) return n.length;
		}
		return 0;
	}
	s.prototype.eventNames = function() {
		return this._eventsCount > 0 ? i(this._events) : [];
	};
	function g(e, t) {
		for (var n = Array(t), r = 0; r < t; ++r) n[r] = e[r];
		return n;
	}
	function _(e, t) {
		for (; t + 1 < e.length; t++) e[t] = e[t + 1];
		e.pop();
	}
	function v(e) {
		for (var t = Array(e.length), n = 0; n < t.length; ++n) t[n] = e[n].listener || e[n];
		return t;
	}
	function y(e, t) {
		return new Promise(function(n, r) {
			function i(n) {
				e.removeListener(t, a), r(n);
			}
			function a() {
				typeof e.removeListener == "function" && e.removeListener("error", i), n([].slice.call(arguments));
			}
			x(e, t, a, { once: !0 }), t !== "error" && b(e, i, { once: !0 });
		});
	}
	function b(e, t, n) {
		typeof e.on == "function" && x(e, "error", t, n);
	}
	function x(e, t, n, r) {
		if (typeof e.on == "function") r.once ? e.once(t, n) : e.on(t, n);
		else if (typeof e.addEventListener == "function") e.addEventListener(t, function i(a) {
			r.once && e.removeEventListener(t, i), n(a);
		});
		else throw TypeError("The \"emitter\" argument must be of type EventEmitter. Received type " + typeof e);
	}
})), F = /* @__PURE__ */ _(((e, t) => {
	t.exports = typeof Object.create == "function" ? function(e, t) {
		t && (e.super_ = t, e.prototype = Object.create(t.prototype, { constructor: {
			value: e,
			enumerable: !1,
			writable: !0,
			configurable: !0
		} }));
	} : function(e, t) {
		if (t) {
			e.super_ = t;
			var n = function() {};
			n.prototype = t.prototype, e.prototype = new n(), e.prototype.constructor = e;
		}
	};
})), I, L = g((() => {
	I = globalThis || self;
}));
function R(e) {
	return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function z() {
	throw Error("setTimeout has not been defined");
}
function B() {
	throw Error("clearTimeout has not been defined");
}
function ee(e) {
	if (oe === setTimeout) return setTimeout(e, 0);
	if ((oe === z || !oe) && setTimeout) return oe = setTimeout, setTimeout(e, 0);
	try {
		return oe(e, 0);
	} catch {
		try {
			return oe.call(null, e, 0);
		} catch {
			return oe.call(this, e, 0);
		}
	}
}
function te(e) {
	if (se === clearTimeout) return clearTimeout(e);
	if ((se === B || !se) && clearTimeout) return se = clearTimeout, clearTimeout(e);
	try {
		return se(e);
	} catch {
		try {
			return se.call(null, e);
		} catch {
			return se.call(this, e);
		}
	}
}
function V() {
	le && ue && (le = !1, ue.length ? ce = ue.concat(ce) : de = -1, ce.length && ne());
}
function ne() {
	if (!le) {
		var e = ee(V);
		le = !0;
		for (var t = ce.length; t;) {
			for (ue = ce, ce = []; ++de < t;) ue && ue[de].run();
			de = -1, t = ce.length;
		}
		ue = null, le = !1, te(e);
	}
}
function re(e, t) {
	this.fun = e, this.array = t;
}
function ie() {}
var ae, H, oe, se, ce, le, ue, de, fe, U, pe = g((() => {
	ae = { exports: {} }, H = ae.exports = {}, (function() {
		try {
			oe = typeof setTimeout == "function" ? setTimeout : z;
		} catch {
			oe = z;
		}
		try {
			se = typeof clearTimeout == "function" ? clearTimeout : B;
		} catch {
			se = B;
		}
	})(), ce = [], le = !1, de = -1, H.nextTick = function(e) {
		var t = Array(arguments.length - 1);
		if (arguments.length > 1) for (var n = 1; n < arguments.length; n++) t[n - 1] = arguments[n];
		ce.push(new re(e, t)), ce.length === 1 && !le && ee(ne);
	}, re.prototype.run = function() {
		this.fun.apply(null, this.array);
	}, H.title = "browser", H.browser = !0, H.env = {}, H.argv = [], H.version = "", H.versions = {}, H.on = ie, H.addListener = ie, H.once = ie, H.off = ie, H.removeListener = ie, H.removeAllListeners = ie, H.emit = ie, H.prependListener = ie, H.prependOnceListener = ie, H.listeners = function(e) {
		return [];
	}, H.binding = function(e) {
		throw Error("process.binding is not supported");
	}, H.cwd = function() {
		return "/";
	}, H.chdir = function(e) {
		throw Error("process.chdir is not supported");
	}, H.umask = function() {
		return 0;
	}, fe = ae.exports, U = /* @__PURE__ */ R(fe);
})), me = /* @__PURE__ */ _(((e, t) => {
	t.exports = P().EventEmitter;
})), he = /* @__PURE__ */ _(((e) => {
	e.byteLength = c, e.toByteArray = u, e.fromByteArray = p;
	for (var t = [], n = [], r = typeof Uint8Array < "u" ? Uint8Array : Array, i = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", a = 0, o = i.length; a < o; ++a) t[a] = i[a], n[i.charCodeAt(a)] = a;
	n[45] = 62, n[95] = 63;
	function s(e) {
		var t = e.length;
		if (t % 4 > 0) throw Error("Invalid string. Length must be a multiple of 4");
		var n = e.indexOf("=");
		n === -1 && (n = t);
		var r = n === t ? 0 : 4 - n % 4;
		return [n, r];
	}
	function c(e) {
		var t = s(e), n = t[0], r = t[1];
		return (n + r) * 3 / 4 - r;
	}
	function l(e, t, n) {
		return (t + n) * 3 / 4 - n;
	}
	function u(e) {
		for (var t, i = s(e), a = i[0], o = i[1], c = new r(l(e, a, o)), u = 0, d = o > 0 ? a - 4 : a, f = 0; f < d; f += 4) t = n[e.charCodeAt(f)] << 18 | n[e.charCodeAt(f + 1)] << 12 | n[e.charCodeAt(f + 2)] << 6 | n[e.charCodeAt(f + 3)], c[u++] = t >> 16 & 255, c[u++] = t >> 8 & 255, c[u++] = t & 255;
		return o === 2 && (t = n[e.charCodeAt(f)] << 2 | n[e.charCodeAt(f + 1)] >> 4, c[u++] = t & 255), o === 1 && (t = n[e.charCodeAt(f)] << 10 | n[e.charCodeAt(f + 1)] << 4 | n[e.charCodeAt(f + 2)] >> 2, c[u++] = t >> 8 & 255, c[u++] = t & 255), c;
	}
	function d(e) {
		return t[e >> 18 & 63] + t[e >> 12 & 63] + t[e >> 6 & 63] + t[e & 63];
	}
	function f(e, t, n) {
		for (var r, i = [], a = t; a < n; a += 3) r = (e[a] << 16 & 16711680) + (e[a + 1] << 8 & 65280) + (e[a + 2] & 255), i.push(d(r));
		return i.join("");
	}
	function p(e) {
		for (var n, r = e.length, i = r % 3, a = [], o = 16383, s = 0, c = r - i; s < c; s += o) a.push(f(e, s, s + o > c ? c : s + o));
		return i === 1 ? (n = e[r - 1], a.push(t[n >> 2] + t[n << 4 & 63] + "==")) : i === 2 && (n = (e[r - 2] << 8) + e[r - 1], a.push(t[n >> 10] + t[n >> 4 & 63] + t[n << 2 & 63] + "=")), a.join("");
	}
})), ge = /* @__PURE__ */ _(((e) => {
	e.read = function(e, t, n, r, i) {
		var a, o, s = i * 8 - r - 1, c = (1 << s) - 1, l = c >> 1, u = -7, d = n ? i - 1 : 0, f = n ? -1 : 1, p = e[t + d];
		for (d += f, a = p & (1 << -u) - 1, p >>= -u, u += s; u > 0; a = a * 256 + e[t + d], d += f, u -= 8);
		for (o = a & (1 << -u) - 1, a >>= -u, u += r; u > 0; o = o * 256 + e[t + d], d += f, u -= 8);
		if (a === 0) a = 1 - l;
		else if (a === c) return o ? NaN : (p ? -1 : 1) * Infinity;
		else o += 2 ** r, a -= l;
		return (p ? -1 : 1) * o * 2 ** (a - r);
	}, e.write = function(e, t, n, r, i, a) {
		var o, s, c, l = a * 8 - i - 1, u = (1 << l) - 1, d = u >> 1, f = i === 23 ? 2 ** -24 - 2 ** -77 : 0, p = r ? 0 : a - 1, m = r ? 1 : -1, h = +(t < 0 || t === 0 && 1 / t < 0);
		for (t = Math.abs(t), isNaN(t) || t === Infinity ? (s = +!!isNaN(t), o = u) : (o = Math.floor(Math.log(t) / Math.LN2), t * (c = 2 ** -o) < 1 && (o--, c *= 2), o + d >= 1 ? t += f / c : t += f * 2 ** (1 - d), t * c >= 2 && (o++, c /= 2), o + d >= u ? (s = 0, o = u) : o + d >= 1 ? (s = (t * c - 1) * 2 ** i, o += d) : (s = t * 2 ** (d - 1) * 2 ** i, o = 0)); i >= 8; e[n + p] = s & 255, p += m, s /= 256, i -= 8);
		for (o = o << i | s, l += i; l > 0; e[n + p] = o & 255, p += m, o /= 256, l -= 8);
		e[n + p - m] |= h * 128;
	};
})), _e = /* @__PURE__ */ _(((e) => {
	var t = he(), n = ge(), r = typeof Symbol == "function" && typeof Symbol.for == "function" ? Symbol.for("nodejs.util.inspect.custom") : null;
	e.Buffer = s, e.SlowBuffer = v, e.INSPECT_MAX_BYTES = 50;
	var i = 2147483647;
	e.kMaxLength = i, s.TYPED_ARRAY_SUPPORT = a(), !s.TYPED_ARRAY_SUPPORT && typeof console < "u" && typeof console.error == "function" && console.error("This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support.");
	function a() {
		try {
			var e = /* @__PURE__ */ new Uint8Array(1), t = { foo: function() {
				return 42;
			} };
			return Object.setPrototypeOf(t, Uint8Array.prototype), Object.setPrototypeOf(e, t), e.foo() === 42;
		} catch {
			return !1;
		}
	}
	Object.defineProperty(s.prototype, "parent", {
		enumerable: !0,
		get: function() {
			if (s.isBuffer(this)) return this.buffer;
		}
	}), Object.defineProperty(s.prototype, "offset", {
		enumerable: !0,
		get: function() {
			if (s.isBuffer(this)) return this.byteOffset;
		}
	});
	function o(e) {
		if (e > i) throw RangeError("The value \"" + e + "\" is invalid for option \"size\"");
		var t = new Uint8Array(e);
		return Object.setPrototypeOf(t, s.prototype), t;
	}
	function s(e, t, n) {
		if (typeof e == "number") {
			if (typeof t == "string") throw TypeError("The \"string\" argument must be of type string. Received type number");
			return d(e);
		}
		return c(e, t, n);
	}
	s.poolSize = 8192;
	function c(e, t, n) {
		if (typeof e == "string") return f(e, t);
		if (ArrayBuffer.isView(e)) return m(e);
		if (e == null) throw TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof e);
		if (oe(e, ArrayBuffer) || e && oe(e.buffer, ArrayBuffer) || typeof SharedArrayBuffer < "u" && (oe(e, SharedArrayBuffer) || e && oe(e.buffer, SharedArrayBuffer))) return h(e, t, n);
		if (typeof e == "number") throw TypeError("The \"value\" argument must not be of type number. Received type number");
		var r = e.valueOf && e.valueOf();
		if (r != null && r !== e) return s.from(r, t, n);
		var i = g(e);
		if (i) return i;
		if (typeof Symbol < "u" && Symbol.toPrimitive != null && typeof e[Symbol.toPrimitive] == "function") return s.from(e[Symbol.toPrimitive]("string"), t, n);
		throw TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof e);
	}
	s.from = function(e, t, n) {
		return c(e, t, n);
	}, Object.setPrototypeOf(s.prototype, Uint8Array.prototype), Object.setPrototypeOf(s, Uint8Array);
	function l(e) {
		if (typeof e != "number") throw TypeError("\"size\" argument must be of type number");
		if (e < 0) throw RangeError("The value \"" + e + "\" is invalid for option \"size\"");
	}
	function u(e, t, n) {
		return l(e), e <= 0 || t === void 0 ? o(e) : typeof n == "string" ? o(e).fill(t, n) : o(e).fill(t);
	}
	s.alloc = function(e, t, n) {
		return u(e, t, n);
	};
	function d(e) {
		return l(e), o(e < 0 ? 0 : _(e) | 0);
	}
	s.allocUnsafe = function(e) {
		return d(e);
	}, s.allocUnsafeSlow = function(e) {
		return d(e);
	};
	function f(e, t) {
		if ((typeof t != "string" || t === "") && (t = "utf8"), !s.isEncoding(t)) throw TypeError("Unknown encoding: " + t);
		var n = y(e, t) | 0, r = o(n), i = r.write(e, t);
		return i !== n && (r = r.slice(0, i)), r;
	}
	function p(e) {
		for (var t = e.length < 0 ? 0 : _(e.length) | 0, n = o(t), r = 0; r < t; r += 1) n[r] = e[r] & 255;
		return n;
	}
	function m(e) {
		if (oe(e, Uint8Array)) {
			var t = new Uint8Array(e);
			return h(t.buffer, t.byteOffset, t.byteLength);
		}
		return p(e);
	}
	function h(e, t, n) {
		if (t < 0 || e.byteLength < t) throw RangeError("\"offset\" is outside of buffer bounds");
		if (e.byteLength < t + (n || 0)) throw RangeError("\"length\" is outside of buffer bounds");
		var r = t === void 0 && n === void 0 ? new Uint8Array(e) : n === void 0 ? new Uint8Array(e, t) : new Uint8Array(e, t, n);
		return Object.setPrototypeOf(r, s.prototype), r;
	}
	function g(e) {
		if (s.isBuffer(e)) {
			var t = _(e.length) | 0, n = o(t);
			return n.length === 0 || e.copy(n, 0, 0, t), n;
		}
		if (e.length !== void 0) return typeof e.length != "number" || se(e.length) ? o(0) : p(e);
		if (e.type === "Buffer" && Array.isArray(e.data)) return p(e.data);
	}
	function _(e) {
		if (e >= i) throw RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + i.toString(16) + " bytes");
		return e | 0;
	}
	function v(e) {
		return +e != e && (e = 0), s.alloc(+e);
	}
	s.isBuffer = function(e) {
		return e != null && e._isBuffer === !0 && e !== s.prototype;
	}, s.compare = function(e, t) {
		if (oe(e, Uint8Array) && (e = s.from(e, e.offset, e.byteLength)), oe(t, Uint8Array) && (t = s.from(t, t.offset, t.byteLength)), !s.isBuffer(e) || !s.isBuffer(t)) throw TypeError("The \"buf1\", \"buf2\" arguments must be one of type Buffer or Uint8Array");
		if (e === t) return 0;
		for (var n = e.length, r = t.length, i = 0, a = Math.min(n, r); i < a; ++i) if (e[i] !== t[i]) {
			n = e[i], r = t[i];
			break;
		}
		return n < r ? -1 : +(r < n);
	}, s.isEncoding = function(e) {
		switch (String(e).toLowerCase()) {
			case "hex":
			case "utf8":
			case "utf-8":
			case "ascii":
			case "latin1":
			case "binary":
			case "base64":
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le": return !0;
			default: return !1;
		}
	}, s.concat = function(e, t) {
		if (!Array.isArray(e)) throw TypeError("\"list\" argument must be an Array of Buffers");
		if (e.length === 0) return s.alloc(0);
		var n;
		if (t === void 0) for (t = 0, n = 0; n < e.length; ++n) t += e[n].length;
		var r = s.allocUnsafe(t), i = 0;
		for (n = 0; n < e.length; ++n) {
			var a = e[n];
			if (oe(a, Uint8Array)) i + a.length > r.length ? s.from(a).copy(r, i) : Uint8Array.prototype.set.call(r, a, i);
			else if (s.isBuffer(a)) a.copy(r, i);
			else throw TypeError("\"list\" argument must be an Array of Buffers");
			i += a.length;
		}
		return r;
	};
	function y(e, t) {
		if (s.isBuffer(e)) return e.length;
		if (ArrayBuffer.isView(e) || oe(e, ArrayBuffer)) return e.byteLength;
		if (typeof e != "string") throw TypeError("The \"string\" argument must be one of type string, Buffer, or ArrayBuffer. Received type " + typeof e);
		var n = e.length, r = arguments.length > 2 && arguments[2] === !0;
		if (!r && n === 0) return 0;
		for (var i = !1;;) switch (t) {
			case "ascii":
			case "latin1":
			case "binary": return n;
			case "utf8":
			case "utf-8": return ne(e).length;
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le": return n * 2;
			case "hex": return n >>> 1;
			case "base64": return ae(e).length;
			default:
				if (i) return r ? -1 : ne(e).length;
				t = ("" + t).toLowerCase(), i = !0;
		}
	}
	s.byteLength = y;
	function b(e, t, n) {
		var r = !1;
		if ((t === void 0 || t < 0) && (t = 0), t > this.length || ((n === void 0 || n > this.length) && (n = this.length), n <= 0) || (n >>>= 0, t >>>= 0, n <= t)) return "";
		for (e || (e = "utf8");;) switch (e) {
			case "hex": return F(this, t, n);
			case "utf8":
			case "utf-8": return A(this, t, n);
			case "ascii": return N(this, t, n);
			case "latin1":
			case "binary": return P(this, t, n);
			case "base64": return k(this, t, n);
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le": return I(this, t, n);
			default:
				if (r) throw TypeError("Unknown encoding: " + e);
				e = (e + "").toLowerCase(), r = !0;
		}
	}
	s.prototype._isBuffer = !0;
	function x(e, t, n) {
		var r = e[t];
		e[t] = e[n], e[n] = r;
	}
	s.prototype.swap16 = function() {
		var e = this.length;
		if (e % 2 != 0) throw RangeError("Buffer size must be a multiple of 16-bits");
		for (var t = 0; t < e; t += 2) x(this, t, t + 1);
		return this;
	}, s.prototype.swap32 = function() {
		var e = this.length;
		if (e % 4 != 0) throw RangeError("Buffer size must be a multiple of 32-bits");
		for (var t = 0; t < e; t += 4) x(this, t, t + 3), x(this, t + 1, t + 2);
		return this;
	}, s.prototype.swap64 = function() {
		var e = this.length;
		if (e % 8 != 0) throw RangeError("Buffer size must be a multiple of 64-bits");
		for (var t = 0; t < e; t += 8) x(this, t, t + 7), x(this, t + 1, t + 6), x(this, t + 2, t + 5), x(this, t + 3, t + 4);
		return this;
	}, s.prototype.toString = function() {
		var e = this.length;
		return e === 0 ? "" : arguments.length === 0 ? A(this, 0, e) : b.apply(this, arguments);
	}, s.prototype.toLocaleString = s.prototype.toString, s.prototype.equals = function(e) {
		if (!s.isBuffer(e)) throw TypeError("Argument must be a Buffer");
		return this === e || s.compare(this, e) === 0;
	}, s.prototype.inspect = function() {
		var t = "", n = e.INSPECT_MAX_BYTES;
		return t = this.toString("hex", 0, n).replace(/(.{2})/g, "$1 ").trim(), this.length > n && (t += " ... "), "<Buffer " + t + ">";
	}, r && (s.prototype[r] = s.prototype.inspect), s.prototype.compare = function(e, t, n, r, i) {
		if (oe(e, Uint8Array) && (e = s.from(e, e.offset, e.byteLength)), !s.isBuffer(e)) throw TypeError("The \"target\" argument must be one of type Buffer or Uint8Array. Received type " + typeof e);
		if (t === void 0 && (t = 0), n === void 0 && (n = e ? e.length : 0), r === void 0 && (r = 0), i === void 0 && (i = this.length), t < 0 || n > e.length || r < 0 || i > this.length) throw RangeError("out of range index");
		if (r >= i && t >= n) return 0;
		if (r >= i) return -1;
		if (t >= n) return 1;
		if (t >>>= 0, n >>>= 0, r >>>= 0, i >>>= 0, this === e) return 0;
		for (var a = i - r, o = n - t, c = Math.min(a, o), l = this.slice(r, i), u = e.slice(t, n), d = 0; d < c; ++d) if (l[d] !== u[d]) {
			a = l[d], o = u[d];
			break;
		}
		return a < o ? -1 : +(o < a);
	};
	function S(e, t, n, r, i) {
		if (e.length === 0) return -1;
		if (typeof n == "string" ? (r = n, n = 0) : n > 2147483647 ? n = 2147483647 : n < -2147483648 && (n = -2147483648), n = +n, se(n) && (n = i ? 0 : e.length - 1), n < 0 && (n = e.length + n), n >= e.length) {
			if (i) return -1;
			n = e.length - 1;
		} else if (n < 0) {
			if (i) n = 0;
			else return -1;
		}
		if (typeof t == "string" && (t = s.from(t, r)), s.isBuffer(t)) return t.length === 0 ? -1 : C(e, t, n, r, i);
		if (typeof t == "number") return t &= 255, typeof Uint8Array.prototype.indexOf == "function" ? i ? Uint8Array.prototype.indexOf.call(e, t, n) : Uint8Array.prototype.lastIndexOf.call(e, t, n) : C(e, [t], n, r, i);
		throw TypeError("val must be string, number or Buffer");
	}
	function C(e, t, n, r, i) {
		var a = 1, o = e.length, s = t.length;
		if (r !== void 0 && (r = String(r).toLowerCase(), r === "ucs2" || r === "ucs-2" || r === "utf16le" || r === "utf-16le")) {
			if (e.length < 2 || t.length < 2) return -1;
			a = 2, o /= 2, s /= 2, n /= 2;
		}
		function c(e, t) {
			return a === 1 ? e[t] : e.readUInt16BE(t * a);
		}
		var l;
		if (i) {
			var u = -1;
			for (l = n; l < o; l++) if (c(e, l) === c(t, u === -1 ? 0 : l - u)) {
				if (u === -1 && (u = l), l - u + 1 === s) return u * a;
			} else u !== -1 && (l -= l - u), u = -1;
		} else for (n + s > o && (n = o - s), l = n; l >= 0; l--) {
			for (var d = !0, f = 0; f < s; f++) if (c(e, l + f) !== c(t, f)) {
				d = !1;
				break;
			}
			if (d) return l;
		}
		return -1;
	}
	s.prototype.includes = function(e, t, n) {
		return this.indexOf(e, t, n) !== -1;
	}, s.prototype.indexOf = function(e, t, n) {
		return S(this, e, t, n, !0);
	}, s.prototype.lastIndexOf = function(e, t, n) {
		return S(this, e, t, n, !1);
	};
	function w(e, t, n, r) {
		n = Number(n) || 0;
		var i = e.length - n;
		r ? (r = Number(r), r > i && (r = i)) : r = i;
		var a = t.length;
		r > a / 2 && (r = a / 2);
		for (var o = 0; o < r; ++o) {
			var s = parseInt(t.substr(o * 2, 2), 16);
			if (se(s)) return o;
			e[n + o] = s;
		}
		return o;
	}
	function T(e, t, n, r) {
		return H(ne(t, e.length - n), e, n, r);
	}
	function E(e, t, n, r) {
		return H(re(t), e, n, r);
	}
	function D(e, t, n, r) {
		return H(ae(t), e, n, r);
	}
	function O(e, t, n, r) {
		return H(ie(t, e.length - n), e, n, r);
	}
	s.prototype.write = function(e, t, n, r) {
		if (t === void 0) r = "utf8", n = this.length, t = 0;
		else if (n === void 0 && typeof t == "string") r = t, n = this.length, t = 0;
		else if (isFinite(t)) t >>>= 0, isFinite(n) ? (n >>>= 0, r === void 0 && (r = "utf8")) : (r = n, n = void 0);
		else throw Error("Buffer.write(string, encoding, offset[, length]) is no longer supported");
		var i = this.length - t;
		if ((n === void 0 || n > i) && (n = i), e.length > 0 && (n < 0 || t < 0) || t > this.length) throw RangeError("Attempt to write outside buffer bounds");
		r || (r = "utf8");
		for (var a = !1;;) switch (r) {
			case "hex": return w(this, e, t, n);
			case "utf8":
			case "utf-8": return T(this, e, t, n);
			case "ascii":
			case "latin1":
			case "binary": return E(this, e, t, n);
			case "base64": return D(this, e, t, n);
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le": return O(this, e, t, n);
			default:
				if (a) throw TypeError("Unknown encoding: " + r);
				r = ("" + r).toLowerCase(), a = !0;
		}
	}, s.prototype.toJSON = function() {
		return {
			type: "Buffer",
			data: Array.prototype.slice.call(this._arr || this, 0)
		};
	};
	function k(e, n, r) {
		return n === 0 && r === e.length ? t.fromByteArray(e) : t.fromByteArray(e.slice(n, r));
	}
	function A(e, t, n) {
		n = Math.min(e.length, n);
		for (var r = [], i = t; i < n;) {
			var a = e[i], o = null, s = a > 239 ? 4 : a > 223 ? 3 : a > 191 ? 2 : 1;
			if (i + s <= n) {
				var c, l, u, d;
				switch (s) {
					case 1:
						a < 128 && (o = a);
						break;
					case 2:
						c = e[i + 1], (c & 192) == 128 && (d = (a & 31) << 6 | c & 63, d > 127 && (o = d));
						break;
					case 3:
						c = e[i + 1], l = e[i + 2], (c & 192) == 128 && (l & 192) == 128 && (d = (a & 15) << 12 | (c & 63) << 6 | l & 63, d > 2047 && (d < 55296 || d > 57343) && (o = d));
						break;
					case 4: c = e[i + 1], l = e[i + 2], u = e[i + 3], (c & 192) == 128 && (l & 192) == 128 && (u & 192) == 128 && (d = (a & 15) << 18 | (c & 63) << 12 | (l & 63) << 6 | u & 63, d > 65535 && d < 1114112 && (o = d));
				}
			}
			o === null ? (o = 65533, s = 1) : o > 65535 && (o -= 65536, r.push(o >>> 10 & 1023 | 55296), o = 56320 | o & 1023), r.push(o), i += s;
		}
		return M(r);
	}
	var j = 4096;
	function M(e) {
		var t = e.length;
		if (t <= j) return String.fromCharCode.apply(String, e);
		for (var n = "", r = 0; r < t;) n += String.fromCharCode.apply(String, e.slice(r, r += j));
		return n;
	}
	function N(e, t, n) {
		var r = "";
		n = Math.min(e.length, n);
		for (var i = t; i < n; ++i) r += String.fromCharCode(e[i] & 127);
		return r;
	}
	function P(e, t, n) {
		var r = "";
		n = Math.min(e.length, n);
		for (var i = t; i < n; ++i) r += String.fromCharCode(e[i]);
		return r;
	}
	function F(e, t, n) {
		var r = e.length;
		(!t || t < 0) && (t = 0), (!n || n < 0 || n > r) && (n = r);
		for (var i = "", a = t; a < n; ++a) i += ce[e[a]];
		return i;
	}
	function I(e, t, n) {
		for (var r = e.slice(t, n), i = "", a = 0; a < r.length - 1; a += 2) i += String.fromCharCode(r[a] + r[a + 1] * 256);
		return i;
	}
	s.prototype.slice = function(e, t) {
		var n = this.length;
		e = ~~e, t = t === void 0 ? n : ~~t, e < 0 ? (e += n, e < 0 && (e = 0)) : e > n && (e = n), t < 0 ? (t += n, t < 0 && (t = 0)) : t > n && (t = n), t < e && (t = e);
		var r = this.subarray(e, t);
		return Object.setPrototypeOf(r, s.prototype), r;
	};
	function L(e, t, n) {
		if (e % 1 != 0 || e < 0) throw RangeError("offset is not uint");
		if (e + t > n) throw RangeError("Trying to access beyond buffer length");
	}
	s.prototype.readUintLE = s.prototype.readUIntLE = function(e, t, n) {
		e >>>= 0, t >>>= 0, n || L(e, t, this.length);
		for (var r = this[e], i = 1, a = 0; ++a < t && (i *= 256);) r += this[e + a] * i;
		return r;
	}, s.prototype.readUintBE = s.prototype.readUIntBE = function(e, t, n) {
		e >>>= 0, t >>>= 0, n || L(e, t, this.length);
		for (var r = this[e + --t], i = 1; t > 0 && (i *= 256);) r += this[e + --t] * i;
		return r;
	}, s.prototype.readUint8 = s.prototype.readUInt8 = function(e, t) {
		return e >>>= 0, t || L(e, 1, this.length), this[e];
	}, s.prototype.readUint16LE = s.prototype.readUInt16LE = function(e, t) {
		return e >>>= 0, t || L(e, 2, this.length), this[e] | this[e + 1] << 8;
	}, s.prototype.readUint16BE = s.prototype.readUInt16BE = function(e, t) {
		return e >>>= 0, t || L(e, 2, this.length), this[e] << 8 | this[e + 1];
	}, s.prototype.readUint32LE = s.prototype.readUInt32LE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), (this[e] | this[e + 1] << 8 | this[e + 2] << 16) + this[e + 3] * 16777216;
	}, s.prototype.readUint32BE = s.prototype.readUInt32BE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), this[e] * 16777216 + (this[e + 1] << 16 | this[e + 2] << 8 | this[e + 3]);
	}, s.prototype.readIntLE = function(e, t, n) {
		e >>>= 0, t >>>= 0, n || L(e, t, this.length);
		for (var r = this[e], i = 1, a = 0; ++a < t && (i *= 256);) r += this[e + a] * i;
		return i *= 128, r >= i && (r -= 2 ** (8 * t)), r;
	}, s.prototype.readIntBE = function(e, t, n) {
		e >>>= 0, t >>>= 0, n || L(e, t, this.length);
		for (var r = t, i = 1, a = this[e + --r]; r > 0 && (i *= 256);) a += this[e + --r] * i;
		return i *= 128, a >= i && (a -= 2 ** (8 * t)), a;
	}, s.prototype.readInt8 = function(e, t) {
		return e >>>= 0, t || L(e, 1, this.length), this[e] & 128 ? (255 - this[e] + 1) * -1 : this[e];
	}, s.prototype.readInt16LE = function(e, t) {
		e >>>= 0, t || L(e, 2, this.length);
		var n = this[e] | this[e + 1] << 8;
		return n & 32768 ? n | 4294901760 : n;
	}, s.prototype.readInt16BE = function(e, t) {
		e >>>= 0, t || L(e, 2, this.length);
		var n = this[e + 1] | this[e] << 8;
		return n & 32768 ? n | 4294901760 : n;
	}, s.prototype.readInt32LE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), this[e] | this[e + 1] << 8 | this[e + 2] << 16 | this[e + 3] << 24;
	}, s.prototype.readInt32BE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), this[e] << 24 | this[e + 1] << 16 | this[e + 2] << 8 | this[e + 3];
	}, s.prototype.readFloatLE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), n.read(this, e, !0, 23, 4);
	}, s.prototype.readFloatBE = function(e, t) {
		return e >>>= 0, t || L(e, 4, this.length), n.read(this, e, !1, 23, 4);
	}, s.prototype.readDoubleLE = function(e, t) {
		return e >>>= 0, t || L(e, 8, this.length), n.read(this, e, !0, 52, 8);
	}, s.prototype.readDoubleBE = function(e, t) {
		return e >>>= 0, t || L(e, 8, this.length), n.read(this, e, !1, 52, 8);
	};
	function R(e, t, n, r, i, a) {
		if (!s.isBuffer(e)) throw TypeError("\"buffer\" argument must be a Buffer instance");
		if (t > i || t < a) throw RangeError("\"value\" argument is out of bounds");
		if (n + r > e.length) throw RangeError("Index out of range");
	}
	s.prototype.writeUintLE = s.prototype.writeUIntLE = function(e, t, n, r) {
		if (e = +e, t >>>= 0, n >>>= 0, !r) {
			var i = 2 ** (8 * n) - 1;
			R(this, e, t, n, i, 0);
		}
		var a = 1, o = 0;
		for (this[t] = e & 255; ++o < n && (a *= 256);) this[t + o] = e / a & 255;
		return t + n;
	}, s.prototype.writeUintBE = s.prototype.writeUIntBE = function(e, t, n, r) {
		if (e = +e, t >>>= 0, n >>>= 0, !r) {
			var i = 2 ** (8 * n) - 1;
			R(this, e, t, n, i, 0);
		}
		var a = n - 1, o = 1;
		for (this[t + a] = e & 255; --a >= 0 && (o *= 256);) this[t + a] = e / o & 255;
		return t + n;
	}, s.prototype.writeUint8 = s.prototype.writeUInt8 = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 1, 255, 0), this[t] = e & 255, t + 1;
	}, s.prototype.writeUint16LE = s.prototype.writeUInt16LE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 2, 65535, 0), this[t] = e & 255, this[t + 1] = e >>> 8, t + 2;
	}, s.prototype.writeUint16BE = s.prototype.writeUInt16BE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 2, 65535, 0), this[t] = e >>> 8, this[t + 1] = e & 255, t + 2;
	}, s.prototype.writeUint32LE = s.prototype.writeUInt32LE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 4, 4294967295, 0), this[t + 3] = e >>> 24, this[t + 2] = e >>> 16, this[t + 1] = e >>> 8, this[t] = e & 255, t + 4;
	}, s.prototype.writeUint32BE = s.prototype.writeUInt32BE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 4, 4294967295, 0), this[t] = e >>> 24, this[t + 1] = e >>> 16, this[t + 2] = e >>> 8, this[t + 3] = e & 255, t + 4;
	}, s.prototype.writeIntLE = function(e, t, n, r) {
		if (e = +e, t >>>= 0, !r) {
			var i = 2 ** (8 * n - 1);
			R(this, e, t, n, i - 1, -i);
		}
		var a = 0, o = 1, s = 0;
		for (this[t] = e & 255; ++a < n && (o *= 256);) e < 0 && s === 0 && this[t + a - 1] !== 0 && (s = 1), this[t + a] = (e / o | 0) - s & 255;
		return t + n;
	}, s.prototype.writeIntBE = function(e, t, n, r) {
		if (e = +e, t >>>= 0, !r) {
			var i = 2 ** (8 * n - 1);
			R(this, e, t, n, i - 1, -i);
		}
		var a = n - 1, o = 1, s = 0;
		for (this[t + a] = e & 255; --a >= 0 && (o *= 256);) e < 0 && s === 0 && this[t + a + 1] !== 0 && (s = 1), this[t + a] = (e / o | 0) - s & 255;
		return t + n;
	}, s.prototype.writeInt8 = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 1, 127, -128), e < 0 && (e = 255 + e + 1), this[t] = e & 255, t + 1;
	}, s.prototype.writeInt16LE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 2, 32767, -32768), this[t] = e & 255, this[t + 1] = e >>> 8, t + 2;
	}, s.prototype.writeInt16BE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 2, 32767, -32768), this[t] = e >>> 8, this[t + 1] = e & 255, t + 2;
	}, s.prototype.writeInt32LE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 4, 2147483647, -2147483648), this[t] = e & 255, this[t + 1] = e >>> 8, this[t + 2] = e >>> 16, this[t + 3] = e >>> 24, t + 4;
	}, s.prototype.writeInt32BE = function(e, t, n) {
		return e = +e, t >>>= 0, n || R(this, e, t, 4, 2147483647, -2147483648), e < 0 && (e = 4294967295 + e + 1), this[t] = e >>> 24, this[t + 1] = e >>> 16, this[t + 2] = e >>> 8, this[t + 3] = e & 255, t + 4;
	};
	function z(e, t, n, r, i, a) {
		if (n + r > e.length || n < 0) throw RangeError("Index out of range");
	}
	function B(e, t, r, i, a) {
		return t = +t, r >>>= 0, a || z(e, t, r, 4, 34028234663852886e22, -34028234663852886e22), n.write(e, t, r, i, 23, 4), r + 4;
	}
	s.prototype.writeFloatLE = function(e, t, n) {
		return B(this, e, t, !0, n);
	}, s.prototype.writeFloatBE = function(e, t, n) {
		return B(this, e, t, !1, n);
	};
	function ee(e, t, r, i, a) {
		return t = +t, r >>>= 0, a || z(e, t, r, 8, 17976931348623157e292, -17976931348623157e292), n.write(e, t, r, i, 52, 8), r + 8;
	}
	s.prototype.writeDoubleLE = function(e, t, n) {
		return ee(this, e, t, !0, n);
	}, s.prototype.writeDoubleBE = function(e, t, n) {
		return ee(this, e, t, !1, n);
	}, s.prototype.copy = function(e, t, n, r) {
		if (!s.isBuffer(e)) throw TypeError("argument should be a Buffer");
		if (n || (n = 0), !r && r !== 0 && (r = this.length), t >= e.length && (t = e.length), t || (t = 0), r > 0 && r < n && (r = n), r === n || e.length === 0 || this.length === 0) return 0;
		if (t < 0) throw RangeError("targetStart out of bounds");
		if (n < 0 || n >= this.length) throw RangeError("Index out of range");
		if (r < 0) throw RangeError("sourceEnd out of bounds");
		r > this.length && (r = this.length), e.length - t < r - n && (r = e.length - t + n);
		var i = r - n;
		return this === e && typeof Uint8Array.prototype.copyWithin == "function" ? this.copyWithin(t, n, r) : Uint8Array.prototype.set.call(e, this.subarray(n, r), t), i;
	}, s.prototype.fill = function(e, t, n, r) {
		if (typeof e == "string") {
			if (typeof t == "string" ? (r = t, t = 0, n = this.length) : typeof n == "string" && (r = n, n = this.length), r !== void 0 && typeof r != "string") throw TypeError("encoding must be a string");
			if (typeof r == "string" && !s.isEncoding(r)) throw TypeError("Unknown encoding: " + r);
			if (e.length === 1) {
				var i = e.charCodeAt(0);
				(r === "utf8" && i < 128 || r === "latin1") && (e = i);
			}
		} else typeof e == "number" ? e &= 255 : typeof e == "boolean" && (e = Number(e));
		if (t < 0 || this.length < t || this.length < n) throw RangeError("Out of range index");
		if (n <= t) return this;
		t >>>= 0, n = n === void 0 ? this.length : n >>> 0, e || (e = 0);
		var a;
		if (typeof e == "number") for (a = t; a < n; ++a) this[a] = e;
		else {
			var o = s.isBuffer(e) ? e : s.from(e, r), c = o.length;
			if (c === 0) throw TypeError("The value \"" + e + "\" is invalid for argument \"value\"");
			for (a = 0; a < n - t; ++a) this[a + t] = o[a % c];
		}
		return this;
	};
	var te = /[^+/0-9A-Za-z-_]/g;
	function V(e) {
		if (e = e.split("=")[0], e = e.trim().replace(te, ""), e.length < 2) return "";
		for (; e.length % 4 != 0;) e += "=";
		return e;
	}
	function ne(e, t) {
		t = t || Infinity;
		for (var n, r = e.length, i = null, a = [], o = 0; o < r; ++o) {
			if (n = e.charCodeAt(o), n > 55295 && n < 57344) {
				if (!i) {
					if (n > 56319 || o + 1 === r) {
						(t -= 3) > -1 && a.push(239, 191, 189);
						continue;
					}
					i = n;
					continue;
				}
				if (n < 56320) {
					(t -= 3) > -1 && a.push(239, 191, 189), i = n;
					continue;
				}
				n = (i - 55296 << 10 | n - 56320) + 65536;
			} else i && (t -= 3) > -1 && a.push(239, 191, 189);
			if (i = null, n < 128) {
				if (--t < 0) break;
				a.push(n);
			} else if (n < 2048) {
				if ((t -= 2) < 0) break;
				a.push(n >> 6 | 192, n & 63 | 128);
			} else if (n < 65536) {
				if ((t -= 3) < 0) break;
				a.push(n >> 12 | 224, n >> 6 & 63 | 128, n & 63 | 128);
			} else if (n < 1114112) {
				if ((t -= 4) < 0) break;
				a.push(n >> 18 | 240, n >> 12 & 63 | 128, n >> 6 & 63 | 128, n & 63 | 128);
			} else throw Error("Invalid code point");
		}
		return a;
	}
	function re(e) {
		for (var t = [], n = 0; n < e.length; ++n) t.push(e.charCodeAt(n) & 255);
		return t;
	}
	function ie(e, t) {
		for (var n, r, i, a = [], o = 0; o < e.length && !((t -= 2) < 0); ++o) n = e.charCodeAt(o), r = n >> 8, i = n % 256, a.push(i), a.push(r);
		return a;
	}
	function ae(e) {
		return t.toByteArray(V(e));
	}
	function H(e, t, n, r) {
		for (var i = 0; i < r && !(i + n >= t.length || i >= e.length); ++i) t[i + n] = e[i];
		return i;
	}
	function oe(e, t) {
		return e instanceof t || e != null && e.constructor != null && e.constructor.name != null && e.constructor.name === t.name;
	}
	function se(e) {
		return e !== e;
	}
	var ce = (function() {
		for (var e = "0123456789abcdef", t = Array(256), n = 0; n < 16; ++n) for (var r = n * 16, i = 0; i < 16; ++i) t[r + i] = e[n] + e[i];
		return t;
	})();
})), ve = /* @__PURE__ */ _(((e, t) => {
	t.exports = function() {
		if (typeof Symbol != "function" || typeof Object.getOwnPropertySymbols != "function") return !1;
		if (typeof Symbol.iterator == "symbol") return !0;
		var e = {}, t = Symbol("test"), n = Object(t);
		if (typeof t == "string" || Object.prototype.toString.call(t) !== "[object Symbol]" || Object.prototype.toString.call(n) !== "[object Symbol]") return !1;
		var r = 42;
		for (var i in e[t] = r, e) return !1;
		if (typeof Object.keys == "function" && Object.keys(e).length !== 0 || typeof Object.getOwnPropertyNames == "function" && Object.getOwnPropertyNames(e).length !== 0) return !1;
		var a = Object.getOwnPropertySymbols(e);
		if (a.length !== 1 || a[0] !== t || !Object.prototype.propertyIsEnumerable.call(e, t)) return !1;
		if (typeof Object.getOwnPropertyDescriptor == "function") {
			var o = Object.getOwnPropertyDescriptor(e, t);
			if (o.value !== r || o.enumerable !== !0) return !1;
		}
		return !0;
	};
})), ye = /* @__PURE__ */ _(((e, t) => {
	var n = ve();
	t.exports = function() {
		return n() && !!Symbol.toStringTag;
	};
})), be = /* @__PURE__ */ _(((e, t) => {
	t.exports = Object;
})), xe = /* @__PURE__ */ _(((e, t) => {
	t.exports = Error;
})), Se = /* @__PURE__ */ _(((e, t) => {
	t.exports = EvalError;
})), Ce = /* @__PURE__ */ _(((e, t) => {
	t.exports = RangeError;
})), we = /* @__PURE__ */ _(((e, t) => {
	t.exports = ReferenceError;
})), Te = /* @__PURE__ */ _(((e, t) => {
	t.exports = SyntaxError;
})), Ee = /* @__PURE__ */ _(((e, t) => {
	t.exports = TypeError;
})), De = /* @__PURE__ */ _(((e, t) => {
	t.exports = URIError;
})), Oe = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.abs;
})), ke = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.floor;
})), Ae = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.max;
})), je = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.min;
})), Me = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.pow;
})), Ne = /* @__PURE__ */ _(((e, t) => {
	t.exports = Math.round;
})), Pe = /* @__PURE__ */ _(((e, t) => {
	t.exports = Number.isNaN || function(e) {
		return e !== e;
	};
})), Fe = /* @__PURE__ */ _(((e, t) => {
	var n = Pe();
	t.exports = function(e) {
		return n(e) || e === 0 ? e : e < 0 ? -1 : 1;
	};
})), Ie = /* @__PURE__ */ _(((e, t) => {
	t.exports = Object.getOwnPropertyDescriptor;
})), Le = /* @__PURE__ */ _(((e, t) => {
	var n = Ie();
	if (n) try {
		n([], "length");
	} catch {
		n = null;
	}
	t.exports = n;
})), Re = /* @__PURE__ */ _(((e, t) => {
	var n = Object.defineProperty || !1;
	if (n) try {
		n({}, "a", { value: 1 });
	} catch {
		n = !1;
	}
	t.exports = n;
})), ze = /* @__PURE__ */ _(((e, t) => {
	var n = typeof Symbol < "u" && Symbol, r = ve();
	t.exports = function() {
		return typeof n != "function" || typeof Symbol != "function" || typeof n("foo") != "symbol" || typeof Symbol("bar") != "symbol" ? !1 : r();
	};
})), Be = /* @__PURE__ */ _(((e, t) => {
	t.exports = typeof Reflect < "u" && Reflect.getPrototypeOf || null;
})), Ve = /* @__PURE__ */ _(((e, t) => {
	t.exports = be().getPrototypeOf || null;
})), He = /* @__PURE__ */ _(((e, t) => {
	var n = Object.prototype.toString, r = Math.max, i = "[object Function]", a = function(e, t) {
		for (var n = [], r = 0; r < e.length; r += 1) n[r] = e[r];
		for (var i = 0; i < t.length; i += 1) n[i + e.length] = t[i];
		return n;
	}, o = function(e, t) {
		for (var n = [], r = t || 0, i = 0; r < e.length; r += 1, i += 1) n[i] = e[r];
		return n;
	}, s = function(e, t) {
		for (var n = "", r = 0; r < e.length; r += 1) n += e[r], r + 1 < e.length && (n += t);
		return n;
	};
	t.exports = function(e) {
		var t = this;
		if (typeof t != "function" || n.apply(t) !== i) throw TypeError("Function.prototype.bind called on incompatible " + t);
		for (var c = o(arguments, 1), l, u = function() {
			if (this instanceof l) {
				var n = t.apply(this, a(c, arguments));
				return Object(n) === n ? n : this;
			}
			return t.apply(e, a(c, arguments));
		}, d = r(0, t.length - c.length), f = [], p = 0; p < d; p++) f[p] = "$" + p;
		if (l = Function("binder", "return function (" + s(f, ",") + "){ return binder.apply(this,arguments); }")(u), t.prototype) {
			var m = function() {};
			m.prototype = t.prototype, l.prototype = new m(), m.prototype = null;
		}
		return l;
	};
})), Ue = /* @__PURE__ */ _(((e, t) => {
	var n = He();
	t.exports = Function.prototype.bind || n;
})), We = /* @__PURE__ */ _(((e, t) => {
	t.exports = Function.prototype.call;
})), Ge = /* @__PURE__ */ _(((e, t) => {
	t.exports = Function.prototype.apply;
})), Ke = /* @__PURE__ */ _(((e, t) => {
	t.exports = typeof Reflect < "u" && Reflect && Reflect.apply;
})), qe = /* @__PURE__ */ _(((e, t) => {
	var n = Ue(), r = Ge(), i = We();
	t.exports = Ke() || n.call(i, r);
})), Je = /* @__PURE__ */ _(((e, t) => {
	var n = Ue(), r = Ee(), i = We(), a = qe();
	t.exports = function(e) {
		if (e.length < 1 || typeof e[0] != "function") throw new r("a function is required");
		return a(n, i, e);
	};
})), Ye = /* @__PURE__ */ _(((e, t) => {
	var n = Je(), r = Le(), i;
	try {
		i = [].__proto__ === Array.prototype;
	} catch (e) {
		if (!e || typeof e != "object" || !("code" in e) || e.code !== "ERR_PROTO_ACCESS") throw e;
	}
	var a = !!i && r && r(Object.prototype, "__proto__"), o = Object, s = o.getPrototypeOf;
	t.exports = a && typeof a.get == "function" ? n([a.get]) : typeof s == "function" && function(e) {
		return s(e == null ? e : o(e));
	};
})), Xe = /* @__PURE__ */ _(((e, t) => {
	var n = Be(), r = Ve(), i = Ye();
	t.exports = n ? function(e) {
		return n(e);
	} : r ? function(e) {
		if (!e || typeof e != "object" && typeof e != "function") throw TypeError("getProto: not an object");
		return r(e);
	} : i ? function(e) {
		return i(e);
	} : null;
})), Ze = /* @__PURE__ */ _(((e, t) => {
	var n = Function.prototype.call, r = Object.prototype.hasOwnProperty;
	t.exports = Ue().call(n, r);
})), Qe = /* @__PURE__ */ _(((e, t) => {
	var n, r = be(), i = xe(), a = Se(), o = Ce(), s = we(), c = Te(), l = Ee(), u = De(), d = Oe(), f = ke(), p = Ae(), m = je(), h = Me(), g = Ne(), _ = Fe(), v = Function, y = function(e) {
		try {
			return v("\"use strict\"; return (" + e + ").constructor;")();
		} catch {}
	}, b = Le(), x = Re(), S = function() {
		throw new l();
	}, C = b ? function() {
		try {
			return arguments.callee, S;
		} catch {
			try {
				return b(arguments, "callee").get;
			} catch {
				return S;
			}
		}
	}() : S, w = ze()(), T = Xe(), E = Ve(), D = Be(), O = Ge(), k = We(), A = {}, j = typeof Uint8Array > "u" || !T ? n : T(Uint8Array), M = {
		__proto__: null,
		"%AggregateError%": typeof AggregateError > "u" ? n : AggregateError,
		"%Array%": Array,
		"%ArrayBuffer%": typeof ArrayBuffer > "u" ? n : ArrayBuffer,
		"%ArrayIteratorPrototype%": w && T ? T([][Symbol.iterator]()) : n,
		"%AsyncFromSyncIteratorPrototype%": n,
		"%AsyncFunction%": A,
		"%AsyncGenerator%": A,
		"%AsyncGeneratorFunction%": A,
		"%AsyncIteratorPrototype%": A,
		"%Atomics%": typeof Atomics > "u" ? n : Atomics,
		"%BigInt%": typeof BigInt > "u" ? n : BigInt,
		"%BigInt64Array%": typeof BigInt64Array > "u" ? n : BigInt64Array,
		"%BigUint64Array%": typeof BigUint64Array > "u" ? n : BigUint64Array,
		"%Boolean%": Boolean,
		"%DataView%": typeof DataView > "u" ? n : DataView,
		"%Date%": Date,
		"%decodeURI%": decodeURI,
		"%decodeURIComponent%": decodeURIComponent,
		"%encodeURI%": encodeURI,
		"%encodeURIComponent%": encodeURIComponent,
		"%Error%": i,
		"%eval%": eval,
		"%EvalError%": a,
		"%Float16Array%": typeof Float16Array > "u" ? n : Float16Array,
		"%Float32Array%": typeof Float32Array > "u" ? n : Float32Array,
		"%Float64Array%": typeof Float64Array > "u" ? n : Float64Array,
		"%FinalizationRegistry%": typeof FinalizationRegistry > "u" ? n : FinalizationRegistry,
		"%Function%": v,
		"%GeneratorFunction%": A,
		"%Int8Array%": typeof Int8Array > "u" ? n : Int8Array,
		"%Int16Array%": typeof Int16Array > "u" ? n : Int16Array,
		"%Int32Array%": typeof Int32Array > "u" ? n : Int32Array,
		"%isFinite%": isFinite,
		"%isNaN%": isNaN,
		"%IteratorPrototype%": w && T ? T(T([][Symbol.iterator]())) : n,
		"%JSON%": typeof JSON == "object" ? JSON : n,
		"%Map%": typeof Map > "u" ? n : Map,
		"%MapIteratorPrototype%": typeof Map > "u" || !w || !T ? n : T((/* @__PURE__ */ new Map())[Symbol.iterator]()),
		"%Math%": Math,
		"%Number%": Number,
		"%Object%": r,
		"%Object.getOwnPropertyDescriptor%": b,
		"%parseFloat%": parseFloat,
		"%parseInt%": parseInt,
		"%Promise%": typeof Promise > "u" ? n : Promise,
		"%Proxy%": typeof Proxy > "u" ? n : Proxy,
		"%RangeError%": o,
		"%ReferenceError%": s,
		"%Reflect%": typeof Reflect > "u" ? n : Reflect,
		"%RegExp%": RegExp,
		"%Set%": typeof Set > "u" ? n : Set,
		"%SetIteratorPrototype%": typeof Set > "u" || !w || !T ? n : T((/* @__PURE__ */ new Set())[Symbol.iterator]()),
		"%SharedArrayBuffer%": typeof SharedArrayBuffer > "u" ? n : SharedArrayBuffer,
		"%String%": String,
		"%StringIteratorPrototype%": w && T ? T(""[Symbol.iterator]()) : n,
		"%Symbol%": w ? Symbol : n,
		"%SyntaxError%": c,
		"%ThrowTypeError%": C,
		"%TypedArray%": j,
		"%TypeError%": l,
		"%Uint8Array%": typeof Uint8Array > "u" ? n : Uint8Array,
		"%Uint8ClampedArray%": typeof Uint8ClampedArray > "u" ? n : Uint8ClampedArray,
		"%Uint16Array%": typeof Uint16Array > "u" ? n : Uint16Array,
		"%Uint32Array%": typeof Uint32Array > "u" ? n : Uint32Array,
		"%URIError%": u,
		"%WeakMap%": typeof WeakMap > "u" ? n : WeakMap,
		"%WeakRef%": typeof WeakRef > "u" ? n : WeakRef,
		"%WeakSet%": typeof WeakSet > "u" ? n : WeakSet,
		"%Function.prototype.call%": k,
		"%Function.prototype.apply%": O,
		"%Object.defineProperty%": x,
		"%Object.getPrototypeOf%": E,
		"%Math.abs%": d,
		"%Math.floor%": f,
		"%Math.max%": p,
		"%Math.min%": m,
		"%Math.pow%": h,
		"%Math.round%": g,
		"%Math.sign%": _,
		"%Reflect.getPrototypeOf%": D
	};
	if (T) try {
		null.error;
	} catch (e) {
		M["%Error.prototype%"] = T(T(e));
	}
	var N = function e(t) {
		var n;
		if (t === "%AsyncFunction%") n = y("async function () {}");
		else if (t === "%GeneratorFunction%") n = y("function* () {}");
		else if (t === "%AsyncGeneratorFunction%") n = y("async function* () {}");
		else if (t === "%AsyncGenerator%") {
			var r = e("%AsyncGeneratorFunction%");
			r && (n = r.prototype);
		} else if (t === "%AsyncIteratorPrototype%") {
			var i = e("%AsyncGenerator%");
			i && T && (n = T(i.prototype));
		}
		return M[t] = n, n;
	}, P = {
		__proto__: null,
		"%ArrayBufferPrototype%": ["ArrayBuffer", "prototype"],
		"%ArrayPrototype%": ["Array", "prototype"],
		"%ArrayProto_entries%": [
			"Array",
			"prototype",
			"entries"
		],
		"%ArrayProto_forEach%": [
			"Array",
			"prototype",
			"forEach"
		],
		"%ArrayProto_keys%": [
			"Array",
			"prototype",
			"keys"
		],
		"%ArrayProto_values%": [
			"Array",
			"prototype",
			"values"
		],
		"%AsyncFunctionPrototype%": ["AsyncFunction", "prototype"],
		"%AsyncGenerator%": ["AsyncGeneratorFunction", "prototype"],
		"%AsyncGeneratorPrototype%": [
			"AsyncGeneratorFunction",
			"prototype",
			"prototype"
		],
		"%BooleanPrototype%": ["Boolean", "prototype"],
		"%DataViewPrototype%": ["DataView", "prototype"],
		"%DatePrototype%": ["Date", "prototype"],
		"%ErrorPrototype%": ["Error", "prototype"],
		"%EvalErrorPrototype%": ["EvalError", "prototype"],
		"%Float32ArrayPrototype%": ["Float32Array", "prototype"],
		"%Float64ArrayPrototype%": ["Float64Array", "prototype"],
		"%FunctionPrototype%": ["Function", "prototype"],
		"%Generator%": ["GeneratorFunction", "prototype"],
		"%GeneratorPrototype%": [
			"GeneratorFunction",
			"prototype",
			"prototype"
		],
		"%Int8ArrayPrototype%": ["Int8Array", "prototype"],
		"%Int16ArrayPrototype%": ["Int16Array", "prototype"],
		"%Int32ArrayPrototype%": ["Int32Array", "prototype"],
		"%JSONParse%": ["JSON", "parse"],
		"%JSONStringify%": ["JSON", "stringify"],
		"%MapPrototype%": ["Map", "prototype"],
		"%NumberPrototype%": ["Number", "prototype"],
		"%ObjectPrototype%": ["Object", "prototype"],
		"%ObjProto_toString%": [
			"Object",
			"prototype",
			"toString"
		],
		"%ObjProto_valueOf%": [
			"Object",
			"prototype",
			"valueOf"
		],
		"%PromisePrototype%": ["Promise", "prototype"],
		"%PromiseProto_then%": [
			"Promise",
			"prototype",
			"then"
		],
		"%Promise_all%": ["Promise", "all"],
		"%Promise_reject%": ["Promise", "reject"],
		"%Promise_resolve%": ["Promise", "resolve"],
		"%RangeErrorPrototype%": ["RangeError", "prototype"],
		"%ReferenceErrorPrototype%": ["ReferenceError", "prototype"],
		"%RegExpPrototype%": ["RegExp", "prototype"],
		"%SetPrototype%": ["Set", "prototype"],
		"%SharedArrayBufferPrototype%": ["SharedArrayBuffer", "prototype"],
		"%StringPrototype%": ["String", "prototype"],
		"%SymbolPrototype%": ["Symbol", "prototype"],
		"%SyntaxErrorPrototype%": ["SyntaxError", "prototype"],
		"%TypedArrayPrototype%": ["TypedArray", "prototype"],
		"%TypeErrorPrototype%": ["TypeError", "prototype"],
		"%Uint8ArrayPrototype%": ["Uint8Array", "prototype"],
		"%Uint8ClampedArrayPrototype%": ["Uint8ClampedArray", "prototype"],
		"%Uint16ArrayPrototype%": ["Uint16Array", "prototype"],
		"%Uint32ArrayPrototype%": ["Uint32Array", "prototype"],
		"%URIErrorPrototype%": ["URIError", "prototype"],
		"%WeakMapPrototype%": ["WeakMap", "prototype"],
		"%WeakSetPrototype%": ["WeakSet", "prototype"]
	}, F = Ue(), I = Ze(), L = F.call(k, Array.prototype.concat), R = F.call(O, Array.prototype.splice), z = F.call(k, String.prototype.replace), B = F.call(k, String.prototype.slice), ee = F.call(k, RegExp.prototype.exec), te = /[^%.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|%$))/g, V = /\\(\\)?/g, ne = function(e) {
		var t = B(e, 0, 1), n = B(e, -1);
		if (t === "%" && n !== "%") throw new c("invalid intrinsic syntax, expected closing `%`");
		if (n === "%" && t !== "%") throw new c("invalid intrinsic syntax, expected opening `%`");
		var r = [];
		return z(e, te, function(e, t, n, i) {
			r[r.length] = n ? z(i, V, "$1") : t || e;
		}), r;
	}, re = function(e, t) {
		var n = e, r;
		if (I(P, n) && (r = P[n], n = "%" + r[0] + "%"), I(M, n)) {
			var i = M[n];
			if (i === A && (i = N(n)), i === void 0 && !t) throw new l("intrinsic " + e + " exists, but is not available. Please file an issue!");
			return {
				alias: r,
				name: n,
				value: i
			};
		}
		throw new c("intrinsic " + e + " does not exist!");
	};
	t.exports = function(e, t) {
		if (typeof e != "string" || e.length === 0) throw new l("intrinsic name must be a non-empty string");
		if (arguments.length > 1 && typeof t != "boolean") throw new l("\"allowMissing\" argument must be a boolean");
		if (ee(/^%?[^%]*%?$/, e) === null) throw new c("`%` may not be present anywhere but at the beginning and end of the intrinsic name");
		var n = ne(e), r = n.length > 0 ? n[0] : "", i = re("%" + r + "%", t), a = i.name, o = i.value, s = !1, u = i.alias;
		u && (r = u[0], R(n, L([0, 1], u)));
		for (var d = 1, f = !0; d < n.length; d += 1) {
			var p = n[d], m = B(p, 0, 1), h = B(p, -1);
			if ((m === "\"" || m === "'" || m === "`" || h === "\"" || h === "'" || h === "`") && m !== h) throw new c("property names with quotes must have matching quotes");
			if (p !== "constructor" && f || (s = !0), r += "." + p, a = "%" + r + "%", I(M, a)) o = M[a];
			else if (o != null) {
				if (!(p in o)) {
					if (!t) throw new l("base intrinsic for " + e + " exists, but the property is not available.");
					return;
				}
				if (b && d + 1 >= n.length) {
					var g = b(o, p);
					f = !!g, o = f && "get" in g && !("originalValue" in g.get) ? g.get : o[p];
				} else f = I(o, p), o = o[p];
				f && !s && (M[a] = o);
			}
		}
		return o;
	};
})), $e = /* @__PURE__ */ _(((e, t) => {
	var n = Qe(), r = Je(), i = r([n("%String.prototype.indexOf%")]);
	t.exports = function(e, t) {
		var a = n(e, !!t);
		return typeof a == "function" && i(e, ".prototype.") > -1 ? r([a]) : a;
	};
})), et = /* @__PURE__ */ _(((e, t) => {
	var n = ye()(), r = $e()("Object.prototype.toString"), i = function(e) {
		return n && e && typeof e == "object" && Symbol.toStringTag in e ? !1 : r(e) === "[object Arguments]";
	}, a = function(e) {
		return i(e) ? !0 : typeof e == "object" && !!e && "length" in e && typeof e.length == "number" && e.length >= 0 && r(e) !== "[object Array]" && "callee" in e && r(e.callee) === "[object Function]";
	}, o = function() {
		return i(arguments);
	}();
	i.isLegacyArguments = a, t.exports = o ? i : a;
})), tt = /* @__PURE__ */ _(((e, t) => {
	var n = Object.prototype.toString, r = Function.prototype.toString, i = /^\s*(?:function)?\*/, a = ye()(), o = Object.getPrototypeOf, s = function() {
		if (!a) return !1;
		try {
			return Function("return function*() {}")();
		} catch {}
	}, c;
	t.exports = function(e) {
		if (typeof e != "function") return !1;
		if (i.test(r.call(e))) return !0;
		if (!a) return n.call(e) === "[object GeneratorFunction]";
		if (!o) return !1;
		if (c === void 0) {
			var t = s();
			c = t ? o(t) : !1;
		}
		return o(e) === c;
	};
})), nt = /* @__PURE__ */ _(((e, t) => {
	var n = Function.prototype.toString, r = typeof Reflect == "object" && Reflect !== null && Reflect.apply, i, a;
	if (typeof r == "function" && typeof Object.defineProperty == "function") try {
		i = Object.defineProperty({}, "length", { get: function() {
			throw a;
		} }), a = {}, r(function() {
			throw 42;
		}, null, i);
	} catch (e) {
		e !== a && (r = null);
	}
	else r = null;
	var o = /^\s*class\b/, s = function(e) {
		try {
			var t = n.call(e);
			return o.test(t);
		} catch {
			return !1;
		}
	}, c = function(e) {
		try {
			return !s(e) && (n.call(e), !0);
		} catch {
			return !1;
		}
	}, l = Object.prototype.toString, u = "[object Object]", d = "[object Function]", f = "[object GeneratorFunction]", p = "[object HTMLAllCollection]", m = "[object HTML document.all class]", h = "[object HTMLCollection]", g = typeof Symbol == "function" && !!Symbol.toStringTag, _ = !(0 in [,]), v = function() {
		return !1;
	};
	if (typeof document == "object") {
		var y = document.all;
		l.call(y) === l.call(document.all) && (v = function(e) {
			if ((_ || !e) && (e === void 0 || typeof e == "object")) try {
				var t = l.call(e);
				return (t === p || t === m || t === h || t === u) && e("") == null;
			} catch {}
			return !1;
		});
	}
	t.exports = r ? function(e) {
		if (v(e)) return !0;
		if (!e || typeof e != "function" && typeof e != "object") return !1;
		try {
			r(e, null, i);
		} catch (e) {
			if (e !== a) return !1;
		}
		return !s(e) && c(e);
	} : function(e) {
		if (v(e)) return !0;
		if (!e || typeof e != "function" && typeof e != "object") return !1;
		if (g) return c(e);
		if (s(e)) return !1;
		var t = l.call(e);
		return t !== d && t !== f && !/^\[object HTML/.test(t) ? !1 : c(e);
	};
})), rt = /* @__PURE__ */ _(((e, t) => {
	var n = nt(), r = Object.prototype.toString, i = Object.prototype.hasOwnProperty, a = function(e, t, n) {
		for (var r = 0, a = e.length; r < a; r++) i.call(e, r) && (n == null ? t(e[r], r, e) : t.call(n, e[r], r, e));
	}, o = function(e, t, n) {
		for (var r = 0, i = e.length; r < i; r++) n == null ? t(e.charAt(r), r, e) : t.call(n, e.charAt(r), r, e);
	}, s = function(e, t, n) {
		for (var r in e) i.call(e, r) && (n == null ? t(e[r], r, e) : t.call(n, e[r], r, e));
	};
	function c(e) {
		return r.call(e) === "[object Array]";
	}
	t.exports = function(e, t, r) {
		if (!n(t)) throw TypeError("iterator must be a function");
		var i;
		arguments.length >= 3 && (i = r), c(e) ? a(e, t, i) : typeof e == "string" ? o(e, t, i) : s(e, t, i);
	};
})), it = /* @__PURE__ */ _(((e, t) => {
	t.exports = [
		"Float32Array",
		"Float64Array",
		"Int8Array",
		"Int16Array",
		"Int32Array",
		"Uint8Array",
		"Uint8ClampedArray",
		"Uint16Array",
		"Uint32Array",
		"BigInt64Array",
		"BigUint64Array"
	];
})), at = /* @__PURE__ */ _(((e, t) => {
	L();
	var n = it(), r = typeof globalThis > "u" ? I : globalThis;
	t.exports = function() {
		for (var e = [], t = 0; t < n.length; t++) typeof r[n[t]] == "function" && (e[e.length] = n[t]);
		return e;
	};
})), ot = /* @__PURE__ */ _(((e, t) => {
	var n = Re(), r = Te(), i = Ee(), a = Le();
	t.exports = function(e, t, o) {
		if (!e || typeof e != "object" && typeof e != "function") throw new i("`obj` must be an object or a function`");
		if (typeof t != "string" && typeof t != "symbol") throw new i("`property` must be a string or a symbol`");
		if (arguments.length > 3 && typeof arguments[3] != "boolean" && arguments[3] !== null) throw new i("`nonEnumerable`, if provided, must be a boolean or null");
		if (arguments.length > 4 && typeof arguments[4] != "boolean" && arguments[4] !== null) throw new i("`nonWritable`, if provided, must be a boolean or null");
		if (arguments.length > 5 && typeof arguments[5] != "boolean" && arguments[5] !== null) throw new i("`nonConfigurable`, if provided, must be a boolean or null");
		if (arguments.length > 6 && typeof arguments[6] != "boolean") throw new i("`loose`, if provided, must be a boolean");
		var s = arguments.length > 3 ? arguments[3] : null, c = arguments.length > 4 ? arguments[4] : null, l = arguments.length > 5 ? arguments[5] : null, u = arguments.length > 6 && arguments[6], d = !!a && a(e, t);
		if (n) n(e, t, {
			configurable: l === null && d ? d.configurable : !l,
			enumerable: s === null && d ? d.enumerable : !s,
			value: o,
			writable: c === null && d ? d.writable : !c
		});
		else if (u || !s && !c && !l) e[t] = o;
		else throw new r("This environment does not support defining a property as non-configurable, non-writable, or non-enumerable.");
	};
})), st = /* @__PURE__ */ _(((e, t) => {
	var n = Re(), r = function() {
		return !!n;
	};
	r.hasArrayLengthDefineBug = function() {
		if (!n) return null;
		try {
			return n([], "length", { value: 1 }).length !== 1;
		} catch {
			return !0;
		}
	}, t.exports = r;
})), ct = /* @__PURE__ */ _(((e, t) => {
	var n = Qe(), r = ot(), i = st()(), a = Le(), o = Ee(), s = n("%Math.floor%");
	t.exports = function(e, t) {
		if (typeof e != "function") throw new o("`fn` is not a function");
		if (typeof t != "number" || t < 0 || t > 4294967295 || s(t) !== t) throw new o("`length` must be a positive 32-bit integer");
		var n = arguments.length > 2 && !!arguments[2], c = !0, l = !0;
		if ("length" in e && a) {
			var u = a(e, "length");
			u && !u.configurable && (c = !1), u && !u.writable && (l = !1);
		}
		return (c || l || !n) && (i ? r(e, "length", t, !0, !0) : r(e, "length", t)), e;
	};
})), lt = /* @__PURE__ */ _(((e, t) => {
	var n = Ue(), r = Ge(), i = qe();
	t.exports = function() {
		return i(n, r, arguments);
	};
})), ut = /* @__PURE__ */ _(((e, t) => {
	var n = ct(), r = Re(), i = Je(), a = lt();
	t.exports = function(e) {
		var t = i(arguments), r = e.length - (arguments.length - 1);
		return n(t, 1 + (r > 0 ? r : 0), !0);
	}, r ? r(t.exports, "apply", { value: a }) : t.exports.apply = a;
})), dt = /* @__PURE__ */ _(((e, t) => {
	L();
	var n = rt(), r = at(), i = ut(), a = $e(), o = Le(), s = Xe(), c = a("Object.prototype.toString"), l = ye()(), u = typeof globalThis > "u" ? I : globalThis, d = r(), f = a("String.prototype.slice"), p = a("Array.prototype.indexOf", !0) || function(e, t) {
		for (var n = 0; n < e.length; n += 1) if (e[n] === t) return n;
		return -1;
	}, m = { __proto__: null };
	l && o && s ? n(d, function(e) {
		var t = new u[e]();
		if (Symbol.toStringTag in t && s) {
			var n = s(t), r = o(n, Symbol.toStringTag);
			!r && n && (r = o(s(n), Symbol.toStringTag)), m["$" + e] = i(r.get);
		}
	}) : n(d, function(e) {
		var t = new u[e](), n = t.slice || t.set;
		n && (m["$" + e] = i(n));
	});
	var h = function(e) {
		var t = !1;
		return n(m, function(n, r) {
			if (!t) try {
				"$" + n(e) === r && (t = f(r, 1));
			} catch {}
		}), t;
	}, g = function(e) {
		var t = !1;
		return n(m, function(n, r) {
			if (!t) try {
				n(e), t = f(r, 1);
			} catch {}
		}), t;
	};
	t.exports = function(e) {
		if (!e || typeof e != "object") return !1;
		if (!l) {
			var t = f(c(e), 8, -1);
			return p(d, t) > -1 ? t : t === "Object" && g(e);
		}
		return o ? h(e) : null;
	};
})), ft = /* @__PURE__ */ _(((e, t) => {
	var n = dt();
	t.exports = function(e) {
		return !!n(e);
	};
})), pt = /* @__PURE__ */ _(((e) => {
	var t = et(), n = tt(), r = dt(), i = ft();
	function a(e) {
		return e.call.bind(e);
	}
	var o = typeof BigInt < "u", s = typeof Symbol < "u", c = a(Object.prototype.toString), l = a(Number.prototype.valueOf), u = a(String.prototype.valueOf), d = a(Boolean.prototype.valueOf);
	if (o) var f = a(BigInt.prototype.valueOf);
	if (s) var p = a(Symbol.prototype.valueOf);
	function m(e, t) {
		if (typeof e != "object") return !1;
		try {
			return t(e), !0;
		} catch {
			return !1;
		}
	}
	e.isArgumentsObject = t, e.isGeneratorFunction = n, e.isTypedArray = i;
	function h(e) {
		return typeof Promise < "u" && e instanceof Promise || typeof e == "object" && !!e && typeof e.then == "function" && typeof e.catch == "function";
	}
	e.isPromise = h;
	function g(e) {
		return typeof ArrayBuffer < "u" && ArrayBuffer.isView ? ArrayBuffer.isView(e) : i(e) || z(e);
	}
	e.isArrayBufferView = g;
	function _(e) {
		return r(e) === "Uint8Array";
	}
	e.isUint8Array = _;
	function v(e) {
		return r(e) === "Uint8ClampedArray";
	}
	e.isUint8ClampedArray = v;
	function y(e) {
		return r(e) === "Uint16Array";
	}
	e.isUint16Array = y;
	function b(e) {
		return r(e) === "Uint32Array";
	}
	e.isUint32Array = b;
	function x(e) {
		return r(e) === "Int8Array";
	}
	e.isInt8Array = x;
	function S(e) {
		return r(e) === "Int16Array";
	}
	e.isInt16Array = S;
	function C(e) {
		return r(e) === "Int32Array";
	}
	e.isInt32Array = C;
	function w(e) {
		return r(e) === "Float32Array";
	}
	e.isFloat32Array = w;
	function T(e) {
		return r(e) === "Float64Array";
	}
	e.isFloat64Array = T;
	function E(e) {
		return r(e) === "BigInt64Array";
	}
	e.isBigInt64Array = E;
	function D(e) {
		return r(e) === "BigUint64Array";
	}
	e.isBigUint64Array = D;
	function O(e) {
		return c(e) === "[object Map]";
	}
	O.working = typeof Map < "u" && O(/* @__PURE__ */ new Map());
	function k(e) {
		return typeof Map > "u" ? !1 : O.working ? O(e) : e instanceof Map;
	}
	e.isMap = k;
	function A(e) {
		return c(e) === "[object Set]";
	}
	A.working = typeof Set < "u" && A(/* @__PURE__ */ new Set());
	function j(e) {
		return typeof Set > "u" ? !1 : A.working ? A(e) : e instanceof Set;
	}
	e.isSet = j;
	function M(e) {
		return c(e) === "[object WeakMap]";
	}
	M.working = typeof WeakMap < "u" && M(/* @__PURE__ */ new WeakMap());
	function N(e) {
		return typeof WeakMap > "u" ? !1 : M.working ? M(e) : e instanceof WeakMap;
	}
	e.isWeakMap = N;
	function P(e) {
		return c(e) === "[object WeakSet]";
	}
	P.working = typeof WeakSet < "u" && P(/* @__PURE__ */ new WeakSet());
	function F(e) {
		return P(e);
	}
	e.isWeakSet = F;
	function I(e) {
		return c(e) === "[object ArrayBuffer]";
	}
	I.working = typeof ArrayBuffer < "u" && I(/* @__PURE__ */ new ArrayBuffer());
	function L(e) {
		return typeof ArrayBuffer > "u" ? !1 : I.working ? I(e) : e instanceof ArrayBuffer;
	}
	e.isArrayBuffer = L;
	function R(e) {
		return c(e) === "[object DataView]";
	}
	R.working = typeof ArrayBuffer < "u" && typeof DataView < "u" && R(new DataView(/* @__PURE__ */ new ArrayBuffer(1), 0, 1));
	function z(e) {
		return typeof DataView > "u" ? !1 : R.working ? R(e) : e instanceof DataView;
	}
	e.isDataView = z;
	var B = typeof SharedArrayBuffer < "u" ? SharedArrayBuffer : void 0;
	function ee(e) {
		return c(e) === "[object SharedArrayBuffer]";
	}
	function te(e) {
		return B !== void 0 && (ee.working === void 0 && (ee.working = ee(new B())), ee.working ? ee(e) : e instanceof B);
	}
	e.isSharedArrayBuffer = te;
	function V(e) {
		return c(e) === "[object AsyncFunction]";
	}
	e.isAsyncFunction = V;
	function ne(e) {
		return c(e) === "[object Map Iterator]";
	}
	e.isMapIterator = ne;
	function re(e) {
		return c(e) === "[object Set Iterator]";
	}
	e.isSetIterator = re;
	function ie(e) {
		return c(e) === "[object Generator]";
	}
	e.isGeneratorObject = ie;
	function ae(e) {
		return c(e) === "[object WebAssembly.Module]";
	}
	e.isWebAssemblyCompiledModule = ae;
	function H(e) {
		return m(e, l);
	}
	e.isNumberObject = H;
	function oe(e) {
		return m(e, u);
	}
	e.isStringObject = oe;
	function se(e) {
		return m(e, d);
	}
	e.isBooleanObject = se;
	function ce(e) {
		return o && m(e, f);
	}
	e.isBigIntObject = ce;
	function le(e) {
		return s && m(e, p);
	}
	e.isSymbolObject = le;
	function ue(e) {
		return H(e) || oe(e) || se(e) || ce(e) || le(e);
	}
	e.isBoxedPrimitive = ue;
	function de(e) {
		return typeof Uint8Array < "u" && (L(e) || te(e));
	}
	e.isAnyArrayBuffer = de, [
		"isProxy",
		"isExternal",
		"isModuleNamespaceObject"
	].forEach(function(t) {
		Object.defineProperty(e, t, {
			enumerable: !1,
			value: function() {
				throw Error(t + " is not supported in userland");
			}
		});
	});
})), mt = /* @__PURE__ */ _(((e, t) => {
	t.exports = function(e) {
		return e && typeof e == "object" && typeof e.copy == "function" && typeof e.fill == "function" && typeof e.readUInt8 == "function";
	};
})), ht = /* @__PURE__ */ _(((e) => {
	pe();
	var t = Object.getOwnPropertyDescriptors || function(e) {
		for (var t = Object.keys(e), n = {}, r = 0; r < t.length; r++) n[t[r]] = Object.getOwnPropertyDescriptor(e, t[r]);
		return n;
	}, n = /%[sdj%]/g;
	e.format = function(e) {
		if (!x(e)) {
			for (var t = [], r = 0; r < arguments.length; r++) t.push(o(arguments[r]));
			return t.join(" ");
		}
		for (var r = 1, i = arguments, a = i.length, s = String(e).replace(n, function(e) {
			if (e === "%%") return "%";
			if (r >= a) return e;
			switch (e) {
				case "%s": return String(i[r++]);
				case "%d": return Number(i[r++]);
				case "%j": try {
					return JSON.stringify(i[r++]);
				} catch {
					return "[Circular]";
				}
				default: return e;
			}
		}), c = i[r]; r < a; c = i[++r]) v(c) || !T(c) ? s += " " + c : s += " " + o(c);
		return s;
	}, e.deprecate = function(t, n) {
		if (U !== void 0 && U.noDeprecation === !0) return t;
		if (U === void 0) return function() {
			return e.deprecate(t, n).apply(this, arguments);
		};
		var r = !1;
		function i() {
			if (!r) {
				if (U.throwDeprecation) throw Error(n);
				U.traceDeprecation ? console.trace(n) : console.error(n), r = !0;
			}
			return t.apply(this, arguments);
		}
		return i;
	};
	var r = {}, i = /^$/;
	if (U.env.NODE_DEBUG) {
		var a = U.env.NODE_DEBUG;
		a = a.replace(/[|\\{}()[\]^$+?.]/g, "\\$&").replace(/\*/g, ".*").replace(/,/g, "$|^").toUpperCase(), i = RegExp("^" + a + "$", "i");
	}
	e.debuglog = function(t) {
		if (t = t.toUpperCase(), !r[t]) {
			if (i.test(t)) {
				var n = U.pid;
				r[t] = function() {
					var r = e.format.apply(e, arguments);
					console.error("%s %d: %s", t, n, r);
				};
			} else r[t] = function() {};
		}
		return r[t];
	};
	function o(t, n) {
		var r = {
			seen: [],
			stylize: c
		};
		return arguments.length >= 3 && (r.depth = arguments[2]), arguments.length >= 4 && (r.colors = arguments[3]), _(n) ? r.showHidden = n : n && e._extend(r, n), C(r.showHidden) && (r.showHidden = !1), C(r.depth) && (r.depth = 2), C(r.colors) && (r.colors = !1), C(r.customInspect) && (r.customInspect = !0), r.colors && (r.stylize = s), u(r, t, r.depth);
	}
	e.inspect = o, o.colors = {
		bold: [1, 22],
		italic: [3, 23],
		underline: [4, 24],
		inverse: [7, 27],
		white: [37, 39],
		grey: [90, 39],
		black: [30, 39],
		blue: [34, 39],
		cyan: [36, 39],
		green: [32, 39],
		magenta: [35, 39],
		red: [31, 39],
		yellow: [33, 39]
	}, o.styles = {
		special: "cyan",
		number: "yellow",
		boolean: "yellow",
		undefined: "grey",
		null: "bold",
		string: "green",
		date: "magenta",
		regexp: "red"
	};
	function s(e, t) {
		var n = o.styles[t];
		return n ? "\x1B[" + o.colors[n][0] + "m" + e + "\x1B[" + o.colors[n][1] + "m" : e;
	}
	function c(e, t) {
		return e;
	}
	function l(e) {
		var t = {};
		return e.forEach(function(e, n) {
			t[e] = !0;
		}), t;
	}
	function u(t, n, r) {
		if (t.customInspect && n && O(n.inspect) && n.inspect !== e.inspect && !(n.constructor && n.constructor.prototype === n)) {
			var i = n.inspect(r, t);
			return x(i) || (i = u(t, i, r)), i;
		}
		var a = d(t, n);
		if (a) return a;
		var o = Object.keys(n), s = l(o);
		if (t.showHidden && (o = Object.getOwnPropertyNames(n)), D(n) && (o.indexOf("message") >= 0 || o.indexOf("description") >= 0)) return f(n);
		if (o.length === 0) {
			if (O(n)) {
				var c = n.name ? ": " + n.name : "";
				return t.stylize("[Function" + c + "]", "special");
			}
			if (w(n)) return t.stylize(RegExp.prototype.toString.call(n), "regexp");
			if (E(n)) return t.stylize(Date.prototype.toString.call(n), "date");
			if (D(n)) return f(n);
		}
		var _ = "", v = !1, y = ["{", "}"];
		if (g(n) && (v = !0, y = ["[", "]"]), O(n) && (_ = " [Function" + (n.name ? ": " + n.name : "") + "]"), w(n) && (_ = " " + RegExp.prototype.toString.call(n)), E(n) && (_ = " " + Date.prototype.toUTCString.call(n)), D(n) && (_ = " " + f(n)), o.length === 0 && (!v || n.length == 0)) return y[0] + _ + y[1];
		if (r < 0) return w(n) ? t.stylize(RegExp.prototype.toString.call(n), "regexp") : t.stylize("[Object]", "special");
		t.seen.push(n);
		var b = v ? p(t, n, r, s, o) : o.map(function(e) {
			return m(t, n, r, s, e, v);
		});
		return t.seen.pop(), h(b, _, y);
	}
	function d(e, t) {
		if (C(t)) return e.stylize("undefined", "undefined");
		if (x(t)) {
			var n = "'" + JSON.stringify(t).replace(/^"|"$/g, "").replace(/'/g, "\\'").replace(/\\"/g, "\"") + "'";
			return e.stylize(n, "string");
		}
		if (b(t)) return e.stylize("" + t, "number");
		if (_(t)) return e.stylize("" + t, "boolean");
		if (v(t)) return e.stylize("null", "null");
	}
	function f(e) {
		return "[" + Error.prototype.toString.call(e) + "]";
	}
	function p(e, t, n, r, i) {
		for (var a = [], o = 0, s = t.length; o < s; ++o) P(t, String(o)) ? a.push(m(e, t, n, r, String(o), !0)) : a.push("");
		return i.forEach(function(i) {
			i.match(/^\d+$/) || a.push(m(e, t, n, r, i, !0));
		}), a;
	}
	function m(e, t, n, r, i, a) {
		var o, s, c = Object.getOwnPropertyDescriptor(t, i) || { value: t[i] };
		if (c.get ? s = c.set ? e.stylize("[Getter/Setter]", "special") : e.stylize("[Getter]", "special") : c.set && (s = e.stylize("[Setter]", "special")), P(r, i) || (o = "[" + i + "]"), s || (e.seen.indexOf(c.value) < 0 ? (s = v(n) ? u(e, c.value, null) : u(e, c.value, n - 1), s.indexOf("\n") > -1 && (s = a ? s.split("\n").map(function(e) {
			return "  " + e;
		}).join("\n").slice(2) : "\n" + s.split("\n").map(function(e) {
			return "   " + e;
		}).join("\n"))) : s = e.stylize("[Circular]", "special")), C(o)) {
			if (a && i.match(/^\d+$/)) return s;
			o = JSON.stringify("" + i), o.match(/^"([a-zA-Z_][a-zA-Z_0-9]*)"$/) ? (o = o.slice(1, -1), o = e.stylize(o, "name")) : (o = o.replace(/'/g, "\\'").replace(/\\"/g, "\"").replace(/(^"|"$)/g, "'"), o = e.stylize(o, "string"));
		}
		return o + ": " + s;
	}
	function h(e, t, n) {
		var r = 0;
		return e.reduce(function(e, t) {
			return r++, t.indexOf("\n") >= 0 && r++, e + t.replace(/\u001b\[\d\d?m/g, "").length + 1;
		}, 0) > 60 ? n[0] + (t === "" ? "" : t + "\n ") + " " + e.join(",\n  ") + " " + n[1] : n[0] + t + " " + e.join(", ") + " " + n[1];
	}
	e.types = pt();
	function g(e) {
		return Array.isArray(e);
	}
	e.isArray = g;
	function _(e) {
		return typeof e == "boolean";
	}
	e.isBoolean = _;
	function v(e) {
		return e === null;
	}
	e.isNull = v;
	function y(e) {
		return e == null;
	}
	e.isNullOrUndefined = y;
	function b(e) {
		return typeof e == "number";
	}
	e.isNumber = b;
	function x(e) {
		return typeof e == "string";
	}
	e.isString = x;
	function S(e) {
		return typeof e == "symbol";
	}
	e.isSymbol = S;
	function C(e) {
		return e === void 0;
	}
	e.isUndefined = C;
	function w(e) {
		return T(e) && A(e) === "[object RegExp]";
	}
	e.isRegExp = w, e.types.isRegExp = w;
	function T(e) {
		return typeof e == "object" && !!e;
	}
	e.isObject = T;
	function E(e) {
		return T(e) && A(e) === "[object Date]";
	}
	e.isDate = E, e.types.isDate = E;
	function D(e) {
		return T(e) && (A(e) === "[object Error]" || e instanceof Error);
	}
	e.isError = D, e.types.isNativeError = D;
	function O(e) {
		return typeof e == "function";
	}
	e.isFunction = O;
	function k(e) {
		return e === null || typeof e == "boolean" || typeof e == "number" || typeof e == "string" || typeof e == "symbol" || e === void 0;
	}
	e.isPrimitive = k, e.isBuffer = mt();
	function A(e) {
		return Object.prototype.toString.call(e);
	}
	function j(e) {
		return e < 10 ? "0" + e.toString(10) : e.toString(10);
	}
	var M = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec"
	];
	function N() {
		var e = /* @__PURE__ */ new Date(), t = [
			j(e.getHours()),
			j(e.getMinutes()),
			j(e.getSeconds())
		].join(":");
		return [
			e.getDate(),
			M[e.getMonth()],
			t
		].join(" ");
	}
	e.log = function() {
		console.log("%s - %s", N(), e.format.apply(e, arguments));
	}, e.inherits = F(), e._extend = function(e, t) {
		if (!t || !T(t)) return e;
		for (var n = Object.keys(t), r = n.length; r--;) e[n[r]] = t[n[r]];
		return e;
	};
	function P(e, t) {
		return Object.prototype.hasOwnProperty.call(e, t);
	}
	var I = typeof Symbol < "u" ? Symbol("util.promisify.custom") : void 0;
	e.promisify = function(e) {
		if (typeof e != "function") throw TypeError("The \"original\" argument must be of type Function");
		if (I && e[I]) {
			var n = e[I];
			if (typeof n != "function") throw TypeError("The \"util.promisify.custom\" argument must be of type Function");
			return Object.defineProperty(n, I, {
				value: n,
				enumerable: !1,
				writable: !1,
				configurable: !0
			}), n;
		}
		function n() {
			for (var t, n, r = new Promise(function(e, r) {
				t = e, n = r;
			}), i = [], a = 0; a < arguments.length; a++) i.push(arguments[a]);
			i.push(function(e, r) {
				e ? n(e) : t(r);
			});
			try {
				e.apply(this, i);
			} catch (e) {
				n(e);
			}
			return r;
		}
		return Object.setPrototypeOf(n, Object.getPrototypeOf(e)), I && Object.defineProperty(n, I, {
			value: n,
			enumerable: !1,
			writable: !1,
			configurable: !0
		}), Object.defineProperties(n, t(e));
	}, e.promisify.custom = I;
	function L(e, t) {
		if (!e) {
			var n = /* @__PURE__ */ Error("Promise was rejected with a falsy value");
			n.reason = e, e = n;
		}
		return t(e);
	}
	function R(e) {
		if (typeof e != "function") throw TypeError("The \"original\" argument must be of type Function");
		function n() {
			for (var t = [], n = 0; n < arguments.length; n++) t.push(arguments[n]);
			var r = t.pop();
			if (typeof r != "function") throw TypeError("The last argument must be of type Function");
			var i = this, a = function() {
				return r.apply(i, arguments);
			};
			e.apply(this, t).then(function(e) {
				U.nextTick(a.bind(null, null, e));
			}, function(e) {
				U.nextTick(L.bind(null, e, a));
			});
		}
		return Object.setPrototypeOf(n, Object.getPrototypeOf(e)), Object.defineProperties(n, t(e)), n;
	}
	e.callbackify = R;
})), gt = /* @__PURE__ */ _(((e, t) => {
	function n(e, t) {
		var n = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var r = Object.getOwnPropertySymbols(e);
			t && (r = r.filter(function(t) {
				return Object.getOwnPropertyDescriptor(e, t).enumerable;
			})), n.push.apply(n, r);
		}
		return n;
	}
	function r(e) {
		for (var t = 1; t < arguments.length; t++) {
			var r = arguments[t] == null ? {} : arguments[t];
			t % 2 ? n(Object(r), !0).forEach(function(t) {
				i(e, t, r[t]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : n(Object(r)).forEach(function(t) {
				Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(r, t));
			});
		}
		return e;
	}
	function i(e, t, n) {
		return t = c(t), t in e ? Object.defineProperty(e, t, {
			value: n,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[t] = n, e;
	}
	function a(e, t) {
		if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
	}
	function o(e, t) {
		for (var n = 0; n < t.length; n++) {
			var r = t[n];
			r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, c(r.key), r);
		}
	}
	function s(e, t, n) {
		return t && o(e.prototype, t), n && o(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
	}
	function c(e) {
		var t = l(e, "string");
		return typeof t == "symbol" ? t : String(t);
	}
	function l(e, t) {
		if (typeof e != "object" || !e) return e;
		var n = e[Symbol.toPrimitive];
		if (n !== void 0) {
			var r = n.call(e, t || "default");
			if (typeof r != "object") return r;
			throw TypeError("@@toPrimitive must return a primitive value.");
		}
		return (t === "string" ? String : Number)(e);
	}
	var u = _e().Buffer, d = ht().inspect, f = d && d.custom || "inspect";
	function p(e, t, n) {
		u.prototype.copy.call(e, t, n);
	}
	t.exports = /* @__PURE__ */ function() {
		function e() {
			a(this, e), this.head = null, this.tail = null, this.length = 0;
		}
		return s(e, [
			{
				key: "push",
				value: function(e) {
					var t = {
						data: e,
						next: null
					};
					this.length > 0 ? this.tail.next = t : this.head = t, this.tail = t, ++this.length;
				}
			},
			{
				key: "unshift",
				value: function(e) {
					var t = {
						data: e,
						next: this.head
					};
					this.length === 0 && (this.tail = t), this.head = t, ++this.length;
				}
			},
			{
				key: "shift",
				value: function() {
					if (this.length !== 0) {
						var e = this.head.data;
						return this.head = this.length === 1 ? this.tail = null : this.head.next, --this.length, e;
					}
				}
			},
			{
				key: "clear",
				value: function() {
					this.head = this.tail = null, this.length = 0;
				}
			},
			{
				key: "join",
				value: function(e) {
					if (this.length === 0) return "";
					for (var t = this.head, n = "" + t.data; t = t.next;) n += e + t.data;
					return n;
				}
			},
			{
				key: "concat",
				value: function(e) {
					if (this.length === 0) return u.alloc(0);
					for (var t = u.allocUnsafe(e >>> 0), n = this.head, r = 0; n;) p(n.data, t, r), r += n.data.length, n = n.next;
					return t;
				}
			},
			{
				key: "consume",
				value: function(e, t) {
					var n;
					return e < this.head.data.length ? (n = this.head.data.slice(0, e), this.head.data = this.head.data.slice(e)) : n = e === this.head.data.length ? this.shift() : t ? this._getString(e) : this._getBuffer(e), n;
				}
			},
			{
				key: "first",
				value: function() {
					return this.head.data;
				}
			},
			{
				key: "_getString",
				value: function(e) {
					var t = this.head, n = 1, r = t.data;
					for (e -= r.length; t = t.next;) {
						var i = t.data, a = e > i.length ? i.length : e;
						if (a === i.length ? r += i : r += i.slice(0, e), e -= a, e === 0) {
							a === i.length ? (++n, this.head = t.next ? t.next : this.tail = null) : (this.head = t, t.data = i.slice(a));
							break;
						}
						++n;
					}
					return this.length -= n, r;
				}
			},
			{
				key: "_getBuffer",
				value: function(e) {
					var t = u.allocUnsafe(e), n = this.head, r = 1;
					for (n.data.copy(t), e -= n.data.length; n = n.next;) {
						var i = n.data, a = e > i.length ? i.length : e;
						if (i.copy(t, t.length - e, 0, a), e -= a, e === 0) {
							a === i.length ? (++r, this.head = n.next ? n.next : this.tail = null) : (this.head = n, n.data = i.slice(a));
							break;
						}
						++r;
					}
					return this.length -= r, t;
				}
			},
			{
				key: f,
				value: function(e, t) {
					return d(this, r(r({}, t), {}, {
						depth: 0,
						customInspect: !1
					}));
				}
			}
		]), e;
	}();
})), _t = /* @__PURE__ */ _(((e, t) => {
	pe();
	function n(e, t) {
		var n = this, a = this._readableState && this._readableState.destroyed, s = this._writableState && this._writableState.destroyed;
		return a || s ? (t ? t(e) : e && (this._writableState ? this._writableState.errorEmitted || (this._writableState.errorEmitted = !0, U.nextTick(o, this, e)) : U.nextTick(o, this, e)), this) : (this._readableState && (this._readableState.destroyed = !0), this._writableState && (this._writableState.destroyed = !0), this._destroy(e || null, function(e) {
			!t && e ? n._writableState ? n._writableState.errorEmitted ? U.nextTick(i, n) : (n._writableState.errorEmitted = !0, U.nextTick(r, n, e)) : U.nextTick(r, n, e) : t ? (U.nextTick(i, n), t(e)) : U.nextTick(i, n);
		}), this);
	}
	function r(e, t) {
		o(e, t), i(e);
	}
	function i(e) {
		e._writableState && !e._writableState.emitClose || e._readableState && !e._readableState.emitClose || e.emit("close");
	}
	function a() {
		this._readableState && (this._readableState.destroyed = !1, this._readableState.reading = !1, this._readableState.ended = !1, this._readableState.endEmitted = !1), this._writableState && (this._writableState.destroyed = !1, this._writableState.ended = !1, this._writableState.ending = !1, this._writableState.finalCalled = !1, this._writableState.prefinished = !1, this._writableState.finished = !1, this._writableState.errorEmitted = !1);
	}
	function o(e, t) {
		e.emit("error", t);
	}
	function s(e, t) {
		var n = e._readableState, r = e._writableState;
		n && n.autoDestroy || r && r.autoDestroy ? e.destroy(t) : e.emit("error", t);
	}
	t.exports = {
		destroy: n,
		undestroy: a,
		errorOrDestroy: s
	};
})), vt = /* @__PURE__ */ _(((e, t) => {
	function n(e, t) {
		e.prototype = Object.create(t.prototype), e.prototype.constructor = e, e.__proto__ = t;
	}
	var r = {};
	function i(e, t, i) {
		i || (i = Error);
		function a(e, n, r) {
			return typeof t == "string" ? t : t(e, n, r);
		}
		var o = /* @__PURE__ */ function(e) {
			n(t, e);
			function t(t, n, r) {
				return e.call(this, a(t, n, r)) || this;
			}
			return t;
		}(i);
		o.prototype.name = i.name, o.prototype.code = e, r[e] = o;
	}
	function a(e, t) {
		if (Array.isArray(e)) {
			var n = e.length;
			return e = e.map(function(e) {
				return String(e);
			}), n > 2 ? `one of ${t} ${e.slice(0, n - 1).join(", ")}, or ` + e[n - 1] : n === 2 ? `one of ${t} ${e[0]} or ${e[1]}` : `of ${t} ${e[0]}`;
		}
		return `of ${t} ${String(e)}`;
	}
	function o(e, t, n) {
		return e.substr(!n || n < 0 ? 0 : +n, t.length) === t;
	}
	function s(e, t, n) {
		return (n === void 0 || n > e.length) && (n = e.length), e.substring(n - t.length, n) === t;
	}
	function c(e, t, n) {
		return typeof n != "number" && (n = 0), n + t.length > e.length ? !1 : e.indexOf(t, n) !== -1;
	}
	i("ERR_INVALID_OPT_VALUE", function(e, t) {
		return "The value \"" + t + "\" is invalid for option \"" + e + "\"";
	}, TypeError), i("ERR_INVALID_ARG_TYPE", function(e, t, n) {
		var r;
		typeof t == "string" && o(t, "not ") ? (r = "must not be", t = t.replace(/^not /, "")) : r = "must be";
		var i = s(e, " argument") ? `The ${e} ${r} ${a(t, "type")}` : `The "${e}" ${c(e, ".") ? "property" : "argument"} ${r} ${a(t, "type")}`;
		return i += `. Received type ${typeof n}`, i;
	}, TypeError), i("ERR_STREAM_PUSH_AFTER_EOF", "stream.push() after EOF"), i("ERR_METHOD_NOT_IMPLEMENTED", function(e) {
		return "The " + e + " method is not implemented";
	}), i("ERR_STREAM_PREMATURE_CLOSE", "Premature close"), i("ERR_STREAM_DESTROYED", function(e) {
		return "Cannot call " + e + " after a stream was destroyed";
	}), i("ERR_MULTIPLE_CALLBACK", "Callback called multiple times"), i("ERR_STREAM_CANNOT_PIPE", "Cannot pipe, not readable"), i("ERR_STREAM_WRITE_AFTER_END", "write after end"), i("ERR_STREAM_NULL_VALUES", "May not write null values to stream", TypeError), i("ERR_UNKNOWN_ENCODING", function(e) {
		return "Unknown encoding: " + e;
	}, TypeError), i("ERR_STREAM_UNSHIFT_AFTER_END_EVENT", "stream.unshift() after end event"), t.exports.codes = r;
})), yt = /* @__PURE__ */ _(((e, t) => {
	var n = vt().codes.ERR_INVALID_OPT_VALUE;
	function r(e, t, n) {
		return e.highWaterMark == null ? t ? e[n] : null : e.highWaterMark;
	}
	function i(e, t, i, a) {
		var o = r(t, a, i);
		if (o != null) {
			if (!(isFinite(o) && Math.floor(o) === o) || o < 0) throw new n(a ? i : "highWaterMark", o);
			return Math.floor(o);
		}
		return e.objectMode ? 16 : 16384;
	}
	t.exports = { getHighWaterMark: i };
})), bt = /* @__PURE__ */ _(((e, t) => {
	L(), t.exports = n;
	function n(e, t) {
		if (r("noDeprecation")) return e;
		var n = !1;
		function i() {
			if (!n) {
				if (r("throwDeprecation")) throw Error(t);
				r("traceDeprecation") ? console.trace(t) : console.warn(t), n = !0;
			}
			return e.apply(this, arguments);
		}
		return i;
	}
	function r(e) {
		try {
			if (!I.localStorage) return !1;
		} catch {
			return !1;
		}
		var t = I.localStorage[e];
		return t != null && String(t).toLowerCase() === "true";
	}
})), xt = /* @__PURE__ */ _(((e, t) => {
	L(), pe(), t.exports = T;
	function n(e) {
		var t = this;
		this.next = null, this.entry = null, this.finish = function() {
			re(t, e);
		};
	}
	var r;
	T.WritableState = C;
	var i = { deprecate: bt() }, a = me(), o = _e().Buffer, s = (I === void 0 ? typeof window < "u" ? window : typeof self < "u" ? self : {} : I).Uint8Array || function() {};
	function c(e) {
		return o.from(e);
	}
	function l(e) {
		return o.isBuffer(e) || e instanceof s;
	}
	var u = _t(), d = yt().getHighWaterMark, f = vt().codes, p = f.ERR_INVALID_ARG_TYPE, m = f.ERR_METHOD_NOT_IMPLEMENTED, h = f.ERR_MULTIPLE_CALLBACK, g = f.ERR_STREAM_CANNOT_PIPE, _ = f.ERR_STREAM_DESTROYED, v = f.ERR_STREAM_NULL_VALUES, y = f.ERR_STREAM_WRITE_AFTER_END, b = f.ERR_UNKNOWN_ENCODING, x = u.errorOrDestroy;
	F()(T, a);
	function S() {}
	function C(e, t, i) {
		r = r || St(), e = e || {}, typeof i != "boolean" && (i = t instanceof r), this.objectMode = !!e.objectMode, i && (this.objectMode = this.objectMode || !!e.writableObjectMode), this.highWaterMark = d(this, e, "writableHighWaterMark", i), this.finalCalled = !1, this.needDrain = !1, this.ending = !1, this.ended = !1, this.finished = !1, this.destroyed = !1;
		var a = e.decodeStrings === !1;
		this.decodeStrings = !a, this.defaultEncoding = e.defaultEncoding || "utf8", this.length = 0, this.writing = !1, this.corked = 0, this.sync = !0, this.bufferProcessing = !1, this.onwrite = function(e) {
			N(t, e);
		}, this.writecb = null, this.writelen = 0, this.bufferedRequest = null, this.lastBufferedRequest = null, this.pendingcb = 0, this.prefinished = !1, this.errorEmitted = !1, this.emitClose = e.emitClose !== !1, this.autoDestroy = !!e.autoDestroy, this.bufferedRequestCount = 0, this.corkedRequestsFree = new n(this);
	}
	C.prototype.getBuffer = function() {
		for (var e = this.bufferedRequest, t = []; e;) t.push(e), e = e.next;
		return t;
	}, (function() {
		try {
			Object.defineProperty(C.prototype, "buffer", { get: i.deprecate(function() {
				return this.getBuffer();
			}, "_writableState.buffer is deprecated. Use _writableState.getBuffer instead.", "DEP0003") });
		} catch {}
	})();
	var w;
	typeof Symbol == "function" && Symbol.hasInstance && typeof Function.prototype[Symbol.hasInstance] == "function" ? (w = Function.prototype[Symbol.hasInstance], Object.defineProperty(T, Symbol.hasInstance, { value: function(e) {
		return w.call(this, e) ? !0 : this === T && e && e._writableState instanceof C;
	} })) : w = function(e) {
		return e instanceof this;
	};
	function T(e) {
		r = r || St();
		var t = this instanceof r;
		if (!t && !w.call(T, this)) return new T(e);
		this._writableState = new C(e, this, t), this.writable = !0, e && (typeof e.write == "function" && (this._write = e.write), typeof e.writev == "function" && (this._writev = e.writev), typeof e.destroy == "function" && (this._destroy = e.destroy), typeof e.final == "function" && (this._final = e.final)), a.call(this);
	}
	T.prototype.pipe = function() {
		x(this, new g());
	};
	function E(e, t) {
		var n = new y();
		x(e, n), U.nextTick(t, n);
	}
	function D(e, t, n, r) {
		var i;
		return n === null ? i = new v() : typeof n != "string" && !t.objectMode && (i = new p("chunk", ["string", "Buffer"], n)), !i || (x(e, i), U.nextTick(r, i), !1);
	}
	T.prototype.write = function(e, t, n) {
		var r = this._writableState, i = !1, a = !r.objectMode && l(e);
		return a && !o.isBuffer(e) && (e = c(e)), typeof t == "function" && (n = t, t = null), a ? t = "buffer" : t || (t = r.defaultEncoding), typeof n != "function" && (n = S), r.ending ? E(this, n) : (a || D(this, r, e, n)) && (r.pendingcb++, i = k(this, r, a, e, t, n)), i;
	}, T.prototype.cork = function() {
		this._writableState.corked++;
	}, T.prototype.uncork = function() {
		var e = this._writableState;
		e.corked && (e.corked--, !e.writing && !e.corked && !e.bufferProcessing && e.bufferedRequest && z(this, e));
	}, T.prototype.setDefaultEncoding = function(e) {
		if (typeof e == "string" && (e = e.toLowerCase()), !([
			"hex",
			"utf8",
			"utf-8",
			"ascii",
			"binary",
			"base64",
			"ucs2",
			"ucs-2",
			"utf16le",
			"utf-16le",
			"raw"
		].indexOf((e + "").toLowerCase()) > -1)) throw new b(e);
		return this._writableState.defaultEncoding = e, this;
	}, Object.defineProperty(T.prototype, "writableBuffer", {
		enumerable: !1,
		get: function() {
			return this._writableState && this._writableState.getBuffer();
		}
	});
	function O(e, t, n) {
		return !e.objectMode && e.decodeStrings !== !1 && typeof t == "string" && (t = o.from(t, n)), t;
	}
	Object.defineProperty(T.prototype, "writableHighWaterMark", {
		enumerable: !1,
		get: function() {
			return this._writableState.highWaterMark;
		}
	});
	function k(e, t, n, r, i, a) {
		if (!n) {
			var o = O(t, r, i);
			r !== o && (n = !0, i = "buffer", r = o);
		}
		var s = t.objectMode ? 1 : r.length;
		t.length += s;
		var c = t.length < t.highWaterMark;
		if (c || (t.needDrain = !0), t.writing || t.corked) {
			var l = t.lastBufferedRequest;
			t.lastBufferedRequest = {
				chunk: r,
				encoding: i,
				isBuf: n,
				callback: a,
				next: null
			}, l ? l.next = t.lastBufferedRequest : t.bufferedRequest = t.lastBufferedRequest, t.bufferedRequestCount += 1;
		} else A(e, t, !1, s, r, i, a);
		return c;
	}
	function A(e, t, n, r, i, a, o) {
		t.writelen = r, t.writecb = o, t.writing = !0, t.sync = !0, t.destroyed ? t.onwrite(new _("write")) : n ? e._writev(i, t.onwrite) : e._write(i, a, t.onwrite), t.sync = !1;
	}
	function j(e, t, n, r, i) {
		--t.pendingcb, n ? (U.nextTick(i, r), U.nextTick(V, e, t), e._writableState.errorEmitted = !0, x(e, r)) : (i(r), e._writableState.errorEmitted = !0, x(e, r), V(e, t));
	}
	function M(e) {
		e.writing = !1, e.writecb = null, e.length -= e.writelen, e.writelen = 0;
	}
	function N(e, t) {
		var n = e._writableState, r = n.sync, i = n.writecb;
		if (typeof i != "function") throw new h();
		if (M(n), t) j(e, n, r, t, i);
		else {
			var a = B(n) || e.destroyed;
			!a && !n.corked && !n.bufferProcessing && n.bufferedRequest && z(e, n), r ? U.nextTick(P, e, n, a, i) : P(e, n, a, i);
		}
	}
	function P(e, t, n, r) {
		n || R(e, t), t.pendingcb--, r(), V(e, t);
	}
	function R(e, t) {
		t.length === 0 && t.needDrain && (t.needDrain = !1, e.emit("drain"));
	}
	function z(e, t) {
		t.bufferProcessing = !0;
		var r = t.bufferedRequest;
		if (e._writev && r && r.next) {
			var i = t.bufferedRequestCount, a = Array(i), o = t.corkedRequestsFree;
			o.entry = r;
			for (var s = 0, c = !0; r;) a[s] = r, r.isBuf || (c = !1), r = r.next, s += 1;
			a.allBuffers = c, A(e, t, !0, t.length, a, "", o.finish), t.pendingcb++, t.lastBufferedRequest = null, o.next ? (t.corkedRequestsFree = o.next, o.next = null) : t.corkedRequestsFree = new n(t), t.bufferedRequestCount = 0;
		} else {
			for (; r;) {
				var l = r.chunk, u = r.encoding, d = r.callback;
				if (A(e, t, !1, t.objectMode ? 1 : l.length, l, u, d), r = r.next, t.bufferedRequestCount--, t.writing) break;
			}
			r === null && (t.lastBufferedRequest = null);
		}
		t.bufferedRequest = r, t.bufferProcessing = !1;
	}
	T.prototype._write = function(e, t, n) {
		n(new m("_write()"));
	}, T.prototype._writev = null, T.prototype.end = function(e, t, n) {
		var r = this._writableState;
		return typeof e == "function" ? (n = e, e = null, t = null) : typeof t == "function" && (n = t, t = null), e != null && this.write(e, t), r.corked && (r.corked = 1, this.uncork()), r.ending || ne(this, r, n), this;
	}, Object.defineProperty(T.prototype, "writableLength", {
		enumerable: !1,
		get: function() {
			return this._writableState.length;
		}
	});
	function B(e) {
		return e.ending && e.length === 0 && e.bufferedRequest === null && !e.finished && !e.writing;
	}
	function ee(e, t) {
		e._final(function(n) {
			t.pendingcb--, n && x(e, n), t.prefinished = !0, e.emit("prefinish"), V(e, t);
		});
	}
	function te(e, t) {
		!t.prefinished && !t.finalCalled && (typeof e._final == "function" && !t.destroyed ? (t.pendingcb++, t.finalCalled = !0, U.nextTick(ee, e, t)) : (t.prefinished = !0, e.emit("prefinish")));
	}
	function V(e, t) {
		var n = B(t);
		if (n && (te(e, t), t.pendingcb === 0 && (t.finished = !0, e.emit("finish"), t.autoDestroy))) {
			var r = e._readableState;
			(!r || r.autoDestroy && r.endEmitted) && e.destroy();
		}
		return n;
	}
	function ne(e, t, n) {
		t.ending = !0, V(e, t), n && (t.finished ? U.nextTick(n) : e.once("finish", n)), t.ended = !0, e.writable = !1;
	}
	function re(e, t, n) {
		var r = e.entry;
		for (e.entry = null; r;) {
			var i = r.callback;
			t.pendingcb--, i(n), r = r.next;
		}
		t.corkedRequestsFree.next = e;
	}
	Object.defineProperty(T.prototype, "destroyed", {
		enumerable: !1,
		get: function() {
			return this._writableState !== void 0 && this._writableState.destroyed;
		},
		set: function(e) {
			this._writableState && (this._writableState.destroyed = e);
		}
	}), T.prototype.destroy = u.destroy, T.prototype._undestroy = u.undestroy, T.prototype._destroy = function(e, t) {
		t(e);
	};
})), St = /* @__PURE__ */ _(((e, t) => {
	pe();
	var n = Object.keys || function(e) {
		var t = [];
		for (var n in e) t.push(n);
		return t;
	};
	t.exports = c;
	var r = Ot(), i = xt();
	F()(c, r);
	for (var a = n(i.prototype), o = 0; o < a.length; o++) {
		var s = a[o];
		c.prototype[s] || (c.prototype[s] = i.prototype[s]);
	}
	function c(e) {
		if (!(this instanceof c)) return new c(e);
		r.call(this, e), i.call(this, e), this.allowHalfOpen = !0, e && (e.readable === !1 && (this.readable = !1), e.writable === !1 && (this.writable = !1), e.allowHalfOpen === !1 && (this.allowHalfOpen = !1, this.once("end", l)));
	}
	Object.defineProperty(c.prototype, "writableHighWaterMark", {
		enumerable: !1,
		get: function() {
			return this._writableState.highWaterMark;
		}
	}), Object.defineProperty(c.prototype, "writableBuffer", {
		enumerable: !1,
		get: function() {
			return this._writableState && this._writableState.getBuffer();
		}
	}), Object.defineProperty(c.prototype, "writableLength", {
		enumerable: !1,
		get: function() {
			return this._writableState.length;
		}
	});
	function l() {
		this._writableState.ended || U.nextTick(u, this);
	}
	function u(e) {
		e.end();
	}
	Object.defineProperty(c.prototype, "destroyed", {
		enumerable: !1,
		get: function() {
			return this._readableState === void 0 || this._writableState === void 0 ? !1 : this._readableState.destroyed && this._writableState.destroyed;
		},
		set: function(e) {
			this._readableState !== void 0 && this._writableState !== void 0 && (this._readableState.destroyed = e, this._writableState.destroyed = e);
		}
	});
})), Ct = /* @__PURE__ */ _(((e, t) => {
	var n = _e(), r = n.Buffer;
	function i(e, t) {
		for (var n in e) t[n] = e[n];
	}
	r.from && r.alloc && r.allocUnsafe && r.allocUnsafeSlow ? t.exports = n : (i(n, e), e.Buffer = a);
	function a(e, t, n) {
		return r(e, t, n);
	}
	i(r, a), a.from = function(e, t, n) {
		if (typeof e == "number") throw TypeError("Argument must not be a number");
		return r(e, t, n);
	}, a.alloc = function(e, t, n) {
		if (typeof e != "number") throw TypeError("Argument must be a number");
		var i = r(e);
		return t === void 0 ? i.fill(0) : typeof n == "string" ? i.fill(t, n) : i.fill(t), i;
	}, a.allocUnsafe = function(e) {
		if (typeof e != "number") throw TypeError("Argument must be a number");
		return r(e);
	}, a.allocUnsafeSlow = function(e) {
		if (typeof e != "number") throw TypeError("Argument must be a number");
		return n.SlowBuffer(e);
	};
})), wt = /* @__PURE__ */ _(((e) => {
	var t = Ct().Buffer, n = t.isEncoding || function(e) {
		switch (e = "" + e, e && e.toLowerCase()) {
			case "hex":
			case "utf8":
			case "utf-8":
			case "ascii":
			case "binary":
			case "base64":
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le":
			case "raw": return !0;
			default: return !1;
		}
	};
	function r(e) {
		if (!e) return "utf8";
		for (var t;;) switch (e) {
			case "utf8":
			case "utf-8": return "utf8";
			case "ucs2":
			case "ucs-2":
			case "utf16le":
			case "utf-16le": return "utf16le";
			case "latin1":
			case "binary": return "latin1";
			case "base64":
			case "ascii":
			case "hex": return e;
			default:
				if (t) return;
				e = ("" + e).toLowerCase(), t = !0;
		}
	}
	function i(e) {
		var i = r(e);
		if (typeof i != "string" && (t.isEncoding === n || !n(e))) throw Error("Unknown encoding: " + e);
		return i || e;
	}
	e.StringDecoder = a;
	function a(e) {
		this.encoding = i(e);
		var n;
		switch (this.encoding) {
			case "utf16le":
				this.text = f, this.end = p, n = 4;
				break;
			case "utf8":
				this.fillLast = l, n = 4;
				break;
			case "base64":
				this.text = m, this.end = h, n = 3;
				break;
			default:
				this.write = g, this.end = _;
				return;
		}
		this.lastNeed = 0, this.lastTotal = 0, this.lastChar = t.allocUnsafe(n);
	}
	a.prototype.write = function(e) {
		if (e.length === 0) return "";
		var t, n;
		if (this.lastNeed) {
			if (t = this.fillLast(e), t === void 0) return "";
			n = this.lastNeed, this.lastNeed = 0;
		} else n = 0;
		return n < e.length ? t ? t + this.text(e, n) : this.text(e, n) : t || "";
	}, a.prototype.end = d, a.prototype.text = u, a.prototype.fillLast = function(e) {
		if (this.lastNeed <= e.length) return e.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, this.lastNeed), this.lastChar.toString(this.encoding, 0, this.lastTotal);
		e.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, e.length), this.lastNeed -= e.length;
	};
	function o(e) {
		return e <= 127 ? 0 : e >> 5 == 6 ? 2 : e >> 4 == 14 ? 3 : e >> 3 == 30 ? 4 : e >> 6 == 2 ? -1 : -2;
	}
	function s(e, t, n) {
		var r = t.length - 1;
		if (r < n) return 0;
		var i = o(t[r]);
		return i >= 0 ? (i > 0 && (e.lastNeed = i - 1), i) : --r < n || i === -2 ? 0 : (i = o(t[r]), i >= 0 ? (i > 0 && (e.lastNeed = i - 2), i) : --r < n || i === -2 ? 0 : (i = o(t[r]), i >= 0 ? (i > 0 && (i === 2 ? i = 0 : e.lastNeed = i - 3), i) : 0));
	}
	function c(e, t, n) {
		if ((t[0] & 192) != 128) return e.lastNeed = 0, "�";
		if (e.lastNeed > 1 && t.length > 1) {
			if ((t[1] & 192) != 128) return e.lastNeed = 1, "�";
			if (e.lastNeed > 2 && t.length > 2 && (t[2] & 192) != 128) return e.lastNeed = 2, "�";
		}
	}
	function l(e) {
		var t = this.lastTotal - this.lastNeed, n = c(this, e, t);
		if (n !== void 0) return n;
		if (this.lastNeed <= e.length) return e.copy(this.lastChar, t, 0, this.lastNeed), this.lastChar.toString(this.encoding, 0, this.lastTotal);
		e.copy(this.lastChar, t, 0, e.length), this.lastNeed -= e.length;
	}
	function u(e, t) {
		var n = s(this, e, t);
		if (!this.lastNeed) return e.toString("utf8", t);
		this.lastTotal = n;
		var r = e.length - (n - this.lastNeed);
		return e.copy(this.lastChar, 0, r), e.toString("utf8", t, r);
	}
	function d(e) {
		var t = e && e.length ? this.write(e) : "";
		return this.lastNeed ? t + "�" : t;
	}
	function f(e, t) {
		if ((e.length - t) % 2 == 0) {
			var n = e.toString("utf16le", t);
			if (n) {
				var r = n.charCodeAt(n.length - 1);
				if (r >= 55296 && r <= 56319) return this.lastNeed = 2, this.lastTotal = 4, this.lastChar[0] = e[e.length - 2], this.lastChar[1] = e[e.length - 1], n.slice(0, -1);
			}
			return n;
		}
		return this.lastNeed = 1, this.lastTotal = 2, this.lastChar[0] = e[e.length - 1], e.toString("utf16le", t, e.length - 1);
	}
	function p(e) {
		var t = e && e.length ? this.write(e) : "";
		if (this.lastNeed) {
			var n = this.lastTotal - this.lastNeed;
			return t + this.lastChar.toString("utf16le", 0, n);
		}
		return t;
	}
	function m(e, t) {
		var n = (e.length - t) % 3;
		return n === 0 ? e.toString("base64", t) : (this.lastNeed = 3 - n, this.lastTotal = 3, n === 1 ? this.lastChar[0] = e[e.length - 1] : (this.lastChar[0] = e[e.length - 2], this.lastChar[1] = e[e.length - 1]), e.toString("base64", t, e.length - n));
	}
	function h(e) {
		var t = e && e.length ? this.write(e) : "";
		return this.lastNeed ? t + this.lastChar.toString("base64", 0, 3 - this.lastNeed) : t;
	}
	function g(e) {
		return e.toString(this.encoding);
	}
	function _(e) {
		return e && e.length ? this.write(e) : "";
	}
})), Tt = /* @__PURE__ */ _(((e, t) => {
	var n = vt().codes.ERR_STREAM_PREMATURE_CLOSE;
	function r(e) {
		var t = !1;
		return function() {
			if (!t) {
				t = !0;
				var n = [...arguments];
				e.apply(this, n);
			}
		};
	}
	function i() {}
	function a(e) {
		return e.setHeader && typeof e.abort == "function";
	}
	function o(e, t, s) {
		if (typeof t == "function") return o(e, null, t);
		t || (t = {}), s = r(s || i);
		var c = t.readable || t.readable !== !1 && e.readable, l = t.writable || t.writable !== !1 && e.writable, u = function() {
			e.writable || f();
		}, d = e._writableState && e._writableState.finished, f = function() {
			l = !1, d = !0, c || s.call(e);
		}, p = e._readableState && e._readableState.endEmitted, m = function() {
			c = !1, p = !0, l || s.call(e);
		}, h = function(t) {
			s.call(e, t);
		}, g = function() {
			var t;
			if (c && !p) return e._readableState && e._readableState.ended || (t = new n()), s.call(e, t);
			if (l && !d) return e._writableState && e._writableState.ended || (t = new n()), s.call(e, t);
		}, _ = function() {
			e.req.on("finish", f);
		};
		return a(e) ? (e.on("complete", f), e.on("abort", g), e.req ? _() : e.on("request", _)) : l && !e._writableState && (e.on("end", u), e.on("close", u)), e.on("end", m), e.on("finish", f), t.error !== !1 && e.on("error", h), e.on("close", g), function() {
			e.removeListener("complete", f), e.removeListener("abort", g), e.removeListener("request", _), e.req && e.req.removeListener("finish", f), e.removeListener("end", u), e.removeListener("close", u), e.removeListener("finish", f), e.removeListener("end", m), e.removeListener("error", h), e.removeListener("close", g);
		};
	}
	t.exports = o;
})), Et = /* @__PURE__ */ _(((e, t) => {
	pe();
	var n;
	function r(e, t, n) {
		return t = i(t), t in e ? Object.defineProperty(e, t, {
			value: n,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[t] = n, e;
	}
	function i(e) {
		var t = a(e, "string");
		return typeof t == "symbol" ? t : String(t);
	}
	function a(e, t) {
		if (typeof e != "object" || !e) return e;
		var n = e[Symbol.toPrimitive];
		if (n !== void 0) {
			var r = n.call(e, t || "default");
			if (typeof r != "object") return r;
			throw TypeError("@@toPrimitive must return a primitive value.");
		}
		return (t === "string" ? String : Number)(e);
	}
	var o = Tt(), s = Symbol("lastResolve"), c = Symbol("lastReject"), l = Symbol("error"), u = Symbol("ended"), d = Symbol("lastPromise"), f = Symbol("handlePromise"), p = Symbol("stream");
	function m(e, t) {
		return {
			value: e,
			done: t
		};
	}
	function h(e) {
		var t = e[s];
		if (t !== null) {
			var n = e[p].read();
			n !== null && (e[d] = null, e[s] = null, e[c] = null, t(m(n, !1)));
		}
	}
	function g(e) {
		U.nextTick(h, e);
	}
	function _(e, t) {
		return function(n, r) {
			e.then(function() {
				t[u] ? n(m(void 0, !0)) : t[f](n, r);
			}, r);
		};
	}
	var v = Object.getPrototypeOf(function() {}), y = Object.setPrototypeOf((n = {
		get stream() {
			return this[p];
		},
		next: function() {
			var e = this, t = this[l];
			if (t !== null) return Promise.reject(t);
			if (this[u]) return Promise.resolve(m(void 0, !0));
			if (this[p].destroyed) return new Promise(function(t, n) {
				U.nextTick(function() {
					e[l] ? n(e[l]) : t(m(void 0, !0));
				});
			});
			var n = this[d], r;
			if (n) r = new Promise(_(n, this));
			else {
				var i = this[p].read();
				if (i !== null) return Promise.resolve(m(i, !1));
				r = new Promise(this[f]);
			}
			return this[d] = r, r;
		}
	}, r(n, Symbol.asyncIterator, function() {
		return this;
	}), r(n, "return", function() {
		var e = this;
		return new Promise(function(t, n) {
			e[p].destroy(null, function(e) {
				e ? n(e) : t(m(void 0, !0));
			});
		});
	}), n), v);
	t.exports = function(e) {
		var t, n = Object.create(y, (t = {}, r(t, p, {
			value: e,
			writable: !0
		}), r(t, s, {
			value: null,
			writable: !0
		}), r(t, c, {
			value: null,
			writable: !0
		}), r(t, l, {
			value: null,
			writable: !0
		}), r(t, u, {
			value: e._readableState.endEmitted,
			writable: !0
		}), r(t, f, {
			value: function(e, t) {
				var r = n[p].read();
				r ? (n[d] = null, n[s] = null, n[c] = null, e(m(r, !1))) : (n[s] = e, n[c] = t);
			},
			writable: !0
		}), t));
		return n[d] = null, o(e, function(e) {
			if (e && e.code !== "ERR_STREAM_PREMATURE_CLOSE") {
				var t = n[c];
				t !== null && (n[d] = null, n[s] = null, n[c] = null, t(e)), n[l] = e;
			} else {
				var r = n[s];
				r !== null && (n[d] = null, n[s] = null, n[c] = null, r(m(void 0, !0))), n[u] = !0;
			}
		}), e.on("readable", g.bind(null, n)), n;
	};
})), Dt = /* @__PURE__ */ _(((e, t) => {
	t.exports = function() {
		throw Error("Readable.from is not available in the browser");
	};
})), Ot = /* @__PURE__ */ _(((e, t) => {
	L(), pe(), t.exports = E;
	var n;
	E.ReadableState = T, P().EventEmitter;
	var r = function(e, t) {
		return e.listeners(t).length;
	}, i = me(), a = _e().Buffer, o = (I === void 0 ? typeof window < "u" ? window : typeof self < "u" ? self : {} : I).Uint8Array || function() {};
	function s(e) {
		return a.from(e);
	}
	function c(e) {
		return a.isBuffer(e) || e instanceof o;
	}
	var l = ht(), u = l && l.debuglog ? l.debuglog("stream") : function() {}, d = gt(), f = _t(), p = yt().getHighWaterMark, m = vt().codes, h = m.ERR_INVALID_ARG_TYPE, g = m.ERR_STREAM_PUSH_AFTER_EOF, _ = m.ERR_METHOD_NOT_IMPLEMENTED, v = m.ERR_STREAM_UNSHIFT_AFTER_END_EVENT, y, b, x;
	F()(E, i);
	var S = f.errorOrDestroy, C = [
		"error",
		"close",
		"destroy",
		"pause",
		"resume"
	];
	function w(e, t, n) {
		if (typeof e.prependListener == "function") return e.prependListener(t, n);
		!e._events || !e._events[t] ? e.on(t, n) : Array.isArray(e._events[t]) ? e._events[t].unshift(n) : e._events[t] = [n, e._events[t]];
	}
	function T(e, t, r) {
		n = n || St(), e = e || {}, typeof r != "boolean" && (r = t instanceof n), this.objectMode = !!e.objectMode, r && (this.objectMode = this.objectMode || !!e.readableObjectMode), this.highWaterMark = p(this, e, "readableHighWaterMark", r), this.buffer = new d(), this.length = 0, this.pipes = null, this.pipesCount = 0, this.flowing = null, this.ended = !1, this.endEmitted = !1, this.reading = !1, this.sync = !0, this.needReadable = !1, this.emittedReadable = !1, this.readableListening = !1, this.resumeScheduled = !1, this.paused = !0, this.emitClose = e.emitClose !== !1, this.autoDestroy = !!e.autoDestroy, this.destroyed = !1, this.defaultEncoding = e.defaultEncoding || "utf8", this.awaitDrain = 0, this.readingMore = !1, this.decoder = null, this.encoding = null, e.encoding && (y || (y = wt().StringDecoder), this.decoder = new y(e.encoding), this.encoding = e.encoding);
	}
	function E(e) {
		if (n = n || St(), !(this instanceof E)) return new E(e);
		var t = this instanceof n;
		this._readableState = new T(e, this, t), this.readable = !0, e && (typeof e.read == "function" && (this._read = e.read), typeof e.destroy == "function" && (this._destroy = e.destroy)), i.call(this);
	}
	Object.defineProperty(E.prototype, "destroyed", {
		enumerable: !1,
		get: function() {
			return this._readableState !== void 0 && this._readableState.destroyed;
		},
		set: function(e) {
			this._readableState && (this._readableState.destroyed = e);
		}
	}), E.prototype.destroy = f.destroy, E.prototype._undestroy = f.undestroy, E.prototype._destroy = function(e, t) {
		t(e);
	}, E.prototype.push = function(e, t) {
		var n = this._readableState, r;
		return n.objectMode ? r = !0 : typeof e == "string" && (t = t || n.defaultEncoding, t !== n.encoding && (e = a.from(e, t), t = ""), r = !0), D(this, e, t, !1, r);
	}, E.prototype.unshift = function(e) {
		return D(this, e, null, !0, !1);
	};
	function D(e, t, n, r, i) {
		u("readableAddChunk", t);
		var o = e._readableState;
		if (t === null) o.reading = !1, N(e, o);
		else {
			var c;
			if (i || (c = k(o, t)), c) S(e, c);
			else if (o.objectMode || t && t.length > 0) {
				if (typeof t != "string" && !o.objectMode && Object.getPrototypeOf(t) !== a.prototype && (t = s(t)), r) o.endEmitted ? S(e, new v()) : O(e, o, t, !0);
				else if (o.ended) S(e, new g());
				else if (o.destroyed) return !1;
				else o.reading = !1, o.decoder && !n ? (t = o.decoder.write(t), o.objectMode || t.length !== 0 ? O(e, o, t, !1) : B(e, o)) : O(e, o, t, !1);
			} else r || (o.reading = !1, B(e, o));
		}
		return !o.ended && (o.length < o.highWaterMark || o.length === 0);
	}
	function O(e, t, n, r) {
		t.flowing && t.length === 0 && !t.sync ? (t.awaitDrain = 0, e.emit("data", n)) : (t.length += t.objectMode ? 1 : n.length, r ? t.buffer.unshift(n) : t.buffer.push(n), t.needReadable && R(e)), B(e, t);
	}
	function k(e, t) {
		var n;
		return !c(t) && typeof t != "string" && t !== void 0 && !e.objectMode && (n = new h("chunk", [
			"string",
			"Buffer",
			"Uint8Array"
		], t)), n;
	}
	E.prototype.isPaused = function() {
		return this._readableState.flowing === !1;
	}, E.prototype.setEncoding = function(e) {
		y || (y = wt().StringDecoder);
		var t = new y(e);
		this._readableState.decoder = t, this._readableState.encoding = this._readableState.decoder.encoding;
		for (var n = this._readableState.buffer.head, r = ""; n !== null;) r += t.write(n.data), n = n.next;
		return this._readableState.buffer.clear(), r !== "" && this._readableState.buffer.push(r), this._readableState.length = r.length, this;
	};
	var A = 1073741824;
	function j(e) {
		return e >= A ? e = A : (e--, e |= e >>> 1, e |= e >>> 2, e |= e >>> 4, e |= e >>> 8, e |= e >>> 16, e++), e;
	}
	function M(e, t) {
		return e <= 0 || t.length === 0 && t.ended ? 0 : t.objectMode ? 1 : e === e ? (e > t.highWaterMark && (t.highWaterMark = j(e)), e <= t.length ? e : t.ended ? t.length : (t.needReadable = !0, 0)) : t.flowing && t.length ? t.buffer.head.data.length : t.length;
	}
	E.prototype.read = function(e) {
		u("read", e), e = parseInt(e, 10);
		var t = this._readableState, n = e;
		if (e !== 0 && (t.emittedReadable = !1), e === 0 && t.needReadable && ((t.highWaterMark === 0 ? t.length > 0 : t.length >= t.highWaterMark) || t.ended)) return u("read: emitReadable", t.length, t.ended), t.length === 0 && t.ended ? oe(this) : R(this), null;
		if (e = M(e, t), e === 0 && t.ended) return t.length === 0 && oe(this), null;
		var r = t.needReadable;
		u("need readable", r), (t.length === 0 || t.length - e < t.highWaterMark) && (r = !0, u("length less than watermark", r)), t.ended || t.reading ? (r = !1, u("reading or ended", r)) : r && (u("do read"), t.reading = !0, t.sync = !0, t.length === 0 && (t.needReadable = !0), this._read(t.highWaterMark), t.sync = !1, t.reading || (e = M(n, t)));
		var i = e > 0 ? H(e, t) : null;
		return i === null ? (t.needReadable = t.length <= t.highWaterMark, e = 0) : (t.length -= e, t.awaitDrain = 0), t.length === 0 && (t.ended || (t.needReadable = !0), n !== e && t.ended && oe(this)), i !== null && this.emit("data", i), i;
	};
	function N(e, t) {
		if (u("onEofChunk"), !t.ended) {
			if (t.decoder) {
				var n = t.decoder.end();
				n && n.length && (t.buffer.push(n), t.length += t.objectMode ? 1 : n.length);
			}
			t.ended = !0, t.sync ? R(e) : (t.needReadable = !1, t.emittedReadable || (t.emittedReadable = !0, z(e)));
		}
	}
	function R(e) {
		var t = e._readableState;
		u("emitReadable", t.needReadable, t.emittedReadable), t.needReadable = !1, t.emittedReadable || (u("emitReadable", t.flowing), t.emittedReadable = !0, U.nextTick(z, e));
	}
	function z(e) {
		var t = e._readableState;
		u("emitReadable_", t.destroyed, t.length, t.ended), !t.destroyed && (t.length || t.ended) && (e.emit("readable"), t.emittedReadable = !1), t.needReadable = !t.flowing && !t.ended && t.length <= t.highWaterMark, ae(e);
	}
	function B(e, t) {
		t.readingMore || (t.readingMore = !0, U.nextTick(ee, e, t));
	}
	function ee(e, t) {
		for (; !t.reading && !t.ended && (t.length < t.highWaterMark || t.flowing && t.length === 0);) {
			var n = t.length;
			if (u("maybeReadMore read 0"), e.read(0), n === t.length) break;
		}
		t.readingMore = !1;
	}
	E.prototype._read = function(e) {
		S(this, new _("_read()"));
	}, E.prototype.pipe = function(e, t) {
		var n = this, i = this._readableState;
		switch (i.pipesCount) {
			case 0:
				i.pipes = e;
				break;
			case 1:
				i.pipes = [i.pipes, e];
				break;
			default: i.pipes.push(e);
		}
		i.pipesCount += 1, u("pipe count=%d opts=%j", i.pipesCount, t);
		var a = (!t || t.end !== !1) && e !== U.stdout && e !== U.stderr ? s : g;
		i.endEmitted ? U.nextTick(a) : n.once("end", a), e.on("unpipe", o);
		function o(e, t) {
			u("onunpipe"), e === n && t && t.hasUnpiped === !1 && (t.hasUnpiped = !0, d());
		}
		function s() {
			u("onend"), e.end();
		}
		var c = te(n);
		e.on("drain", c);
		var l = !1;
		function d() {
			u("cleanup"), e.removeListener("close", m), e.removeListener("finish", h), e.removeListener("drain", c), e.removeListener("error", p), e.removeListener("unpipe", o), n.removeListener("end", s), n.removeListener("end", g), n.removeListener("data", f), l = !0, i.awaitDrain && (!e._writableState || e._writableState.needDrain) && c();
		}
		n.on("data", f);
		function f(t) {
			u("ondata");
			var r = e.write(t);
			u("dest.write", r), r === !1 && ((i.pipesCount === 1 && i.pipes === e || i.pipesCount > 1 && ce(i.pipes, e) !== -1) && !l && (u("false write response, pause", i.awaitDrain), i.awaitDrain++), n.pause());
		}
		function p(t) {
			u("onerror", t), g(), e.removeListener("error", p), r(e, "error") === 0 && S(e, t);
		}
		w(e, "error", p);
		function m() {
			e.removeListener("finish", h), g();
		}
		e.once("close", m);
		function h() {
			u("onfinish"), e.removeListener("close", m), g();
		}
		e.once("finish", h);
		function g() {
			u("unpipe"), n.unpipe(e);
		}
		return e.emit("pipe", n), i.flowing || (u("pipe resume"), n.resume()), e;
	};
	function te(e) {
		return function() {
			var t = e._readableState;
			u("pipeOnDrain", t.awaitDrain), t.awaitDrain && t.awaitDrain--, t.awaitDrain === 0 && r(e, "data") && (t.flowing = !0, ae(e));
		};
	}
	E.prototype.unpipe = function(e) {
		var t = this._readableState, n = { hasUnpiped: !1 };
		if (t.pipesCount === 0) return this;
		if (t.pipesCount === 1) return e && e !== t.pipes || (e || (e = t.pipes), t.pipes = null, t.pipesCount = 0, t.flowing = !1, e && e.emit("unpipe", this, n)), this;
		if (!e) {
			var r = t.pipes, i = t.pipesCount;
			t.pipes = null, t.pipesCount = 0, t.flowing = !1;
			for (var a = 0; a < i; a++) r[a].emit("unpipe", this, { hasUnpiped: !1 });
			return this;
		}
		var o = ce(t.pipes, e);
		return o === -1 || (t.pipes.splice(o, 1), --t.pipesCount, t.pipesCount === 1 && (t.pipes = t.pipes[0]), e.emit("unpipe", this, n)), this;
	}, E.prototype.on = function(e, t) {
		var n = i.prototype.on.call(this, e, t), r = this._readableState;
		return e === "data" ? (r.readableListening = this.listenerCount("readable") > 0, r.flowing !== !1 && this.resume()) : e === "readable" && !r.endEmitted && !r.readableListening && (r.readableListening = r.needReadable = !0, r.flowing = !1, r.emittedReadable = !1, u("on readable", r.length, r.reading), r.length ? R(this) : r.reading || U.nextTick(ne, this)), n;
	}, E.prototype.addListener = E.prototype.on, E.prototype.removeListener = function(e, t) {
		var n = i.prototype.removeListener.call(this, e, t);
		return e === "readable" && U.nextTick(V, this), n;
	}, E.prototype.removeAllListeners = function(e) {
		var t = i.prototype.removeAllListeners.apply(this, arguments);
		return (e === "readable" || e === void 0) && U.nextTick(V, this), t;
	};
	function V(e) {
		var t = e._readableState;
		t.readableListening = e.listenerCount("readable") > 0, t.resumeScheduled && !t.paused ? t.flowing = !0 : e.listenerCount("data") > 0 && e.resume();
	}
	function ne(e) {
		u("readable nexttick read 0"), e.read(0);
	}
	E.prototype.resume = function() {
		var e = this._readableState;
		return e.flowing || (u("resume"), e.flowing = !e.readableListening, re(this, e)), e.paused = !1, this;
	};
	function re(e, t) {
		t.resumeScheduled || (t.resumeScheduled = !0, U.nextTick(ie, e, t));
	}
	function ie(e, t) {
		u("resume", t.reading), t.reading || e.read(0), t.resumeScheduled = !1, e.emit("resume"), ae(e), t.flowing && !t.reading && e.read(0);
	}
	E.prototype.pause = function() {
		return u("call pause flowing=%j", this._readableState.flowing), this._readableState.flowing !== !1 && (u("pause"), this._readableState.flowing = !1, this.emit("pause")), this._readableState.paused = !0, this;
	};
	function ae(e) {
		var t = e._readableState;
		for (u("flow", t.flowing); t.flowing && e.read() !== null;);
	}
	E.prototype.wrap = function(e) {
		var t = this, n = this._readableState, r = !1;
		for (var i in e.on("end", function() {
			if (u("wrapped end"), n.decoder && !n.ended) {
				var e = n.decoder.end();
				e && e.length && t.push(e);
			}
			t.push(null);
		}), e.on("data", function(i) {
			u("wrapped data"), n.decoder && (i = n.decoder.write(i)), !(n.objectMode && i == null) && (n.objectMode || i && i.length) && (t.push(i) || (r = !0, e.pause()));
		}), e) this[i] === void 0 && typeof e[i] == "function" && (this[i] = function(t) {
			return function() {
				return e[t].apply(e, arguments);
			};
		}(i));
		for (var a = 0; a < C.length; a++) e.on(C[a], this.emit.bind(this, C[a]));
		return this._read = function(t) {
			u("wrapped _read", t), r && (r = !1, e.resume());
		}, this;
	}, typeof Symbol == "function" && (E.prototype[Symbol.asyncIterator] = function() {
		return b === void 0 && (b = Et()), b(this);
	}), Object.defineProperty(E.prototype, "readableHighWaterMark", {
		enumerable: !1,
		get: function() {
			return this._readableState.highWaterMark;
		}
	}), Object.defineProperty(E.prototype, "readableBuffer", {
		enumerable: !1,
		get: function() {
			return this._readableState && this._readableState.buffer;
		}
	}), Object.defineProperty(E.prototype, "readableFlowing", {
		enumerable: !1,
		get: function() {
			return this._readableState.flowing;
		},
		set: function(e) {
			this._readableState && (this._readableState.flowing = e);
		}
	}), E._fromList = H, Object.defineProperty(E.prototype, "readableLength", {
		enumerable: !1,
		get: function() {
			return this._readableState.length;
		}
	});
	function H(e, t) {
		if (t.length === 0) return null;
		var n;
		return t.objectMode ? n = t.buffer.shift() : !e || e >= t.length ? (n = t.decoder ? t.buffer.join("") : t.buffer.length === 1 ? t.buffer.first() : t.buffer.concat(t.length), t.buffer.clear()) : n = t.buffer.consume(e, t.decoder), n;
	}
	function oe(e) {
		var t = e._readableState;
		u("endReadable", t.endEmitted), t.endEmitted || (t.ended = !0, U.nextTick(se, t, e));
	}
	function se(e, t) {
		if (u("endReadableNT", e.endEmitted, e.length), !e.endEmitted && e.length === 0 && (e.endEmitted = !0, t.readable = !1, t.emit("end"), e.autoDestroy)) {
			var n = t._writableState;
			(!n || n.autoDestroy && n.finished) && t.destroy();
		}
	}
	typeof Symbol == "function" && (E.from = function(e, t) {
		return x === void 0 && (x = Dt()), x(E, e, t);
	});
	function ce(e, t) {
		for (var n = 0, r = e.length; n < r; n++) if (e[n] === t) return n;
		return -1;
	}
})), kt = /* @__PURE__ */ _(((e, t) => {
	t.exports = l;
	var n = vt().codes, r = n.ERR_METHOD_NOT_IMPLEMENTED, i = n.ERR_MULTIPLE_CALLBACK, a = n.ERR_TRANSFORM_ALREADY_TRANSFORMING, o = n.ERR_TRANSFORM_WITH_LENGTH_0, s = St();
	F()(l, s);
	function c(e, t) {
		var n = this._transformState;
		n.transforming = !1;
		var r = n.writecb;
		if (r === null) return this.emit("error", new i());
		n.writechunk = null, n.writecb = null, t != null && this.push(t), r(e);
		var a = this._readableState;
		a.reading = !1, (a.needReadable || a.length < a.highWaterMark) && this._read(a.highWaterMark);
	}
	function l(e) {
		if (!(this instanceof l)) return new l(e);
		s.call(this, e), this._transformState = {
			afterTransform: c.bind(this),
			needTransform: !1,
			transforming: !1,
			writecb: null,
			writechunk: null,
			writeencoding: null
		}, this._readableState.needReadable = !0, this._readableState.sync = !1, e && (typeof e.transform == "function" && (this._transform = e.transform), typeof e.flush == "function" && (this._flush = e.flush)), this.on("prefinish", u);
	}
	function u() {
		var e = this;
		typeof this._flush == "function" && !this._readableState.destroyed ? this._flush(function(t, n) {
			d(e, t, n);
		}) : d(this, null, null);
	}
	l.prototype.push = function(e, t) {
		return this._transformState.needTransform = !1, s.prototype.push.call(this, e, t);
	}, l.prototype._transform = function(e, t, n) {
		n(new r("_transform()"));
	}, l.prototype._write = function(e, t, n) {
		var r = this._transformState;
		if (r.writecb = n, r.writechunk = e, r.writeencoding = t, !r.transforming) {
			var i = this._readableState;
			(r.needTransform || i.needReadable || i.length < i.highWaterMark) && this._read(i.highWaterMark);
		}
	}, l.prototype._read = function(e) {
		var t = this._transformState;
		t.writechunk !== null && !t.transforming ? (t.transforming = !0, this._transform(t.writechunk, t.writeencoding, t.afterTransform)) : t.needTransform = !0;
	}, l.prototype._destroy = function(e, t) {
		s.prototype._destroy.call(this, e, function(e) {
			t(e);
		});
	};
	function d(e, t, n) {
		if (t) return e.emit("error", t);
		if (n != null && e.push(n), e._writableState.length) throw new o();
		if (e._transformState.transforming) throw new a();
		return e.push(null);
	}
})), At = /* @__PURE__ */ _(((e, t) => {
	t.exports = r;
	var n = kt();
	F()(r, n);
	function r(e) {
		if (!(this instanceof r)) return new r(e);
		n.call(this, e);
	}
	r.prototype._transform = function(e, t, n) {
		n(null, e);
	};
})), jt = /* @__PURE__ */ _(((e, t) => {
	var n;
	function r(e) {
		var t = !1;
		return function() {
			t || (t = !0, e.apply(void 0, arguments));
		};
	}
	var i = vt().codes, a = i.ERR_MISSING_ARGS, o = i.ERR_STREAM_DESTROYED;
	function s(e) {
		if (e) throw e;
	}
	function c(e) {
		return e.setHeader && typeof e.abort == "function";
	}
	function l(e, t, i, a) {
		a = r(a);
		var s = !1;
		e.on("close", function() {
			s = !0;
		}), n === void 0 && (n = Tt()), n(e, {
			readable: t,
			writable: i
		}, function(e) {
			if (e) return a(e);
			s = !0, a();
		});
		var l = !1;
		return function(t) {
			if (!s && !l) {
				if (l = !0, c(e)) return e.abort();
				if (typeof e.destroy == "function") return e.destroy();
				a(t || new o("pipe"));
			}
		};
	}
	function u(e) {
		e();
	}
	function d(e, t) {
		return e.pipe(t);
	}
	function f(e) {
		return !e.length || typeof e[e.length - 1] != "function" ? s : e.pop();
	}
	function p() {
		var e = [...arguments], t = f(e);
		if (Array.isArray(e[0]) && (e = e[0]), e.length < 2) throw new a("streams");
		var n, r = e.map(function(i, a) {
			var o = a < e.length - 1;
			return l(i, o, a > 0, function(e) {
				n || (n = e), e && r.forEach(u), !o && (r.forEach(u), t(n));
			});
		});
		return e.reduce(d);
	}
	t.exports = p;
})), Mt = /* @__PURE__ */ _(((e, t) => {
	t.exports = r;
	var n = P().EventEmitter;
	F()(r, n), r.Readable = Ot(), r.Writable = xt(), r.Duplex = St(), r.Transform = kt(), r.PassThrough = At(), r.finished = Tt(), r.pipeline = jt(), r.Stream = r;
	function r() {
		n.call(this);
	}
	r.prototype.pipe = function(e, t) {
		var r = this;
		function i(t) {
			e.writable && !1 === e.write(t) && r.pause && r.pause();
		}
		r.on("data", i);
		function a() {
			r.readable && r.resume && r.resume();
		}
		e.on("drain", a), e._isStdio || t && t.end === !1 || (r.on("end", s), r.on("close", c));
		var o = !1;
		function s() {
			o || (o = !0, e.end());
		}
		function c() {
			o || (o = !0, typeof e.destroy == "function" && e.destroy());
		}
		function l(e) {
			if (u(), n.listenerCount(this, "error") === 0) throw e;
		}
		r.on("error", l), e.on("error", l);
		function u() {
			r.removeListener("data", i), e.removeListener("drain", a), r.removeListener("end", s), r.removeListener("close", c), r.removeListener("error", l), e.removeListener("error", l), r.removeListener("end", u), r.removeListener("close", u), e.removeListener("close", u);
		}
		return r.on("end", u), r.on("close", u), e.on("close", u), e.emit("pipe", r), e;
	};
})), Nt = /* @__PURE__ */ _(((e) => {
	(function(e) {
		e.parser = function(e, t) {
			return new n(e, t);
		}, e.SAXParser = n, e.SAXStream = l, e.createStream = c, e.MAX_BUFFER_LENGTH = 65536;
		var t = [
			"comment",
			"sgmlDecl",
			"textNode",
			"tagName",
			"doctype",
			"procInstName",
			"procInstBody",
			"entity",
			"attribName",
			"attribValue",
			"cdata",
			"script"
		];
		e.EVENTS = [
			"text",
			"processinginstruction",
			"sgmldeclaration",
			"doctype",
			"comment",
			"opentagstart",
			"attribute",
			"opentag",
			"closetag",
			"opencdata",
			"cdata",
			"closecdata",
			"error",
			"end",
			"ready",
			"script",
			"opennamespace",
			"closenamespace"
		];
		function n(t, r) {
			if (!(this instanceof n)) return new n(t, r);
			var a = this;
			i(a), a.q = a.c = "", a.bufferCheckPosition = e.MAX_BUFFER_LENGTH, a.opt = r || {}, a.opt.lowercase = a.opt.lowercase || a.opt.lowercasetags, a.looseCase = a.opt.lowercase ? "toLowerCase" : "toUpperCase", a.tags = [], a.closed = a.closedRoot = a.sawRoot = !1, a.tag = a.error = null, a.strict = !!t, a.noscript = !!(t || a.opt.noscript), a.state = w.BEGIN, a.strictEntities = a.opt.strictEntities, a.ENTITIES = a.strictEntities ? Object.create(e.XML_ENTITIES) : Object.create(e.ENTITIES), a.attribList = [], a.opt.xmlns && (a.ns = Object.create(m)), a.trackPosition = a.opt.position !== !1, a.trackPosition && (a.position = a.line = a.column = 0), E(a, "onready");
		}
		Object.create || (Object.create = function(e) {
			function t() {}
			return t.prototype = e, new t();
		}), Object.keys || (Object.keys = function(e) {
			var t = [];
			for (var n in e) e.hasOwnProperty(n) && t.push(n);
			return t;
		});
		function r(n) {
			for (var r = Math.max(e.MAX_BUFFER_LENGTH, 10), i = 0, a = 0, o = t.length; a < o; a++) {
				var s = n[t[a]].length;
				if (s > r) switch (t[a]) {
					case "textNode":
						O(n);
						break;
					case "cdata":
						D(n, "oncdata", n.cdata), n.cdata = "";
						break;
					case "script":
						D(n, "onscript", n.script), n.script = "";
						break;
					default: A(n, "Max buffer length exceeded: " + t[a]);
				}
				i = Math.max(i, s);
			}
			n.bufferCheckPosition = e.MAX_BUFFER_LENGTH - i + n.position;
		}
		function i(e) {
			for (var n = 0, r = t.length; n < r; n++) e[t[n]] = "";
		}
		function a(e) {
			O(e), e.cdata !== "" && (D(e, "oncdata", e.cdata), e.cdata = ""), e.script !== "" && (D(e, "onscript", e.script), e.script = "");
		}
		n.prototype = {
			end: function() {
				j(this);
			},
			write: ee,
			resume: function() {
				return this.error = null, this;
			},
			close: function() {
				return this.write(null);
			},
			flush: function() {
				a(this);
			}
		};
		var o;
		try {
			o = Mt().Stream;
		} catch {
			o = function() {};
		}
		var s = e.EVENTS.filter(function(e) {
			return e !== "error" && e !== "end";
		});
		function c(e, t) {
			return new l(e, t);
		}
		function l(e, t) {
			if (!(this instanceof l)) return new l(e, t);
			o.apply(this), this._parser = new n(e, t), this.writable = !0, this.readable = !0;
			var r = this;
			this._parser.onend = function() {
				r.emit("end");
			}, this._parser.onerror = function(e) {
				r.emit("error", e), r._parser.error = null;
			}, this._decoder = null, s.forEach(function(e) {
				Object.defineProperty(r, "on" + e, {
					get: function() {
						return r._parser["on" + e];
					},
					set: function(t) {
						if (!t) return r.removeAllListeners(e), r._parser["on" + e] = t, t;
						r.on(e, t);
					},
					enumerable: !0,
					configurable: !1
				});
			});
		}
		l.prototype = Object.create(o.prototype, { constructor: { value: l } }), l.prototype.write = function(e) {
			if (typeof Buffer == "function" && typeof Buffer.isBuffer == "function" && Buffer.isBuffer(e)) {
				if (!this._decoder) {
					var t = wt().StringDecoder;
					this._decoder = new t("utf8");
				}
				e = this._decoder.write(e);
			}
			return this._parser.write(e.toString()), this.emit("data", e), !0;
		}, l.prototype.end = function(e) {
			return e && e.length && this.write(e), this._parser.end(), !0;
		}, l.prototype.on = function(e, t) {
			var n = this;
			return !n._parser["on" + e] && s.indexOf(e) !== -1 && (n._parser["on" + e] = function() {
				var t = arguments.length === 1 ? [arguments[0]] : Array.apply(null, arguments);
				t.splice(0, 0, e), n.emit.apply(n, t);
			}), o.prototype.on.call(n, e, t);
		};
		var u = "[CDATA[", d = "DOCTYPE", f = "http://www.w3.org/XML/1998/namespace", p = "http://www.w3.org/2000/xmlns/", m = {
			xml: f,
			xmlns: p
		}, h = /[:_A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/, g = /[:_A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u00B7\u0300-\u036F\u203F-\u2040.\d-]/, _ = /[#:_A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/, v = /[#:_A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u00B7\u0300-\u036F\u203F-\u2040.\d-]/;
		function y(e) {
			return e === " " || e === "\n" || e === "\r" || e === "	";
		}
		function b(e) {
			return e === "\"" || e === "'";
		}
		function x(e) {
			return e === ">" || y(e);
		}
		function S(e, t) {
			return e.test(t);
		}
		function C(e, t) {
			return !S(e, t);
		}
		var w = 0;
		for (var T in e.STATE = {
			BEGIN: w++,
			BEGIN_WHITESPACE: w++,
			TEXT: w++,
			TEXT_ENTITY: w++,
			OPEN_WAKA: w++,
			SGML_DECL: w++,
			SGML_DECL_QUOTED: w++,
			DOCTYPE: w++,
			DOCTYPE_QUOTED: w++,
			DOCTYPE_DTD: w++,
			DOCTYPE_DTD_QUOTED: w++,
			COMMENT_STARTING: w++,
			COMMENT: w++,
			COMMENT_ENDING: w++,
			COMMENT_ENDED: w++,
			CDATA: w++,
			CDATA_ENDING: w++,
			CDATA_ENDING_2: w++,
			PROC_INST: w++,
			PROC_INST_BODY: w++,
			PROC_INST_ENDING: w++,
			OPEN_TAG: w++,
			OPEN_TAG_SLASH: w++,
			ATTRIB: w++,
			ATTRIB_NAME: w++,
			ATTRIB_NAME_SAW_WHITE: w++,
			ATTRIB_VALUE: w++,
			ATTRIB_VALUE_QUOTED: w++,
			ATTRIB_VALUE_CLOSED: w++,
			ATTRIB_VALUE_UNQUOTED: w++,
			ATTRIB_VALUE_ENTITY_Q: w++,
			ATTRIB_VALUE_ENTITY_U: w++,
			CLOSE_TAG: w++,
			CLOSE_TAG_SAW_WHITE: w++,
			SCRIPT: w++,
			SCRIPT_ENDING: w++
		}, e.XML_ENTITIES = {
			amp: "&",
			gt: ">",
			lt: "<",
			quot: "\"",
			apos: "'"
		}, e.ENTITIES = {
			amp: "&",
			gt: ">",
			lt: "<",
			quot: "\"",
			apos: "'",
			AElig: 198,
			Aacute: 193,
			Acirc: 194,
			Agrave: 192,
			Aring: 197,
			Atilde: 195,
			Auml: 196,
			Ccedil: 199,
			ETH: 208,
			Eacute: 201,
			Ecirc: 202,
			Egrave: 200,
			Euml: 203,
			Iacute: 205,
			Icirc: 206,
			Igrave: 204,
			Iuml: 207,
			Ntilde: 209,
			Oacute: 211,
			Ocirc: 212,
			Ograve: 210,
			Oslash: 216,
			Otilde: 213,
			Ouml: 214,
			THORN: 222,
			Uacute: 218,
			Ucirc: 219,
			Ugrave: 217,
			Uuml: 220,
			Yacute: 221,
			aacute: 225,
			acirc: 226,
			aelig: 230,
			agrave: 224,
			aring: 229,
			atilde: 227,
			auml: 228,
			ccedil: 231,
			eacute: 233,
			ecirc: 234,
			egrave: 232,
			eth: 240,
			euml: 235,
			iacute: 237,
			icirc: 238,
			igrave: 236,
			iuml: 239,
			ntilde: 241,
			oacute: 243,
			ocirc: 244,
			ograve: 242,
			oslash: 248,
			otilde: 245,
			ouml: 246,
			szlig: 223,
			thorn: 254,
			uacute: 250,
			ucirc: 251,
			ugrave: 249,
			uuml: 252,
			yacute: 253,
			yuml: 255,
			copy: 169,
			reg: 174,
			nbsp: 160,
			iexcl: 161,
			cent: 162,
			pound: 163,
			curren: 164,
			yen: 165,
			brvbar: 166,
			sect: 167,
			uml: 168,
			ordf: 170,
			laquo: 171,
			not: 172,
			shy: 173,
			macr: 175,
			deg: 176,
			plusmn: 177,
			sup1: 185,
			sup2: 178,
			sup3: 179,
			acute: 180,
			micro: 181,
			para: 182,
			middot: 183,
			cedil: 184,
			ordm: 186,
			raquo: 187,
			frac14: 188,
			frac12: 189,
			frac34: 190,
			iquest: 191,
			times: 215,
			divide: 247,
			OElig: 338,
			oelig: 339,
			Scaron: 352,
			scaron: 353,
			Yuml: 376,
			fnof: 402,
			circ: 710,
			tilde: 732,
			Alpha: 913,
			Beta: 914,
			Gamma: 915,
			Delta: 916,
			Epsilon: 917,
			Zeta: 918,
			Eta: 919,
			Theta: 920,
			Iota: 921,
			Kappa: 922,
			Lambda: 923,
			Mu: 924,
			Nu: 925,
			Xi: 926,
			Omicron: 927,
			Pi: 928,
			Rho: 929,
			Sigma: 931,
			Tau: 932,
			Upsilon: 933,
			Phi: 934,
			Chi: 935,
			Psi: 936,
			Omega: 937,
			alpha: 945,
			beta: 946,
			gamma: 947,
			delta: 948,
			epsilon: 949,
			zeta: 950,
			eta: 951,
			theta: 952,
			iota: 953,
			kappa: 954,
			lambda: 955,
			mu: 956,
			nu: 957,
			xi: 958,
			omicron: 959,
			pi: 960,
			rho: 961,
			sigmaf: 962,
			sigma: 963,
			tau: 964,
			upsilon: 965,
			phi: 966,
			chi: 967,
			psi: 968,
			omega: 969,
			thetasym: 977,
			upsih: 978,
			piv: 982,
			ensp: 8194,
			emsp: 8195,
			thinsp: 8201,
			zwnj: 8204,
			zwj: 8205,
			lrm: 8206,
			rlm: 8207,
			ndash: 8211,
			mdash: 8212,
			lsquo: 8216,
			rsquo: 8217,
			sbquo: 8218,
			ldquo: 8220,
			rdquo: 8221,
			bdquo: 8222,
			dagger: 8224,
			Dagger: 8225,
			bull: 8226,
			hellip: 8230,
			permil: 8240,
			prime: 8242,
			Prime: 8243,
			lsaquo: 8249,
			rsaquo: 8250,
			oline: 8254,
			frasl: 8260,
			euro: 8364,
			image: 8465,
			weierp: 8472,
			real: 8476,
			trade: 8482,
			alefsym: 8501,
			larr: 8592,
			uarr: 8593,
			rarr: 8594,
			darr: 8595,
			harr: 8596,
			crarr: 8629,
			lArr: 8656,
			uArr: 8657,
			rArr: 8658,
			dArr: 8659,
			hArr: 8660,
			forall: 8704,
			part: 8706,
			exist: 8707,
			empty: 8709,
			nabla: 8711,
			isin: 8712,
			notin: 8713,
			ni: 8715,
			prod: 8719,
			sum: 8721,
			minus: 8722,
			lowast: 8727,
			radic: 8730,
			prop: 8733,
			infin: 8734,
			ang: 8736,
			and: 8743,
			or: 8744,
			cap: 8745,
			cup: 8746,
			int: 8747,
			there4: 8756,
			sim: 8764,
			cong: 8773,
			asymp: 8776,
			ne: 8800,
			equiv: 8801,
			le: 8804,
			ge: 8805,
			sub: 8834,
			sup: 8835,
			nsub: 8836,
			sube: 8838,
			supe: 8839,
			oplus: 8853,
			otimes: 8855,
			perp: 8869,
			sdot: 8901,
			lceil: 8968,
			rceil: 8969,
			lfloor: 8970,
			rfloor: 8971,
			lang: 9001,
			rang: 9002,
			loz: 9674,
			spades: 9824,
			clubs: 9827,
			hearts: 9829,
			diams: 9830
		}, Object.keys(e.ENTITIES).forEach(function(t) {
			var n = e.ENTITIES[t], r = typeof n == "number" ? String.fromCharCode(n) : n;
			e.ENTITIES[t] = r;
		}), e.STATE) e.STATE[e.STATE[T]] = T;
		w = e.STATE;
		function E(e, t, n) {
			e[t] && e[t](n);
		}
		function D(e, t, n) {
			e.textNode && O(e), E(e, t, n);
		}
		function O(e) {
			e.textNode = k(e.opt, e.textNode), e.textNode && E(e, "ontext", e.textNode), e.textNode = "";
		}
		function k(e, t) {
			return e.trim && (t = t.trim()), e.normalize && (t = t.replace(/\s+/g, " ")), t;
		}
		function A(e, t) {
			return O(e), e.trackPosition && (t += "\nLine: " + e.line + "\nColumn: " + e.column + "\nChar: " + e.c), t = Error(t), e.error = t, E(e, "onerror", t), e;
		}
		function j(e) {
			return e.sawRoot && !e.closedRoot && M(e, "Unclosed root tag"), e.state !== w.BEGIN && e.state !== w.BEGIN_WHITESPACE && e.state !== w.TEXT && A(e, "Unexpected end"), O(e), e.c = "", e.closed = !0, E(e, "onend"), n.call(e, e.strict, e.opt), e;
		}
		function M(e, t) {
			if (typeof e != "object" || !(e instanceof n)) throw Error("bad call to strictFail");
			e.strict && A(e, t);
		}
		function N(e) {
			e.strict || (e.tagName = e.tagName[e.looseCase]());
			var t = e.tags[e.tags.length - 1] || e, n = e.tag = {
				name: e.tagName,
				attributes: {}
			};
			e.opt.xmlns && (n.ns = t.ns), e.attribList.length = 0, D(e, "onopentagstart", n);
		}
		function P(e, t) {
			var n = e.indexOf(":") < 0 ? ["", e] : e.split(":"), r = n[0], i = n[1];
			return t && e === "xmlns" && (r = "xmlns", i = ""), {
				prefix: r,
				local: i
			};
		}
		function F(e) {
			if (e.strict || (e.attribName = e.attribName[e.looseCase]()), e.attribList.indexOf(e.attribName) !== -1 || e.tag.attributes.hasOwnProperty(e.attribName)) e.attribName = e.attribValue = "";
			else {
				if (e.opt.xmlns) {
					var t = P(e.attribName, !0), n = t.prefix, r = t.local;
					if (n === "xmlns") {
						if (r === "xml" && e.attribValue !== f) M(e, "xml: prefix must be bound to " + f + "\nActual: " + e.attribValue);
						else if (r === "xmlns" && e.attribValue !== p) M(e, "xmlns: prefix must be bound to " + p + "\nActual: " + e.attribValue);
						else {
							var i = e.tag, a = e.tags[e.tags.length - 1] || e;
							i.ns === a.ns && (i.ns = Object.create(a.ns)), i.ns[r] = e.attribValue;
						}
					}
					e.attribList.push([e.attribName, e.attribValue]);
				} else e.tag.attributes[e.attribName] = e.attribValue, D(e, "onattribute", {
					name: e.attribName,
					value: e.attribValue
				});
				e.attribName = e.attribValue = "";
			}
		}
		function I(e, t) {
			if (e.opt.xmlns) {
				var n = e.tag, r = P(e.tagName);
				n.prefix = r.prefix, n.local = r.local, n.uri = n.ns[r.prefix] || "", n.prefix && !n.uri && (M(e, "Unbound namespace prefix: " + JSON.stringify(e.tagName)), n.uri = r.prefix);
				var i = e.tags[e.tags.length - 1] || e;
				n.ns && i.ns !== n.ns && Object.keys(n.ns).forEach(function(t) {
					D(e, "onopennamespace", {
						prefix: t,
						uri: n.ns[t]
					});
				});
				for (var a = 0, o = e.attribList.length; a < o; a++) {
					var s = e.attribList[a], c = s[0], l = s[1], u = P(c, !0), d = u.prefix, f = u.local, p = d === "" ? "" : n.ns[d] || "", m = {
						name: c,
						value: l,
						prefix: d,
						local: f,
						uri: p
					};
					d && d !== "xmlns" && !p && (M(e, "Unbound namespace prefix: " + JSON.stringify(d)), m.uri = d), e.tag.attributes[c] = m, D(e, "onattribute", m);
				}
				e.attribList.length = 0;
			}
			e.tag.isSelfClosing = !!t, e.sawRoot = !0, e.tags.push(e.tag), D(e, "onopentag", e.tag), t || (e.state = !e.noscript && e.tagName.toLowerCase() === "script" ? w.SCRIPT : w.TEXT, e.tag = null, e.tagName = ""), e.attribName = e.attribValue = "", e.attribList.length = 0;
		}
		function L(e) {
			if (!e.tagName) M(e, "Weird empty close tag."), e.textNode += "</>", e.state = w.TEXT;
			else {
				if (e.script) {
					if (e.tagName !== "script") {
						e.script += "</" + e.tagName + ">", e.tagName = "", e.state = w.SCRIPT;
						return;
					}
					D(e, "onscript", e.script), e.script = "";
				}
				var t = e.tags.length, n = e.tagName;
				e.strict || (n = n[e.looseCase]());
				for (var r = n; t-- && e.tags[t].name !== r;) M(e, "Unexpected close tag");
				if (t < 0) M(e, "Unmatched closing tag: " + e.tagName), e.textNode += "</" + e.tagName + ">", e.state = w.TEXT;
				else {
					e.tagName = n;
					for (var i = e.tags.length; i-- > t;) {
						var a = e.tag = e.tags.pop();
						e.tagName = e.tag.name, D(e, "onclosetag", e.tagName);
						var o = {};
						for (var s in a.ns) o[s] = a.ns[s];
						var c = e.tags[e.tags.length - 1] || e;
						e.opt.xmlns && a.ns !== c.ns && Object.keys(a.ns).forEach(function(t) {
							var n = a.ns[t];
							D(e, "onclosenamespace", {
								prefix: t,
								uri: n
							});
						});
					}
					t === 0 && (e.closedRoot = !0), e.tagName = e.attribValue = e.attribName = "", e.attribList.length = 0, e.state = w.TEXT;
				}
			}
		}
		function R(e) {
			var t = e.entity, n = t.toLowerCase(), r, i = "";
			return e.ENTITIES[t] ? e.ENTITIES[t] : e.ENTITIES[n] ? e.ENTITIES[n] : (t = n, t.charAt(0) === "#" && (t.charAt(1) === "x" ? (t = t.slice(2), r = parseInt(t, 16), i = r.toString(16)) : (t = t.slice(1), r = parseInt(t, 10), i = r.toString(10))), t = t.replace(/^0+/, ""), isNaN(r) || i.toLowerCase() !== t ? (M(e, "Invalid character entity"), "&" + e.entity + ";") : String.fromCodePoint(r));
		}
		function z(e, t) {
			t === "<" ? (e.state = w.OPEN_WAKA, e.startTagPosition = e.position) : y(t) || (M(e, "Non-whitespace before first tag."), e.textNode = t, e.state = w.TEXT);
		}
		function B(e, t) {
			var n = "";
			return t < e.length && (n = e.charAt(t)), n;
		}
		function ee(e) {
			var t = this;
			if (this.error) throw this.error;
			if (t.closed) return A(t, "Cannot write after close. Assign an onready handler.");
			if (e === null) return j(t);
			typeof e == "object" && (e = e.toString());
			for (var n = 0, i = ""; i = B(e, n++), t.c = i, i;) switch (t.trackPosition && (t.position++, i === "\n" ? (t.line++, t.column = 0) : t.column++), t.state) {
				case w.BEGIN:
					if (t.state = w.BEGIN_WHITESPACE, i === "﻿") continue;
					z(t, i);
					continue;
				case w.BEGIN_WHITESPACE:
					z(t, i);
					continue;
				case w.TEXT:
					if (t.sawRoot && !t.closedRoot) {
						for (var a = n - 1; i && i !== "<" && i !== "&";) i = B(e, n++), i && t.trackPosition && (t.position++, i === "\n" ? (t.line++, t.column = 0) : t.column++);
						t.textNode += e.substring(a, n - 1);
					}
					i === "<" && !(t.sawRoot && t.closedRoot && !t.strict) ? (t.state = w.OPEN_WAKA, t.startTagPosition = t.position) : (y(i) || t.sawRoot && !t.closedRoot || M(t, "Text data outside of root node."), i === "&" ? t.state = w.TEXT_ENTITY : t.textNode += i);
					continue;
				case w.SCRIPT:
					i === "<" ? t.state = w.SCRIPT_ENDING : t.script += i;
					continue;
				case w.SCRIPT_ENDING:
					i === "/" ? t.state = w.CLOSE_TAG : (t.script += "<" + i, t.state = w.SCRIPT);
					continue;
				case w.OPEN_WAKA:
					if (i === "!") t.state = w.SGML_DECL, t.sgmlDecl = "";
					else if (!y(i)) {
						if (S(h, i)) t.state = w.OPEN_TAG, t.tagName = i;
						else if (i === "/") t.state = w.CLOSE_TAG, t.tagName = "";
						else if (i === "?") t.state = w.PROC_INST, t.procInstName = t.procInstBody = "";
						else {
							if (M(t, "Unencoded <"), t.startTagPosition + 1 < t.position) {
								var o = t.position - t.startTagPosition;
								i = Array(o).join(" ") + i;
							}
							t.textNode += "<" + i, t.state = w.TEXT;
						}
					}
					continue;
				case w.SGML_DECL:
					(t.sgmlDecl + i).toUpperCase() === u ? (D(t, "onopencdata"), t.state = w.CDATA, t.sgmlDecl = "", t.cdata = "") : t.sgmlDecl + i === "--" ? (t.state = w.COMMENT, t.comment = "", t.sgmlDecl = "") : (t.sgmlDecl + i).toUpperCase() === d ? (t.state = w.DOCTYPE, (t.doctype || t.sawRoot) && M(t, "Inappropriately located doctype declaration"), t.doctype = "", t.sgmlDecl = "") : i === ">" ? (D(t, "onsgmldeclaration", t.sgmlDecl), t.sgmlDecl = "", t.state = w.TEXT) : (b(i) && (t.state = w.SGML_DECL_QUOTED), t.sgmlDecl += i);
					continue;
				case w.SGML_DECL_QUOTED:
					i === t.q && (t.state = w.SGML_DECL, t.q = ""), t.sgmlDecl += i;
					continue;
				case w.DOCTYPE:
					i === ">" ? (t.state = w.TEXT, D(t, "ondoctype", t.doctype), t.doctype = !0) : (t.doctype += i, i === "[" ? t.state = w.DOCTYPE_DTD : b(i) && (t.state = w.DOCTYPE_QUOTED, t.q = i));
					continue;
				case w.DOCTYPE_QUOTED:
					t.doctype += i, i === t.q && (t.q = "", t.state = w.DOCTYPE);
					continue;
				case w.DOCTYPE_DTD:
					t.doctype += i, i === "]" ? t.state = w.DOCTYPE : b(i) && (t.state = w.DOCTYPE_DTD_QUOTED, t.q = i);
					continue;
				case w.DOCTYPE_DTD_QUOTED:
					t.doctype += i, i === t.q && (t.state = w.DOCTYPE_DTD, t.q = "");
					continue;
				case w.COMMENT:
					i === "-" ? t.state = w.COMMENT_ENDING : t.comment += i;
					continue;
				case w.COMMENT_ENDING:
					i === "-" ? (t.state = w.COMMENT_ENDED, t.comment = k(t.opt, t.comment), t.comment && D(t, "oncomment", t.comment), t.comment = "") : (t.comment += "-" + i, t.state = w.COMMENT);
					continue;
				case w.COMMENT_ENDED:
					i === ">" ? t.state = w.TEXT : (M(t, "Malformed comment"), t.comment += "--" + i, t.state = w.COMMENT);
					continue;
				case w.CDATA:
					i === "]" ? t.state = w.CDATA_ENDING : t.cdata += i;
					continue;
				case w.CDATA_ENDING:
					i === "]" ? t.state = w.CDATA_ENDING_2 : (t.cdata += "]" + i, t.state = w.CDATA);
					continue;
				case w.CDATA_ENDING_2:
					i === ">" ? (t.cdata && D(t, "oncdata", t.cdata), D(t, "onclosecdata"), t.cdata = "", t.state = w.TEXT) : i === "]" ? t.cdata += "]" : (t.cdata += "]]" + i, t.state = w.CDATA);
					continue;
				case w.PROC_INST:
					i === "?" ? t.state = w.PROC_INST_ENDING : y(i) ? t.state = w.PROC_INST_BODY : t.procInstName += i;
					continue;
				case w.PROC_INST_BODY:
					if (!t.procInstBody && y(i)) continue;
					i === "?" ? t.state = w.PROC_INST_ENDING : t.procInstBody += i;
					continue;
				case w.PROC_INST_ENDING:
					i === ">" ? (D(t, "onprocessinginstruction", {
						name: t.procInstName,
						body: t.procInstBody
					}), t.procInstName = t.procInstBody = "", t.state = w.TEXT) : (t.procInstBody += "?" + i, t.state = w.PROC_INST_BODY);
					continue;
				case w.OPEN_TAG:
					S(g, i) ? t.tagName += i : (N(t), i === ">" ? I(t) : i === "/" ? t.state = w.OPEN_TAG_SLASH : (y(i) || M(t, "Invalid character in tag name"), t.state = w.ATTRIB));
					continue;
				case w.OPEN_TAG_SLASH:
					i === ">" ? (I(t, !0), L(t)) : (M(t, "Forward-slash in opening tag not followed by >"), t.state = w.ATTRIB);
					continue;
				case w.ATTRIB:
					if (y(i)) continue;
					i === ">" ? I(t) : i === "/" ? t.state = w.OPEN_TAG_SLASH : S(h, i) ? (t.attribName = i, t.attribValue = "", t.state = w.ATTRIB_NAME) : M(t, "Invalid attribute name");
					continue;
				case w.ATTRIB_NAME:
					i === "=" ? t.state = w.ATTRIB_VALUE : i === ">" ? (M(t, "Attribute without value"), t.attribValue = t.attribName, F(t), I(t)) : y(i) ? t.state = w.ATTRIB_NAME_SAW_WHITE : S(g, i) ? t.attribName += i : M(t, "Invalid attribute name");
					continue;
				case w.ATTRIB_NAME_SAW_WHITE:
					if (i === "=") t.state = w.ATTRIB_VALUE;
					else if (y(i)) continue;
					else M(t, "Attribute without value"), t.tag.attributes[t.attribName] = "", t.attribValue = "", D(t, "onattribute", {
						name: t.attribName,
						value: ""
					}), t.attribName = "", i === ">" ? I(t) : S(h, i) ? (t.attribName = i, t.state = w.ATTRIB_NAME) : (M(t, "Invalid attribute name"), t.state = w.ATTRIB);
					continue;
				case w.ATTRIB_VALUE:
					if (y(i)) continue;
					b(i) ? (t.q = i, t.state = w.ATTRIB_VALUE_QUOTED) : (M(t, "Unquoted attribute value"), t.state = w.ATTRIB_VALUE_UNQUOTED, t.attribValue = i);
					continue;
				case w.ATTRIB_VALUE_QUOTED:
					if (i !== t.q) {
						i === "&" ? t.state = w.ATTRIB_VALUE_ENTITY_Q : t.attribValue += i;
						continue;
					}
					F(t), t.q = "", t.state = w.ATTRIB_VALUE_CLOSED;
					continue;
				case w.ATTRIB_VALUE_CLOSED:
					y(i) ? t.state = w.ATTRIB : i === ">" ? I(t) : i === "/" ? t.state = w.OPEN_TAG_SLASH : S(h, i) ? (M(t, "No whitespace between attributes"), t.attribName = i, t.attribValue = "", t.state = w.ATTRIB_NAME) : M(t, "Invalid attribute name");
					continue;
				case w.ATTRIB_VALUE_UNQUOTED:
					if (!x(i)) {
						i === "&" ? t.state = w.ATTRIB_VALUE_ENTITY_U : t.attribValue += i;
						continue;
					}
					F(t), i === ">" ? I(t) : t.state = w.ATTRIB;
					continue;
				case w.CLOSE_TAG:
					if (t.tagName) i === ">" ? L(t) : S(g, i) ? t.tagName += i : t.script ? (t.script += "</" + t.tagName, t.tagName = "", t.state = w.SCRIPT) : (y(i) || M(t, "Invalid tagname in closing tag"), t.state = w.CLOSE_TAG_SAW_WHITE);
					else if (y(i)) continue;
					else C(h, i) ? t.script ? (t.script += "</" + i, t.state = w.SCRIPT) : M(t, "Invalid tagname in closing tag.") : t.tagName = i;
					continue;
				case w.CLOSE_TAG_SAW_WHITE:
					if (y(i)) continue;
					i === ">" ? L(t) : M(t, "Invalid characters in closing tag");
					continue;
				case w.TEXT_ENTITY:
				case w.ATTRIB_VALUE_ENTITY_Q:
				case w.ATTRIB_VALUE_ENTITY_U:
					var s, c;
					switch (t.state) {
						case w.TEXT_ENTITY:
							s = w.TEXT, c = "textNode";
							break;
						case w.ATTRIB_VALUE_ENTITY_Q:
							s = w.ATTRIB_VALUE_QUOTED, c = "attribValue";
							break;
						case w.ATTRIB_VALUE_ENTITY_U: s = w.ATTRIB_VALUE_UNQUOTED, c = "attribValue";
					}
					i === ";" ? (t[c] += R(t), t.entity = "", t.state = s) : S(t.entity.length ? v : _, i) ? t.entity += i : (M(t, "Invalid character in entity name"), t[c] += "&" + t.entity + i, t.entity = "", t.state = s);
					continue;
				default: throw Error(t, "Unknown state: " + t.state);
			}
			return t.position >= t.bufferCheckPosition && r(t), t;
		}
		/* istanbul ignore next */
		String.fromCodePoint || (function() {
			var e = String.fromCharCode, t = Math.floor, n = function() {
				var n = 16384, r = [], i, a, o = -1, s = arguments.length;
				if (!s) return "";
				for (var c = ""; ++o < s;) {
					var l = Number(arguments[o]);
					if (!isFinite(l) || l < 0 || l > 1114111 || t(l) !== l) throw RangeError("Invalid code point: " + l);
					l <= 65535 ? r.push(l) : (l -= 65536, i = (l >> 10) + 55296, a = l % 1024 + 56320, r.push(i, a)), (o + 1 === s || r.length > n) && (c += e.apply(null, r), r.length = 0);
				}
				return c;
			};
			/* istanbul ignore next */
			Object.defineProperty ? Object.defineProperty(String, "fromCodePoint", {
				value: n,
				configurable: !0,
				writable: !0
			}) : String.fromCodePoint = n;
		})();
	})(e === void 0 ? e.sax = {} : e);
})), Pt = /* @__PURE__ */ _(((e, t) => {
	t.exports = { isArray: function(e) {
		return Array.isArray ? Array.isArray(e) : Object.prototype.toString.call(e) === "[object Array]";
	} };
})), Ft = /* @__PURE__ */ _(((e, t) => {
	var n = Pt().isArray;
	t.exports = {
		copyOptions: function(e) {
			var t, n = {};
			for (t in e) e.hasOwnProperty(t) && (n[t] = e[t]);
			return n;
		},
		ensureFlagExists: function(e, t) {
			e in t && typeof t[e] == "boolean" || (t[e] = !1);
		},
		ensureSpacesExists: function(e) {
			(!("spaces" in e) || typeof e.spaces != "number" && typeof e.spaces != "string") && (e.spaces = 0);
		},
		ensureAlwaysArrayExists: function(e) {
			(!("alwaysArray" in e) || typeof e.alwaysArray != "boolean" && !n(e.alwaysArray)) && (e.alwaysArray = !1);
		},
		ensureKeyExists: function(e, t) {
			e + "Key" in t && typeof t[e + "Key"] == "string" || (t[e + "Key"] = t.compact ? "_" + e : e);
		},
		checkFnExists: function(e, t) {
			return e + "Fn" in t;
		}
	};
})), It = /* @__PURE__ */ _(((e, t) => {
	var n = Nt(), r = {
		on: function() {},
		parse: function() {}
	}, i = Ft(), a = Pt().isArray, o, s = !0, c;
	function l(e) {
		return o = i.copyOptions(e), i.ensureFlagExists("ignoreDeclaration", o), i.ensureFlagExists("ignoreInstruction", o), i.ensureFlagExists("ignoreAttributes", o), i.ensureFlagExists("ignoreText", o), i.ensureFlagExists("ignoreComment", o), i.ensureFlagExists("ignoreCdata", o), i.ensureFlagExists("ignoreDoctype", o), i.ensureFlagExists("compact", o), i.ensureFlagExists("alwaysChildren", o), i.ensureFlagExists("addParent", o), i.ensureFlagExists("trim", o), i.ensureFlagExists("nativeType", o), i.ensureFlagExists("nativeTypeAttributes", o), i.ensureFlagExists("sanitize", o), i.ensureFlagExists("instructionHasAttributes", o), i.ensureFlagExists("captureSpacesBetweenElements", o), i.ensureAlwaysArrayExists(o), i.ensureKeyExists("declaration", o), i.ensureKeyExists("instruction", o), i.ensureKeyExists("attributes", o), i.ensureKeyExists("text", o), i.ensureKeyExists("comment", o), i.ensureKeyExists("cdata", o), i.ensureKeyExists("doctype", o), i.ensureKeyExists("type", o), i.ensureKeyExists("name", o), i.ensureKeyExists("elements", o), i.ensureKeyExists("parent", o), i.checkFnExists("doctype", o), i.checkFnExists("instruction", o), i.checkFnExists("cdata", o), i.checkFnExists("comment", o), i.checkFnExists("text", o), i.checkFnExists("instructionName", o), i.checkFnExists("elementName", o), i.checkFnExists("attributeName", o), i.checkFnExists("attributeValue", o), i.checkFnExists("attributes", o), o;
	}
	function u(e) {
		var t = Number(e);
		if (!isNaN(t)) return t;
		var n = e.toLowerCase();
		return n === "true" || n !== "false" && e;
	}
	function d(e, t) {
		var n;
		if (o.compact) {
			if (!c[o[e + "Key"]] && (a(o.alwaysArray) ? o.alwaysArray.indexOf(o[e + "Key"]) !== -1 : o.alwaysArray) && (c[o[e + "Key"]] = []), c[o[e + "Key"]] && !a(c[o[e + "Key"]]) && (c[o[e + "Key"]] = [c[o[e + "Key"]]]), e + "Fn" in o && typeof t == "string" && (t = o[e + "Fn"](t, c)), e === "instruction" && ("instructionFn" in o || "instructionNameFn" in o)) {
				for (n in t) if (t.hasOwnProperty(n)) {
					if ("instructionFn" in o) t[n] = o.instructionFn(t[n], n, c);
					else {
						var r = t[n];
						delete t[n], t[o.instructionNameFn(n, r, c)] = r;
					}
				}
			}
			a(c[o[e + "Key"]]) ? c[o[e + "Key"]].push(t) : c[o[e + "Key"]] = t;
		} else {
			c[o.elementsKey] || (c[o.elementsKey] = []);
			var i = {};
			if (i[o.typeKey] = e, e === "instruction") {
				for (n in t) if (t.hasOwnProperty(n)) break;
				i[o.nameKey] = "instructionNameFn" in o ? o.instructionNameFn(n, t, c) : n, o.instructionHasAttributes ? (i[o.attributesKey] = t[n][o.attributesKey], "instructionFn" in o && (i[o.attributesKey] = o.instructionFn(i[o.attributesKey], n, c))) : ("instructionFn" in o && (t[n] = o.instructionFn(t[n], n, c)), i[o.instructionKey] = t[n]);
			} else e + "Fn" in o && (t = o[e + "Fn"](t, c)), i[o[e + "Key"]] = t;
			o.addParent && (i[o.parentKey] = c), c[o.elementsKey].push(i);
		}
	}
	function f(e) {
		if ("attributesFn" in o && e && (e = o.attributesFn(e, c)), (o.trim || "attributeValueFn" in o || "attributeNameFn" in o || o.nativeTypeAttributes) && e) {
			for (var t in e) if (e.hasOwnProperty(t) && (o.trim && (e[t] = e[t].trim()), o.nativeTypeAttributes && (e[t] = u(e[t])), "attributeValueFn" in o && (e[t] = o.attributeValueFn(e[t], t, c)), "attributeNameFn" in o)) {
				var n = e[t];
				delete e[t], e[o.attributeNameFn(t, e[t], c)] = n;
			}
		}
		return e;
	}
	function p(e) {
		var t = {};
		if (e.body && (e.name.toLowerCase() === "xml" || o.instructionHasAttributes)) {
			for (var n = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\w+))\s*/g, r; (r = n.exec(e.body)) !== null;) t[r[1]] = r[2] || r[3] || r[4];
			t = f(t);
		}
		if (e.name.toLowerCase() === "xml") {
			if (o.ignoreDeclaration) return;
			c[o.declarationKey] = {}, Object.keys(t).length && (c[o.declarationKey][o.attributesKey] = t), o.addParent && (c[o.declarationKey][o.parentKey] = c);
		} else {
			if (o.ignoreInstruction) return;
			o.trim && (e.body = e.body.trim());
			var i = {};
			o.instructionHasAttributes && Object.keys(t).length ? (i[e.name] = {}, i[e.name][o.attributesKey] = t) : i[e.name] = e.body, d("instruction", i);
		}
	}
	function m(e, t) {
		var n;
		if (typeof e == "object" && (t = e.attributes, e = e.name), t = f(t), "elementNameFn" in o && (e = o.elementNameFn(e, c)), o.compact) {
			if (n = {}, !o.ignoreAttributes && t && Object.keys(t).length) for (var r in n[o.attributesKey] = {}, t) t.hasOwnProperty(r) && (n[o.attributesKey][r] = t[r]);
			!(e in c) && (a(o.alwaysArray) ? o.alwaysArray.indexOf(e) !== -1 : o.alwaysArray) && (c[e] = []), c[e] && !a(c[e]) && (c[e] = [c[e]]), a(c[e]) ? c[e].push(n) : c[e] = n;
		} else c[o.elementsKey] || (c[o.elementsKey] = []), n = {}, n[o.typeKey] = "element", n[o.nameKey] = e, !o.ignoreAttributes && t && Object.keys(t).length && (n[o.attributesKey] = t), o.alwaysChildren && (n[o.elementsKey] = []), c[o.elementsKey].push(n);
		n[o.parentKey] = c, c = n;
	}
	function h(e) {
		o.ignoreText || (e.trim() || o.captureSpacesBetweenElements) && (o.trim && (e = e.trim()), o.nativeType && (e = u(e)), o.sanitize && (e = e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")), d("text", e));
	}
	function g(e) {
		o.ignoreComment || (o.trim && (e = e.trim()), d("comment", e));
	}
	function _(e) {
		var t = c[o.parentKey];
		o.addParent || delete c[o.parentKey], c = t;
	}
	function v(e) {
		o.ignoreCdata || (o.trim && (e = e.trim()), d("cdata", e));
	}
	function y(e) {
		o.ignoreDoctype || (e = e.replace(/^ /, ""), o.trim && (e = e.trim()), d("doctype", e));
	}
	function b(e) {
		e.note = e;
	}
	t.exports = function(e, t) {
		var i = s ? n.parser(!0, {}) : i = new r.Parser("UTF-8"), a = {};
		if (c = a, o = l(t), s ? (i.opt = { strictEntities: !0 }, i.onopentag = m, i.ontext = h, i.oncomment = g, i.onclosetag = _, i.onerror = b, i.oncdata = v, i.ondoctype = y, i.onprocessinginstruction = p) : (i.on("startElement", m), i.on("text", h), i.on("comment", g), i.on("endElement", _), i.on("error", b)), s) i.write(e).close();
		else if (!i.parse(e)) throw Error("XML parsing error: " + i.getError());
		if (a[o.elementsKey]) {
			var u = a[o.elementsKey];
			delete a[o.elementsKey], a[o.elementsKey] = u, delete a.text;
		}
		return a;
	};
})), Lt = /* @__PURE__ */ _(((e, t) => {
	var n = Ft(), r = It();
	function i(e) {
		var t = n.copyOptions(e);
		return n.ensureSpacesExists(t), t;
	}
	t.exports = function(e, t) {
		var n = i(t), a = r(e, n), o, s = "compact" in n && n.compact ? "_parent" : "parent";
		return o = "addParent" in n && n.addParent ? JSON.stringify(a, function(e, t) {
			return e === s ? "_" : t;
		}, n.spaces) : JSON.stringify(a, null, n.spaces), o.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
	};
})), Rt = /* @__PURE__ */ _(((e, t) => {
	var n = Ft(), r = Pt().isArray, i, a;
	function o(e) {
		var t = n.copyOptions(e);
		return n.ensureFlagExists("ignoreDeclaration", t), n.ensureFlagExists("ignoreInstruction", t), n.ensureFlagExists("ignoreAttributes", t), n.ensureFlagExists("ignoreText", t), n.ensureFlagExists("ignoreComment", t), n.ensureFlagExists("ignoreCdata", t), n.ensureFlagExists("ignoreDoctype", t), n.ensureFlagExists("compact", t), n.ensureFlagExists("indentText", t), n.ensureFlagExists("indentCdata", t), n.ensureFlagExists("indentAttributes", t), n.ensureFlagExists("indentInstruction", t), n.ensureFlagExists("fullTagEmptyElement", t), n.ensureFlagExists("noQuotesForNativeAttributes", t), n.ensureSpacesExists(t), typeof t.spaces == "number" && (t.spaces = Array(t.spaces + 1).join(" ")), n.ensureKeyExists("declaration", t), n.ensureKeyExists("instruction", t), n.ensureKeyExists("attributes", t), n.ensureKeyExists("text", t), n.ensureKeyExists("comment", t), n.ensureKeyExists("cdata", t), n.ensureKeyExists("doctype", t), n.ensureKeyExists("type", t), n.ensureKeyExists("name", t), n.ensureKeyExists("elements", t), n.checkFnExists("doctype", t), n.checkFnExists("instruction", t), n.checkFnExists("cdata", t), n.checkFnExists("comment", t), n.checkFnExists("text", t), n.checkFnExists("instructionName", t), n.checkFnExists("elementName", t), n.checkFnExists("attributeName", t), n.checkFnExists("attributeValue", t), n.checkFnExists("attributes", t), n.checkFnExists("fullTagEmptyElement", t), t;
	}
	function s(e, t, n) {
		return (!n && e.spaces ? "\n" : "") + Array(t + 1).join(e.spaces);
	}
	function c(e, t, n) {
		if (t.ignoreAttributes) return "";
		"attributesFn" in t && (e = t.attributesFn(e, a, i));
		var r, o, c, l, u = [];
		for (r in e) e.hasOwnProperty(r) && e[r] !== null && e[r] !== void 0 && (l = t.noQuotesForNativeAttributes && typeof e[r] != "string" ? "" : "\"", o = "" + e[r], o = o.replace(/"/g, "&quot;"), c = "attributeNameFn" in t ? t.attributeNameFn(r, o, a, i) : r, u.push(t.spaces && t.indentAttributes ? s(t, n + 1, !1) : " "), u.push(c + "=" + l + ("attributeValueFn" in t ? t.attributeValueFn(o, r, a, i) : o) + l));
		return e && Object.keys(e).length && t.spaces && t.indentAttributes && u.push(s(t, n, !1)), u.join("");
	}
	function l(e, t, n) {
		return i = e, a = "xml", t.ignoreDeclaration ? "" : "<?xml" + c(e[t.attributesKey], t, n) + "?>";
	}
	function u(e, t, n) {
		if (t.ignoreInstruction) return "";
		for (var r in e) if (e.hasOwnProperty(r)) break;
		var o = "instructionNameFn" in t ? t.instructionNameFn(r, e[r], a, i) : r;
		if (typeof e[r] == "object") return i = e, a = o, "<?" + o + c(e[r][t.attributesKey], t, n) + "?>";
		var s = e[r] ? e[r] : "";
		return "instructionFn" in t && (s = t.instructionFn(s, r, a, i)), "<?" + o + (s ? " " + s : "") + "?>";
	}
	function d(e, t) {
		return t.ignoreComment ? "" : "<!--" + ("commentFn" in t ? t.commentFn(e, a, i) : e) + "-->";
	}
	function f(e, t) {
		return t.ignoreCdata ? "" : "<![CDATA[" + ("cdataFn" in t ? t.cdataFn(e, a, i) : e.replace("]]>", "]]]]><![CDATA[>")) + "]]>";
	}
	function p(e, t) {
		return t.ignoreDoctype ? "" : "<!DOCTYPE " + ("doctypeFn" in t ? t.doctypeFn(e, a, i) : e) + ">";
	}
	function m(e, t) {
		return t.ignoreText ? "" : (e = "" + e, e = e.replace(/&amp;/g, "&"), e = e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "textFn" in t ? t.textFn(e, a, i) : e);
	}
	function h(e, t) {
		var n;
		if (e.elements && e.elements.length) for (n = 0; n < e.elements.length; ++n) switch (e.elements[n][t.typeKey]) {
			case "text":
				if (t.indentText) return !0;
				break;
			case "cdata":
				if (t.indentCdata) return !0;
				break;
			case "instruction":
				if (t.indentInstruction) return !0;
				break;
			case "doctype":
			case "comment":
			case "element": return !0;
			default: return !0;
		}
		return !1;
	}
	function g(e, t, n) {
		i = e, a = e.name;
		var r = [], o = "elementNameFn" in t ? t.elementNameFn(e.name, e) : e.name;
		r.push("<" + o), e[t.attributesKey] && r.push(c(e[t.attributesKey], t, n));
		var s = e[t.elementsKey] && e[t.elementsKey].length || e[t.attributesKey] && e[t.attributesKey]["xml:space"] === "preserve";
		return s || (s = "fullTagEmptyElementFn" in t ? t.fullTagEmptyElementFn(e.name, e) : t.fullTagEmptyElement), s ? (r.push(">"), e[t.elementsKey] && e[t.elementsKey].length && (r.push(_(e[t.elementsKey], t, n + 1)), i = e, a = e.name), r.push(t.spaces && h(e, t) ? "\n" + Array(n + 1).join(t.spaces) : ""), r.push("</" + o + ">")) : r.push("/>"), r.join("");
	}
	function _(e, t, n, r) {
		return e.reduce(function(e, i) {
			var a = s(t, n, r && !e);
			switch (i.type) {
				case "element": return e + a + g(i, t, n);
				case "comment": return e + a + d(i[t.commentKey], t);
				case "doctype": return e + a + p(i[t.doctypeKey], t);
				case "cdata": return e + (t.indentCdata ? a : "") + f(i[t.cdataKey], t);
				case "text": return e + (t.indentText ? a : "") + m(i[t.textKey], t);
				case "instruction":
					var o = {};
					return o[i[t.nameKey]] = i[t.attributesKey] ? i : i[t.instructionKey], e + (t.indentInstruction ? a : "") + u(o, t, n);
			}
		}, "");
	}
	function v(e, t, n) {
		for (var r in e) if (e.hasOwnProperty(r)) switch (r) {
			case t.parentKey:
			case t.attributesKey: break;
			case t.textKey:
				if (t.indentText || n) return !0;
				break;
			case t.cdataKey:
				if (t.indentCdata || n) return !0;
				break;
			case t.instructionKey:
				if (t.indentInstruction || n) return !0;
				break;
			case t.doctypeKey:
			case t.commentKey: return !0;
			default: return !0;
		}
		return !1;
	}
	function y(e, t, n, r, o) {
		i = e, a = t;
		var l = "elementNameFn" in n ? n.elementNameFn(t, e) : t;
		if (e == null || e === "") return "fullTagEmptyElementFn" in n && n.fullTagEmptyElementFn(t, e) || n.fullTagEmptyElement ? "<" + l + "></" + l + ">" : "<" + l + "/>";
		var u = [];
		if (t) {
			if (u.push("<" + l), typeof e != "object") return u.push(">" + m(e, n) + "</" + l + ">"), u.join("");
			e[n.attributesKey] && u.push(c(e[n.attributesKey], n, r));
			var d = v(e, n, !0) || e[n.attributesKey] && e[n.attributesKey]["xml:space"] === "preserve";
			if (d || (d = "fullTagEmptyElementFn" in n ? n.fullTagEmptyElementFn(t, e) : n.fullTagEmptyElement), d) u.push(">");
			else return u.push("/>"), u.join("");
		}
		return u.push(b(e, n, r + 1, !1)), i = e, a = t, t && u.push((o ? s(n, r, !1) : "") + "</" + l + ">"), u.join("");
	}
	function b(e, t, n, i) {
		var a, o, c, h = [];
		for (o in e) if (e.hasOwnProperty(o)) for (c = r(e[o]) ? e[o] : [e[o]], a = 0; a < c.length; ++a) {
			switch (o) {
				case t.declarationKey:
					h.push(l(c[a], t, n));
					break;
				case t.instructionKey:
					h.push((t.indentInstruction ? s(t, n, i) : "") + u(c[a], t, n));
					break;
				case t.attributesKey:
				case t.parentKey: break;
				case t.textKey:
					h.push((t.indentText ? s(t, n, i) : "") + m(c[a], t));
					break;
				case t.cdataKey:
					h.push((t.indentCdata ? s(t, n, i) : "") + f(c[a], t));
					break;
				case t.doctypeKey:
					h.push(s(t, n, i) + p(c[a], t));
					break;
				case t.commentKey:
					h.push(s(t, n, i) + d(c[a], t));
					break;
				default: h.push(s(t, n, i) + y(c[a], o, t, n, v(c[a], t)));
			}
			i = i && !h.length;
		}
		return h.join("");
	}
	t.exports = function(e, t) {
		t = o(t);
		var n = [];
		return i = e, a = "_root_", t.compact ? n.push(b(e, t, 0, !0)) : (e[t.declarationKey] && n.push(l(e[t.declarationKey], t, 0)), e[t.elementsKey] && e[t.elementsKey].length && n.push(_(e[t.elementsKey], t, 0, !n.length))), n.join("");
	};
})), zt = /* @__PURE__ */ _(((e, t) => {
	var n = Rt();
	t.exports = function(e, t) {
		e instanceof Buffer && (e = e.toString());
		var r = null;
		if (typeof e == "string") try {
			r = JSON.parse(e);
		} catch {
			throw Error("The JSON structure is invalid");
		}
		else r = e;
		return n(r, t);
	};
})), Bt = (/* @__PURE__ */ _(((e, t) => {
	t.exports = {
		xml2js: It(),
		xml2json: Lt(),
		js2xml: Rt(),
		json2xml: zt()
	};
})))(), Vt = (e) => {
	switch (e.type) {
		case void 0:
		case "element":
			let t = new Ut(e.name, e.attributes), n = e.elements || [];
			for (let e of n) {
				let n = Vt(e);
				n !== void 0 && t.push(n);
			}
			return t;
		case "text": return e.text;
		default: return;
	}
}, Ht = class extends j {}, Ut = class extends D {
	static fromXmlString(e) {
		return Vt((0, Bt.xml2js)(e, { compact: !1 }));
	}
	constructor(e, t) {
		super(e), t && this.root.push(new Ht(t));
	}
	push(e) {
		this.root.push(e);
	}
}, Wt = class extends D {
	constructor(e) {
		super(""), w(this, "_attr", void 0), this._attr = e;
	}
	prepForXml(e) {
		return { _attr: this._attr };
	}
}, Gt = class extends D {
	constructor(e, t) {
		super(e), t && (this.root = t.root);
	}
}, Kt = (e) => {
	if (isNaN(e)) throw Error(`Invalid value '${e}' specified. Must be an integer.`);
	return Math.floor(e);
}, qt = (e) => {
	let t = Kt(e);
	if (t < 0) throw Error(`Invalid value '${e}' specified. Must be a positive integer.`);
	return t;
}, Jt = (e, t) => {
	let n = t * 2;
	if (e.length !== n || isNaN(Number(`0x${e}`))) throw Error(`Invalid hex value '${e}'. Expected ${n} digit hex value`);
	return e;
}, Yt = (e) => Jt(e, 1), Xt = (e) => {
	let t = e.slice(-2), n = e.substring(0, e.length - 2);
	return `${Number(n)}${t}`;
}, Zt = (e) => {
	let t = Xt(e);
	if (parseFloat(t) < 0) throw Error(`Invalid value '${t}' specified. Expected a positive number.`);
	return t;
}, Qt = (e) => e === "auto" ? e : Jt(e.charAt(0) === "#" ? e.substring(1) : e, 3), $t = (e) => typeof e == "string" ? Xt(e) : Kt(e), en = (e) => typeof e == "string" ? Zt(e) : qt(e), tn = (e) => typeof e == "string" ? Zt(e) : qt(e), nn = (e) => {
	let t = e.substring(0, e.length - 1);
	return `${Number(t)}%`;
}, rn = (e) => typeof e == "number" ? Kt(e) : e.slice(-1) === "%" ? nn(e) : Xt(e), an = qt, on = qt, sn = (e) => e.toISOString(), W = class extends D {
	constructor(e, t = !0) {
		super(e), t !== !0 && this.root.push(new N({ val: t }));
	}
}, cn = class extends D {
	constructor(e, t) {
		super(e), this.root.push(new N({ val: en(t) }));
	}
}, ln = class extends D {}, un = class extends D {
	constructor(e, t) {
		super(e), this.root.push(new N({ val: t }));
	}
}, dn = (e, t) => new G({
	name: e,
	attributes: { value: {
		key: "w:val",
		value: t
	} }
}), fn = class extends D {
	constructor(e, t) {
		super(e), this.root.push(new N({ val: t }));
	}
}, pn = class extends D {
	constructor(e, t) {
		super(e), this.root.push(t);
	}
}, G = class extends D {
	constructor({ name: e, attributes: t, children: n }) {
		super(e), t && this.root.push(new M(t)), n && this.root.push(...n);
	}
}, mn = {
	START: "start",
	CENTER: "center",
	END: "end",
	BOTH: "both",
	MEDIUM_KASHIDA: "mediumKashida",
	DISTRIBUTE: "distribute",
	NUM_TAB: "numTab",
	HIGH_KASHIDA: "highKashida",
	LOW_KASHIDA: "lowKashida",
	THAI_DISTRIBUTE: "thaiDistribute",
	LEFT: "left",
	RIGHT: "right",
	JUSTIFIED: "both"
}, hn = (e) => new G({
	name: "w:jc",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), gn = (e, { color: t, size: n, space: r, style: i }) => new G({
	name: e,
	attributes: {
		style: {
			key: "w:val",
			value: i
		},
		color: {
			key: "w:color",
			value: t === void 0 ? void 0 : Qt(t)
		},
		size: {
			key: "w:sz",
			value: n === void 0 ? void 0 : an(n)
		},
		space: {
			key: "w:space",
			value: r === void 0 ? void 0 : on(r)
		}
	}
}), _n = {
	SINGLE: "single",
	DASH_DOT_STROKED: "dashDotStroked",
	DASHED: "dashed",
	DASH_SMALL_GAP: "dashSmallGap",
	DOT_DASH: "dotDash",
	DOT_DOT_DASH: "dotDotDash",
	DOTTED: "dotted",
	DOUBLE: "double",
	DOUBLE_WAVE: "doubleWave",
	INSET: "inset",
	NIL: "nil",
	NONE: "none",
	OUTSET: "outset",
	THICK: "thick",
	THICK_THIN_LARGE_GAP: "thickThinLargeGap",
	THICK_THIN_MEDIUM_GAP: "thickThinMediumGap",
	THICK_THIN_SMALL_GAP: "thickThinSmallGap",
	THIN_THICK_LARGE_GAP: "thinThickLargeGap",
	THIN_THICK_MEDIUM_GAP: "thinThickMediumGap",
	THIN_THICK_SMALL_GAP: "thinThickSmallGap",
	THIN_THICK_THIN_LARGE_GAP: "thinThickThinLargeGap",
	THIN_THICK_THIN_MEDIUM_GAP: "thinThickThinMediumGap",
	THIN_THICK_THIN_SMALL_GAP: "thinThickThinSmallGap",
	THREE_D_EMBOSS: "threeDEmboss",
	THREE_D_ENGRAVE: "threeDEngrave",
	TRIPLE: "triple",
	WAVE: "wave"
}, vn = class extends O {
	constructor(e) {
		super("w:pBdr"), e.top && this.root.push(gn("w:top", e.top)), e.bottom && this.root.push(gn("w:bottom", e.bottom)), e.left && this.root.push(gn("w:left", e.left)), e.right && this.root.push(gn("w:right", e.right)), e.between && this.root.push(gn("w:between", e.between));
	}
}, yn = class extends D {
	constructor() {
		super("w:pBdr");
		let e = gn("w:bottom", {
			color: "auto",
			space: 1,
			style: _n.SINGLE,
			size: 6
		});
		this.root.push(e);
	}
}, bn = ({ start: e, end: t, left: n, right: r, hanging: i, firstLine: a, firstLineChars: o }) => new G({
	name: "w:ind",
	attributes: {
		start: {
			key: "w:start",
			value: e === void 0 ? void 0 : $t(e)
		},
		end: {
			key: "w:end",
			value: t === void 0 ? void 0 : $t(t)
		},
		left: {
			key: "w:left",
			value: n === void 0 ? void 0 : $t(n)
		},
		right: {
			key: "w:right",
			value: r === void 0 ? void 0 : $t(r)
		},
		hanging: {
			key: "w:hanging",
			value: i === void 0 ? void 0 : tn(i)
		},
		firstLine: {
			key: "w:firstLine",
			value: a === void 0 ? void 0 : tn(a)
		},
		firstLineChars: {
			key: "w:firstLineChars",
			value: o === void 0 ? void 0 : Kt(o)
		}
	}
}), xn = () => new G({ name: "w:br" }), Sn = {
	BEGIN: "begin",
	END: "end",
	SEPARATE: "separate"
}, Cn = (e, t) => new G({
	name: "w:fldChar",
	attributes: {
		type: {
			key: "w:fldCharType",
			value: e
		},
		dirty: {
			key: "w:dirty",
			value: t
		}
	}
}), wn = (e) => Cn(Sn.BEGIN, e), Tn = (e) => Cn(Sn.SEPARATE, e), En = (e) => Cn(Sn.END, e), Dn = {
	DEFAULT: "default",
	PRESERVE: "preserve"
}, On = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { space: "xml:space" });
	}
}, kn = class extends D {
	constructor() {
		super("w:instrText"), this.root.push(new On({ space: Dn.PRESERVE })), this.root.push("PAGE");
	}
}, An = class extends D {
	constructor() {
		super("w:instrText"), this.root.push(new On({ space: Dn.PRESERVE })), this.root.push("NUMPAGES");
	}
}, jn = class extends D {
	constructor() {
		super("w:instrText"), this.root.push(new On({ space: Dn.PRESERVE })), this.root.push("SECTIONPAGES");
	}
}, Mn = class extends D {
	constructor() {
		super("w:instrText"), this.root.push(new On({ space: Dn.PRESERVE })), this.root.push("SECTION");
	}
}, Nn = ({ fill: e, color: t, type: n }) => new G({
	name: "w:shd",
	attributes: {
		fill: {
			key: "w:fill",
			value: e === void 0 ? void 0 : Qt(e)
		},
		color: {
			key: "w:color",
			value: t === void 0 ? void 0 : Qt(t)
		},
		type: {
			key: "w:val",
			value: n
		}
	}
}), Pn = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			id: "w:id",
			author: "w:author",
			date: "w:date"
		});
	}
}, Fn = class extends D {
	constructor(e) {
		super("w:del"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, In = class extends D {
	constructor(e) {
		super("w:ins"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, Ln = { DOT: "dot" }, Rn = (e = Ln.DOT) => new G({
	name: "w:em",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), zn = class extends D {
	constructor(e) {
		super("w:spacing"), this.root.push(new N({ val: $t(e) }));
	}
}, Bn = class extends D {
	constructor(e) {
		super("w:color"), this.root.push(new N({ val: Qt(e) }));
	}
}, Vn = class extends D {
	constructor(e) {
		super("w:highlight"), this.root.push(new N({ val: e }));
	}
}, Hn = class extends D {
	constructor(e) {
		super("w:highlightCs"), this.root.push(new N({ val: e }));
	}
}, Un = (e) => new G({
	name: "w:lang",
	attributes: {
		value: {
			key: "w:val",
			value: e.value
		},
		eastAsia: {
			key: "w:eastAsia",
			value: e.eastAsia
		},
		bidirectional: {
			key: "w:bidi",
			value: e.bidirectional
		}
	}
}), Wn = (e, t) => {
	if (typeof e == "string") {
		let n = e;
		return new G({
			name: "w:rFonts",
			attributes: {
				ascii: {
					key: "w:ascii",
					value: n
				},
				cs: {
					key: "w:cs",
					value: n
				},
				eastAsia: {
					key: "w:eastAsia",
					value: n
				},
				hAnsi: {
					key: "w:hAnsi",
					value: n
				},
				hint: {
					key: "w:hint",
					value: t
				}
			}
		});
	}
	let n = e;
	return new G({
		name: "w:rFonts",
		attributes: {
			ascii: {
				key: "w:ascii",
				value: n.ascii
			},
			cs: {
				key: "w:cs",
				value: n.cs
			},
			eastAsia: {
				key: "w:eastAsia",
				value: n.eastAsia
			},
			hAnsi: {
				key: "w:hAnsi",
				value: n.hAnsi
			},
			hint: {
				key: "w:hint",
				value: n.hint
			}
		}
	});
}, Gn = (e) => new G({
	name: "w:vertAlign",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), Kn = () => Gn("superscript"), qn = () => Gn("subscript"), Jn = {
	SINGLE: "single",
	WORDS: "words",
	DOUBLE: "double",
	THICK: "thick",
	DOTTED: "dotted",
	DOTTEDHEAVY: "dottedHeavy",
	DASH: "dash",
	DASHEDHEAVY: "dashedHeavy",
	DASHLONG: "dashLong",
	DASHLONGHEAVY: "dashLongHeavy",
	DOTDASH: "dotDash",
	DASHDOTHEAVY: "dashDotHeavy",
	DOTDOTDASH: "dotDotDash",
	DASHDOTDOTHEAVY: "dashDotDotHeavy",
	WAVE: "wave",
	WAVYHEAVY: "wavyHeavy",
	WAVYDOUBLE: "wavyDouble",
	NONE: "none"
}, Yn = (e = Jn.SINGLE, t) => new G({
	name: "w:u",
	attributes: {
		val: {
			key: "w:val",
			value: e
		},
		color: {
			key: "w:color",
			value: t === void 0 ? void 0 : Qt(t)
		}
	}
}), Xn = class extends O {
	constructor(e) {
		if (super("w:rPr"), !e) return;
		e.style && this.push(new un("w:rStyle", e.style)), e.font && (typeof e.font == "string" ? this.push(Wn(e.font)) : "name" in e.font ? this.push(Wn(e.font.name, e.font.hint)) : this.push(Wn(e.font))), e.bold !== void 0 && this.push(new W("w:b", e.bold)), (e.boldComplexScript === void 0 && e.bold !== void 0 || e.boldComplexScript) && this.push(new W("w:bCs", e.boldComplexScript ?? e.bold)), e.italics !== void 0 && this.push(new W("w:i", e.italics)), (e.italicsComplexScript === void 0 && e.italics !== void 0 || e.italicsComplexScript) && this.push(new W("w:iCs", e.italicsComplexScript ?? e.italics)), e.smallCaps === void 0 ? e.allCaps !== void 0 && this.push(new W("w:caps", e.allCaps)) : this.push(new W("w:smallCaps", e.smallCaps)), e.strike !== void 0 && this.push(new W("w:strike", e.strike)), e.doubleStrike !== void 0 && this.push(new W("w:dstrike", e.doubleStrike)), e.emboss !== void 0 && this.push(new W("w:emboss", e.emboss)), e.imprint !== void 0 && this.push(new W("w:imprint", e.imprint)), e.noProof !== void 0 && this.push(new W("w:noProof", e.noProof)), e.snapToGrid !== void 0 && this.push(new W("w:snapToGrid", e.snapToGrid)), e.vanish && this.push(new W("w:vanish", e.vanish)), e.color && this.push(new Bn(e.color)), e.characterSpacing && this.push(new zn(e.characterSpacing)), e.scale !== void 0 && this.push(new fn("w:w", e.scale)), e.kern && this.push(new cn("w:kern", e.kern)), e.position && this.push(new un("w:position", e.position)), e.size !== void 0 && this.push(new cn("w:sz", e.size));
		let t = e.sizeComplexScript === void 0 || e.sizeComplexScript === !0 ? e.size : e.sizeComplexScript;
		t && this.push(new cn("w:szCs", t)), e.highlight && this.push(new Vn(e.highlight));
		let n = e.highlightComplexScript === void 0 || e.highlightComplexScript === !0 ? e.highlight : e.highlightComplexScript;
		n && this.push(new Hn(n)), e.underline && this.push(Yn(e.underline.type, e.underline.color)), e.effect && this.push(new un("w:effect", e.effect)), e.border && this.push(gn("w:bdr", e.border)), e.shading && this.push(Nn(e.shading)), e.subScript && this.push(qn()), e.superScript && this.push(Kn()), e.rightToLeft !== void 0 && this.push(new W("w:rtl", e.rightToLeft)), e.emphasisMark && this.push(Rn(e.emphasisMark.type)), e.language && this.push(Un(e.language)), e.specVanish && this.push(new W("w:specVanish", e.vanish)), e.math && this.push(new W("w:oMath", e.math)), e.revision && this.push(new Qn(e.revision));
	}
	push(e) {
		this.root.push(e);
	}
}, Zn = class extends Xn {
	constructor(e) {
		super(e), e?.insertion && this.push(new In(e.insertion)), e?.deletion && this.push(new Fn(e.deletion));
	}
}, Qn = class extends D {
	constructor(e) {
		super("w:rPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.addChildElement(new Xn(e));
	}
}, $n = class extends D {
	constructor(e) {
		super("w:t"), typeof e == "string" ? (this.root.push(new On({ space: Dn.PRESERVE })), this.root.push(e)) : (this.root.push(new On({ space: e.space ?? Dn.DEFAULT })), this.root.push(e.text));
	}
}, er = {
	CURRENT: "CURRENT",
	TOTAL_PAGES: "TOTAL_PAGES",
	TOTAL_PAGES_IN_SECTION: "TOTAL_PAGES_IN_SECTION",
	CURRENT_SECTION: "SECTION"
}, tr = class extends D {
	constructor(e) {
		if (super("w:r"), w(this, "properties", void 0), this.properties = new Xn(e), this.root.push(this.properties), e.break) for (let t = 0; t < e.break; t++) this.root.push(xn());
		if (e.children) for (let t of e.children) if (typeof t == "string") switch (t) {
			case er.CURRENT:
				this.root.push(wn()), this.root.push(new kn()), this.root.push(Tn()), this.root.push(En());
				break;
			case er.TOTAL_PAGES:
				this.root.push(wn()), this.root.push(new An()), this.root.push(Tn()), this.root.push(En());
				break;
			case er.TOTAL_PAGES_IN_SECTION:
				this.root.push(wn()), this.root.push(new jn()), this.root.push(Tn()), this.root.push(En());
				break;
			case er.CURRENT_SECTION:
				this.root.push(wn()), this.root.push(new Mn()), this.root.push(Tn()), this.root.push(En());
				break;
			default: this.root.push(new $n(t));
		}
		else this.root.push(t);
		else e.text !== void 0 && this.root.push(new $n(e.text));
	}
}, nr = class extends tr {
	constructor(e) {
		super(typeof e == "string" ? { text: e } : e);
	}
}, rr = /* @__PURE__ */ _(((e, t) => {
	t.exports = n;
	function n(e, t) {
		if (!e) throw Error(t || "Assertion failed");
	}
	n.equal = function(e, t, n) {
		if (e != t) throw Error(n || "Assertion failed: " + e + " != " + t);
	};
})), ir = /* @__PURE__ */ _(((e) => {
	var t = rr();
	e.inherits = F();
	function n(e, t) {
		return (e.charCodeAt(t) & 64512) != 55296 || t < 0 || t + 1 >= e.length ? !1 : (e.charCodeAt(t + 1) & 64512) == 56320;
	}
	function r(e, t) {
		if (Array.isArray(e)) return e.slice();
		if (!e) return [];
		var r = [];
		if (typeof e == "string") {
			if (!t) for (var i = 0, a = 0; a < e.length; a++) {
				var o = e.charCodeAt(a);
				o < 128 ? r[i++] = o : o < 2048 ? (r[i++] = o >> 6 | 192, r[i++] = o & 63 | 128) : n(e, a) ? (o = 65536 + ((o & 1023) << 10) + (e.charCodeAt(++a) & 1023), r[i++] = o >> 18 | 240, r[i++] = o >> 12 & 63 | 128, r[i++] = o >> 6 & 63 | 128, r[i++] = o & 63 | 128) : (r[i++] = o >> 12 | 224, r[i++] = o >> 6 & 63 | 128, r[i++] = o & 63 | 128);
			}
			else if (t === "hex") for (e = e.replace(/[^a-z0-9]+/gi, ""), e.length % 2 != 0 && (e = "0" + e), a = 0; a < e.length; a += 2) r.push(parseInt(e[a] + e[a + 1], 16));
		} else for (a = 0; a < e.length; a++) r[a] = e[a] | 0;
		return r;
	}
	e.toArray = r;
	function i(e) {
		for (var t = "", n = 0; n < e.length; n++) t += s(e[n].toString(16));
		return t;
	}
	e.toHex = i;
	function a(e) {
		return (e >>> 24 | e >>> 8 & 65280 | e << 8 & 16711680 | (e & 255) << 24) >>> 0;
	}
	e.htonl = a;
	function o(e, t) {
		for (var n = "", r = 0; r < e.length; r++) {
			var i = e[r];
			t === "little" && (i = a(i)), n += c(i.toString(16));
		}
		return n;
	}
	e.toHex32 = o;
	function s(e) {
		return e.length === 1 ? "0" + e : e;
	}
	e.zero2 = s;
	function c(e) {
		return e.length === 7 ? "0" + e : e.length === 6 ? "00" + e : e.length === 5 ? "000" + e : e.length === 4 ? "0000" + e : e.length === 3 ? "00000" + e : e.length === 2 ? "000000" + e : e.length === 1 ? "0000000" + e : e;
	}
	e.zero8 = c;
	function l(e, n, r, i) {
		var a = r - n;
		t(a % 4 == 0);
		for (var o = Array(a / 4), s = 0, c = n; s < o.length; s++, c += 4) {
			var l = i === "big" ? e[c] << 24 | e[c + 1] << 16 | e[c + 2] << 8 | e[c + 3] : e[c + 3] << 24 | e[c + 2] << 16 | e[c + 1] << 8 | e[c];
			o[s] = l >>> 0;
		}
		return o;
	}
	e.join32 = l;
	function u(e, t) {
		for (var n = Array(e.length * 4), r = 0, i = 0; r < e.length; r++, i += 4) {
			var a = e[r];
			t === "big" ? (n[i] = a >>> 24, n[i + 1] = a >>> 16 & 255, n[i + 2] = a >>> 8 & 255, n[i + 3] = a & 255) : (n[i + 3] = a >>> 24, n[i + 2] = a >>> 16 & 255, n[i + 1] = a >>> 8 & 255, n[i] = a & 255);
		}
		return n;
	}
	e.split32 = u;
	function d(e, t) {
		return e >>> t | e << 32 - t;
	}
	e.rotr32 = d;
	function f(e, t) {
		return e << t | e >>> 32 - t;
	}
	e.rotl32 = f;
	function p(e, t) {
		return e + t >>> 0;
	}
	e.sum32 = p;
	function m(e, t, n) {
		return e + t + n >>> 0;
	}
	e.sum32_3 = m;
	function h(e, t, n, r) {
		return e + t + n + r >>> 0;
	}
	e.sum32_4 = h;
	function g(e, t, n, r, i) {
		return e + t + n + r + i >>> 0;
	}
	e.sum32_5 = g;
	function _(e, t, n, r) {
		var i = e[t], a = r + e[t + 1] >>> 0;
		e[t] = +(a < r) + n + i >>> 0, e[t + 1] = a;
	}
	e.sum64 = _;
	function v(e, t, n, r) {
		return +(t + r >>> 0 < t) + e + n >>> 0;
	}
	e.sum64_hi = v;
	function y(e, t, n, r) {
		return t + r >>> 0;
	}
	e.sum64_lo = y;
	function b(e, t, n, r, i, a, o, s) {
		var c = 0, l = t;
		return l = l + r >>> 0, c += +(l < t), l = l + a >>> 0, c += +(l < a), l = l + s >>> 0, c += +(l < s), e + n + i + o + c >>> 0;
	}
	e.sum64_4_hi = b;
	function x(e, t, n, r, i, a, o, s) {
		return t + r + a + s >>> 0;
	}
	e.sum64_4_lo = x;
	function S(e, t, n, r, i, a, o, s, c, l) {
		var u = 0, d = t;
		return d = d + r >>> 0, u += +(d < t), d = d + a >>> 0, u += +(d < a), d = d + s >>> 0, u += +(d < s), d = d + l >>> 0, u += +(d < l), e + n + i + o + c + u >>> 0;
	}
	e.sum64_5_hi = S;
	function C(e, t, n, r, i, a, o, s, c, l) {
		return t + r + a + s + l >>> 0;
	}
	e.sum64_5_lo = C;
	function w(e, t, n) {
		return (t << 32 - n | e >>> n) >>> 0;
	}
	e.rotr64_hi = w;
	function T(e, t, n) {
		return (e << 32 - n | t >>> n) >>> 0;
	}
	e.rotr64_lo = T;
	function E(e, t, n) {
		return e >>> n;
	}
	e.shr64_hi = E;
	function D(e, t, n) {
		return (e << 32 - n | t >>> n) >>> 0;
	}
	e.shr64_lo = D;
})), ar = /* @__PURE__ */ _(((e) => {
	var t = ir(), n = rr();
	function r() {
		this.pending = null, this.pendingTotal = 0, this.blockSize = this.constructor.blockSize, this.outSize = this.constructor.outSize, this.hmacStrength = this.constructor.hmacStrength, this.padLength = this.constructor.padLength / 8, this.endian = "big", this._delta8 = this.blockSize / 8, this._delta32 = this.blockSize / 32;
	}
	e.BlockHash = r, r.prototype.update = function(e, n) {
		if (e = t.toArray(e, n), this.pending = this.pending ? this.pending.concat(e) : e, this.pendingTotal += e.length, this.pending.length >= this._delta8) {
			e = this.pending;
			var r = e.length % this._delta8;
			this.pending = e.slice(e.length - r, e.length), this.pending.length === 0 && (this.pending = null), e = t.join32(e, 0, e.length - r, this.endian);
			for (var i = 0; i < e.length; i += this._delta32) this._update(e, i, i + this._delta32);
		}
		return this;
	}, r.prototype.digest = function(e) {
		return this.update(this._pad()), n(this.pending === null), this._digest(e);
	}, r.prototype._pad = function() {
		var e = this.pendingTotal, t = this._delta8, n = t - (e + this.padLength) % t, r = Array(n + this.padLength);
		r[0] = 128;
		for (var i = 1; i < n; i++) r[i] = 0;
		if (e <<= 3, this.endian === "big") {
			for (var a = 8; a < this.padLength; a++) r[i++] = 0;
			r[i++] = 0, r[i++] = 0, r[i++] = 0, r[i++] = 0, r[i++] = e >>> 24 & 255, r[i++] = e >>> 16 & 255, r[i++] = e >>> 8 & 255, r[i++] = e & 255;
		} else for (r[i++] = e & 255, r[i++] = e >>> 8 & 255, r[i++] = e >>> 16 & 255, r[i++] = e >>> 24 & 255, r[i++] = 0, r[i++] = 0, r[i++] = 0, r[i++] = 0, a = 8; a < this.padLength; a++) r[i++] = 0;
		return r;
	};
})), or = /* @__PURE__ */ _(((e) => {
	var t = ir().rotr32;
	function n(e, t, n, o) {
		if (e === 0) return r(t, n, o);
		if (e === 1 || e === 3) return a(t, n, o);
		if (e === 2) return i(t, n, o);
	}
	e.ft_1 = n;
	function r(e, t, n) {
		return e & t ^ ~e & n;
	}
	e.ch32 = r;
	function i(e, t, n) {
		return e & t ^ e & n ^ t & n;
	}
	e.maj32 = i;
	function a(e, t, n) {
		return e ^ t ^ n;
	}
	e.p32 = a;
	function o(e) {
		return t(e, 2) ^ t(e, 13) ^ t(e, 22);
	}
	e.s0_256 = o;
	function s(e) {
		return t(e, 6) ^ t(e, 11) ^ t(e, 25);
	}
	e.s1_256 = s;
	function c(e) {
		return t(e, 7) ^ t(e, 18) ^ e >>> 3;
	}
	e.g0_256 = c;
	function l(e) {
		return t(e, 17) ^ t(e, 19) ^ e >>> 10;
	}
	e.g1_256 = l;
})), sr = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = ar(), i = or(), a = n.rotl32, o = n.sum32, s = n.sum32_5, c = i.ft_1, l = r.BlockHash, u = [
		1518500249,
		1859775393,
		2400959708,
		3395469782
	];
	function d() {
		if (!(this instanceof d)) return new d();
		l.call(this), this.h = [
			1732584193,
			4023233417,
			2562383102,
			271733878,
			3285377520
		], this.W = Array(80);
	}
	n.inherits(d, l), t.exports = d, d.blockSize = 512, d.outSize = 160, d.hmacStrength = 80, d.padLength = 64, d.prototype._update = function(e, t) {
		for (var n = this.W, r = 0; r < 16; r++) n[r] = e[t + r];
		for (; r < n.length; r++) n[r] = a(n[r - 3] ^ n[r - 8] ^ n[r - 14] ^ n[r - 16], 1);
		var i = this.h[0], l = this.h[1], d = this.h[2], f = this.h[3], p = this.h[4];
		for (r = 0; r < n.length; r++) {
			var m = ~~(r / 20), h = s(a(i, 5), c(m, l, d, f), p, n[r], u[m]);
			p = f, f = d, d = a(l, 30), l = i, i = h;
		}
		this.h[0] = o(this.h[0], i), this.h[1] = o(this.h[1], l), this.h[2] = o(this.h[2], d), this.h[3] = o(this.h[3], f), this.h[4] = o(this.h[4], p);
	}, d.prototype._digest = function(e) {
		return e === "hex" ? n.toHex32(this.h, "big") : n.split32(this.h, "big");
	};
})), cr = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = ar(), i = or(), a = rr(), o = n.sum32, s = n.sum32_4, c = n.sum32_5, l = i.ch32, u = i.maj32, d = i.s0_256, f = i.s1_256, p = i.g0_256, m = i.g1_256, h = r.BlockHash, g = [
		1116352408,
		1899447441,
		3049323471,
		3921009573,
		961987163,
		1508970993,
		2453635748,
		2870763221,
		3624381080,
		310598401,
		607225278,
		1426881987,
		1925078388,
		2162078206,
		2614888103,
		3248222580,
		3835390401,
		4022224774,
		264347078,
		604807628,
		770255983,
		1249150122,
		1555081692,
		1996064986,
		2554220882,
		2821834349,
		2952996808,
		3210313671,
		3336571891,
		3584528711,
		113926993,
		338241895,
		666307205,
		773529912,
		1294757372,
		1396182291,
		1695183700,
		1986661051,
		2177026350,
		2456956037,
		2730485921,
		2820302411,
		3259730800,
		3345764771,
		3516065817,
		3600352804,
		4094571909,
		275423344,
		430227734,
		506948616,
		659060556,
		883997877,
		958139571,
		1322822218,
		1537002063,
		1747873779,
		1955562222,
		2024104815,
		2227730452,
		2361852424,
		2428436474,
		2756734187,
		3204031479,
		3329325298
	];
	function _() {
		if (!(this instanceof _)) return new _();
		h.call(this), this.h = [
			1779033703,
			3144134277,
			1013904242,
			2773480762,
			1359893119,
			2600822924,
			528734635,
			1541459225
		], this.k = g, this.W = Array(64);
	}
	n.inherits(_, h), t.exports = _, _.blockSize = 512, _.outSize = 256, _.hmacStrength = 192, _.padLength = 64, _.prototype._update = function(e, t) {
		for (var n = this.W, r = 0; r < 16; r++) n[r] = e[t + r];
		for (; r < n.length; r++) n[r] = s(m(n[r - 2]), n[r - 7], p(n[r - 15]), n[r - 16]);
		var i = this.h[0], h = this.h[1], g = this.h[2], _ = this.h[3], v = this.h[4], y = this.h[5], b = this.h[6], x = this.h[7];
		for (a(this.k.length === n.length), r = 0; r < n.length; r++) {
			var S = c(x, f(v), l(v, y, b), this.k[r], n[r]), C = o(d(i), u(i, h, g));
			x = b, b = y, y = v, v = o(_, S), _ = g, g = h, h = i, i = o(S, C);
		}
		this.h[0] = o(this.h[0], i), this.h[1] = o(this.h[1], h), this.h[2] = o(this.h[2], g), this.h[3] = o(this.h[3], _), this.h[4] = o(this.h[4], v), this.h[5] = o(this.h[5], y), this.h[6] = o(this.h[6], b), this.h[7] = o(this.h[7], x);
	}, _.prototype._digest = function(e) {
		return e === "hex" ? n.toHex32(this.h, "big") : n.split32(this.h, "big");
	};
})), lr = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = cr();
	function i() {
		if (!(this instanceof i)) return new i();
		r.call(this), this.h = [
			3238371032,
			914150663,
			812702999,
			4144912697,
			4290775857,
			1750603025,
			1694076839,
			3204075428
		];
	}
	n.inherits(i, r), t.exports = i, i.blockSize = 512, i.outSize = 224, i.hmacStrength = 192, i.padLength = 64, i.prototype._digest = function(e) {
		return e === "hex" ? n.toHex32(this.h.slice(0, 7), "big") : n.split32(this.h.slice(0, 7), "big");
	};
})), ur = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = ar(), i = rr(), a = n.rotr64_hi, o = n.rotr64_lo, s = n.shr64_hi, c = n.shr64_lo, l = n.sum64, u = n.sum64_hi, d = n.sum64_lo, f = n.sum64_4_hi, p = n.sum64_4_lo, m = n.sum64_5_hi, h = n.sum64_5_lo, g = r.BlockHash, _ = [
		1116352408,
		3609767458,
		1899447441,
		602891725,
		3049323471,
		3964484399,
		3921009573,
		2173295548,
		961987163,
		4081628472,
		1508970993,
		3053834265,
		2453635748,
		2937671579,
		2870763221,
		3664609560,
		3624381080,
		2734883394,
		310598401,
		1164996542,
		607225278,
		1323610764,
		1426881987,
		3590304994,
		1925078388,
		4068182383,
		2162078206,
		991336113,
		2614888103,
		633803317,
		3248222580,
		3479774868,
		3835390401,
		2666613458,
		4022224774,
		944711139,
		264347078,
		2341262773,
		604807628,
		2007800933,
		770255983,
		1495990901,
		1249150122,
		1856431235,
		1555081692,
		3175218132,
		1996064986,
		2198950837,
		2554220882,
		3999719339,
		2821834349,
		766784016,
		2952996808,
		2566594879,
		3210313671,
		3203337956,
		3336571891,
		1034457026,
		3584528711,
		2466948901,
		113926993,
		3758326383,
		338241895,
		168717936,
		666307205,
		1188179964,
		773529912,
		1546045734,
		1294757372,
		1522805485,
		1396182291,
		2643833823,
		1695183700,
		2343527390,
		1986661051,
		1014477480,
		2177026350,
		1206759142,
		2456956037,
		344077627,
		2730485921,
		1290863460,
		2820302411,
		3158454273,
		3259730800,
		3505952657,
		3345764771,
		106217008,
		3516065817,
		3606008344,
		3600352804,
		1432725776,
		4094571909,
		1467031594,
		275423344,
		851169720,
		430227734,
		3100823752,
		506948616,
		1363258195,
		659060556,
		3750685593,
		883997877,
		3785050280,
		958139571,
		3318307427,
		1322822218,
		3812723403,
		1537002063,
		2003034995,
		1747873779,
		3602036899,
		1955562222,
		1575990012,
		2024104815,
		1125592928,
		2227730452,
		2716904306,
		2361852424,
		442776044,
		2428436474,
		593698344,
		2756734187,
		3733110249,
		3204031479,
		2999351573,
		3329325298,
		3815920427,
		3391569614,
		3928383900,
		3515267271,
		566280711,
		3940187606,
		3454069534,
		4118630271,
		4000239992,
		116418474,
		1914138554,
		174292421,
		2731055270,
		289380356,
		3203993006,
		460393269,
		320620315,
		685471733,
		587496836,
		852142971,
		1086792851,
		1017036298,
		365543100,
		1126000580,
		2618297676,
		1288033470,
		3409855158,
		1501505948,
		4234509866,
		1607167915,
		987167468,
		1816402316,
		1246189591
	];
	function v() {
		if (!(this instanceof v)) return new v();
		g.call(this), this.h = [
			1779033703,
			4089235720,
			3144134277,
			2227873595,
			1013904242,
			4271175723,
			2773480762,
			1595750129,
			1359893119,
			2917565137,
			2600822924,
			725511199,
			528734635,
			4215389547,
			1541459225,
			327033209
		], this.k = _, this.W = Array(160);
	}
	n.inherits(v, g), t.exports = v, v.blockSize = 1024, v.outSize = 512, v.hmacStrength = 192, v.padLength = 128, v.prototype._prepareBlock = function(e, t) {
		for (var n = this.W, r = 0; r < 32; r++) n[r] = e[t + r];
		for (; r < n.length; r += 2) {
			var i = k(n[r - 4], n[r - 3]), a = A(n[r - 4], n[r - 3]), o = n[r - 14], s = n[r - 13], c = D(n[r - 30], n[r - 29]), l = O(n[r - 30], n[r - 29]), u = n[r - 32], d = n[r - 31];
			n[r] = f(i, a, o, s, c, l, u, d), n[r + 1] = p(i, a, o, s, c, l, u, d);
		}
	}, v.prototype._update = function(e, t) {
		this._prepareBlock(e, t);
		var n = this.W, r = this.h[0], a = this.h[1], o = this.h[2], s = this.h[3], c = this.h[4], f = this.h[5], p = this.h[6], g = this.h[7], _ = this.h[8], v = this.h[9], D = this.h[10], O = this.h[11], k = this.h[12], A = this.h[13], j = this.h[14], M = this.h[15];
		i(this.k.length === n.length);
		for (var N = 0; N < n.length; N += 2) {
			var P = j, F = M, I = T(_, v), L = E(_, v), R = y(_, v, D, O, k, A), z = b(_, v, D, O, k, A), B = this.k[N], ee = this.k[N + 1], te = n[N], V = n[N + 1], ne = m(P, F, I, L, R, z, B, ee, te, V), re = h(P, F, I, L, R, z, B, ee, te, V);
			P = C(r, a), F = w(r, a), I = x(r, a, o, s, c, f), L = S(r, a, o, s, c, f);
			var ie = u(P, F, I, L), ae = d(P, F, I, L);
			j = k, M = A, k = D, A = O, D = _, O = v, _ = u(p, g, ne, re), v = d(g, g, ne, re), p = c, g = f, c = o, f = s, o = r, s = a, r = u(ne, re, ie, ae), a = d(ne, re, ie, ae);
		}
		l(this.h, 0, r, a), l(this.h, 2, o, s), l(this.h, 4, c, f), l(this.h, 6, p, g), l(this.h, 8, _, v), l(this.h, 10, D, O), l(this.h, 12, k, A), l(this.h, 14, j, M);
	}, v.prototype._digest = function(e) {
		return e === "hex" ? n.toHex32(this.h, "big") : n.split32(this.h, "big");
	};
	function y(e, t, n, r, i) {
		var a = e & n ^ ~e & i;
		return a < 0 && (a += 4294967296), a;
	}
	function b(e, t, n, r, i, a) {
		var o = t & r ^ ~t & a;
		return o < 0 && (o += 4294967296), o;
	}
	function x(e, t, n, r, i) {
		var a = e & n ^ e & i ^ n & i;
		return a < 0 && (a += 4294967296), a;
	}
	function S(e, t, n, r, i, a) {
		var o = t & r ^ t & a ^ r & a;
		return o < 0 && (o += 4294967296), o;
	}
	function C(e, t) {
		var n = a(e, t, 28), r = a(t, e, 2), i = a(t, e, 7), o = n ^ r ^ i;
		return o < 0 && (o += 4294967296), o;
	}
	function w(e, t) {
		var n = o(e, t, 28), r = o(t, e, 2), i = o(t, e, 7), a = n ^ r ^ i;
		return a < 0 && (a += 4294967296), a;
	}
	function T(e, t) {
		var n = a(e, t, 14), r = a(e, t, 18), i = a(t, e, 9), o = n ^ r ^ i;
		return o < 0 && (o += 4294967296), o;
	}
	function E(e, t) {
		var n = o(e, t, 14), r = o(e, t, 18), i = o(t, e, 9), a = n ^ r ^ i;
		return a < 0 && (a += 4294967296), a;
	}
	function D(e, t) {
		var n = a(e, t, 1), r = a(e, t, 8), i = s(e, t, 7), o = n ^ r ^ i;
		return o < 0 && (o += 4294967296), o;
	}
	function O(e, t) {
		var n = o(e, t, 1), r = o(e, t, 8), i = c(e, t, 7), a = n ^ r ^ i;
		return a < 0 && (a += 4294967296), a;
	}
	function k(e, t) {
		var n = a(e, t, 19), r = a(t, e, 29), i = s(e, t, 6), o = n ^ r ^ i;
		return o < 0 && (o += 4294967296), o;
	}
	function A(e, t) {
		var n = o(e, t, 19), r = o(t, e, 29), i = c(e, t, 6), a = n ^ r ^ i;
		return a < 0 && (a += 4294967296), a;
	}
})), dr = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = ur();
	function i() {
		if (!(this instanceof i)) return new i();
		r.call(this), this.h = [
			3418070365,
			3238371032,
			1654270250,
			914150663,
			2438529370,
			812702999,
			355462360,
			4144912697,
			1731405415,
			4290775857,
			2394180231,
			1750603025,
			3675008525,
			1694076839,
			1203062813,
			3204075428
		];
	}
	n.inherits(i, r), t.exports = i, i.blockSize = 1024, i.outSize = 384, i.hmacStrength = 192, i.padLength = 128, i.prototype._digest = function(e) {
		return e === "hex" ? n.toHex32(this.h.slice(0, 12), "big") : n.split32(this.h.slice(0, 12), "big");
	};
})), fr = /* @__PURE__ */ _(((e) => {
	e.sha1 = sr(), e.sha224 = lr(), e.sha256 = cr(), e.sha384 = dr(), e.sha512 = ur();
})), pr = /* @__PURE__ */ _(((e) => {
	var t = ir(), n = ar(), r = t.rotl32, i = t.sum32, a = t.sum32_3, o = t.sum32_4, s = n.BlockHash;
	function c() {
		if (!(this instanceof c)) return new c();
		s.call(this), this.h = [
			1732584193,
			4023233417,
			2562383102,
			271733878,
			3285377520
		], this.endian = "little";
	}
	t.inherits(c, s), e.ripemd160 = c, c.blockSize = 512, c.outSize = 160, c.hmacStrength = 192, c.padLength = 64, c.prototype._update = function(e, t) {
		for (var n = this.h[0], s = this.h[1], c = this.h[2], g = this.h[3], _ = this.h[4], v = n, y = s, b = c, x = g, S = _, C = 0; C < 80; C++) {
			var w = i(r(o(n, l(C, s, c, g), e[f[C] + t], u(C)), m[C]), _);
			n = _, _ = g, g = r(c, 10), c = s, s = w, w = i(r(o(v, l(79 - C, y, b, x), e[p[C] + t], d(C)), h[C]), S), v = S, S = x, x = r(b, 10), b = y, y = w;
		}
		w = a(this.h[1], c, x), this.h[1] = a(this.h[2], g, S), this.h[2] = a(this.h[3], _, v), this.h[3] = a(this.h[4], n, y), this.h[4] = a(this.h[0], s, b), this.h[0] = w;
	}, c.prototype._digest = function(e) {
		return e === "hex" ? t.toHex32(this.h, "little") : t.split32(this.h, "little");
	};
	function l(e, t, n, r) {
		return e <= 15 ? t ^ n ^ r : e <= 31 ? t & n | ~t & r : e <= 47 ? (t | ~n) ^ r : e <= 63 ? t & r | n & ~r : t ^ (n | ~r);
	}
	function u(e) {
		return e <= 15 ? 0 : e <= 31 ? 1518500249 : e <= 47 ? 1859775393 : e <= 63 ? 2400959708 : 2840853838;
	}
	function d(e) {
		return e <= 15 ? 1352829926 : e <= 31 ? 1548603684 : e <= 47 ? 1836072691 : e <= 63 ? 2053994217 : 0;
	}
	var f = [
		0,
		1,
		2,
		3,
		4,
		5,
		6,
		7,
		8,
		9,
		10,
		11,
		12,
		13,
		14,
		15,
		7,
		4,
		13,
		1,
		10,
		6,
		15,
		3,
		12,
		0,
		9,
		5,
		2,
		14,
		11,
		8,
		3,
		10,
		14,
		4,
		9,
		15,
		8,
		1,
		2,
		7,
		0,
		6,
		13,
		11,
		5,
		12,
		1,
		9,
		11,
		10,
		0,
		8,
		12,
		4,
		13,
		3,
		7,
		15,
		14,
		5,
		6,
		2,
		4,
		0,
		5,
		9,
		7,
		12,
		2,
		10,
		14,
		1,
		3,
		8,
		11,
		6,
		15,
		13
	], p = [
		5,
		14,
		7,
		0,
		9,
		2,
		11,
		4,
		13,
		6,
		15,
		8,
		1,
		10,
		3,
		12,
		6,
		11,
		3,
		7,
		0,
		13,
		5,
		10,
		14,
		15,
		8,
		12,
		4,
		9,
		1,
		2,
		15,
		5,
		1,
		3,
		7,
		14,
		6,
		9,
		11,
		8,
		12,
		2,
		10,
		0,
		4,
		13,
		8,
		6,
		4,
		1,
		3,
		11,
		15,
		0,
		5,
		12,
		2,
		13,
		9,
		7,
		10,
		14,
		12,
		15,
		10,
		4,
		1,
		5,
		8,
		7,
		6,
		2,
		13,
		14,
		0,
		3,
		9,
		11
	], m = [
		11,
		14,
		15,
		12,
		5,
		8,
		7,
		9,
		11,
		13,
		14,
		15,
		6,
		7,
		9,
		8,
		7,
		6,
		8,
		13,
		11,
		9,
		7,
		15,
		7,
		12,
		15,
		9,
		11,
		7,
		13,
		12,
		11,
		13,
		6,
		7,
		14,
		9,
		13,
		15,
		14,
		8,
		13,
		6,
		5,
		12,
		7,
		5,
		11,
		12,
		14,
		15,
		14,
		15,
		9,
		8,
		9,
		14,
		5,
		6,
		8,
		6,
		5,
		12,
		9,
		15,
		5,
		11,
		6,
		8,
		13,
		12,
		5,
		12,
		13,
		14,
		11,
		8,
		5,
		6
	], h = [
		8,
		9,
		9,
		11,
		13,
		15,
		15,
		5,
		7,
		7,
		8,
		11,
		14,
		14,
		12,
		6,
		9,
		13,
		15,
		7,
		12,
		8,
		9,
		11,
		7,
		7,
		12,
		7,
		6,
		15,
		13,
		11,
		9,
		7,
		15,
		11,
		8,
		6,
		6,
		14,
		12,
		13,
		5,
		14,
		13,
		13,
		7,
		5,
		15,
		5,
		8,
		11,
		14,
		14,
		6,
		14,
		6,
		9,
		12,
		9,
		12,
		5,
		15,
		8,
		8,
		5,
		12,
		9,
		12,
		5,
		14,
		6,
		8,
		13,
		6,
		5,
		15,
		13,
		11,
		11
	];
})), mr = /* @__PURE__ */ _(((e, t) => {
	var n = ir(), r = rr();
	function i(e, t, r) {
		if (!(this instanceof i)) return new i(e, t, r);
		this.Hash = e, this.blockSize = e.blockSize / 8, this.outSize = e.outSize / 8, this.inner = null, this.outer = null, this._init(n.toArray(t, r));
	}
	t.exports = i, i.prototype._init = function(e) {
		e.length > this.blockSize && (e = new this.Hash().update(e).digest()), r(e.length <= this.blockSize);
		for (var t = e.length; t < this.blockSize; t++) e.push(0);
		for (t = 0; t < e.length; t++) e[t] ^= 54;
		for (this.inner = new this.Hash().update(e), t = 0; t < e.length; t++) e[t] ^= 106;
		this.outer = new this.Hash().update(e);
	}, i.prototype.update = function(e, t) {
		return this.inner.update(e, t), this;
	}, i.prototype.digest = function(e) {
		return this.outer.update(this.inner.digest()), this.outer.digest(e);
	};
}));
(/* @__PURE__ */ _(((e) => {
	var t = e;
	t.utils = ir(), t.common = ar(), t.sha = fr(), t.ripemd = pr(), t.hmac = mr(), t.sha1 = t.sha.sha1, t.sha256 = t.sha.sha256, t.sha224 = t.sha.sha224, t.sha384 = t.sha.sha384, t.sha512 = t.sha.sha512, t.ripemd160 = t.ripemd.ripemd160;
})))();
var hr = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict", gr = (e, t = 21) => (n = t) => {
	let r = "", i = n | 0;
	for (; i--;) r += e[Math.random() * e.length | 0];
	return r;
}, _r = (e = 21) => {
	let t = "", n = e | 0;
	for (; n--;) t += hr[Math.random() * 64 | 0];
	return t;
}, vr = (e) => Math.floor(e * 72 * 20), yr = (e = 0) => {
	let t = e;
	return () => ++t;
}, br = () => yr(), xr = () => yr(1), Sr = () => yr(), Cr = () => _r().toLowerCase(), wr = (e) => gr("1234567890abcdef", e)(), Tr = () => `${wr(8)}-${wr(4)}-${wr(4)}-${wr(4)}-${wr(12)}`, Er = (e) => new Uint8Array(new TextEncoder().encode(e)), Dr = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { xmlns: "xmlns" });
	}
}, Or = { EXTERNAL: "External" }, kr = (e, t, n, r) => new G({
	name: "Relationship",
	attributes: {
		id: {
			key: "Id",
			value: e
		},
		type: {
			key: "Type",
			value: t
		},
		target: {
			key: "Target",
			value: n
		},
		targetMode: {
			key: "TargetMode",
			value: r
		}
	}
}), Ar = class extends D {
	constructor() {
		super("Relationships"), this.root.push(new Dr({ xmlns: "http://schemas.openxmlformats.org/package/2006/relationships" }));
	}
	addRelationship(e, t, n, r) {
		this.root.push(kr(`rId${e}`, t, n, r));
	}
	get RelationshipCount() {
		return this.root.length - 1;
	}
}, jr = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			id: "w:id",
			initials: "w:initials",
			author: "w:author",
			date: "w:date"
		});
	}
}, Mr = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			"xmlns:cx": "xmlns:cx",
			"xmlns:cx1": "xmlns:cx1",
			"xmlns:cx2": "xmlns:cx2",
			"xmlns:cx3": "xmlns:cx3",
			"xmlns:cx4": "xmlns:cx4",
			"xmlns:cx5": "xmlns:cx5",
			"xmlns:cx6": "xmlns:cx6",
			"xmlns:cx7": "xmlns:cx7",
			"xmlns:cx8": "xmlns:cx8",
			"xmlns:mc": "xmlns:mc",
			"xmlns:aink": "xmlns:aink",
			"xmlns:am3d": "xmlns:am3d",
			"xmlns:o": "xmlns:o",
			"xmlns:r": "xmlns:r",
			"xmlns:m": "xmlns:m",
			"xmlns:v": "xmlns:v",
			"xmlns:wp14": "xmlns:wp14",
			"xmlns:wp": "xmlns:wp",
			"xmlns:w10": "xmlns:w10",
			"xmlns:w": "xmlns:w",
			"xmlns:w14": "xmlns:w14",
			"xmlns:w15": "xmlns:w15",
			"xmlns:w16cex": "xmlns:w16cex",
			"xmlns:w16cid": "xmlns:w16cid",
			"xmlns:w16": "xmlns:w16",
			"xmlns:w16sdtdh": "xmlns:w16sdtdh",
			"xmlns:w16se": "xmlns:w16se",
			"xmlns:wpg": "xmlns:wpg",
			"xmlns:wpi": "xmlns:wpi",
			"xmlns:wne": "xmlns:wne",
			"xmlns:wps": "xmlns:wps"
		});
	}
}, Nr = class extends D {
	constructor({ id: e, initials: t, author: n, date: r = /* @__PURE__ */ new Date(), children: i }, a) {
		super("w:comment"), w(this, "paraId", void 0), this.paraId = a, this.root.push(new jr({
			id: e,
			initials: t,
			author: n,
			date: r.toISOString()
		}));
		for (let e of i) this.root.push(e);
	}
	prepForXml(e) {
		let t = super.prepForXml(e);
		if (!t || !this.paraId) return t;
		let n = t["w:comment"];
		if (!Array.isArray(n)) return t;
		for (let e = n.length - 1; e >= 0; e--) {
			let t = n[e];
			if (t && typeof t == "object" && "w:p" in t) {
				let e = t["w:p"];
				Array.isArray(e) && e.unshift({ _attr: {
					"w14:paraId": this.paraId,
					"w14:textId": this.paraId
				} });
				break;
			}
		}
		return t;
	}
}, Pr = (e) => (e + 1).toString(16).toUpperCase().padStart(8, "0"), Fr = class extends D {
	constructor({ children: e }) {
		if (super("w:comments"), w(this, "relationships", void 0), w(this, "threadData", void 0), this.root.push(new Mr({
			"xmlns:cx": "http://schemas.microsoft.com/office/drawing/2014/chartex",
			"xmlns:cx1": "http://schemas.microsoft.com/office/drawing/2015/9/8/chartex",
			"xmlns:cx2": "http://schemas.microsoft.com/office/drawing/2015/10/21/chartex",
			"xmlns:cx3": "http://schemas.microsoft.com/office/drawing/2016/5/9/chartex",
			"xmlns:cx4": "http://schemas.microsoft.com/office/drawing/2016/5/10/chartex",
			"xmlns:cx5": "http://schemas.microsoft.com/office/drawing/2016/5/11/chartex",
			"xmlns:cx6": "http://schemas.microsoft.com/office/drawing/2016/5/12/chartex",
			"xmlns:cx7": "http://schemas.microsoft.com/office/drawing/2016/5/13/chartex",
			"xmlns:cx8": "http://schemas.microsoft.com/office/drawing/2016/5/14/chartex",
			"xmlns:mc": "http://schemas.openxmlformats.org/markup-compatibility/2006",
			"xmlns:aink": "http://schemas.microsoft.com/office/drawing/2016/ink",
			"xmlns:am3d": "http://schemas.microsoft.com/office/drawing/2017/model3d",
			"xmlns:o": "urn:schemas-microsoft-com:office:office",
			"xmlns:r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			"xmlns:m": "http://schemas.openxmlformats.org/officeDocument/2006/math",
			"xmlns:v": "urn:schemas-microsoft-com:vml",
			"xmlns:wp14": "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			"xmlns:wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			"xmlns:w10": "urn:schemas-microsoft-com:office:word",
			"xmlns:w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			"xmlns:w14": "http://schemas.microsoft.com/office/word/2010/wordml",
			"xmlns:w15": "http://schemas.microsoft.com/office/word/2012/wordml",
			"xmlns:w16cex": "http://schemas.microsoft.com/office/word/2018/wordml/cex",
			"xmlns:w16cid": "http://schemas.microsoft.com/office/word/2016/wordml/cid",
			"xmlns:w16": "http://schemas.microsoft.com/office/word/2018/wordml",
			"xmlns:w16sdtdh": "http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash",
			"xmlns:w16se": "http://schemas.microsoft.com/office/word/2015/wordml/symex",
			"xmlns:wpg": "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			"xmlns:wpi": "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			"xmlns:wne": "http://schemas.microsoft.com/office/word/2006/wordml",
			"xmlns:wps": "http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
		})), e.some((e) => e.parentId !== void 0)) {
			let t = new Map(e.map((e) => [e.id, Pr(e.id)]));
			for (let n of e) this.root.push(new Nr(n, t.get(n.id)));
			this.threadData = e.map((e) => ({
				paraId: t.get(e.id),
				parentParaId: e.parentId === void 0 ? void 0 : t.get(e.parentId),
				done: e.resolved
			}));
		} else for (let t of e) this.root.push(new Nr(t));
		this.relationships = new Ar();
	}
	get Relationships() {
		return this.relationships;
	}
	get ThreadData() {
		return this.threadData;
	}
}, Ir = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			"xmlns:wpc": "xmlns:wpc",
			"xmlns:mc": "xmlns:mc",
			"xmlns:w15": "xmlns:w15",
			"mc:Ignorable": "mc:Ignorable"
		});
	}
}, Lr = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			paraId: "w15:paraId",
			paraIdParent: "w15:paraIdParent",
			done: "w15:done"
		});
	}
}, Rr = class extends D {
	constructor(e) {
		super("w15:commentEx"), this.root.push(new Lr({
			paraId: e.paraId,
			paraIdParent: e.parentParaId,
			done: e.done === void 0 ? void 0 : e.done ? "1" : "0"
		}));
	}
}, zr = class extends D {
	constructor(e) {
		super("w15:commentsEx"), this.root.push(new Ir({
			"xmlns:wpc": "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			"xmlns:mc": "http://schemas.openxmlformats.org/markup-compatibility/2006",
			"xmlns:w15": "http://schemas.microsoft.com/office/word/2012/wordml",
			"mc:Ignorable": "w15"
		}));
		for (let t of e) this.root.push(new Rr(t));
	}
}, Br = class extends ln {
	constructor() {
		super("w:endnoteRef");
	}
}, Vr = class extends D {
	constructor() {
		super("w:pageBreakBefore");
	}
}, Hr = {
	AT_LEAST: "atLeast",
	EXACTLY: "exactly",
	EXACT: "exact",
	AUTO: "auto"
}, Ur = ({ after: e, before: t, line: n, lineRule: r, beforeAutoSpacing: i, afterAutoSpacing: a }) => new G({
	name: "w:spacing",
	attributes: {
		after: {
			key: "w:after",
			value: e
		},
		before: {
			key: "w:before",
			value: t
		},
		line: {
			key: "w:line",
			value: n
		},
		lineRule: {
			key: "w:lineRule",
			value: r
		},
		beforeAutoSpacing: {
			key: "w:beforeAutospacing",
			value: i
		},
		afterAutoSpacing: {
			key: "w:afterAutospacing",
			value: a
		}
	}
}), Wr = {
	HEADING_1: "Heading1",
	HEADING_2: "Heading2",
	HEADING_3: "Heading3",
	HEADING_4: "Heading4",
	HEADING_5: "Heading5",
	HEADING_6: "Heading6",
	TITLE: "Title"
}, Gr = (e) => new G({
	name: "w:pStyle",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), Kr = {
	LEFT: "left",
	RIGHT: "right",
	CENTER: "center",
	BAR: "bar",
	CLEAR: "clear",
	DECIMAL: "decimal",
	END: "end",
	NUM: "num",
	START: "start"
}, qr = ({ type: e, position: t, leader: n }) => new G({
	name: "w:tab",
	attributes: {
		val: {
			key: "w:val",
			value: e
		},
		pos: {
			key: "w:pos",
			value: t
		},
		leader: {
			key: "w:leader",
			value: n
		}
	}
}), Jr = (e) => new G({
	name: "w:tabs",
	children: e.map((e) => qr(e))
}), Yr = class extends D {
	constructor(e, t) {
		super("w:numPr"), this.root.push(new Xr(t)), this.root.push(new Zr(e));
	}
}, Xr = class extends D {
	constructor(e) {
		if (super("w:ilvl"), e > 9) throw Error("Level cannot be greater than 9. Read more here: https://answers.microsoft.com/en-us/msoffice/forum/all/does-word-support-more-than-9-list-levels/d130fdcd-1781-446d-8c84-c6c79124e4d7");
		this.root.push(new N({ val: e }));
	}
}, Zr = class extends D {
	constructor(e) {
		super("w:numId"), this.root.push(new N({ val: typeof e == "string" ? `{${e}}` : e }));
	}
}, Qr = class extends D {
	constructor(...e) {
		super(...e), w(this, "fileChild", Symbol());
	}
}, $r = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			id: "r:id",
			history: "w:history",
			anchor: "w:anchor"
		});
	}
}, ei = class extends D {
	constructor(e, t, n) {
		super("w:hyperlink"), w(this, "linkId", void 0), this.linkId = t;
		let r = new $r({
			history: 1,
			anchor: n || void 0,
			id: n ? void 0 : `rId${this.linkId}`
		});
		this.root.push(r), e.forEach((e) => {
			this.root.push(e);
		});
	}
}, ti = class extends D {
	constructor(e) {
		super("w:externalHyperlink"), w(this, "options", void 0), this.options = e;
	}
}, ni = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			id: "w:id",
			name: "w:name"
		});
	}
}, ri = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { id: "w:id" });
	}
}, ii = class {
	constructor(e) {
		w(this, "bookmarkUniqueNumericId", Sr()), w(this, "start", void 0), w(this, "children", void 0), w(this, "end", void 0);
		let t = this.bookmarkUniqueNumericId();
		this.start = new ai(e.id, t), this.children = e.children, this.end = new oi(t);
	}
}, ai = class extends D {
	constructor(e, t) {
		super("w:bookmarkStart");
		let n = new ni({
			name: e,
			id: t
		});
		this.root.push(n);
	}
}, oi = class extends D {
	constructor(e) {
		super("w:bookmarkEnd");
		let t = new ri({ id: e });
		this.root.push(t);
	}
}, si = (e) => new G({
	name: "w:outlineLvl",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), ci = ({ id: e, fontKey: t, subsetted: n }, r) => new G({
	name: r,
	attributes: A({ id: {
		key: "r:id",
		value: e
	} }, t ? { fontKey: {
		key: "w:fontKey",
		value: `{${t}}`
	} } : {}),
	children: [...n ? [new W("w:subsetted", n)] : []]
}), li = ({ name: e, altName: t, panose1: n, charset: r, family: i, notTrueType: a, pitch: o, sig: s, embedRegular: c, embedBold: l, embedItalic: u, embedBoldItalic: d }) => new G({
	name: "w:font",
	attributes: { name: {
		key: "w:name",
		value: e
	} },
	children: [
		...t ? [dn("w:altName", t)] : [],
		...n ? [dn("w:panose1", n)] : [],
		...r ? [dn("w:charset", r)] : [],
		...i ? [dn("w:family", i)] : [],
		...a ? [new W("w:notTrueType", a)] : [],
		...o ? [dn("w:pitch", o)] : [],
		...s ? [new G({
			name: "w:sig",
			attributes: {
				usb0: {
					key: "w:usb0",
					value: s.usb0
				},
				usb1: {
					key: "w:usb1",
					value: s.usb1
				},
				usb2: {
					key: "w:usb2",
					value: s.usb2
				},
				usb3: {
					key: "w:usb3",
					value: s.usb3
				},
				csb0: {
					key: "w:csb0",
					value: s.csb0
				},
				csb1: {
					key: "w:csb1",
					value: s.csb1
				}
			}
		})] : [],
		...c ? [ci(c, "w:embedRegular")] : [],
		...l ? [ci(l, "w:embedBold")] : [],
		...u ? [ci(u, "w:embedItalic")] : [],
		...d ? [ci(d, "w:embedBoldItalic")] : []
	]
}), ui = ({ name: e, index: t, fontKey: n, characterSet: r }) => li({
	name: e,
	sig: {
		usb0: "E0002AFF",
		usb1: "C000247B",
		usb2: "00000009",
		usb3: "00000000",
		csb0: "000001FF",
		csb1: "00000000"
	},
	charset: r,
	family: "auto",
	pitch: "variable",
	embedRegular: {
		fontKey: n,
		id: `rId${t}`
	}
}), di = (e) => new G({
	name: "w:fonts",
	attributes: {
		mc: {
			key: "xmlns:mc",
			value: "http://schemas.openxmlformats.org/markup-compatibility/2006"
		},
		r: {
			key: "xmlns:r",
			value: "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
		},
		w: {
			key: "xmlns:w",
			value: "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
		},
		w14: {
			key: "xmlns:w14",
			value: "http://schemas.microsoft.com/office/word/2010/wordml"
		},
		w15: {
			key: "xmlns:w15",
			value: "http://schemas.microsoft.com/office/word/2012/wordml"
		},
		w16cex: {
			key: "xmlns:w16cex",
			value: "http://schemas.microsoft.com/office/word/2018/wordml/cex"
		},
		w16cid: {
			key: "xmlns:w16cid",
			value: "http://schemas.microsoft.com/office/word/2016/wordml/cid"
		},
		w16: {
			key: "xmlns:w16",
			value: "http://schemas.microsoft.com/office/word/2018/wordml"
		},
		w16sdtdh: {
			key: "xmlns:w16sdtdh",
			value: "http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash"
		},
		w16se: {
			key: "xmlns:w16se",
			value: "http://schemas.microsoft.com/office/word/2015/wordml/symex"
		},
		Ignorable: {
			key: "mc:Ignorable",
			value: "w14 w15 w16se w16cid w16 w16cex w16sdtdh"
		}
	},
	children: e.map((e, t) => ui({
		name: e.name,
		index: t + 1,
		fontKey: e.fontKey,
		characterSet: e.characterSet
	}))
}), fi = class {
	constructor(e) {
		w(this, "options", void 0), w(this, "fontTable", void 0), w(this, "relationships", void 0), w(this, "fontOptionsWithKey", []), this.options = e, this.fontOptionsWithKey = e.map((e) => A(A({}, e), {}, { fontKey: Tr() })), this.fontTable = di(this.fontOptionsWithKey), this.relationships = new Ar();
		for (let t = 0; t < e.length; t++) this.relationships.addRelationship(t + 1, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/font", `fonts/font${t + 1}.odttf`);
	}
	get View() {
		return this.fontTable;
	}
	get Relationships() {
		return this.relationships;
	}
}, pi = () => new G({
	name: "w:wordWrap",
	attributes: { val: {
		key: "w:val",
		value: 0
	} }
}), mi = (e) => new G({
	name: "w:framePr",
	attributes: {
		anchorLock: {
			key: "w:anchorLock",
			value: e.anchorLock
		},
		dropCap: {
			key: "w:dropCap",
			value: e.dropCap
		},
		width: {
			key: "w:w",
			value: e.width
		},
		height: {
			key: "w:h",
			value: e.height
		},
		x: {
			key: "w:x",
			value: e.position ? e.position.x : void 0
		},
		y: {
			key: "w:y",
			value: e.position ? e.position.y : void 0
		},
		anchorHorizontal: {
			key: "w:hAnchor",
			value: e.anchor.horizontal
		},
		anchorVertical: {
			key: "w:vAnchor",
			value: e.anchor.vertical
		},
		spaceHorizontal: {
			key: "w:hSpace",
			value: e.space?.horizontal
		},
		spaceVertical: {
			key: "w:vSpace",
			value: e.space?.vertical
		},
		rule: {
			key: "w:hRule",
			value: e.rule
		},
		alignmentX: {
			key: "w:xAlign",
			value: e.alignment ? e.alignment.x : void 0
		},
		alignmentY: {
			key: "w:yAlign",
			value: e.alignment ? e.alignment.y : void 0
		},
		lines: {
			key: "w:lines",
			value: e.lines
		},
		wrap: {
			key: "w:wrap",
			value: e.wrap
		}
	}
}), hi = class extends O {
	constructor(e) {
		if (super("w:pPr", e?.includeIfEmpty), w(this, "numberingReferences", []), !e) return this;
		e.heading && this.push(Gr(e.heading)), e.bullet && this.push(Gr("ListParagraph")), e.numbering && (e.style || e.heading || e.numbering.custom || this.push(Gr("ListParagraph"))), e.style && this.push(Gr(e.style)), e.keepNext !== void 0 && this.push(new W("w:keepNext", e.keepNext)), e.keepLines !== void 0 && this.push(new W("w:keepLines", e.keepLines)), e.pageBreakBefore && this.push(new Vr()), e.frame && this.push(mi(e.frame)), e.widowControl !== void 0 && this.push(new W("w:widowControl", e.widowControl)), e.bullet && this.push(new Yr(1, e.bullet.level)), e.numbering ? (this.numberingReferences.push({
			reference: e.numbering.reference,
			instance: e.numbering.instance ?? 0
		}), this.push(new Yr(`${e.numbering.reference}-${e.numbering.instance ?? 0}`, e.numbering.level))) : e.numbering === !1 && this.push(new Yr(0, 0)), e.border && this.push(new vn(e.border)), e.thematicBreak && this.push(new yn()), e.shading && this.push(Nn(e.shading)), e.wordWrap && this.push(pi()), e.overflowPunctuation && this.push(new W("w:overflowPunct", e.overflowPunctuation));
		let t = [
			...e.rightTabStop === void 0 ? [] : [{
				type: Kr.RIGHT,
				position: e.rightTabStop
			}],
			...e.tabStops ? e.tabStops : [],
			...e.leftTabStop === void 0 ? [] : [{
				type: Kr.LEFT,
				position: e.leftTabStop
			}]
		];
		t.length > 0 && this.push(Jr(t)), e.bidirectional !== void 0 && this.push(new W("w:bidi", e.bidirectional)), e.spacing && this.push(Ur(e.spacing)), e.indent && this.push(bn(e.indent)), e.contextualSpacing !== void 0 && this.push(new W("w:contextualSpacing", e.contextualSpacing)), e.alignment && this.push(hn(e.alignment)), e.outlineLevel !== void 0 && this.push(si(e.outlineLevel)), e.suppressLineNumbers !== void 0 && this.push(new W("w:suppressLineNumbers", e.suppressLineNumbers)), e.autoSpaceEastAsianText !== void 0 && this.push(new W("w:autoSpaceDN", e.autoSpaceEastAsianText)), e.run && this.push(new Zn(e.run)), e.revision && this.push(new gi(e.revision));
	}
	push(e) {
		this.root.push(e);
	}
	prepForXml(e) {
		if (!(e.viewWrapper instanceof fi)) for (let t of this.numberingReferences) e.file.Numbering.createConcreteNumberingInstance(t.reference, t.instance);
		return super.prepForXml(e);
	}
}, gi = class extends D {
	constructor(e) {
		super("w:pPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.root.push(new hi(A(A({}, e), {}, { includeIfEmpty: !0 })));
	}
}, _i = class extends Qr {
	constructor(e) {
		if (super("w:p"), w(this, "properties", void 0), typeof e == "string") return this.properties = new hi({}), this.root.push(this.properties), this.root.push(new nr(e)), this;
		if (this.properties = new hi(e), this.root.push(this.properties), e.text && this.root.push(new nr(e.text)), e.children) for (let t of e.children) if (t instanceof ii) {
			this.root.push(t.start);
			for (let e of t.children) this.root.push(e);
			this.root.push(t.end);
		} else this.root.push(t);
	}
	prepForXml(e) {
		for (let t of this.root) if (t instanceof ti) {
			let n = this.root.indexOf(t), r = new ei(t.options.children, Cr());
			e.viewWrapper.Relationships.addRelationship(r.linkId, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", t.options.link, Or.EXTERNAL), this.root[n] = r;
		}
		return super.prepForXml(e);
	}
	addRunToFront(e) {
		return this.root.splice(1, 0, e), this;
	}
}, vi = (e) => new G({
	name: "w:gridCol",
	attributes: e === void 0 ? void 0 : { width: {
		key: "w:w",
		value: tn(e)
	} }
}), yi = class extends D {
	constructor(e, t) {
		super("w:tblGrid");
		for (let t of e) this.root.push(vi(t));
		t && this.root.push(new xi(t));
	}
}, bi = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { id: "w:id" });
	}
}, xi = class extends D {
	constructor(e) {
		super("w:tblGridChange"), this.root.push(new bi({ id: e.id })), this.root.push(new yi(e.columnWidths));
	}
}, Si = class extends D {
	constructor(e) {
		super("w:ins"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, Ci = class extends D {
	constructor(e) {
		super("w:del"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, wi = class extends D {
	constructor(e) {
		super("w:cellIns"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, Ti = class extends D {
	constructor(e) {
		super("w:cellDel"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		}));
	}
}, Ei = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			id: "w:id",
			author: "w:author",
			date: "w:date",
			verticalMerge: "w:vMerge",
			verticalMergeOriginal: "w:vMergeOrig"
		});
	}
}, Di = class extends D {
	constructor(e) {
		super("w:cellMerge"), this.root.push(new Ei(e));
	}
};
A(A({}, {
	TOP: "top",
	CENTER: "center",
	BOTTOM: "bottom"
}), {}, { BOTH: "both" });
var Oi = (e) => new G({
	name: "w:vAlign",
	attributes: { verticalAlign: {
		key: "w:val",
		value: e
	} }
}), ki = ({ marginUnitType: e = Mi.DXA, top: t, left: n, bottom: r, right: i }) => [
	{
		name: "w:top",
		size: t
	},
	{
		name: "w:left",
		size: n
	},
	{
		name: "w:bottom",
		size: r
	},
	{
		name: "w:right",
		size: i
	}
].filter((e) => e.size !== void 0).map(({ name: t, size: n }) => Ni(t, {
	type: e,
	size: n
})), Ai = (e) => {
	let t = ki(e);
	if (t.length !== 0) return new G({
		name: "w:tblCellMar",
		children: t
	});
}, ji = (e) => {
	let t = ki(e);
	if (t.length !== 0) return new G({
		name: "w:tcMar",
		children: t
	});
}, Mi = {
	AUTO: "auto",
	DXA: "dxa",
	NIL: "nil",
	PERCENTAGE: "pct"
}, Ni = (e, { type: t = Mi.AUTO, size: n }) => {
	let r = n;
	return t === Mi.PERCENTAGE && typeof n == "number" && (r = `${n}%`), new G({
		name: e,
		attributes: {
			type: {
				key: "w:type",
				value: t
			},
			size: {
				key: "w:w",
				value: rn(r)
			}
		}
	});
}, Pi = class extends O {
	constructor(e) {
		super("w:tcBorders"), e.top && this.root.push(gn("w:top", e.top)), e.start && this.root.push(gn("w:start", e.start)), e.left && this.root.push(gn("w:left", e.left)), e.bottom && this.root.push(gn("w:bottom", e.bottom)), e.end && this.root.push(gn("w:end", e.end)), e.right && this.root.push(gn("w:right", e.right));
	}
}, Fi = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, Ii = class extends D {
	constructor(e) {
		super("w:gridSpan"), this.root.push(new Fi({ val: Kt(e) }));
	}
}, Li = {
	CONTINUE: "continue",
	RESTART: "restart"
}, Ri = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, zi = class extends D {
	constructor(e) {
		super("w:vMerge"), this.root.push(new Ri({ val: e }));
	}
}, Bi = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, Vi = class extends D {
	constructor(e) {
		super("w:textDirection"), this.root.push(new Bi({ val: e }));
	}
}, Hi = class extends O {
	constructor(e) {
		if (super("w:tcPr", e.includeIfEmpty), e.width && this.root.push(Ni("w:tcW", e.width)), e.columnSpan && this.root.push(new Ii(e.columnSpan)), e.verticalMerge ? this.root.push(new zi(e.verticalMerge)) : e.rowSpan && e.rowSpan > 1 && this.root.push(new zi(Li.RESTART)), e.borders && this.root.push(new Pi(e.borders)), e.shading && this.root.push(Nn(e.shading)), e.margins) {
			let t = ji(e.margins);
			t && this.root.push(t);
		}
		e.textDirection && this.root.push(new Vi(e.textDirection)), e.verticalAlign && this.root.push(Oi(e.verticalAlign)), e.insertion && this.root.push(new wi(e.insertion)), e.deletion && this.root.push(new Ti(e.deletion)), e.revision && this.root.push(new Ui(e.revision)), e.cellMerge && this.root.push(new Di(e.cellMerge));
	}
}, Ui = class extends D {
	constructor(e) {
		super("w:tcPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.root.push(new Hi(A(A({}, e), {}, { includeIfEmpty: !0 })));
	}
}, Wi = class extends D {
	constructor(e) {
		super("w:tc"), w(this, "options", void 0), this.options = e, this.root.push(new Hi(e));
		for (let t of e.children) this.root.push(t);
	}
	prepForXml(e) {
		return this.root[this.root.length - 1] instanceof _i || this.root.push(new _i({})), super.prepForXml(e);
	}
}, Gi = {
	style: _n.NONE,
	size: 0,
	color: "auto"
}, Ki = {
	style: _n.SINGLE,
	size: 4,
	color: "auto"
}, qi = class extends D {
	constructor(e) {
		super("w:tblBorders"), this.root.push(gn("w:top", e.top ?? Ki)), this.root.push(gn("w:left", e.left ?? Ki)), this.root.push(gn("w:bottom", e.bottom ?? Ki)), this.root.push(gn("w:right", e.right ?? Ki)), this.root.push(gn("w:insideH", e.insideHorizontal ?? Ki)), this.root.push(gn("w:insideV", e.insideVertical ?? Ki));
	}
};
w(qi, "NONE", {
	top: Gi,
	bottom: Gi,
	left: Gi,
	right: Gi,
	insideHorizontal: Gi,
	insideVertical: Gi
});
var Ji = (e) => new G({
	name: "w:tblOverlap",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), Yi = ({ horizontalAnchor: e, verticalAnchor: t, absoluteHorizontalPosition: n, relativeHorizontalPosition: r, absoluteVerticalPosition: i, relativeVerticalPosition: a, bottomFromText: o, topFromText: s, leftFromText: c, rightFromText: l, overlap: u }) => new G({
	name: "w:tblpPr",
	attributes: {
		leftFromText: {
			key: "w:leftFromText",
			value: c === void 0 ? void 0 : tn(c)
		},
		rightFromText: {
			key: "w:rightFromText",
			value: l === void 0 ? void 0 : tn(l)
		},
		topFromText: {
			key: "w:topFromText",
			value: s === void 0 ? void 0 : tn(s)
		},
		bottomFromText: {
			key: "w:bottomFromText",
			value: o === void 0 ? void 0 : tn(o)
		},
		absoluteHorizontalPosition: {
			key: "w:tblpX",
			value: n === void 0 ? void 0 : $t(n)
		},
		absoluteVerticalPosition: {
			key: "w:tblpY",
			value: i === void 0 ? void 0 : $t(i)
		},
		horizontalAnchor: {
			key: "w:horzAnchor",
			value: e
		},
		relativeHorizontalPosition: {
			key: "w:tblpXSpec",
			value: r
		},
		relativeVerticalPosition: {
			key: "w:tblpYSpec",
			value: a
		},
		verticalAnchor: {
			key: "w:vertAnchor",
			value: t
		}
	},
	children: u ? [Ji(u)] : void 0
}), Xi = (e) => new G({
	name: "w:tblLayout",
	attributes: { type: {
		key: "w:type",
		value: e
	} }
}), Zi = {
	DXA: "dxa",
	NIL: "nil"
}, Qi = ({ type: e = Zi.DXA, value: t }) => new G({
	name: "w:tblCellSpacing",
	attributes: {
		type: {
			key: "w:type",
			value: e
		},
		value: {
			key: "w:w",
			value: rn(t)
		}
	}
}), $i = ({ firstRow: e, lastRow: t, firstColumn: n, lastColumn: r, noHBand: i, noVBand: a }) => new G({
	name: "w:tblLook",
	attributes: {
		firstRow: {
			key: "w:firstRow",
			value: e
		},
		lastRow: {
			key: "w:lastRow",
			value: t
		},
		firstColumn: {
			key: "w:firstColumn",
			value: n
		},
		lastColumn: {
			key: "w:lastColumn",
			value: r
		},
		noHBand: {
			key: "w:noHBand",
			value: i
		},
		noVBand: {
			key: "w:noVBand",
			value: a
		}
	}
}), ea = class extends O {
	constructor(e) {
		if (super("w:tblPr", e.includeIfEmpty), e.style && this.root.push(new un("w:tblStyle", e.style)), e.float && this.root.push(Yi(e.float)), e.visuallyRightToLeft !== void 0 && this.root.push(new W("w:bidiVisual", e.visuallyRightToLeft)), e.width && this.root.push(Ni("w:tblW", e.width)), e.alignment && this.root.push(hn(e.alignment)), e.indent && this.root.push(Ni("w:tblInd", e.indent)), e.borders && this.root.push(new qi(e.borders)), e.shading && this.root.push(Nn(e.shading)), e.layout && this.root.push(Xi(e.layout)), e.cellMargin) {
			let t = Ai(e.cellMargin);
			t && this.root.push(t);
		}
		e.tableLook && this.root.push($i(e.tableLook)), e.cellSpacing && this.root.push(Qi(e.cellSpacing)), e.revision && this.root.push(new ta(e.revision));
	}
}, ta = class extends D {
	constructor(e) {
		super("w:tblPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.root.push(new ea(A(A({}, e), {}, { includeIfEmpty: !0 })));
	}
}, na = class extends Qr {
	constructor({ rows: e, width: t, columnWidths: n = Array(Math.max(...e.map((e) => e.CellCount))).fill(100), columnWidthsRevision: r, margins: i, indent: a, float: o, layout: s, style: c, borders: l, alignment: u, visuallyRightToLeft: d, tableLook: f, cellSpacing: p, revision: m }) {
		super("w:tbl"), this.root.push(new ea({
			borders: l ?? {},
			width: t ?? { size: 100 },
			indent: a,
			float: o,
			layout: s,
			style: c,
			alignment: u,
			cellMargin: i,
			visuallyRightToLeft: d,
			tableLook: f,
			cellSpacing: p,
			revision: m
		})), this.root.push(new yi(n, r));
		for (let t of e) this.root.push(t);
		e.forEach((t, n) => {
			if (n === e.length - 1) return;
			let r = 0;
			t.cells.forEach((t) => {
				if (t.options.rowSpan && t.options.rowSpan > 1) {
					let i = new Wi({
						rowSpan: t.options.rowSpan - 1,
						columnSpan: t.options.columnSpan,
						borders: t.options.borders,
						children: [],
						verticalMerge: Li.CONTINUE
					});
					e[n + 1].addCellToColumnIndex(i, r);
				}
				r += t.options.columnSpan || 1;
			});
		});
	}
}, ra = {
	AUTO: "auto",
	ATLEAST: "atLeast",
	EXACT: "exact"
}, ia = (e, t) => new G({
	name: "w:trHeight",
	attributes: {
		value: {
			key: "w:val",
			value: tn(e)
		},
		rule: {
			key: "w:hRule",
			value: t
		}
	}
}), aa = class extends O {
	constructor(e) {
		super("w:trPr", e.includeIfEmpty), e.cantSplit !== void 0 && this.root.push(new W("w:cantSplit", e.cantSplit)), e.tableHeader !== void 0 && this.root.push(new W("w:tblHeader", e.tableHeader)), e.height && this.root.push(ia(e.height.value, e.height.rule)), e.cellSpacing && this.root.push(Qi(e.cellSpacing)), e.insertion && this.root.push(new Si(e.insertion)), e.deletion && this.root.push(new Ci(e.deletion)), e.revision && this.root.push(new oa(e.revision));
	}
}, oa = class extends D {
	constructor(e) {
		super("w:trPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.root.push(new aa(A(A({}, e), {}, { includeIfEmpty: !0 })));
	}
}, sa = class extends D {
	constructor(e) {
		super("w:tr"), w(this, "options", void 0), this.options = e, this.root.push(new aa(e));
		for (let t of e.children) this.root.push(t);
	}
	get CellCount() {
		return this.options.children.length;
	}
	get cells() {
		return this.root.filter((e) => e instanceof Wi);
	}
	addCellToIndex(e, t) {
		this.root.splice(t + 1, 0, e);
	}
	addCellToColumnIndex(e, t) {
		let n = this.columnIndexToRootIndex(t, !0);
		this.addCellToIndex(e, n - 1);
	}
	rootIndexToColumnIndex(e) {
		if (e < 1 || e >= this.root.length) throw Error(`cell 'rootIndex' should between 1 to ${this.root.length - 1}`);
		let t = 0;
		for (let n = 1; n < e; n++) {
			let e = this.root[n];
			t += e.options.columnSpan || 1;
		}
		return t;
	}
	columnIndexToRootIndex(e, t = !1) {
		if (e < 0) throw Error("cell 'columnIndex' should not less than zero");
		let n = 0, r = 1;
		for (; n <= e;) {
			if (r >= this.root.length) {
				if (t) return this.root.length;
				throw Error(`cell 'columnIndex' should not great than ${n - 1}`);
			}
			let e = this.root[r];
			r += 1, n += e && e.options.columnSpan || 1;
		}
		return r - 1;
	}
}, ca = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			xmlns: "xmlns",
			vt: "xmlns:vt"
		});
	}
}, la = class extends D {
	constructor() {
		super("Properties"), this.root.push(new ca({
			xmlns: "http://schemas.openxmlformats.org/officeDocument/2006/extended-properties",
			vt: "http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"
		}));
	}
}, ua = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { xmlns: "xmlns" });
	}
}, da = (e, t) => new G({
	name: "Default",
	attributes: {
		contentType: {
			key: "ContentType",
			value: e
		},
		extension: {
			key: "Extension",
			value: t
		}
	}
}), fa = (e, t) => new G({
	name: "Override",
	attributes: {
		contentType: {
			key: "ContentType",
			value: e
		},
		partName: {
			key: "PartName",
			value: t
		}
	}
}), pa = class extends D {
	constructor() {
		super("Types"), this.root.push(new ua({ xmlns: "http://schemas.openxmlformats.org/package/2006/content-types" })), this.root.push(da("image/png", "png")), this.root.push(da("image/jpeg", "jpeg")), this.root.push(da("image/jpeg", "jpg")), this.root.push(da("image/bmp", "bmp")), this.root.push(da("image/gif", "gif")), this.root.push(da("image/svg+xml", "svg")), this.root.push(da("application/vnd.openxmlformats-package.relationships+xml", "rels")), this.root.push(da("application/xml", "xml")), this.root.push(da("application/vnd.openxmlformats-officedocument.obfuscatedFont", "odttf")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml", "/word/document.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml", "/word/styles.xml")), this.root.push(fa("application/vnd.openxmlformats-package.core-properties+xml", "/docProps/core.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.custom-properties+xml", "/docProps/custom.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.extended-properties+xml", "/docProps/app.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml", "/word/numbering.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml", "/word/footnotes.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml", "/word/endnotes.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml", "/word/settings.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml", "/word/comments.xml")), this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml", "/word/fontTable.xml"));
	}
	addCommentsExtended() {
		this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml", "/word/commentsExtended.xml"));
	}
	addFooter(e) {
		this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml", `/word/footer${e}.xml`));
	}
	addHeader(e) {
		this.root.push(fa("application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml", `/word/header${e}.xml`));
	}
}, ma = {
	wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
	mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
	o: "urn:schemas-microsoft-com:office:office",
	r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
	m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
	v: "urn:schemas-microsoft-com:vml",
	wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
	wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
	w10: "urn:schemas-microsoft-com:office:word",
	w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
	w14: "http://schemas.microsoft.com/office/word/2010/wordml",
	w15: "http://schemas.microsoft.com/office/word/2012/wordml",
	wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
	wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
	wne: "http://schemas.microsoft.com/office/word/2006/wordml",
	wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape",
	cp: "http://schemas.openxmlformats.org/package/2006/metadata/core-properties",
	dc: "http://purl.org/dc/elements/1.1/",
	dcterms: "http://purl.org/dc/terms/",
	dcmitype: "http://purl.org/dc/dcmitype/",
	xsi: "http://www.w3.org/2001/XMLSchema-instance",
	cx: "http://schemas.microsoft.com/office/drawing/2014/chartex",
	cx1: "http://schemas.microsoft.com/office/drawing/2015/9/8/chartex",
	cx2: "http://schemas.microsoft.com/office/drawing/2015/10/21/chartex",
	cx3: "http://schemas.microsoft.com/office/drawing/2016/5/9/chartex",
	cx4: "http://schemas.microsoft.com/office/drawing/2016/5/10/chartex",
	cx5: "http://schemas.microsoft.com/office/drawing/2016/5/11/chartex",
	cx6: "http://schemas.microsoft.com/office/drawing/2016/5/12/chartex",
	cx7: "http://schemas.microsoft.com/office/drawing/2016/5/13/chartex",
	cx8: "http://schemas.microsoft.com/office/drawing/2016/5/14/chartex",
	aink: "http://schemas.microsoft.com/office/drawing/2016/ink",
	am3d: "http://schemas.microsoft.com/office/drawing/2017/model3d",
	w16cex: "http://schemas.microsoft.com/office/word/2018/wordml/cex",
	w16cid: "http://schemas.microsoft.com/office/word/2016/wordml/cid",
	w16: "http://schemas.microsoft.com/office/word/2018/wordml",
	w16sdtdh: "http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash",
	w16se: "http://schemas.microsoft.com/office/word/2015/wordml/symex"
}, ha = class extends j {
	constructor(e, t) {
		super(A({ Ignorable: t }, Object.fromEntries(e.map((e) => [e, ma[e]])))), w(this, "xmlKeys", A({ Ignorable: "mc:Ignorable" }, Object.fromEntries(Object.keys(ma).map((e) => [e, `xmlns:${e}`]))));
	}
}, ga = class extends D {
	constructor(e) {
		super("cp:coreProperties"), this.root.push(new ha([
			"cp",
			"dc",
			"dcterms",
			"dcmitype",
			"xsi"
		])), e.title && this.root.push(new pn("dc:title", e.title)), e.subject && this.root.push(new pn("dc:subject", e.subject)), e.creator && this.root.push(new pn("dc:creator", e.creator)), e.keywords && this.root.push(new pn("cp:keywords", e.keywords)), e.description && this.root.push(new pn("dc:description", e.description)), e.lastModifiedBy && this.root.push(new pn("cp:lastModifiedBy", e.lastModifiedBy)), e.revision && this.root.push(new pn("cp:revision", String(e.revision))), this.root.push(new va("dcterms:created")), this.root.push(new va("dcterms:modified"));
	}
}, _a = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { type: "xsi:type" });
	}
}, va = class extends D {
	constructor(e) {
		super(e), this.root.push(new _a({ type: "dcterms:W3CDTF" })), this.root.push(sn(/* @__PURE__ */ new Date()));
	}
}, ya = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			xmlns: "xmlns",
			vt: "xmlns:vt"
		});
	}
}, ba = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			formatId: "fmtid",
			pid: "pid",
			name: "name"
		});
	}
}, xa = class extends D {
	constructor(e, t) {
		super("property"), this.root.push(new ba({
			formatId: "{D5CDD505-2E9C-101B-9397-08002B2CF9AE}",
			pid: e.toString(),
			name: t.name
		})), this.root.push(new Sa(t.value));
	}
}, Sa = class extends D {
	constructor(e) {
		super("vt:lpwstr"), this.root.push(e);
	}
}, Ca = class extends D {
	constructor(e) {
		super("Properties"), w(this, "nextId", void 0), w(this, "properties", []), this.root.push(new ya({
			xmlns: "http://schemas.openxmlformats.org/officeDocument/2006/custom-properties",
			vt: "http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"
		})), this.nextId = 2;
		for (let t of e) this.addCustomProperty(t);
	}
	prepForXml(e) {
		return this.properties.forEach((e) => this.root.push(e)), super.prepForXml(e);
	}
	addCustomProperty(e) {
		this.properties.push(new xa(this.nextId++, e));
	}
}, wa = ({ space: e, count: t, separate: n, equalWidth: r, children: i }) => new G({
	name: "w:cols",
	attributes: {
		space: {
			key: "w:space",
			value: e === void 0 ? void 0 : tn(e)
		},
		count: {
			key: "w:num",
			value: t === void 0 ? void 0 : Kt(t)
		},
		separate: {
			key: "w:sep",
			value: n
		},
		equalWidth: {
			key: "w:equalWidth",
			value: r
		}
	},
	children: !r && i ? i : void 0
}), Ta = ({ type: e, linePitch: t, charSpace: n }) => new G({
	name: "w:docGrid",
	attributes: {
		type: {
			key: "w:type",
			value: e
		},
		linePitch: {
			key: "w:linePitch",
			value: Kt(t)
		},
		charSpace: {
			key: "w:charSpace",
			value: n ? Kt(n) : void 0
		}
	}
}), Ea = {
	DEFAULT: "default",
	FIRST: "first",
	EVEN: "even"
}, Da = {
	HEADER: "w:headerReference",
	FOOTER: "w:footerReference"
}, Oa = (e, t) => new G({
	name: e,
	attributes: {
		type: {
			key: "w:type",
			value: t.type || Ea.DEFAULT
		},
		id: {
			key: "r:id",
			value: `rId${t.id}`
		}
	}
}), ka = ({ countBy: e, start: t, restart: n, distance: r }) => new G({
	name: "w:lnNumType",
	attributes: {
		countBy: {
			key: "w:countBy",
			value: e === void 0 ? void 0 : Kt(e)
		},
		start: {
			key: "w:start",
			value: t === void 0 ? void 0 : Kt(t)
		},
		restart: {
			key: "w:restart",
			value: n
		},
		distance: {
			key: "w:distance",
			value: r === void 0 ? void 0 : tn(r)
		}
	}
}), Aa = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			display: "w:display",
			offsetFrom: "w:offsetFrom",
			zOrder: "w:zOrder"
		});
	}
}, ja = class extends O {
	constructor(e) {
		if (super("w:pgBorders"), !e) return this;
		e.pageBorders ? this.root.push(new Aa({
			display: e.pageBorders.display,
			offsetFrom: e.pageBorders.offsetFrom,
			zOrder: e.pageBorders.zOrder
		})) : this.root.push(new Aa({})), e.pageBorderTop && this.root.push(gn("w:top", e.pageBorderTop)), e.pageBorderLeft && this.root.push(gn("w:left", e.pageBorderLeft)), e.pageBorderBottom && this.root.push(gn("w:bottom", e.pageBorderBottom)), e.pageBorderRight && this.root.push(gn("w:right", e.pageBorderRight));
	}
}, Ma = (e, t, n, r, i, a, o) => new G({
	name: "w:pgMar",
	attributes: {
		top: {
			key: "w:top",
			value: $t(e)
		},
		right: {
			key: "w:right",
			value: tn(t)
		},
		bottom: {
			key: "w:bottom",
			value: $t(n)
		},
		left: {
			key: "w:left",
			value: tn(r)
		},
		header: {
			key: "w:header",
			value: tn(i)
		},
		footer: {
			key: "w:footer",
			value: tn(a)
		},
		gutter: {
			key: "w:gutter",
			value: tn(o)
		}
	}
}), Na = ({ start: e, formatType: t, separator: n }) => new G({
	name: "w:pgNumType",
	attributes: {
		start: {
			key: "w:start",
			value: e === void 0 ? void 0 : Kt(e)
		},
		formatType: {
			key: "w:fmt",
			value: t
		},
		separator: {
			key: "w:chapSep",
			value: n
		}
	}
}), Pa = {
	PORTRAIT: "portrait",
	LANDSCAPE: "landscape"
}, Fa = ({ width: e, height: t, orientation: n, code: r }) => {
	let i = tn(e), a = tn(t);
	return new G({
		name: "w:pgSz",
		attributes: {
			width: {
				key: "w:w",
				value: n === Pa.LANDSCAPE ? a : i
			},
			height: {
				key: "w:h",
				value: n === Pa.LANDSCAPE ? i : a
			},
			orientation: {
				key: "w:orient",
				value: n
			},
			code: {
				key: "w:code",
				value: r
			}
		}
	});
}, Ia = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, La = class extends D {
	constructor(e) {
		super("w:textDirection"), this.root.push(new Ia({ val: e }));
	}
}, Ra = (e) => new G({
	name: "w:type",
	attributes: { val: {
		key: "w:val",
		value: e
	} }
}), za = {
	TOP: 1440,
	RIGHT: 1440,
	BOTTOM: 1440,
	LEFT: 1440,
	HEADER: 708,
	FOOTER: 708,
	GUTTER: 0
}, Ba = {
	WIDTH: 11906,
	HEIGHT: 16838,
	ORIENTATION: Pa.PORTRAIT
}, Va = class extends D {
	constructor({ page: { size: { width: e = Ba.WIDTH, height: t = Ba.HEIGHT, orientation: n = Ba.ORIENTATION, code: r } = {}, margin: { top: i = za.TOP, right: a = za.RIGHT, bottom: o = za.BOTTOM, left: s = za.LEFT, header: c = za.HEADER, footer: l = za.FOOTER, gutter: u = za.GUTTER } = {}, pageNumbers: d = {}, borders: f, textDirection: p } = {}, grid: { linePitch: m = 360, charSpace: h, type: g } = {}, headerWrapperGroup: _ = {}, footerWrapperGroup: v = {}, lineNumbers: y, titlePage: b, verticalAlign: x, column: S, type: C, revision: w } = {}) {
		super("w:sectPr"), this.addHeaderFooterGroup(Da.HEADER, _), this.addHeaderFooterGroup(Da.FOOTER, v), C && this.root.push(Ra(C)), this.root.push(Fa({
			width: e,
			height: t,
			orientation: n,
			code: r
		})), this.root.push(Ma(i, a, o, s, c, l, u)), f && this.root.push(new ja(f)), y && this.root.push(ka(y)), this.root.push(Na(d)), S && this.root.push(wa(S)), x && this.root.push(Oi(x)), b !== void 0 && this.root.push(new W("w:titlePg", b)), p && this.root.push(new La(p)), w && this.root.push(new Ha(w)), this.root.push(Ta({
			linePitch: m,
			charSpace: h,
			type: g
		}));
	}
	addHeaderFooterGroup(e, t) {
		t.default && this.root.push(Oa(e, {
			type: Ea.DEFAULT,
			id: t.default.View.ReferenceId
		})), t.first && this.root.push(Oa(e, {
			type: Ea.FIRST,
			id: t.first.View.ReferenceId
		})), t.even && this.root.push(Oa(e, {
			type: Ea.EVEN,
			id: t.even.View.ReferenceId
		}));
	}
}, Ha = class extends D {
	constructor(e) {
		super("w:sectPrChange"), this.root.push(new Pn({
			id: e.id,
			author: e.author,
			date: e.date
		})), this.root.push(new Va(e));
	}
}, Ua = class extends D {
	constructor() {
		super("w:body"), w(this, "sections", []);
	}
	addSection(e) {
		let t = this.sections.pop();
		this.root.push(this.createSectionParagraph(t)), this.sections.push(new Va(e));
	}
	prepForXml(e) {
		return this.sections.length === 1 && (this.root.splice(0, 1), this.root.push(this.sections.pop())), super.prepForXml(e);
	}
	push(e) {
		this.root.push(e);
	}
	createSectionParagraph(e) {
		let t = new _i({}), n = new hi({});
		return n.push(e), t.addChildElement(n), t;
	}
}, Wa = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			color: "w:color",
			themeColor: "w:themeColor",
			themeShade: "w:themeShade",
			themeTint: "w:themeTint"
		});
	}
}, Ga = class extends D {
	constructor(e) {
		super("w:background"), this.root.push(new Wa({
			color: e.color === void 0 ? void 0 : Qt(e.color),
			themeColor: e.themeColor,
			themeShade: e.themeShade === void 0 ? void 0 : Yt(e.themeShade),
			themeTint: e.themeTint === void 0 ? void 0 : Yt(e.themeTint)
		}));
	}
}, Ka = class extends D {
	constructor(e) {
		super("w:document"), w(this, "body", void 0), this.root.push(new ha(/* @__PURE__ */ "wpc.mc.o.r.m.v.wp14.wp.w10.w.w14.w15.wpg.wpi.wne.wps.cx.cx1.cx2.cx3.cx4.cx5.cx6.cx7.cx8.aink.am3d.w16cex.w16cid.w16.w16sdtdh.w16se".split("."), "w14 w15 wp14")), this.body = new Ua(), e.background && this.root.push(new Ga(e.background)), this.root.push(this.body);
	}
	add(e) {
		return this.body.push(e), this;
	}
	get Body() {
		return this.body;
	}
}, qa = class {
	constructor(e) {
		w(this, "document", void 0), w(this, "relationships", void 0), this.document = new Ka(e), this.relationships = new Ar();
	}
	get View() {
		return this.document;
	}
	get Relationships() {
		return this.relationships;
	}
}, Ja = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			wpc: "xmlns:wpc",
			mc: "xmlns:mc",
			o: "xmlns:o",
			r: "xmlns:r",
			m: "xmlns:m",
			v: "xmlns:v",
			wp14: "xmlns:wp14",
			wp: "xmlns:wp",
			w10: "xmlns:w10",
			w: "xmlns:w",
			w14: "xmlns:w14",
			w15: "xmlns:w15",
			wpg: "xmlns:wpg",
			wpi: "xmlns:wpi",
			wne: "xmlns:wne",
			wps: "xmlns:wps",
			Ignorable: "mc:Ignorable"
		});
	}
}, Ya = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			type: "w:type",
			id: "w:id"
		});
	}
}, Xa = class extends tr {
	constructor() {
		super({ style: "EndnoteReference" }), this.root.push(new Br());
	}
}, Za = {
	SEPARATOR: "separator",
	CONTINUATION_SEPARATOR: "continuationSeparator"
}, Qa = class extends D {
	constructor(e) {
		super("w:endnote"), this.root.push(new Ya({
			type: e.type,
			id: e.id
		}));
		for (let t = 0; t < e.children.length; t++) {
			let n = e.children[t];
			t === 0 && n.addRunToFront(new Xa()), this.root.push(n);
		}
	}
}, $a = class extends D {
	constructor() {
		super("w:continuationSeparator");
	}
}, eo = class extends tr {
	constructor() {
		super({}), this.root.push(new $a());
	}
}, to = class extends D {
	constructor() {
		super("w:separator");
	}
}, no = class extends tr {
	constructor() {
		super({}), this.root.push(new to());
	}
}, ro = class extends D {
	constructor() {
		super("w:endnotes"), this.root.push(new Ja({
			wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
			o: "urn:schemas-microsoft-com:office:office",
			r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
			v: "urn:schemas-microsoft-com:vml",
			wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			w10: "urn:schemas-microsoft-com:office:word",
			w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			w14: "http://schemas.microsoft.com/office/word/2010/wordml",
			w15: "http://schemas.microsoft.com/office/word/2012/wordml",
			wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			wne: "http://schemas.microsoft.com/office/word/2006/wordml",
			wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape",
			Ignorable: "w14 w15 wp14"
		}));
		let e = new Qa({
			id: -1,
			type: Za.SEPARATOR,
			children: [new _i({
				spacing: {
					after: 0,
					line: 240,
					lineRule: Hr.AUTO
				},
				children: [new no()]
			})]
		});
		this.root.push(e);
		let t = new Qa({
			id: 0,
			type: Za.CONTINUATION_SEPARATOR,
			children: [new _i({
				spacing: {
					after: 0,
					line: 240,
					lineRule: Hr.AUTO
				},
				children: [new eo()]
			})]
		});
		this.root.push(t);
	}
	createEndnote(e, t) {
		let n = new Qa({
			id: e,
			children: t
		});
		this.root.push(n);
	}
}, io = class {
	constructor() {
		w(this, "endnotes", void 0), w(this, "relationships", void 0), this.endnotes = new ro(), this.relationships = new Ar();
	}
	get View() {
		return this.endnotes;
	}
	get Relationships() {
		return this.relationships;
	}
}, ao = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			wpc: "xmlns:wpc",
			mc: "xmlns:mc",
			o: "xmlns:o",
			r: "xmlns:r",
			m: "xmlns:m",
			v: "xmlns:v",
			wp14: "xmlns:wp14",
			wp: "xmlns:wp",
			w10: "xmlns:w10",
			w: "xmlns:w",
			w14: "xmlns:w14",
			w15: "xmlns:w15",
			wpg: "xmlns:wpg",
			wpi: "xmlns:wpi",
			wne: "xmlns:wne",
			wps: "xmlns:wps",
			cp: "xmlns:cp",
			dc: "xmlns:dc",
			dcterms: "xmlns:dcterms",
			dcmitype: "xmlns:dcmitype",
			xsi: "xmlns:xsi",
			type: "xsi:type"
		});
	}
}, oo = class extends Gt {
	constructor(e, t) {
		super("w:ftr", t), w(this, "refId", void 0), this.refId = e, t || this.root.push(new ao({
			wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
			o: "urn:schemas-microsoft-com:office:office",
			r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
			v: "urn:schemas-microsoft-com:vml",
			wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			w10: "urn:schemas-microsoft-com:office:word",
			w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			w14: "http://schemas.microsoft.com/office/word/2010/wordml",
			w15: "http://schemas.microsoft.com/office/word/2012/wordml",
			wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			wne: "http://schemas.microsoft.com/office/word/2006/wordml",
			wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
		}));
	}
	get ReferenceId() {
		return this.refId;
	}
	add(e) {
		this.root.push(e);
	}
}, so = class {
	constructor(e, t, n) {
		w(this, "media", void 0), w(this, "footer", void 0), w(this, "relationships", void 0), this.media = e, this.footer = new oo(t, n), this.relationships = new Ar();
	}
	add(e) {
		this.footer.add(e);
	}
	addChildElement(e) {
		this.footer.addChildElement(e);
	}
	get View() {
		return this.footer;
	}
	get Relationships() {
		return this.relationships;
	}
	get Media() {
		return this.media;
	}
}, co = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			type: "w:type",
			id: "w:id"
		});
	}
}, lo = class extends D {
	constructor() {
		super("w:footnoteRef");
	}
}, uo = class extends tr {
	constructor() {
		super({ style: "FootnoteReference" }), this.root.push(new lo());
	}
}, fo = {
	SEPERATOR: "separator",
	CONTINUATION_SEPERATOR: "continuationSeparator"
}, po = class extends D {
	constructor(e) {
		super("w:footnote"), this.root.push(new co({
			type: e.type,
			id: e.id
		}));
		for (let t = 0; t < e.children.length; t++) {
			let n = e.children[t];
			t === 0 && n.addRunToFront(new uo()), this.root.push(n);
		}
	}
}, mo = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			wpc: "xmlns:wpc",
			mc: "xmlns:mc",
			o: "xmlns:o",
			r: "xmlns:r",
			m: "xmlns:m",
			v: "xmlns:v",
			wp14: "xmlns:wp14",
			wp: "xmlns:wp",
			w10: "xmlns:w10",
			w: "xmlns:w",
			w14: "xmlns:w14",
			w15: "xmlns:w15",
			wpg: "xmlns:wpg",
			wpi: "xmlns:wpi",
			wne: "xmlns:wne",
			wps: "xmlns:wps",
			Ignorable: "mc:Ignorable"
		});
	}
}, ho = class extends D {
	constructor() {
		super("w:footnotes"), this.root.push(new mo({
			wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
			o: "urn:schemas-microsoft-com:office:office",
			r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
			v: "urn:schemas-microsoft-com:vml",
			wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			w10: "urn:schemas-microsoft-com:office:word",
			w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			w14: "http://schemas.microsoft.com/office/word/2010/wordml",
			w15: "http://schemas.microsoft.com/office/word/2012/wordml",
			wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			wne: "http://schemas.microsoft.com/office/word/2006/wordml",
			wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape",
			Ignorable: "w14 w15 wp14"
		}));
		let e = new po({
			id: -1,
			type: fo.SEPERATOR,
			children: [new _i({
				spacing: {
					after: 0,
					line: 240,
					lineRule: Hr.AUTO
				},
				children: [new no()]
			})]
		});
		this.root.push(e);
		let t = new po({
			id: 0,
			type: fo.CONTINUATION_SEPERATOR,
			children: [new _i({
				spacing: {
					after: 0,
					line: 240,
					lineRule: Hr.AUTO
				},
				children: [new eo()]
			})]
		});
		this.root.push(t);
	}
	createFootNote(e, t) {
		let n = new po({
			id: e,
			children: t
		});
		this.root.push(n);
	}
}, go = class {
	constructor() {
		w(this, "footnotess", void 0), w(this, "relationships", void 0), this.footnotess = new ho(), this.relationships = new Ar();
	}
	get View() {
		return this.footnotess;
	}
	get Relationships() {
		return this.relationships;
	}
}, _o = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			wpc: "xmlns:wpc",
			mc: "xmlns:mc",
			o: "xmlns:o",
			r: "xmlns:r",
			m: "xmlns:m",
			v: "xmlns:v",
			wp14: "xmlns:wp14",
			wp: "xmlns:wp",
			w10: "xmlns:w10",
			w: "xmlns:w",
			w14: "xmlns:w14",
			w15: "xmlns:w15",
			wpg: "xmlns:wpg",
			wpi: "xmlns:wpi",
			wne: "xmlns:wne",
			wps: "xmlns:wps",
			cp: "xmlns:cp",
			dc: "xmlns:dc",
			dcterms: "xmlns:dcterms",
			dcmitype: "xmlns:dcmitype",
			xsi: "xmlns:xsi",
			type: "xsi:type",
			cx: "xmlns:cx",
			cx1: "xmlns:cx1",
			cx2: "xmlns:cx2",
			cx3: "xmlns:cx3",
			cx4: "xmlns:cx4",
			cx5: "xmlns:cx5",
			cx6: "xmlns:cx6",
			cx7: "xmlns:cx7",
			cx8: "xmlns:cx8",
			w16cid: "xmlns:w16cid",
			w16se: "xmlns:w16se"
		});
	}
}, vo = class extends Gt {
	constructor(e, t) {
		super("w:hdr", t), w(this, "refId", void 0), this.refId = e, t || this.root.push(new _o({
			wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
			o: "urn:schemas-microsoft-com:office:office",
			r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
			v: "urn:schemas-microsoft-com:vml",
			wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			w10: "urn:schemas-microsoft-com:office:word",
			w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			w14: "http://schemas.microsoft.com/office/word/2010/wordml",
			w15: "http://schemas.microsoft.com/office/word/2012/wordml",
			wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			wne: "http://schemas.microsoft.com/office/word/2006/wordml",
			wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape",
			cx: "http://schemas.microsoft.com/office/drawing/2014/chartex",
			cx1: "http://schemas.microsoft.com/office/drawing/2015/9/8/chartex",
			cx2: "http://schemas.microsoft.com/office/drawing/2015/10/21/chartex",
			cx3: "http://schemas.microsoft.com/office/drawing/2016/5/9/chartex",
			cx4: "http://schemas.microsoft.com/office/drawing/2016/5/10/chartex",
			cx5: "http://schemas.microsoft.com/office/drawing/2016/5/11/chartex",
			cx6: "http://schemas.microsoft.com/office/drawing/2016/5/12/chartex",
			cx7: "http://schemas.microsoft.com/office/drawing/2016/5/13/chartex",
			cx8: "http://schemas.microsoft.com/office/drawing/2016/5/14/chartex",
			w16cid: "http://schemas.microsoft.com/office/word/2016/wordml/cid",
			w16se: "http://schemas.microsoft.com/office/word/2015/wordml/symex"
		}));
	}
	get ReferenceId() {
		return this.refId;
	}
	add(e) {
		this.root.push(e);
	}
}, yo = class {
	constructor(e, t, n) {
		w(this, "media", void 0), w(this, "header", void 0), w(this, "relationships", void 0), this.media = e, this.header = new vo(t, n), this.relationships = new Ar();
	}
	add(e) {
		return this.header.add(e), this;
	}
	addChildElement(e) {
		this.header.addChildElement(e);
	}
	get View() {
		return this.header;
	}
	get Relationships() {
		return this.relationships;
	}
	get Media() {
		return this.media;
	}
}, bo = class {
	constructor() {
		w(this, "map", void 0), this.map = /* @__PURE__ */ new Map();
	}
	addImage(e, t) {
		this.map.set(e, t);
	}
	get Array() {
		return Array.from(this.map.values());
	}
}, xo = {
	DECIMAL: "decimal",
	UPPER_ROMAN: "upperRoman",
	LOWER_ROMAN: "lowerRoman",
	UPPER_LETTER: "upperLetter",
	LOWER_LETTER: "lowerLetter",
	ORDINAL: "ordinal",
	CARDINAL_TEXT: "cardinalText",
	ORDINAL_TEXT: "ordinalText",
	HEX: "hex",
	CHICAGO: "chicago",
	IDEOGRAPH__DIGITAL: "ideographDigital",
	JAPANESE_COUNTING: "japaneseCounting",
	AIUEO: "aiueo",
	IROHA: "iroha",
	DECIMAL_FULL_WIDTH: "decimalFullWidth",
	DECIMAL_HALF_WIDTH: "decimalHalfWidth",
	JAPANESE_LEGAL: "japaneseLegal",
	JAPANESE_DIGITAL_TEN_THOUSAND: "japaneseDigitalTenThousand",
	DECIMAL_ENCLOSED_CIRCLE: "decimalEnclosedCircle",
	DECIMAL_FULL_WIDTH2: "decimalFullWidth2",
	AIUEO_FULL_WIDTH: "aiueoFullWidth",
	IROHA_FULL_WIDTH: "irohaFullWidth",
	DECIMAL_ZERO: "decimalZero",
	BULLET: "bullet",
	GANADA: "ganada",
	CHOSUNG: "chosung",
	DECIMAL_ENCLOSED_FULLSTOP: "decimalEnclosedFullstop",
	DECIMAL_ENCLOSED_PARENTHESES: "decimalEnclosedParen",
	DECIMAL_ENCLOSED_CIRCLE_CHINESE: "decimalEnclosedCircleChinese",
	IDEOGRAPH_ENCLOSED_CIRCLE: "ideographEnclosedCircle",
	IDEOGRAPH_TRADITIONAL: "ideographTraditional",
	IDEOGRAPH_ZODIAC: "ideographZodiac",
	IDEOGRAPH_ZODIAC_TRADITIONAL: "ideographZodiacTraditional",
	TAIWANESE_COUNTING: "taiwaneseCounting",
	IDEOGRAPH_LEGAL_TRADITIONAL: "ideographLegalTraditional",
	TAIWANESE_COUNTING_THOUSAND: "taiwaneseCountingThousand",
	TAIWANESE_DIGITAL: "taiwaneseDigital",
	CHINESE_COUNTING: "chineseCounting",
	CHINESE_LEGAL_SIMPLIFIED: "chineseLegalSimplified",
	CHINESE_COUNTING_THOUSAND: "chineseCountingThousand",
	KOREAN_DIGITAL: "koreanDigital",
	KOREAN_COUNTING: "koreanCounting",
	KOREAN_LEGAL: "koreanLegal",
	KOREAN_DIGITAL2: "koreanDigital2",
	VIETNAMESE_COUNTING: "vietnameseCounting",
	RUSSIAN_LOWER: "russianLower",
	RUSSIAN_UPPER: "russianUpper",
	NONE: "none",
	NUMBER_IN_DASH: "numberInDash",
	HEBREW1: "hebrew1",
	HEBREW2: "hebrew2",
	ARABIC_ALPHA: "arabicAlpha",
	ARABIC_ABJAD: "arabicAbjad",
	HINDI_VOWELS: "hindiVowels",
	HINDI_CONSONANTS: "hindiConsonants",
	HINDI_NUMBERS: "hindiNumbers",
	HINDI_COUNTING: "hindiCounting",
	THAI_LETTERS: "thaiLetters",
	THAI_NUMBERS: "thaiNumbers",
	THAI_COUNTING: "thaiCounting",
	BAHT_TEXT: "bahtText",
	DOLLAR_TEXT: "dollarText",
	CUSTOM: "custom"
}, So = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			ilvl: "w:ilvl",
			tentative: "w15:tentative"
		});
	}
}, Co = class extends D {
	constructor(e) {
		super("w:numFmt"), this.root.push(new N({ val: e }));
	}
}, wo = class extends D {
	constructor(e) {
		super("w:lvlText"), this.root.push(new N({ val: e }));
	}
}, To = class extends D {
	constructor(e) {
		super("w:lvlJc"), this.root.push(new N({ val: e }));
	}
}, Eo = class extends D {
	constructor(e) {
		super("w:suff"), this.root.push(new N({ val: e }));
	}
}, Do = class extends D {
	constructor() {
		super("w:isLgl");
	}
}, Oo = class extends D {
	constructor({ level: e, format: t, text: n, alignment: r = mn.START, start: i = 1, style: a, suffix: o, isLegalNumberingStyle: s }) {
		if (super("w:lvl"), w(this, "paragraphProperties", void 0), w(this, "runProperties", void 0), this.root.push(new fn("w:start", Kt(i))), t && this.root.push(new Co(t)), o && this.root.push(new Eo(o)), s && this.root.push(new Do()), n && this.root.push(new wo(n)), this.root.push(new To(r)), a?.style && this.root.push(Gr(a.style)), this.paragraphProperties = new hi(a && a.paragraph), this.runProperties = new Xn(a && a.run), this.root.push(this.paragraphProperties), this.root.push(this.runProperties), e > 9) throw Error("Level cannot be greater than 9. Read more here: https://answers.microsoft.com/en-us/msoffice/forum/all/does-word-support-more-than-9-list-levels/d130fdcd-1781-446d-8c84-c6c79124e4d7");
		this.root.push(new So({
			ilvl: Kt(e),
			tentative: 1
		}));
	}
}, ko = class extends Oo {}, Ao = class extends D {
	constructor(e) {
		super("w:multiLevelType"), this.root.push(new N({ val: e }));
	}
}, jo = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			abstractNumId: "w:abstractNumId",
			restartNumberingAfterBreak: "w15:restartNumberingAfterBreak"
		});
	}
}, Mo = class extends D {
	constructor(e, t) {
		super("w:abstractNum"), w(this, "id", void 0), this.root.push(new jo({
			abstractNumId: Kt(e),
			restartNumberingAfterBreak: 0
		})), this.root.push(new Ao("hybridMultilevel")), this.id = e;
		for (let e of t) this.root.push(new ko(e));
	}
}, No = class extends D {
	constructor(e) {
		super("w:abstractNumId"), this.root.push(new N({ val: e }));
	}
}, Po = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { numId: "w:numId" });
	}
}, Fo = class extends D {
	constructor(e) {
		if (super("w:num"), w(this, "numId", void 0), w(this, "reference", void 0), w(this, "instance", void 0), this.numId = e.numId, this.reference = e.reference, this.instance = e.instance, this.root.push(new Po({ numId: Kt(e.numId) })), this.root.push(new No(Kt(e.abstractNumId))), e.overrideLevels && e.overrideLevels.length) for (let t of e.overrideLevels) this.root.push(new Lo(t.num, t.start));
	}
}, Io = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { ilvl: "w:ilvl" });
	}
}, Lo = class extends D {
	constructor(e, t) {
		super("w:lvlOverride"), this.root.push(new Io({ ilvl: e })), t !== void 0 && this.root.push(new zo(t));
	}
}, Ro = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, zo = class extends D {
	constructor(e) {
		super("w:startOverride"), this.root.push(new Ro({ val: e }));
	}
}, Bo = class extends D {
	constructor(e) {
		super("w:numbering"), w(this, "abstractNumberingMap", /* @__PURE__ */ new Map()), w(this, "concreteNumberingMap", /* @__PURE__ */ new Map()), w(this, "referenceConfigMap", /* @__PURE__ */ new Map()), w(this, "abstractNumUniqueNumericId", br()), w(this, "concreteNumUniqueNumericId", xr()), this.root.push(new ha([
			"wpc",
			"mc",
			"o",
			"r",
			"m",
			"v",
			"wp14",
			"wp",
			"w10",
			"w",
			"w14",
			"w15",
			"wpg",
			"wpi",
			"wne",
			"wps"
		], "w14 w15 wp14"));
		let t = new Mo(this.abstractNumUniqueNumericId(), [
			{
				level: 0,
				format: xo.BULLET,
				text: "●",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: vr(.5),
					hanging: vr(.25)
				} } }
			},
			{
				level: 1,
				format: xo.BULLET,
				text: "○",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: vr(1),
					hanging: vr(.25)
				} } }
			},
			{
				level: 2,
				format: xo.BULLET,
				text: "■",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 2160,
					hanging: vr(.25)
				} } }
			},
			{
				level: 3,
				format: xo.BULLET,
				text: "●",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 2880,
					hanging: vr(.25)
				} } }
			},
			{
				level: 4,
				format: xo.BULLET,
				text: "○",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 3600,
					hanging: vr(.25)
				} } }
			},
			{
				level: 5,
				format: xo.BULLET,
				text: "■",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 4320,
					hanging: vr(.25)
				} } }
			},
			{
				level: 6,
				format: xo.BULLET,
				text: "●",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 5040,
					hanging: vr(.25)
				} } }
			},
			{
				level: 7,
				format: xo.BULLET,
				text: "●",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 5760,
					hanging: vr(.25)
				} } }
			},
			{
				level: 8,
				format: xo.BULLET,
				text: "●",
				alignment: mn.LEFT,
				style: { paragraph: { indent: {
					left: 6480,
					hanging: vr(.25)
				} } }
			}
		]);
		this.concreteNumberingMap.set("default-bullet-numbering", new Fo({
			numId: 1,
			abstractNumId: t.id,
			reference: "default-bullet-numbering",
			instance: 0,
			overrideLevels: [{
				num: 0,
				start: 1
			}]
		})), this.abstractNumberingMap.set("default-bullet-numbering", t);
		for (let t of e.config) this.abstractNumberingMap.set(t.reference, new Mo(this.abstractNumUniqueNumericId(), t.levels)), this.referenceConfigMap.set(t.reference, t.levels);
	}
	prepForXml(e) {
		for (let e of this.abstractNumberingMap.values()) this.root.push(e);
		for (let e of this.concreteNumberingMap.values()) this.root.push(e);
		return super.prepForXml(e);
	}
	createConcreteNumberingInstance(e, t) {
		let n = this.abstractNumberingMap.get(e);
		if (!n) return;
		let r = `${e}-${t}`;
		if (this.concreteNumberingMap.has(r)) return;
		let i = this.referenceConfigMap.get(e), a = i && i[0].start, o = {
			numId: this.concreteNumUniqueNumericId(),
			abstractNumId: n.id,
			reference: e,
			instance: t,
			overrideLevels: [typeof a == "number" && Number.isInteger(a) ? {
				num: 0,
				start: a
			} : {
				num: 0,
				start: 1
			}]
		};
		this.concreteNumberingMap.set(r, new Fo(o));
	}
	get ConcreteNumbering() {
		return Array.from(this.concreteNumberingMap.values());
	}
	get ReferenceConfig() {
		return Array.from(this.referenceConfigMap.values());
	}
}, Vo = (e) => new G({
	name: "w:compatSetting",
	attributes: {
		version: {
			key: "w:val",
			value: e
		},
		name: {
			key: "w:name",
			value: "compatibilityMode"
		},
		uri: {
			key: "w:uri",
			value: "http://schemas.microsoft.com/office/word"
		}
	}
}), Ho = class extends D {
	constructor(e) {
		super("w:compat"), e.version && this.root.push(Vo(e.version)), e.useSingleBorderforContiguousCells && this.root.push(new W("w:useSingleBorderforContiguousCells", e.useSingleBorderforContiguousCells)), e.wordPerfectJustification && this.root.push(new W("w:wpJustification", e.wordPerfectJustification)), e.noTabStopForHangingIndent && this.root.push(new W("w:noTabHangInd", e.noTabStopForHangingIndent)), e.noLeading && this.root.push(new W("w:noLeading", e.noLeading)), e.spaceForUnderline && this.root.push(new W("w:spaceForUL", e.spaceForUnderline)), e.noColumnBalance && this.root.push(new W("w:noColumnBalance", e.noColumnBalance)), e.balanceSingleByteDoubleByteWidth && this.root.push(new W("w:balanceSingleByteDoubleByteWidth", e.balanceSingleByteDoubleByteWidth)), e.noExtraLineSpacing && this.root.push(new W("w:noExtraLineSpacing", e.noExtraLineSpacing)), e.doNotLeaveBackslashAlone && this.root.push(new W("w:doNotLeaveBackslashAlone", e.doNotLeaveBackslashAlone)), e.underlineTrailingSpaces && this.root.push(new W("w:ulTrailSpace", e.underlineTrailingSpaces)), e.doNotExpandShiftReturn && this.root.push(new W("w:doNotExpandShiftReturn", e.doNotExpandShiftReturn)), e.spacingInWholePoints && this.root.push(new W("w:spacingInWholePoints", e.spacingInWholePoints)), e.lineWrapLikeWord6 && this.root.push(new W("w:lineWrapLikeWord6", e.lineWrapLikeWord6)), e.printBodyTextBeforeHeader && this.root.push(new W("w:printBodyTextBeforeHeader", e.printBodyTextBeforeHeader)), e.printColorsBlack && this.root.push(new W("w:printColBlack", e.printColorsBlack)), e.spaceWidth && this.root.push(new W("w:wpSpaceWidth", e.spaceWidth)), e.showBreaksInFrames && this.root.push(new W("w:showBreaksInFrames", e.showBreaksInFrames)), e.subFontBySize && this.root.push(new W("w:subFontBySize", e.subFontBySize)), e.suppressBottomSpacing && this.root.push(new W("w:suppressBottomSpacing", e.suppressBottomSpacing)), e.suppressTopSpacing && this.root.push(new W("w:suppressTopSpacing", e.suppressTopSpacing)), e.suppressSpacingAtTopOfPage && this.root.push(new W("w:suppressSpacingAtTopOfPage", e.suppressSpacingAtTopOfPage)), e.suppressTopSpacingWP && this.root.push(new W("w:suppressTopSpacingWP", e.suppressTopSpacingWP)), e.suppressSpBfAfterPgBrk && this.root.push(new W("w:suppressSpBfAfterPgBrk", e.suppressSpBfAfterPgBrk)), e.swapBordersFacingPages && this.root.push(new W("w:swapBordersFacingPages", e.swapBordersFacingPages)), e.convertMailMergeEsc && this.root.push(new W("w:convMailMergeEsc", e.convertMailMergeEsc)), e.truncateFontHeightsLikeWP6 && this.root.push(new W("w:truncateFontHeightsLikeWP6", e.truncateFontHeightsLikeWP6)), e.macWordSmallCaps && this.root.push(new W("w:mwSmallCaps", e.macWordSmallCaps)), e.usePrinterMetrics && this.root.push(new W("w:usePrinterMetrics", e.usePrinterMetrics)), e.doNotSuppressParagraphBorders && this.root.push(new W("w:doNotSuppressParagraphBorders", e.doNotSuppressParagraphBorders)), e.wrapTrailSpaces && this.root.push(new W("w:wrapTrailSpaces", e.wrapTrailSpaces)), e.footnoteLayoutLikeWW8 && this.root.push(new W("w:footnoteLayoutLikeWW8", e.footnoteLayoutLikeWW8)), e.shapeLayoutLikeWW8 && this.root.push(new W("w:shapeLayoutLikeWW8", e.shapeLayoutLikeWW8)), e.alignTablesRowByRow && this.root.push(new W("w:alignTablesRowByRow", e.alignTablesRowByRow)), e.forgetLastTabAlignment && this.root.push(new W("w:forgetLastTabAlignment", e.forgetLastTabAlignment)), e.adjustLineHeightInTable && this.root.push(new W("w:adjustLineHeightInTable", e.adjustLineHeightInTable)), e.autoSpaceLikeWord95 && this.root.push(new W("w:autoSpaceLikeWord95", e.autoSpaceLikeWord95)), e.noSpaceRaiseLower && this.root.push(new W("w:noSpaceRaiseLower", e.noSpaceRaiseLower)), e.doNotUseHTMLParagraphAutoSpacing && this.root.push(new W("w:doNotUseHTMLParagraphAutoSpacing", e.doNotUseHTMLParagraphAutoSpacing)), e.layoutRawTableWidth && this.root.push(new W("w:layoutRawTableWidth", e.layoutRawTableWidth)), e.layoutTableRowsApart && this.root.push(new W("w:layoutTableRowsApart", e.layoutTableRowsApart)), e.useWord97LineBreakRules && this.root.push(new W("w:useWord97LineBreakRules", e.useWord97LineBreakRules)), e.doNotBreakWrappedTables && this.root.push(new W("w:doNotBreakWrappedTables", e.doNotBreakWrappedTables)), e.doNotSnapToGridInCell && this.root.push(new W("w:doNotSnapToGridInCell", e.doNotSnapToGridInCell)), e.selectFieldWithFirstOrLastCharacter && this.root.push(new W("w:selectFldWithFirstOrLastChar", e.selectFieldWithFirstOrLastCharacter)), e.applyBreakingRules && this.root.push(new W("w:applyBreakingRules", e.applyBreakingRules)), e.doNotWrapTextWithPunctuation && this.root.push(new W("w:doNotWrapTextWithPunct", e.doNotWrapTextWithPunctuation)), e.doNotUseEastAsianBreakRules && this.root.push(new W("w:doNotUseEastAsianBreakRules", e.doNotUseEastAsianBreakRules)), e.useWord2002TableStyleRules && this.root.push(new W("w:useWord2002TableStyleRules", e.useWord2002TableStyleRules)), e.growAutofit && this.root.push(new W("w:growAutofit", e.growAutofit)), e.useFELayout && this.root.push(new W("w:useFELayout", e.useFELayout)), e.useNormalStyleForList && this.root.push(new W("w:useNormalStyleForList", e.useNormalStyleForList)), e.doNotUseIndentAsNumberingTabStop && this.root.push(new W("w:doNotUseIndentAsNumberingTabStop", e.doNotUseIndentAsNumberingTabStop)), e.useAlternateEastAsianLineBreakRules && this.root.push(new W("w:useAltKinsokuLineBreakRules", e.useAlternateEastAsianLineBreakRules)), e.allowSpaceOfSameStyleInTable && this.root.push(new W("w:allowSpaceOfSameStyleInTable", e.allowSpaceOfSameStyleInTable)), e.doNotSuppressIndentation && this.root.push(new W("w:doNotSuppressIndentation", e.doNotSuppressIndentation)), e.doNotAutofitConstrainedTables && this.root.push(new W("w:doNotAutofitConstrainedTables", e.doNotAutofitConstrainedTables)), e.autofitToFirstFixedWidthCell && this.root.push(new W("w:autofitToFirstFixedWidthCell", e.autofitToFirstFixedWidthCell)), e.underlineTabInNumberingList && this.root.push(new W("w:underlineTabInNumList", e.underlineTabInNumberingList)), e.displayHangulFixedWidth && this.root.push(new W("w:displayHangulFixedWidth", e.displayHangulFixedWidth)), e.splitPgBreakAndParaMark && this.root.push(new W("w:splitPgBreakAndParaMark", e.splitPgBreakAndParaMark)), e.doNotVerticallyAlignCellWithSp && this.root.push(new W("w:doNotVertAlignCellWithSp", e.doNotVerticallyAlignCellWithSp)), e.doNotBreakConstrainedForcedTable && this.root.push(new W("w:doNotBreakConstrainedForcedTable", e.doNotBreakConstrainedForcedTable)), e.ignoreVerticalAlignmentInTextboxes && this.root.push(new W("w:doNotVertAlignInTxbx", e.ignoreVerticalAlignmentInTextboxes)), e.useAnsiKerningPairs && this.root.push(new W("w:useAnsiKerningPairs", e.useAnsiKerningPairs)), e.cachedColumnBalance && this.root.push(new W("w:cachedColBalance", e.cachedColumnBalance));
	}
}, Uo = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			wpc: "xmlns:wpc",
			mc: "xmlns:mc",
			o: "xmlns:o",
			r: "xmlns:r",
			m: "xmlns:m",
			v: "xmlns:v",
			wp14: "xmlns:wp14",
			wp: "xmlns:wp",
			w10: "xmlns:w10",
			w: "xmlns:w",
			w14: "xmlns:w14",
			w15: "xmlns:w15",
			wpg: "xmlns:wpg",
			wpi: "xmlns:wpi",
			wne: "xmlns:wne",
			wps: "xmlns:wps",
			Ignorable: "mc:Ignorable"
		});
	}
}, Wo = class extends D {
	constructor(e) {
		super("w:settings"), this.root.push(new Uo({
			wpc: "http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas",
			mc: "http://schemas.openxmlformats.org/markup-compatibility/2006",
			o: "urn:schemas-microsoft-com:office:office",
			r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
			m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
			v: "urn:schemas-microsoft-com:vml",
			wp14: "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
			wp: "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
			w10: "urn:schemas-microsoft-com:office:word",
			w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
			w14: "http://schemas.microsoft.com/office/word/2010/wordml",
			w15: "http://schemas.microsoft.com/office/word/2012/wordml",
			wpg: "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup",
			wpi: "http://schemas.microsoft.com/office/word/2010/wordprocessingInk",
			wne: "http://schemas.microsoft.com/office/word/2006/wordml",
			wps: "http://schemas.microsoft.com/office/word/2010/wordprocessingShape",
			Ignorable: "w14 w15 wp14"
		})), this.root.push(new W("w:displayBackgroundShape", !0)), e.trackRevisions !== void 0 && this.root.push(new W("w:trackRevisions", e.trackRevisions)), e.evenAndOddHeaders !== void 0 && this.root.push(new W("w:evenAndOddHeaders", e.evenAndOddHeaders)), e.updateFields !== void 0 && this.root.push(new W("w:updateFields", e.updateFields)), e.defaultTabStop !== void 0 && this.root.push(new fn("w:defaultTabStop", e.defaultTabStop)), e.hyphenation?.autoHyphenation !== void 0 && this.root.push(new W("w:autoHyphenation", e.hyphenation.autoHyphenation)), e.hyphenation?.hyphenationZone !== void 0 && this.root.push(new fn("w:hyphenationZone", e.hyphenation.hyphenationZone)), e.hyphenation?.consecutiveHyphenLimit !== void 0 && this.root.push(new fn("w:consecutiveHyphenLimit", e.hyphenation.consecutiveHyphenLimit)), e.hyphenation?.doNotHyphenateCaps !== void 0 && this.root.push(new W("w:doNotHyphenateCaps", e.hyphenation.doNotHyphenateCaps)), this.root.push(new Ho(A(A({}, e.compatibility ?? {}), {}, { version: e.compatibility?.version ?? e.compatibilityModeVersion ?? 15 })));
	}
}, Go = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", { val: "w:val" });
	}
}, Ko = class extends D {
	constructor(e) {
		super("w:name"), this.root.push(new Go({ val: e }));
	}
}, qo = class extends D {
	constructor(e) {
		super("w:uiPriority"), this.root.push(new Go({ val: Kt(e) }));
	}
}, Jo = class extends j {
	constructor(...e) {
		super(...e), w(this, "xmlKeys", {
			type: "w:type",
			styleId: "w:styleId",
			default: "w:default",
			customStyle: "w:customStyle"
		});
	}
}, Yo = class extends D {
	constructor(e, t) {
		super("w:style"), this.root.push(new Jo(e)), t.name && this.root.push(new Ko(t.name)), t.basedOn && this.root.push(new un("w:basedOn", t.basedOn)), t.next && this.root.push(new un("w:next", t.next)), t.link && this.root.push(new un("w:link", t.link)), t.uiPriority !== void 0 && this.root.push(new qo(t.uiPriority)), t.semiHidden !== void 0 && this.root.push(new W("w:semiHidden", t.semiHidden)), t.unhideWhenUsed !== void 0 && this.root.push(new W("w:unhideWhenUsed", t.unhideWhenUsed)), t.quickFormat !== void 0 && this.root.push(new W("w:qFormat", t.quickFormat));
	}
}, Xo = class extends Yo {
	constructor(e) {
		super({
			type: "paragraph",
			styleId: e.id
		}, e), w(this, "paragraphProperties", void 0), w(this, "runProperties", void 0), this.paragraphProperties = new hi(e.paragraph), this.runProperties = new Xn(e.run), this.root.push(this.paragraphProperties), this.root.push(this.runProperties);
	}
}, Zo = class extends Yo {
	constructor(e) {
		super({
			type: "character",
			styleId: e.id
		}, A({
			uiPriority: 99,
			unhideWhenUsed: !0
		}, e)), w(this, "runProperties", void 0), this.runProperties = new Xn(e.run), this.root.push(this.runProperties);
	}
}, Qo = class extends Xo {
	constructor(e) {
		super(A({
			basedOn: "Normal",
			next: "Normal",
			quickFormat: !0
		}, e));
	}
}, $o = class extends Qo {
	constructor(e) {
		super(A({
			id: "Title",
			name: "Title"
		}, e));
	}
}, es = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading1",
			name: "Heading 1"
		}, e));
	}
}, ts = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading2",
			name: "Heading 2"
		}, e));
	}
}, ns = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading3",
			name: "Heading 3"
		}, e));
	}
}, rs = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading4",
			name: "Heading 4"
		}, e));
	}
}, is = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading5",
			name: "Heading 5"
		}, e));
	}
}, as = class extends Qo {
	constructor(e) {
		super(A({
			id: "Heading6",
			name: "Heading 6"
		}, e));
	}
}, os = class extends Qo {
	constructor(e) {
		super(A({
			id: "Strong",
			name: "Strong"
		}, e));
	}
}, ss = class extends Xo {
	constructor(e) {
		super(A({
			id: "ListParagraph",
			name: "List Paragraph",
			basedOn: "Normal",
			quickFormat: !0
		}, e));
	}
}, cs = class extends Xo {
	constructor(e) {
		super(A({
			id: "FootnoteText",
			name: "footnote text",
			link: "FootnoteTextChar",
			basedOn: "Normal",
			uiPriority: 99,
			semiHidden: !0,
			unhideWhenUsed: !0,
			paragraph: { spacing: {
				after: 0,
				line: 240,
				lineRule: Hr.AUTO
			} },
			run: { size: 20 }
		}, e));
	}
}, ls = class extends Zo {
	constructor(e) {
		super(A({
			id: "FootnoteReference",
			name: "footnote reference",
			basedOn: "DefaultParagraphFont",
			semiHidden: !0,
			run: { superScript: !0 }
		}, e));
	}
}, us = class extends Zo {
	constructor(e) {
		super(A({
			id: "FootnoteTextChar",
			name: "Footnote Text Char",
			basedOn: "DefaultParagraphFont",
			link: "FootnoteText",
			semiHidden: !0,
			run: { size: 20 }
		}, e));
	}
}, ds = class extends Xo {
	constructor(e) {
		super(A({
			id: "EndnoteText",
			name: "endnote text",
			link: "EndnoteTextChar",
			basedOn: "Normal",
			uiPriority: 99,
			semiHidden: !0,
			unhideWhenUsed: !0,
			paragraph: { spacing: {
				after: 0,
				line: 240,
				lineRule: Hr.AUTO
			} },
			run: { size: 20 }
		}, e));
	}
}, fs = class extends Zo {
	constructor(e) {
		super(A({
			id: "EndnoteReference",
			name: "endnote reference",
			basedOn: "DefaultParagraphFont",
			semiHidden: !0,
			run: { superScript: !0 }
		}, e));
	}
}, ps = class extends Zo {
	constructor(e) {
		super(A({
			id: "EndnoteTextChar",
			name: "Endnote Text Char",
			basedOn: "DefaultParagraphFont",
			link: "EndnoteText",
			semiHidden: !0,
			run: { size: 20 }
		}, e));
	}
}, ms = class extends Zo {
	constructor(e) {
		super(A({
			id: "Hyperlink",
			name: "Hyperlink",
			basedOn: "DefaultParagraphFont",
			run: {
				color: "0563C1",
				underline: { type: Jn.SINGLE }
			}
		}, e));
	}
}, hs = class extends D {
	constructor(e) {
		if (super("w:styles"), e.initialStyles && this.root.push(e.initialStyles), e.importedStyles) for (let t of e.importedStyles) this.root.push(t);
		if (e.paragraphStyles) for (let t of e.paragraphStyles) this.root.push(new Xo(t));
		if (e.characterStyles) for (let t of e.characterStyles) this.root.push(new Zo(t));
	}
}, gs = class extends D {
	constructor(e) {
		super("w:pPrDefault"), this.root.push(new hi(e));
	}
}, _s = class extends D {
	constructor(e) {
		super("w:rPrDefault"), this.root.push(new Xn(e));
	}
}, vs = class extends D {
	constructor(e) {
		super("w:docDefaults"), w(this, "runPropertiesDefaults", void 0), w(this, "paragraphPropertiesDefaults", void 0), this.runPropertiesDefaults = new _s(e.run), this.paragraphPropertiesDefaults = new gs(e.paragraph), this.root.push(this.runPropertiesDefaults), this.root.push(this.paragraphPropertiesDefaults);
	}
}, ys = class {
	newInstance(e) {
		let t = (0, Bt.xml2js)(e, { compact: !1 }), n;
		for (let e of t.elements || []) e.name === "w:styles" && (n = e);
		if (n === void 0) throw Error("can not find styles element");
		let r = n.elements || [];
		return {
			initialStyles: new Wt(n.attributes),
			importedStyles: r.map((e) => Vt(e))
		};
	}
}, bs = class {
	newInstance(e = {}) {
		return {
			initialStyles: new ha([
				"mc",
				"r",
				"w",
				"w14",
				"w15"
			], "w14 w15"),
			importedStyles: [
				new vs(e.document ?? {}),
				new $o(A({ run: { size: 56 } }, e.title)),
				new es(A({ run: {
					color: "2E74B5",
					size: 32
				} }, e.heading1)),
				new ts(A({ run: {
					color: "2E74B5",
					size: 26
				} }, e.heading2)),
				new ns(A({ run: {
					color: "1F4D78",
					size: 24
				} }, e.heading3)),
				new rs(A({ run: {
					color: "2E74B5",
					italics: !0
				} }, e.heading4)),
				new is(A({ run: { color: "2E74B5" } }, e.heading5)),
				new as(A({ run: { color: "1F4D78" } }, e.heading6)),
				new os(A({ run: { bold: !0 } }, e.strong)),
				new ss(e.listParagraph || {}),
				new ms(e.hyperlink || {}),
				new ls(e.footnoteReference || {}),
				new cs(e.footnoteText || {}),
				new us(e.footnoteTextChar || {}),
				new fs(e.endnoteReference || {}),
				new ds(e.endnoteText || {}),
				new ps(e.endnoteTextChar || {})
			]
		};
	}
}, xs = class {
	constructor(e) {
		if (w(this, "currentRelationshipId", 1), w(this, "documentWrapper", void 0), w(this, "headers", []), w(this, "footers", []), w(this, "coreProperties", void 0), w(this, "numbering", void 0), w(this, "media", void 0), w(this, "fileRelationships", void 0), w(this, "footnotesWrapper", void 0), w(this, "endnotesWrapper", void 0), w(this, "settings", void 0), w(this, "contentTypes", void 0), w(this, "customProperties", void 0), w(this, "appProperties", void 0), w(this, "styles", void 0), w(this, "comments", void 0), w(this, "commentsExtended", void 0), w(this, "fontWrapper", void 0), this.coreProperties = new ga(A(A({}, e), {}, {
			creator: e.creator ?? "Un-named",
			revision: e.revision ?? 1,
			lastModifiedBy: e.lastModifiedBy ?? "Un-named"
		})), this.numbering = new Bo(e.numbering ? e.numbering : { config: [] }), this.comments = new Fr(e.comments ?? { children: [] }), this.comments.ThreadData && (this.commentsExtended = new zr(this.comments.ThreadData)), this.fileRelationships = new Ar(), this.customProperties = new Ca(e.customProperties ?? []), this.appProperties = new la(), this.footnotesWrapper = new go(), this.endnotesWrapper = new io(), this.contentTypes = new pa(), this.documentWrapper = new qa({ background: e.background }), this.settings = new Wo({
			compatibilityModeVersion: e.compatabilityModeVersion,
			compatibility: e.compatibility,
			evenAndOddHeaders: !!e.evenAndOddHeaderAndFooters,
			trackRevisions: e.features?.trackRevisions,
			updateFields: e.features?.updateFields,
			defaultTabStop: e.defaultTabStop,
			hyphenation: {
				autoHyphenation: e.hyphenation?.autoHyphenation,
				hyphenationZone: e.hyphenation?.hyphenationZone,
				consecutiveHyphenLimit: e.hyphenation?.consecutiveHyphenLimit,
				doNotHyphenateCaps: e.hyphenation?.doNotHyphenateCaps
			}
		}), this.media = new bo(), e.externalStyles !== void 0) {
			let t = new bs().newInstance(e.styles?.default), n = new ys().newInstance(e.externalStyles);
			this.styles = new hs(A(A({}, n), {}, { importedStyles: [...t.importedStyles, ...n.importedStyles] }));
		} else if (e.styles) {
			let t = new bs().newInstance(e.styles.default);
			this.styles = new hs(A(A({}, t), e.styles));
		} else {
			let e = new bs();
			this.styles = new hs(e.newInstance());
		}
		this.addDefaultRelationships();
		for (let t of e.sections) this.addSection(t);
		if (e.footnotes) for (let t in e.footnotes) this.footnotesWrapper.View.createFootNote(parseFloat(t), e.footnotes[t].children);
		if (e.endnotes) for (let t in e.endnotes) this.endnotesWrapper.View.createEndnote(parseFloat(t), e.endnotes[t].children);
		this.fontWrapper = new fi(e.fonts ?? []);
	}
	addSection({ headers: e = {}, footers: t = {}, children: n, properties: r }) {
		this.documentWrapper.View.Body.addSection(A(A({}, r), {}, {
			headerWrapperGroup: {
				default: e.default ? this.createHeader(e.default) : void 0,
				first: e.first ? this.createHeader(e.first) : void 0,
				even: e.even ? this.createHeader(e.even) : void 0
			},
			footerWrapperGroup: {
				default: t.default ? this.createFooter(t.default) : void 0,
				first: t.first ? this.createFooter(t.first) : void 0,
				even: t.even ? this.createFooter(t.even) : void 0
			}
		}));
		for (let e of n) this.documentWrapper.View.add(e);
	}
	createHeader(e) {
		let t = new yo(this.media, this.currentRelationshipId++);
		for (let n of e.options.children) t.add(n);
		return this.addHeaderToDocument(t), t;
	}
	createFooter(e) {
		let t = new so(this.media, this.currentRelationshipId++);
		for (let n of e.options.children) t.add(n);
		return this.addFooterToDocument(t), t;
	}
	addHeaderToDocument(e, t = Ea.DEFAULT) {
		this.headers.push({
			header: e,
			type: t
		}), this.documentWrapper.Relationships.addRelationship(e.View.ReferenceId, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/header", `header${this.headers.length}.xml`), this.contentTypes.addHeader(this.headers.length);
	}
	addFooterToDocument(e, t = Ea.DEFAULT) {
		this.footers.push({
			footer: e,
			type: t
		}), this.documentWrapper.Relationships.addRelationship(e.View.ReferenceId, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer", `footer${this.footers.length}.xml`), this.contentTypes.addFooter(this.footers.length);
	}
	addDefaultRelationships() {
		this.fileRelationships.addRelationship(1, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument", "word/document.xml"), this.fileRelationships.addRelationship(2, "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"), this.fileRelationships.addRelationship(3, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties", "docProps/app.xml"), this.fileRelationships.addRelationship(4, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties", "docProps/custom.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles", "styles.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering", "numbering.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes", "footnotes.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/endnotes", "endnotes.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings", "settings.xml"), this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments", "comments.xml"), this.commentsExtended && (this.documentWrapper.Relationships.addRelationship(this.currentRelationshipId++, "http://schemas.microsoft.com/office/2011/relationships/commentsExtended", "commentsExtended.xml"), this.contentTypes.addCommentsExtended());
	}
	get Document() {
		return this.documentWrapper;
	}
	get Styles() {
		return this.styles;
	}
	get CoreProperties() {
		return this.coreProperties;
	}
	get Numbering() {
		return this.numbering;
	}
	get Media() {
		return this.media;
	}
	get FileRelationships() {
		return this.fileRelationships;
	}
	get Headers() {
		return this.headers.map((e) => e.header);
	}
	get Footers() {
		return this.footers.map((e) => e.footer);
	}
	get ContentTypes() {
		return this.contentTypes;
	}
	get CustomProperties() {
		return this.customProperties;
	}
	get AppProperties() {
		return this.appProperties;
	}
	get FootNotes() {
		return this.footnotesWrapper;
	}
	get Endnotes() {
		return this.endnotesWrapper;
	}
	get Settings() {
		return this.settings;
	}
	get Comments() {
		return this.comments;
	}
	get CommentsExtended() {
		return this.commentsExtended;
	}
	get FontTable() {
		return this.fontWrapper;
	}
}, Ss = class {
	constructor(e = { children: [] }) {
		w(this, "options", void 0), this.options = e;
	}
}, Cs = class {
	constructor(e = { children: [] }) {
		w(this, "options", void 0), this.options = e;
	}
}, ws = /* @__PURE__ */ _(((e, t) => {
	L(), pe(), (function(n) {
		typeof e == "object" && t !== void 0 ? t.exports = n() : typeof define == "function" && define.amd ? define([], n) : (typeof window < "u" ? window : I === void 0 ? typeof self < "u" ? self : this : I).JSZip = n();
	})(function() {
		return function e(t, n, r) {
			function i(o, s) {
				if (!n[o]) {
					if (!t[o]) {
						var c = typeof b == "function" && b;
						if (!s && c) return c(o, !0);
						if (a) return a(o, !0);
						var l = /* @__PURE__ */ Error("Cannot find module '" + o + "'");
						throw l.code = "MODULE_NOT_FOUND", l;
					}
					var u = n[o] = { exports: {} };
					t[o][0].call(u.exports, function(e) {
						var n = t[o][1][e];
						return i(n || e);
					}, u, u.exports, e, t, n, r);
				}
				return n[o].exports;
			}
			for (var a = typeof b == "function" && b, o = 0; o < r.length; o++) i(r[o]);
			return i;
		}({
			1: [function(e, t, n) {
				var r = e("./utils"), i = e("./support"), a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
				n.encode = function(e) {
					for (var t, n, i, o, s, c, l, u = [], d = 0, f = e.length, p = f, m = r.getTypeOf(e) !== "string"; d < e.length;) p = f - d, i = m ? (t = e[d++], n = d < f ? e[d++] : 0, d < f ? e[d++] : 0) : (t = e.charCodeAt(d++), n = d < f ? e.charCodeAt(d++) : 0, d < f ? e.charCodeAt(d++) : 0), o = t >> 2, s = (3 & t) << 4 | n >> 4, c = 1 < p ? (15 & n) << 2 | i >> 6 : 64, l = 2 < p ? 63 & i : 64, u.push(a.charAt(o) + a.charAt(s) + a.charAt(c) + a.charAt(l));
					return u.join("");
				}, n.decode = function(e) {
					var t, n, r, o, s, c, l = 0, u = 0, d = "data:";
					if (e.substr(0, d.length) === d) throw Error("Invalid base64 input, it looks like a data url.");
					var f, p = 3 * (e = e.replace(/[^A-Za-z0-9+/=]/g, "")).length / 4;
					if (e.charAt(e.length - 1) === a.charAt(64) && p--, e.charAt(e.length - 2) === a.charAt(64) && p--, p % 1 != 0) throw Error("Invalid base64 input, bad content length.");
					for (f = i.uint8array ? new Uint8Array(0 | p) : Array(0 | p); l < e.length;) t = a.indexOf(e.charAt(l++)) << 2 | (o = a.indexOf(e.charAt(l++))) >> 4, n = (15 & o) << 4 | (s = a.indexOf(e.charAt(l++))) >> 2, r = (3 & s) << 6 | (c = a.indexOf(e.charAt(l++))), f[u++] = t, s !== 64 && (f[u++] = n), c !== 64 && (f[u++] = r);
					return f;
				};
			}, {
				"./support": 30,
				"./utils": 32
			}],
			2: [function(e, t, n) {
				var r = e("./external"), i = e("./stream/DataWorker"), a = e("./stream/Crc32Probe"), o = e("./stream/DataLengthProbe");
				function s(e, t, n, r, i) {
					this.compressedSize = e, this.uncompressedSize = t, this.crc32 = n, this.compression = r, this.compressedContent = i;
				}
				s.prototype = {
					getContentWorker: function() {
						var e = new i(r.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new o("data_length")), t = this;
						return e.on("end", function() {
							if (this.streamInfo.data_length !== t.uncompressedSize) throw Error("Bug : uncompressed data size mismatch");
						}), e;
					},
					getCompressedWorker: function() {
						return new i(r.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize", this.compressedSize).withStreamInfo("uncompressedSize", this.uncompressedSize).withStreamInfo("crc32", this.crc32).withStreamInfo("compression", this.compression);
					}
				}, s.createWorkerFrom = function(e, t, n) {
					return e.pipe(new a()).pipe(new o("uncompressedSize")).pipe(t.compressWorker(n)).pipe(new o("compressedSize")).withStreamInfo("compression", t);
				}, t.exports = s;
			}, {
				"./external": 6,
				"./stream/Crc32Probe": 25,
				"./stream/DataLengthProbe": 26,
				"./stream/DataWorker": 27
			}],
			3: [function(e, t, n) {
				var r = e("./stream/GenericWorker");
				n.STORE = {
					magic: "\0\0",
					compressWorker: function() {
						return new r("STORE compression");
					},
					uncompressWorker: function() {
						return new r("STORE decompression");
					}
				}, n.DEFLATE = e("./flate");
			}, {
				"./flate": 7,
				"./stream/GenericWorker": 28
			}],
			4: [function(e, t, n) {
				var r = e("./utils"), i = function() {
					for (var e, t = [], n = 0; n < 256; n++) {
						e = n;
						for (var r = 0; r < 8; r++) e = 1 & e ? 3988292384 ^ e >>> 1 : e >>> 1;
						t[n] = e;
					}
					return t;
				}();
				t.exports = function(e, t) {
					return e !== void 0 && e.length ? r.getTypeOf(e) === "string" ? function(e, t, n, r) {
						var a = i, o = r + n;
						e ^= -1;
						for (var s = r; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t.charCodeAt(s))];
						return -1 ^ e;
					}(0 | t, e, e.length, 0) : function(e, t, n, r) {
						var a = i, o = r + n;
						e ^= -1;
						for (var s = r; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t[s])];
						return -1 ^ e;
					}(0 | t, e, e.length, 0) : 0;
				};
			}, { "./utils": 32 }],
			5: [function(e, t, n) {
				n.base64 = !1, n.binary = !1, n.dir = !1, n.createFolders = !0, n.date = null, n.compression = null, n.compressionOptions = null, n.comment = null, n.unixPermissions = null, n.dosPermissions = null;
			}, {}],
			6: [function(e, t, n) {
				var r = null;
				r = typeof Promise < "u" ? Promise : e("lie"), t.exports = { Promise: r };
			}, { lie: 37 }],
			7: [function(e, t, n) {
				var r = typeof Uint8Array < "u" && typeof Uint16Array < "u" && typeof Uint32Array < "u", i = e("pako"), a = e("./utils"), o = e("./stream/GenericWorker"), s = r ? "uint8array" : "array";
				function c(e, t) {
					o.call(this, "FlateWorker/" + e), this._pako = null, this._pakoAction = e, this._pakoOptions = t, this.meta = {};
				}
				n.magic = "\b\0", a.inherits(c, o), c.prototype.processChunk = function(e) {
					this.meta = e.meta, this._pako === null && this._createPako(), this._pako.push(a.transformTo(s, e.data), !1);
				}, c.prototype.flush = function() {
					o.prototype.flush.call(this), this._pako === null && this._createPako(), this._pako.push([], !0);
				}, c.prototype.cleanUp = function() {
					o.prototype.cleanUp.call(this), this._pako = null;
				}, c.prototype._createPako = function() {
					this._pako = new i[this._pakoAction]({
						raw: !0,
						level: this._pakoOptions.level || -1
					});
					var e = this;
					this._pako.onData = function(t) {
						e.push({
							data: t,
							meta: e.meta
						});
					};
				}, n.compressWorker = function(e) {
					return new c("Deflate", e);
				}, n.uncompressWorker = function() {
					return new c("Inflate", {});
				};
			}, {
				"./stream/GenericWorker": 28,
				"./utils": 32,
				pako: 38
			}],
			8: [function(e, t, n) {
				function r(e, t) {
					var n, r = "";
					for (n = 0; n < t; n++) r += String.fromCharCode(255 & e), e >>>= 8;
					return r;
				}
				function i(e, t, n, i, o, u) {
					var d, f, p = e.file, m = e.compression, h = u !== s.utf8encode, g = a.transformTo("string", u(p.name)), _ = a.transformTo("string", s.utf8encode(p.name)), v = p.comment, y = a.transformTo("string", u(v)), b = a.transformTo("string", s.utf8encode(v)), x = _.length !== p.name.length, S = b.length !== v.length, C = "", w = "", T = "", E = p.dir, D = p.date, O = {
						crc32: 0,
						compressedSize: 0,
						uncompressedSize: 0
					};
					t && !n || (O.crc32 = e.crc32, O.compressedSize = e.compressedSize, O.uncompressedSize = e.uncompressedSize);
					var k = 0;
					t && (k |= 8), h || !x && !S || (k |= 2048);
					var A = 0, j = 0;
					E && (A |= 16), o === "UNIX" ? (j = 798, A |= function(e, t) {
						var n = e;
						return e || (n = t ? 16893 : 33204), (65535 & n) << 16;
					}(p.unixPermissions, E)) : (j = 20, A |= function(e) {
						return 63 & (e || 0);
					}(p.dosPermissions)), d = D.getUTCHours(), d <<= 6, d |= D.getUTCMinutes(), d <<= 5, d |= D.getUTCSeconds() / 2, f = D.getUTCFullYear() - 1980, f <<= 4, f |= D.getUTCMonth() + 1, f <<= 5, f |= D.getUTCDate(), x && (w = r(1, 1) + r(c(g), 4) + _, C += "up" + r(w.length, 2) + w), S && (T = r(1, 1) + r(c(y), 4) + b, C += "uc" + r(T.length, 2) + T);
					var M = "";
					return M += "\n\0", M += r(k, 2), M += m.magic, M += r(d, 2), M += r(f, 2), M += r(O.crc32, 4), M += r(O.compressedSize, 4), M += r(O.uncompressedSize, 4), M += r(g.length, 2), M += r(C.length, 2), {
						fileRecord: l.LOCAL_FILE_HEADER + M + g + C,
						dirRecord: l.CENTRAL_FILE_HEADER + r(j, 2) + M + r(y.length, 2) + "\0\0\0\0" + r(A, 4) + r(i, 4) + g + C + y
					};
				}
				var a = e("../utils"), o = e("../stream/GenericWorker"), s = e("../utf8"), c = e("../crc32"), l = e("../signature");
				function u(e, t, n, r) {
					o.call(this, "ZipFileWorker"), this.bytesWritten = 0, this.zipComment = t, this.zipPlatform = n, this.encodeFileName = r, this.streamFiles = e, this.accumulate = !1, this.contentBuffer = [], this.dirRecords = [], this.currentSourceOffset = 0, this.entriesCount = 0, this.currentFile = null, this._sources = [];
				}
				a.inherits(u, o), u.prototype.push = function(e) {
					var t = e.meta.percent || 0, n = this.entriesCount, r = this._sources.length;
					this.accumulate ? this.contentBuffer.push(e) : (this.bytesWritten += e.data.length, o.prototype.push.call(this, {
						data: e.data,
						meta: {
							currentFile: this.currentFile,
							percent: n ? (t + 100 * (n - r - 1)) / n : 100
						}
					}));
				}, u.prototype.openedSource = function(e) {
					this.currentSourceOffset = this.bytesWritten, this.currentFile = e.file.name;
					var t = this.streamFiles && !e.file.dir;
					if (t) {
						var n = i(e, t, !1, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
						this.push({
							data: n.fileRecord,
							meta: { percent: 0 }
						});
					} else this.accumulate = !0;
				}, u.prototype.closedSource = function(e) {
					this.accumulate = !1;
					var t = this.streamFiles && !e.file.dir, n = i(e, t, !0, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
					if (this.dirRecords.push(n.dirRecord), t) this.push({
						data: function(e) {
							return l.DATA_DESCRIPTOR + r(e.crc32, 4) + r(e.compressedSize, 4) + r(e.uncompressedSize, 4);
						}(e),
						meta: { percent: 100 }
					});
					else for (this.push({
						data: n.fileRecord,
						meta: { percent: 0 }
					}); this.contentBuffer.length;) this.push(this.contentBuffer.shift());
					this.currentFile = null;
				}, u.prototype.flush = function() {
					for (var e = this.bytesWritten, t = 0; t < this.dirRecords.length; t++) this.push({
						data: this.dirRecords[t],
						meta: { percent: 100 }
					});
					var n = this.bytesWritten - e, i = function(e, t, n, i, o) {
						var s = a.transformTo("string", o(i));
						return l.CENTRAL_DIRECTORY_END + "\0\0\0\0" + r(e, 2) + r(e, 2) + r(t, 4) + r(n, 4) + r(s.length, 2) + s;
					}(this.dirRecords.length, n, e, this.zipComment, this.encodeFileName);
					this.push({
						data: i,
						meta: { percent: 100 }
					});
				}, u.prototype.prepareNextSource = function() {
					this.previous = this._sources.shift(), this.openedSource(this.previous.streamInfo), this.isPaused ? this.previous.pause() : this.previous.resume();
				}, u.prototype.registerPrevious = function(e) {
					this._sources.push(e);
					var t = this;
					return e.on("data", function(e) {
						t.processChunk(e);
					}), e.on("end", function() {
						t.closedSource(t.previous.streamInfo), t._sources.length ? t.prepareNextSource() : t.end();
					}), e.on("error", function(e) {
						t.error(e);
					}), this;
				}, u.prototype.resume = function() {
					return !!o.prototype.resume.call(this) && (!this.previous && this._sources.length ? (this.prepareNextSource(), !0) : this.previous || this._sources.length || this.generatedError ? void 0 : (this.end(), !0));
				}, u.prototype.error = function(e) {
					var t = this._sources;
					if (!o.prototype.error.call(this, e)) return !1;
					for (var n = 0; n < t.length; n++) try {
						t[n].error(e);
					} catch {}
					return !0;
				}, u.prototype.lock = function() {
					o.prototype.lock.call(this);
					for (var e = this._sources, t = 0; t < e.length; t++) e[t].lock();
				}, t.exports = u;
			}, {
				"../crc32": 4,
				"../signature": 23,
				"../stream/GenericWorker": 28,
				"../utf8": 31,
				"../utils": 32
			}],
			9: [function(e, t, n) {
				var r = e("../compressions"), i = e("./ZipFileWorker");
				n.generateWorker = function(e, t, n) {
					var a = new i(t.streamFiles, n, t.platform, t.encodeFileName), o = 0;
					try {
						e.forEach(function(e, n) {
							o++;
							var i = function(e, t) {
								var n = e || t, i = r[n];
								if (!i) throw Error(n + " is not a valid compression method !");
								return i;
							}(n.options.compression, t.compression), s = n.options.compressionOptions || t.compressionOptions || {}, c = n.dir, l = n.date;
							n._compressWorker(i, s).withStreamInfo("file", {
								name: e,
								dir: c,
								date: l,
								comment: n.comment || "",
								unixPermissions: n.unixPermissions,
								dosPermissions: n.dosPermissions
							}).pipe(a);
						}), a.entriesCount = o;
					} catch (e) {
						a.error(e);
					}
					return a;
				};
			}, {
				"../compressions": 3,
				"./ZipFileWorker": 8
			}],
			10: [function(e, t, n) {
				function r() {
					if (!(this instanceof r)) return new r();
					if (arguments.length) throw Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");
					this.files = Object.create(null), this.comment = null, this.root = "", this.clone = function() {
						var e = new r();
						for (var t in this) typeof this[t] != "function" && (e[t] = this[t]);
						return e;
					};
				}
				(r.prototype = e("./object")).loadAsync = e("./load"), r.support = e("./support"), r.defaults = e("./defaults"), r.version = "3.10.1", r.loadAsync = function(e, t) {
					return new r().loadAsync(e, t);
				}, r.external = e("./external"), t.exports = r;
			}, {
				"./defaults": 5,
				"./external": 6,
				"./load": 11,
				"./object": 15,
				"./support": 30
			}],
			11: [function(e, t, n) {
				var r = e("./utils"), i = e("./external"), a = e("./utf8"), o = e("./zipEntries"), s = e("./stream/Crc32Probe"), c = e("./nodejsUtils");
				function l(e) {
					return new i.Promise(function(t, n) {
						var r = e.decompressed.getContentWorker().pipe(new s());
						r.on("error", function(e) {
							n(e);
						}).on("end", function() {
							r.streamInfo.crc32 === e.decompressed.crc32 ? t() : n(/* @__PURE__ */ Error("Corrupted zip : CRC32 mismatch"));
						}).resume();
					});
				}
				t.exports = function(e, t) {
					var n = this;
					return t = r.extend(t || {}, {
						base64: !1,
						checkCRC32: !1,
						optimizedBinaryString: !1,
						createFolders: !1,
						decodeFileName: a.utf8decode
					}), c.isNode && c.isStream(e) ? i.Promise.reject(/* @__PURE__ */ Error("JSZip can't accept a stream when loading a zip file.")) : r.prepareContent("the loaded zip file", e, !0, t.optimizedBinaryString, t.base64).then(function(e) {
						var n = new o(t);
						return n.load(e), n;
					}).then(function(e) {
						var n = [i.Promise.resolve(e)], r = e.files;
						if (t.checkCRC32) for (var a = 0; a < r.length; a++) n.push(l(r[a]));
						return i.Promise.all(n);
					}).then(function(e) {
						for (var i = e.shift(), a = i.files, o = 0; o < a.length; o++) {
							var s = a[o], c = s.fileNameStr, l = r.resolve(s.fileNameStr);
							n.file(l, s.decompressed, {
								binary: !0,
								optimizedBinaryString: !0,
								date: s.date,
								dir: s.dir,
								comment: s.fileCommentStr.length ? s.fileCommentStr : null,
								unixPermissions: s.unixPermissions,
								dosPermissions: s.dosPermissions,
								createFolders: t.createFolders
							}), s.dir || (n.file(l).unsafeOriginalName = c);
						}
						return i.zipComment.length && (n.comment = i.zipComment), n;
					});
				};
			}, {
				"./external": 6,
				"./nodejsUtils": 14,
				"./stream/Crc32Probe": 25,
				"./utf8": 31,
				"./utils": 32,
				"./zipEntries": 33
			}],
			12: [function(e, t, n) {
				var r = e("../utils"), i = e("../stream/GenericWorker");
				function a(e, t) {
					i.call(this, "Nodejs stream input adapter for " + e), this._upstreamEnded = !1, this._bindStream(t);
				}
				r.inherits(a, i), a.prototype._bindStream = function(e) {
					var t = this;
					(this._stream = e).pause(), e.on("data", function(e) {
						t.push({
							data: e,
							meta: { percent: 0 }
						});
					}).on("error", function(e) {
						t.isPaused ? this.generatedError = e : t.error(e);
					}).on("end", function() {
						t.isPaused ? t._upstreamEnded = !0 : t.end();
					});
				}, a.prototype.pause = function() {
					return !!i.prototype.pause.call(this) && (this._stream.pause(), !0);
				}, a.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (this._upstreamEnded ? this.end() : this._stream.resume(), !0);
				}, t.exports = a;
			}, {
				"../stream/GenericWorker": 28,
				"../utils": 32
			}],
			13: [function(e, t, n) {
				var r = e("readable-stream").Readable;
				function i(e, t, n) {
					r.call(this, t), this._helper = e;
					var i = this;
					e.on("data", function(e, t) {
						i.push(e) || i._helper.pause(), n && n(t);
					}).on("error", function(e) {
						i.emit("error", e);
					}).on("end", function() {
						i.push(null);
					});
				}
				e("../utils").inherits(i, r), i.prototype._read = function() {
					this._helper.resume();
				}, t.exports = i;
			}, {
				"../utils": 32,
				"readable-stream": 16
			}],
			14: [function(e, t, n) {
				t.exports = {
					isNode: typeof Buffer < "u",
					newBufferFrom: function(e, t) {
						if (Buffer.from && Buffer.from !== Uint8Array.from) return Buffer.from(e, t);
						if (typeof e == "number") throw Error("The \"data\" argument must not be a number");
						return new Buffer(e, t);
					},
					allocBuffer: function(e) {
						if (Buffer.alloc) return Buffer.alloc(e);
						var t = new Buffer(e);
						return t.fill(0), t;
					},
					isBuffer: function(e) {
						return Buffer.isBuffer(e);
					},
					isStream: function(e) {
						return e && typeof e.on == "function" && typeof e.pause == "function" && typeof e.resume == "function";
					}
				};
			}, {}],
			15: [function(e, t, n) {
				function r(e, t, n) {
					var r, i = a.getTypeOf(t), s = a.extend(n || {}, c);
					s.date = s.date || /* @__PURE__ */ new Date(), s.compression !== null && (s.compression = s.compression.toUpperCase()), typeof s.unixPermissions == "string" && (s.unixPermissions = parseInt(s.unixPermissions, 8)), s.unixPermissions && 16384 & s.unixPermissions && (s.dir = !0), s.dosPermissions && 16 & s.dosPermissions && (s.dir = !0), s.dir && (e = h(e)), s.createFolders && (r = m(e)) && g.call(this, r, !0);
					var d = i === "string" && !1 === s.binary && !1 === s.base64;
					n && n.binary !== void 0 || (s.binary = !d), (t instanceof l && t.uncompressedSize === 0 || s.dir || !t || t.length === 0) && (s.base64 = !1, s.binary = !0, t = "", s.compression = "STORE", i = "string");
					var _ = null;
					_ = t instanceof l || t instanceof o ? t : f.isNode && f.isStream(t) ? new p(e, t) : a.prepareContent(e, t, s.binary, s.optimizedBinaryString, s.base64);
					var v = new u(e, _, s);
					this.files[e] = v;
				}
				var i = e("./utf8"), a = e("./utils"), o = e("./stream/GenericWorker"), s = e("./stream/StreamHelper"), c = e("./defaults"), l = e("./compressedObject"), u = e("./zipObject"), d = e("./generate"), f = e("./nodejsUtils"), p = e("./nodejs/NodejsStreamInputAdapter"), m = function(e) {
					e.slice(-1) === "/" && (e = e.substring(0, e.length - 1));
					var t = e.lastIndexOf("/");
					return 0 < t ? e.substring(0, t) : "";
				}, h = function(e) {
					return e.slice(-1) !== "/" && (e += "/"), e;
				}, g = function(e, t) {
					return t = t === void 0 ? c.createFolders : t, e = h(e), this.files[e] || r.call(this, e, null, {
						dir: !0,
						createFolders: t
					}), this.files[e];
				};
				function _(e) {
					return Object.prototype.toString.call(e) === "[object RegExp]";
				}
				t.exports = {
					load: function() {
						throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					forEach: function(e) {
						var t, n, r;
						for (t in this.files) r = this.files[t], (n = t.slice(this.root.length, t.length)) && t.slice(0, this.root.length) === this.root && e(n, r);
					},
					filter: function(e) {
						var t = [];
						return this.forEach(function(n, r) {
							e(n, r) && t.push(r);
						}), t;
					},
					file: function(e, t, n) {
						if (arguments.length !== 1) return e = this.root + e, r.call(this, e, t, n), this;
						if (_(e)) {
							var i = e;
							return this.filter(function(e, t) {
								return !t.dir && i.test(e);
							});
						}
						var a = this.files[this.root + e];
						return a && !a.dir ? a : null;
					},
					folder: function(e) {
						if (!e) return this;
						if (_(e)) return this.filter(function(t, n) {
							return n.dir && e.test(t);
						});
						var t = this.root + e, n = g.call(this, t), r = this.clone();
						return r.root = n.name, r;
					},
					remove: function(e) {
						e = this.root + e;
						var t = this.files[e];
						if (t || (e.slice(-1) !== "/" && (e += "/"), t = this.files[e]), t && !t.dir) delete this.files[e];
						else for (var n = this.filter(function(t, n) {
							return n.name.slice(0, e.length) === e;
						}), r = 0; r < n.length; r++) delete this.files[n[r].name];
						return this;
					},
					generate: function() {
						throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					generateInternalStream: function(e) {
						var t, n = {};
						try {
							if ((n = a.extend(e || {}, {
								streamFiles: !1,
								compression: "STORE",
								compressionOptions: null,
								type: "",
								platform: "DOS",
								comment: null,
								mimeType: "application/zip",
								encodeFileName: i.utf8encode
							})).type = n.type.toLowerCase(), n.compression = n.compression.toUpperCase(), n.type === "binarystring" && (n.type = "string"), !n.type) throw Error("No output type specified.");
							a.checkSupport(n.type), n.platform !== "darwin" && n.platform !== "freebsd" && n.platform !== "linux" && n.platform !== "sunos" || (n.platform = "UNIX"), n.platform === "win32" && (n.platform = "DOS");
							var r = n.comment || this.comment || "";
							t = d.generateWorker(this, n, r);
						} catch (e) {
							(t = new o("error")).error(e);
						}
						return new s(t, n.type || "string", n.mimeType);
					},
					generateAsync: function(e, t) {
						return this.generateInternalStream(e).accumulate(t);
					},
					generateNodeStream: function(e, t) {
						return (e = e || {}).type || (e.type = "nodebuffer"), this.generateInternalStream(e).toNodejsStream(t);
					}
				};
			}, {
				"./compressedObject": 2,
				"./defaults": 5,
				"./generate": 9,
				"./nodejs/NodejsStreamInputAdapter": 12,
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31,
				"./utils": 32,
				"./zipObject": 35
			}],
			16: [function(e, t, n) {
				t.exports = e("stream");
			}, { stream: void 0 }],
			17: [function(e, t, n) {
				var r = e("./DataReader");
				function i(e) {
					r.call(this, e);
					for (var t = 0; t < this.data.length; t++) e[t] = 255 & e[t];
				}
				e("../utils").inherits(i, r), i.prototype.byteAt = function(e) {
					return this.data[this.zero + e];
				}, i.prototype.lastIndexOfSignature = function(e) {
					for (var t = e.charCodeAt(0), n = e.charCodeAt(1), r = e.charCodeAt(2), i = e.charCodeAt(3), a = this.length - 4; 0 <= a; --a) if (this.data[a] === t && this.data[a + 1] === n && this.data[a + 2] === r && this.data[a + 3] === i) return a - this.zero;
					return -1;
				}, i.prototype.readAndCheckSignature = function(e) {
					var t = e.charCodeAt(0), n = e.charCodeAt(1), r = e.charCodeAt(2), i = e.charCodeAt(3), a = this.readData(4);
					return t === a[0] && n === a[1] && r === a[2] && i === a[3];
				}, i.prototype.readData = function(e) {
					if (this.checkOffset(e), e === 0) return [];
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			18: [function(e, t, n) {
				var r = e("../utils");
				function i(e) {
					this.data = e, this.length = e.length, this.index = 0, this.zero = 0;
				}
				i.prototype = {
					checkOffset: function(e) {
						this.checkIndex(this.index + e);
					},
					checkIndex: function(e) {
						if (this.length < this.zero + e || e < 0) throw Error("End of data reached (data length = " + this.length + ", asked index = " + e + "). Corrupted zip ?");
					},
					setIndex: function(e) {
						this.checkIndex(e), this.index = e;
					},
					skip: function(e) {
						this.setIndex(this.index + e);
					},
					byteAt: function() {},
					readInt: function(e) {
						var t, n = 0;
						for (this.checkOffset(e), t = this.index + e - 1; t >= this.index; t--) n = (n << 8) + this.byteAt(t);
						return this.index += e, n;
					},
					readString: function(e) {
						return r.transformTo("string", this.readData(e));
					},
					readData: function() {},
					lastIndexOfSignature: function() {},
					readAndCheckSignature: function() {},
					readDate: function() {
						var e = this.readInt(4);
						return new Date(Date.UTC(1980 + (e >> 25 & 127), (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (31 & e) << 1));
					}
				}, t.exports = i;
			}, { "../utils": 32 }],
			19: [function(e, t, n) {
				var r = e("./Uint8ArrayReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.readData = function(e) {
					this.checkOffset(e);
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./Uint8ArrayReader": 21
			}],
			20: [function(e, t, n) {
				var r = e("./DataReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.byteAt = function(e) {
					return this.data.charCodeAt(this.zero + e);
				}, i.prototype.lastIndexOfSignature = function(e) {
					return this.data.lastIndexOf(e) - this.zero;
				}, i.prototype.readAndCheckSignature = function(e) {
					return e === this.readData(4);
				}, i.prototype.readData = function(e) {
					this.checkOffset(e);
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			21: [function(e, t, n) {
				var r = e("./ArrayReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.readData = function(e) {
					if (this.checkOffset(e), e === 0) return /* @__PURE__ */ new Uint8Array();
					var t = this.data.subarray(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./ArrayReader": 17
			}],
			22: [function(e, t, n) {
				var r = e("../utils"), i = e("../support"), a = e("./ArrayReader"), o = e("./StringReader"), s = e("./NodeBufferReader"), c = e("./Uint8ArrayReader");
				t.exports = function(e) {
					var t = r.getTypeOf(e);
					return r.checkSupport(t), t !== "string" || i.uint8array ? t === "nodebuffer" ? new s(e) : i.uint8array ? new c(r.transformTo("uint8array", e)) : new a(r.transformTo("array", e)) : new o(e);
				};
			}, {
				"../support": 30,
				"../utils": 32,
				"./ArrayReader": 17,
				"./NodeBufferReader": 19,
				"./StringReader": 20,
				"./Uint8ArrayReader": 21
			}],
			23: [function(e, t, n) {
				n.LOCAL_FILE_HEADER = "PK", n.CENTRAL_FILE_HEADER = "PK", n.CENTRAL_DIRECTORY_END = "PK", n.ZIP64_CENTRAL_DIRECTORY_LOCATOR = "PK\x07", n.ZIP64_CENTRAL_DIRECTORY_END = "PK", n.DATA_DESCRIPTOR = "PK\x07\b";
			}, {}],
			24: [function(e, t, n) {
				var r = e("./GenericWorker"), i = e("../utils");
				function a(e) {
					r.call(this, "ConvertWorker to " + e), this.destType = e;
				}
				i.inherits(a, r), a.prototype.processChunk = function(e) {
					this.push({
						data: i.transformTo(this.destType, e.data),
						meta: e.meta
					});
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			25: [function(e, t, n) {
				var r = e("./GenericWorker"), i = e("../crc32");
				function a() {
					r.call(this, "Crc32Probe"), this.withStreamInfo("crc32", 0);
				}
				e("../utils").inherits(a, r), a.prototype.processChunk = function(e) {
					this.streamInfo.crc32 = i(e.data, this.streamInfo.crc32 || 0), this.push(e);
				}, t.exports = a;
			}, {
				"../crc32": 4,
				"../utils": 32,
				"./GenericWorker": 28
			}],
			26: [function(e, t, n) {
				var r = e("../utils"), i = e("./GenericWorker");
				function a(e) {
					i.call(this, "DataLengthProbe for " + e), this.propName = e, this.withStreamInfo(e, 0);
				}
				r.inherits(a, i), a.prototype.processChunk = function(e) {
					if (e) {
						var t = this.streamInfo[this.propName] || 0;
						this.streamInfo[this.propName] = t + e.data.length;
					}
					i.prototype.processChunk.call(this, e);
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			27: [function(e, t, n) {
				var r = e("../utils"), i = e("./GenericWorker");
				function a(e) {
					i.call(this, "DataWorker");
					var t = this;
					this.dataIsReady = !1, this.index = 0, this.max = 0, this.data = null, this.type = "", this._tickScheduled = !1, e.then(function(e) {
						t.dataIsReady = !0, t.data = e, t.max = e && e.length || 0, t.type = r.getTypeOf(e), t.isPaused || t._tickAndRepeat();
					}, function(e) {
						t.error(e);
					});
				}
				r.inherits(a, i), a.prototype.cleanUp = function() {
					i.prototype.cleanUp.call(this), this.data = null;
				}, a.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (!this._tickScheduled && this.dataIsReady && (this._tickScheduled = !0, r.delay(this._tickAndRepeat, [], this)), !0);
				}, a.prototype._tickAndRepeat = function() {
					this._tickScheduled = !1, this.isPaused || this.isFinished || (this._tick(), this.isFinished || (r.delay(this._tickAndRepeat, [], this), this._tickScheduled = !0));
				}, a.prototype._tick = function() {
					if (this.isPaused || this.isFinished) return !1;
					var e = null, t = Math.min(this.max, this.index + 16384);
					if (this.index >= this.max) return this.end();
					switch (this.type) {
						case "string":
							e = this.data.substring(this.index, t);
							break;
						case "uint8array":
							e = this.data.subarray(this.index, t);
							break;
						case "array":
						case "nodebuffer": e = this.data.slice(this.index, t);
					}
					return this.index = t, this.push({
						data: e,
						meta: { percent: this.max ? this.index / this.max * 100 : 0 }
					});
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			28: [function(e, t, n) {
				function r(e) {
					this.name = e || "default", this.streamInfo = {}, this.generatedError = null, this.extraStreamInfo = {}, this.isPaused = !0, this.isFinished = !1, this.isLocked = !1, this._listeners = {
						data: [],
						end: [],
						error: []
					}, this.previous = null;
				}
				r.prototype = {
					push: function(e) {
						this.emit("data", e);
					},
					end: function() {
						if (this.isFinished) return !1;
						this.flush();
						try {
							this.emit("end"), this.cleanUp(), this.isFinished = !0;
						} catch (e) {
							this.emit("error", e);
						}
						return !0;
					},
					error: function(e) {
						return !this.isFinished && (this.isPaused ? this.generatedError = e : (this.isFinished = !0, this.emit("error", e), this.previous && this.previous.error(e), this.cleanUp()), !0);
					},
					on: function(e, t) {
						return this._listeners[e].push(t), this;
					},
					cleanUp: function() {
						this.streamInfo = this.generatedError = this.extraStreamInfo = null, this._listeners = [];
					},
					emit: function(e, t) {
						if (this._listeners[e]) for (var n = 0; n < this._listeners[e].length; n++) this._listeners[e][n].call(this, t);
					},
					pipe: function(e) {
						return e.registerPrevious(this);
					},
					registerPrevious: function(e) {
						if (this.isLocked) throw Error("The stream '" + this + "' has already been used.");
						this.streamInfo = e.streamInfo, this.mergeStreamInfo(), this.previous = e;
						var t = this;
						return e.on("data", function(e) {
							t.processChunk(e);
						}), e.on("end", function() {
							t.end();
						}), e.on("error", function(e) {
							t.error(e);
						}), this;
					},
					pause: function() {
						return !this.isPaused && !this.isFinished && (this.isPaused = !0, this.previous && this.previous.pause(), !0);
					},
					resume: function() {
						if (!this.isPaused || this.isFinished) return !1;
						var e = this.isPaused = !1;
						return this.generatedError && (this.error(this.generatedError), e = !0), this.previous && this.previous.resume(), !e;
					},
					flush: function() {},
					processChunk: function(e) {
						this.push(e);
					},
					withStreamInfo: function(e, t) {
						return this.extraStreamInfo[e] = t, this.mergeStreamInfo(), this;
					},
					mergeStreamInfo: function() {
						for (var e in this.extraStreamInfo) Object.prototype.hasOwnProperty.call(this.extraStreamInfo, e) && (this.streamInfo[e] = this.extraStreamInfo[e]);
					},
					lock: function() {
						if (this.isLocked) throw Error("The stream '" + this + "' has already been used.");
						this.isLocked = !0, this.previous && this.previous.lock();
					},
					toString: function() {
						var e = "Worker " + this.name;
						return this.previous ? this.previous + " -> " + e : e;
					}
				}, t.exports = r;
			}, {}],
			29: [function(e, t, n) {
				var r = e("../utils"), i = e("./ConvertWorker"), a = e("./GenericWorker"), o = e("../base64"), s = e("../support"), c = e("../external"), l = null;
				if (s.nodestream) try {
					l = e("../nodejs/NodejsStreamOutputAdapter");
				} catch {}
				function u(e, t) {
					return new c.Promise(function(n, i) {
						var a = [], s = e._internalType, c = e._outputType, l = e._mimeType;
						e.on("data", function(e, n) {
							a.push(e), t && t(n);
						}).on("error", function(e) {
							a = [], i(e);
						}).on("end", function() {
							try {
								n(function(e, t, n) {
									switch (e) {
										case "blob": return r.newBlob(r.transformTo("arraybuffer", t), n);
										case "base64": return o.encode(t);
										default: return r.transformTo(e, t);
									}
								}(c, function(e, t) {
									var n, r = 0, i = null, a = 0;
									for (n = 0; n < t.length; n++) a += t[n].length;
									switch (e) {
										case "string": return t.join("");
										case "array": return Array.prototype.concat.apply([], t);
										case "uint8array":
											for (i = new Uint8Array(a), n = 0; n < t.length; n++) i.set(t[n], r), r += t[n].length;
											return i;
										case "nodebuffer": return Buffer.concat(t);
										default: throw Error("concat : unsupported type '" + e + "'");
									}
								}(s, a), l));
							} catch (e) {
								i(e);
							}
							a = [];
						}).resume();
					});
				}
				function d(e, t, n) {
					var o = t;
					switch (t) {
						case "blob":
						case "arraybuffer":
							o = "uint8array";
							break;
						case "base64": o = "string";
					}
					try {
						this._internalType = o, this._outputType = t, this._mimeType = n, r.checkSupport(o), this._worker = e.pipe(new i(o)), e.lock();
					} catch (e) {
						this._worker = new a("error"), this._worker.error(e);
					}
				}
				d.prototype = {
					accumulate: function(e) {
						return u(this, e);
					},
					on: function(e, t) {
						var n = this;
						return e === "data" ? this._worker.on(e, function(e) {
							t.call(n, e.data, e.meta);
						}) : this._worker.on(e, function() {
							r.delay(t, arguments, n);
						}), this;
					},
					resume: function() {
						return r.delay(this._worker.resume, [], this._worker), this;
					},
					pause: function() {
						return this._worker.pause(), this;
					},
					toNodejsStream: function(e) {
						if (r.checkSupport("nodestream"), this._outputType !== "nodebuffer") throw Error(this._outputType + " is not supported by this method");
						return new l(this, { objectMode: this._outputType !== "nodebuffer" }, e);
					}
				}, t.exports = d;
			}, {
				"../base64": 1,
				"../external": 6,
				"../nodejs/NodejsStreamOutputAdapter": 13,
				"../support": 30,
				"../utils": 32,
				"./ConvertWorker": 24,
				"./GenericWorker": 28
			}],
			30: [function(e, t, n) {
				if (n.base64 = !0, n.array = !0, n.string = !0, n.arraybuffer = typeof ArrayBuffer < "u" && typeof Uint8Array < "u", n.nodebuffer = typeof Buffer < "u", n.uint8array = typeof Uint8Array < "u", typeof ArrayBuffer > "u") n.blob = !1;
				else {
					var r = /* @__PURE__ */ new ArrayBuffer(0);
					try {
						n.blob = new Blob([r], { type: "application/zip" }).size === 0;
					} catch {
						try {
							var i = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							i.append(r), n.blob = i.getBlob("application/zip").size === 0;
						} catch {
							n.blob = !1;
						}
					}
				}
				try {
					n.nodestream = !!e("readable-stream").Readable;
				} catch {
					n.nodestream = !1;
				}
			}, { "readable-stream": 16 }],
			31: [function(e, t, n) {
				for (var r = e("./utils"), i = e("./support"), a = e("./nodejsUtils"), o = e("./stream/GenericWorker"), s = Array(256), c = 0; c < 256; c++) s[c] = 252 <= c ? 6 : 248 <= c ? 5 : 240 <= c ? 4 : 224 <= c ? 3 : 192 <= c ? 2 : 1;
				s[254] = s[254] = 1;
				function l() {
					o.call(this, "utf-8 decode"), this.leftOver = null;
				}
				function u() {
					o.call(this, "utf-8 encode");
				}
				n.utf8encode = function(e) {
					return i.nodebuffer ? a.newBufferFrom(e, "utf-8") : function(e) {
						var t, n, r, a, o, s = e.length, c = 0;
						for (a = 0; a < s; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (r = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), a++), c += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
						for (t = i.uint8array ? new Uint8Array(c) : Array(c), a = o = 0; o < c; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (r = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), a++), n < 128 ? t[o++] = n : (n < 2048 ? t[o++] = 192 | n >>> 6 : (n < 65536 ? t[o++] = 224 | n >>> 12 : (t[o++] = 240 | n >>> 18, t[o++] = 128 | n >>> 12 & 63), t[o++] = 128 | n >>> 6 & 63), t[o++] = 128 | 63 & n);
						return t;
					}(e);
				}, n.utf8decode = function(e) {
					return i.nodebuffer ? r.transformTo("nodebuffer", e).toString("utf-8") : function(e) {
						var t, n, i, a, o = e.length, c = Array(2 * o);
						for (t = n = 0; t < o;) if ((i = e[t++]) < 128) c[n++] = i;
						else if (4 < (a = s[i])) c[n++] = 65533, t += a - 1;
						else {
							for (i &= a === 2 ? 31 : a === 3 ? 15 : 7; 1 < a && t < o;) i = i << 6 | 63 & e[t++], a--;
							1 < a ? c[n++] = 65533 : i < 65536 ? c[n++] = i : (i -= 65536, c[n++] = 55296 | i >> 10 & 1023, c[n++] = 56320 | 1023 & i);
						}
						return c.length !== n && (c.subarray ? c = c.subarray(0, n) : c.length = n), r.applyFromCharCode(c);
					}(e = r.transformTo(i.uint8array ? "uint8array" : "array", e));
				}, r.inherits(l, o), l.prototype.processChunk = function(e) {
					var t = r.transformTo(i.uint8array ? "uint8array" : "array", e.data);
					if (this.leftOver && this.leftOver.length) {
						if (i.uint8array) {
							var a = t;
							(t = new Uint8Array(a.length + this.leftOver.length)).set(this.leftOver, 0), t.set(a, this.leftOver.length);
						} else t = this.leftOver.concat(t);
						this.leftOver = null;
					}
					var o = function(e, t) {
						var n;
						for ((t = t || e.length) > e.length && (t = e.length), n = t - 1; 0 <= n && (192 & e[n]) == 128;) n--;
						return n < 0 || n === 0 ? t : n + s[e[n]] > t ? n : t;
					}(t), c = t;
					o !== t.length && (i.uint8array ? (c = t.subarray(0, o), this.leftOver = t.subarray(o, t.length)) : (c = t.slice(0, o), this.leftOver = t.slice(o, t.length))), this.push({
						data: n.utf8decode(c),
						meta: e.meta
					});
				}, l.prototype.flush = function() {
					this.leftOver && this.leftOver.length && (this.push({
						data: n.utf8decode(this.leftOver),
						meta: {}
					}), this.leftOver = null);
				}, n.Utf8DecodeWorker = l, r.inherits(u, o), u.prototype.processChunk = function(e) {
					this.push({
						data: n.utf8encode(e.data),
						meta: e.meta
					});
				}, n.Utf8EncodeWorker = u;
			}, {
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./support": 30,
				"./utils": 32
			}],
			32: [function(e, t, n) {
				var r = e("./support"), i = e("./base64"), a = e("./nodejsUtils"), o = e("./external");
				function s(e) {
					return e;
				}
				function c(e, t) {
					for (var n = 0; n < e.length; ++n) t[n] = 255 & e.charCodeAt(n);
					return t;
				}
				e("setimmediate"), n.newBlob = function(e, t) {
					n.checkSupport("blob");
					try {
						return new Blob([e], { type: t });
					} catch {
						try {
							var r = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							return r.append(e), r.getBlob(t);
						} catch {
							throw Error("Bug : can't construct the Blob.");
						}
					}
				};
				var l = {
					stringifyByChunk: function(e, t, n) {
						var r = [], i = 0, a = e.length;
						if (a <= n) return String.fromCharCode.apply(null, e);
						for (; i < a;) t === "array" || t === "nodebuffer" ? r.push(String.fromCharCode.apply(null, e.slice(i, Math.min(i + n, a)))) : r.push(String.fromCharCode.apply(null, e.subarray(i, Math.min(i + n, a)))), i += n;
						return r.join("");
					},
					stringifyByChar: function(e) {
						for (var t = "", n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
						return t;
					},
					applyCanBeUsed: {
						uint8array: function() {
							try {
								return r.uint8array && String.fromCharCode.apply(null, /* @__PURE__ */ new Uint8Array(1)).length === 1;
							} catch {
								return !1;
							}
						}(),
						nodebuffer: function() {
							try {
								return r.nodebuffer && String.fromCharCode.apply(null, a.allocBuffer(1)).length === 1;
							} catch {
								return !1;
							}
						}()
					}
				};
				function u(e) {
					var t = 65536, r = n.getTypeOf(e), i = !0;
					if (r === "uint8array" ? i = l.applyCanBeUsed.uint8array : r === "nodebuffer" && (i = l.applyCanBeUsed.nodebuffer), i) for (; 1 < t;) try {
						return l.stringifyByChunk(e, r, t);
					} catch {
						t = Math.floor(t / 2);
					}
					return l.stringifyByChar(e);
				}
				function d(e, t) {
					for (var n = 0; n < e.length; n++) t[n] = e[n];
					return t;
				}
				n.applyFromCharCode = u;
				var f = {};
				f.string = {
					string: s,
					array: function(e) {
						return c(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return f.string.uint8array(e).buffer;
					},
					uint8array: function(e) {
						return c(e, new Uint8Array(e.length));
					},
					nodebuffer: function(e) {
						return c(e, a.allocBuffer(e.length));
					}
				}, f.array = {
					string: u,
					array: s,
					arraybuffer: function(e) {
						return new Uint8Array(e).buffer;
					},
					uint8array: function(e) {
						return new Uint8Array(e);
					},
					nodebuffer: function(e) {
						return a.newBufferFrom(e);
					}
				}, f.arraybuffer = {
					string: function(e) {
						return u(new Uint8Array(e));
					},
					array: function(e) {
						return d(new Uint8Array(e), Array(e.byteLength));
					},
					arraybuffer: s,
					uint8array: function(e) {
						return new Uint8Array(e);
					},
					nodebuffer: function(e) {
						return a.newBufferFrom(new Uint8Array(e));
					}
				}, f.uint8array = {
					string: u,
					array: function(e) {
						return d(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return e.buffer;
					},
					uint8array: s,
					nodebuffer: function(e) {
						return a.newBufferFrom(e);
					}
				}, f.nodebuffer = {
					string: u,
					array: function(e) {
						return d(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return f.nodebuffer.uint8array(e).buffer;
					},
					uint8array: function(e) {
						return d(e, new Uint8Array(e.length));
					},
					nodebuffer: s
				}, n.transformTo = function(e, t) {
					return t = t || "", e ? (n.checkSupport(e), f[n.getTypeOf(t)][e](t)) : t;
				}, n.resolve = function(e) {
					for (var t = e.split("/"), n = [], r = 0; r < t.length; r++) {
						var i = t[r];
						i === "." || i === "" && r !== 0 && r !== t.length - 1 || (i === ".." ? n.pop() : n.push(i));
					}
					return n.join("/");
				}, n.getTypeOf = function(e) {
					return typeof e == "string" ? "string" : Object.prototype.toString.call(e) === "[object Array]" ? "array" : r.nodebuffer && a.isBuffer(e) ? "nodebuffer" : r.uint8array && e instanceof Uint8Array ? "uint8array" : r.arraybuffer && e instanceof ArrayBuffer ? "arraybuffer" : void 0;
				}, n.checkSupport = function(e) {
					if (!r[e.toLowerCase()]) throw Error(e + " is not supported by this platform");
				}, n.MAX_VALUE_16BITS = 65535, n.MAX_VALUE_32BITS = -1, n.pretty = function(e) {
					var t, n, r = "";
					for (n = 0; n < (e || "").length; n++) r += "\\x" + ((t = e.charCodeAt(n)) < 16 ? "0" : "") + t.toString(16).toUpperCase();
					return r;
				}, n.delay = function(e, t, n) {
					setImmediate(function() {
						e.apply(n || null, t || []);
					});
				}, n.inherits = function(e, t) {
					function n() {}
					n.prototype = t.prototype, e.prototype = new n();
				}, n.extend = function() {
					var e, t, n = {};
					for (e = 0; e < arguments.length; e++) for (t in arguments[e]) Object.prototype.hasOwnProperty.call(arguments[e], t) && n[t] === void 0 && (n[t] = arguments[e][t]);
					return n;
				}, n.prepareContent = function(e, t, a, s, l) {
					return o.Promise.resolve(t).then(function(e) {
						return r.blob && (e instanceof Blob || ["[object File]", "[object Blob]"].indexOf(Object.prototype.toString.call(e)) !== -1) && typeof FileReader < "u" ? new o.Promise(function(t, n) {
							var r = new FileReader();
							r.onload = function(e) {
								t(e.target.result);
							}, r.onerror = function(e) {
								n(e.target.error);
							}, r.readAsArrayBuffer(e);
						}) : e;
					}).then(function(t) {
						var u = n.getTypeOf(t);
						return u ? (u === "arraybuffer" ? t = n.transformTo("uint8array", t) : u === "string" && (l ? t = i.decode(t) : a && !0 !== s && (t = function(e) {
							return c(e, r.uint8array ? new Uint8Array(e.length) : Array(e.length));
						}(t))), t) : o.Promise.reject(/* @__PURE__ */ Error("Can't read the data of '" + e + "'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?"));
					});
				};
			}, {
				"./base64": 1,
				"./external": 6,
				"./nodejsUtils": 14,
				"./support": 30,
				setimmediate: 54
			}],
			33: [function(e, t, n) {
				var r = e("./reader/readerFor"), i = e("./utils"), a = e("./signature"), o = e("./zipEntry"), s = e("./support");
				function c(e) {
					this.files = [], this.loadOptions = e;
				}
				c.prototype = {
					checkSignature: function(e) {
						if (!this.reader.readAndCheckSignature(e)) {
							this.reader.index -= 4;
							var t = this.reader.readString(4);
							throw Error("Corrupted zip or bug: unexpected signature (" + i.pretty(t) + ", expected " + i.pretty(e) + ")");
						}
					},
					isSignature: function(e, t) {
						var n = this.reader.index;
						this.reader.setIndex(e);
						var r = this.reader.readString(4) === t;
						return this.reader.setIndex(n), r;
					},
					readBlockEndOfCentral: function() {
						this.diskNumber = this.reader.readInt(2), this.diskWithCentralDirStart = this.reader.readInt(2), this.centralDirRecordsOnThisDisk = this.reader.readInt(2), this.centralDirRecords = this.reader.readInt(2), this.centralDirSize = this.reader.readInt(4), this.centralDirOffset = this.reader.readInt(4), this.zipCommentLength = this.reader.readInt(2);
						var e = this.reader.readData(this.zipCommentLength), t = s.uint8array ? "uint8array" : "array", n = i.transformTo(t, e);
						this.zipComment = this.loadOptions.decodeFileName(n);
					},
					readBlockZip64EndOfCentral: function() {
						this.zip64EndOfCentralSize = this.reader.readInt(8), this.reader.skip(4), this.diskNumber = this.reader.readInt(4), this.diskWithCentralDirStart = this.reader.readInt(4), this.centralDirRecordsOnThisDisk = this.reader.readInt(8), this.centralDirRecords = this.reader.readInt(8), this.centralDirSize = this.reader.readInt(8), this.centralDirOffset = this.reader.readInt(8), this.zip64ExtensibleData = {};
						for (var e, t, n, r = this.zip64EndOfCentralSize - 44; 0 < r;) e = this.reader.readInt(2), t = this.reader.readInt(4), n = this.reader.readData(t), this.zip64ExtensibleData[e] = {
							id: e,
							length: t,
							value: n
						};
					},
					readBlockZip64EndOfCentralLocator: function() {
						if (this.diskWithZip64CentralDirStart = this.reader.readInt(4), this.relativeOffsetEndOfZip64CentralDir = this.reader.readInt(8), this.disksCount = this.reader.readInt(4), 1 < this.disksCount) throw Error("Multi-volumes zip are not supported");
					},
					readLocalFiles: function() {
						for (var e = 0, t; e < this.files.length; e++) t = this.files[e], this.reader.setIndex(t.localHeaderOffset), this.checkSignature(a.LOCAL_FILE_HEADER), t.readLocalPart(this.reader), t.handleUTF8(), t.processAttributes();
					},
					readCentralDir: function() {
						var e;
						for (this.reader.setIndex(this.centralDirOffset); this.reader.readAndCheckSignature(a.CENTRAL_FILE_HEADER);) (e = new o({ zip64: this.zip64 }, this.loadOptions)).readCentralPart(this.reader), this.files.push(e);
						if (this.centralDirRecords !== this.files.length && this.centralDirRecords !== 0 && this.files.length === 0) throw Error("Corrupted zip or bug: expected " + this.centralDirRecords + " records in central dir, got " + this.files.length);
					},
					readEndOfCentral: function() {
						var e = this.reader.lastIndexOfSignature(a.CENTRAL_DIRECTORY_END);
						if (e < 0) throw this.isSignature(0, a.LOCAL_FILE_HEADER) ? /* @__PURE__ */ Error("Corrupted zip: can't find end of central directory") : /* @__PURE__ */ Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html");
						this.reader.setIndex(e);
						var t = e;
						if (this.checkSignature(a.CENTRAL_DIRECTORY_END), this.readBlockEndOfCentral(), this.diskNumber === i.MAX_VALUE_16BITS || this.diskWithCentralDirStart === i.MAX_VALUE_16BITS || this.centralDirRecordsOnThisDisk === i.MAX_VALUE_16BITS || this.centralDirRecords === i.MAX_VALUE_16BITS || this.centralDirSize === i.MAX_VALUE_32BITS || this.centralDirOffset === i.MAX_VALUE_32BITS) {
							if (this.zip64 = !0, (e = this.reader.lastIndexOfSignature(a.ZIP64_CENTRAL_DIRECTORY_LOCATOR)) < 0) throw Error("Corrupted zip: can't find the ZIP64 end of central directory locator");
							if (this.reader.setIndex(e), this.checkSignature(a.ZIP64_CENTRAL_DIRECTORY_LOCATOR), this.readBlockZip64EndOfCentralLocator(), !this.isSignature(this.relativeOffsetEndOfZip64CentralDir, a.ZIP64_CENTRAL_DIRECTORY_END) && (this.relativeOffsetEndOfZip64CentralDir = this.reader.lastIndexOfSignature(a.ZIP64_CENTRAL_DIRECTORY_END), this.relativeOffsetEndOfZip64CentralDir < 0)) throw Error("Corrupted zip: can't find the ZIP64 end of central directory");
							this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir), this.checkSignature(a.ZIP64_CENTRAL_DIRECTORY_END), this.readBlockZip64EndOfCentral();
						}
						var n = this.centralDirOffset + this.centralDirSize;
						this.zip64 && (n += 20, n += 12 + this.zip64EndOfCentralSize);
						var r = t - n;
						if (0 < r) this.isSignature(t, a.CENTRAL_FILE_HEADER) || (this.reader.zero = r);
						else if (r < 0) throw Error("Corrupted zip: missing " + Math.abs(r) + " bytes.");
					},
					prepareReader: function(e) {
						this.reader = r(e);
					},
					load: function(e) {
						this.prepareReader(e), this.readEndOfCentral(), this.readCentralDir(), this.readLocalFiles();
					}
				}, t.exports = c;
			}, {
				"./reader/readerFor": 22,
				"./signature": 23,
				"./support": 30,
				"./utils": 32,
				"./zipEntry": 34
			}],
			34: [function(e, t, n) {
				var r = e("./reader/readerFor"), i = e("./utils"), a = e("./compressedObject"), o = e("./crc32"), s = e("./utf8"), c = e("./compressions"), l = e("./support");
				function u(e, t) {
					this.options = e, this.loadOptions = t;
				}
				u.prototype = {
					isEncrypted: function() {
						return (1 & this.bitFlag) == 1;
					},
					useUTF8: function() {
						return (2048 & this.bitFlag) == 2048;
					},
					readLocalPart: function(e) {
						var t, n;
						if (e.skip(22), this.fileNameLength = e.readInt(2), n = e.readInt(2), this.fileName = e.readData(this.fileNameLength), e.skip(n), this.compressedSize === -1 || this.uncompressedSize === -1) throw Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");
						if ((t = function(e) {
							for (var t in c) if (Object.prototype.hasOwnProperty.call(c, t) && c[t].magic === e) return c[t];
							return null;
						}(this.compressionMethod)) === null) throw Error("Corrupted zip : compression " + i.pretty(this.compressionMethod) + " unknown (inner file : " + i.transformTo("string", this.fileName) + ")");
						this.decompressed = new a(this.compressedSize, this.uncompressedSize, this.crc32, t, e.readData(this.compressedSize));
					},
					readCentralPart: function(e) {
						this.versionMadeBy = e.readInt(2), e.skip(2), this.bitFlag = e.readInt(2), this.compressionMethod = e.readString(2), this.date = e.readDate(), this.crc32 = e.readInt(4), this.compressedSize = e.readInt(4), this.uncompressedSize = e.readInt(4);
						var t = e.readInt(2);
						if (this.extraFieldsLength = e.readInt(2), this.fileCommentLength = e.readInt(2), this.diskNumberStart = e.readInt(2), this.internalFileAttributes = e.readInt(2), this.externalFileAttributes = e.readInt(4), this.localHeaderOffset = e.readInt(4), this.isEncrypted()) throw Error("Encrypted zip are not supported");
						e.skip(t), this.readExtraFields(e), this.parseZIP64ExtraField(e), this.fileComment = e.readData(this.fileCommentLength);
					},
					processAttributes: function() {
						this.unixPermissions = null, this.dosPermissions = null;
						var e = this.versionMadeBy >> 8;
						this.dir = !!(16 & this.externalFileAttributes), e == 0 && (this.dosPermissions = 63 & this.externalFileAttributes), e == 3 && (this.unixPermissions = this.externalFileAttributes >> 16 & 65535), this.dir || this.fileNameStr.slice(-1) !== "/" || (this.dir = !0);
					},
					parseZIP64ExtraField: function() {
						if (this.extraFields[1]) {
							var e = r(this.extraFields[1].value);
							this.uncompressedSize === i.MAX_VALUE_32BITS && (this.uncompressedSize = e.readInt(8)), this.compressedSize === i.MAX_VALUE_32BITS && (this.compressedSize = e.readInt(8)), this.localHeaderOffset === i.MAX_VALUE_32BITS && (this.localHeaderOffset = e.readInt(8)), this.diskNumberStart === i.MAX_VALUE_32BITS && (this.diskNumberStart = e.readInt(4));
						}
					},
					readExtraFields: function(e) {
						var t, n, r, i = e.index + this.extraFieldsLength;
						for (this.extraFields || (this.extraFields = {}); e.index + 4 < i;) t = e.readInt(2), n = e.readInt(2), r = e.readData(n), this.extraFields[t] = {
							id: t,
							length: n,
							value: r
						};
						e.setIndex(i);
					},
					handleUTF8: function() {
						var e = l.uint8array ? "uint8array" : "array";
						if (this.useUTF8()) this.fileNameStr = s.utf8decode(this.fileName), this.fileCommentStr = s.utf8decode(this.fileComment);
						else {
							var t = this.findExtraFieldUnicodePath();
							if (t !== null) this.fileNameStr = t;
							else {
								var n = i.transformTo(e, this.fileName);
								this.fileNameStr = this.loadOptions.decodeFileName(n);
							}
							var r = this.findExtraFieldUnicodeComment();
							if (r !== null) this.fileCommentStr = r;
							else {
								var a = i.transformTo(e, this.fileComment);
								this.fileCommentStr = this.loadOptions.decodeFileName(a);
							}
						}
					},
					findExtraFieldUnicodePath: function() {
						var e = this.extraFields[28789];
						if (e) {
							var t = r(e.value);
							return t.readInt(1) === 1 && o(this.fileName) === t.readInt(4) ? s.utf8decode(t.readData(e.length - 5)) : null;
						}
						return null;
					},
					findExtraFieldUnicodeComment: function() {
						var e = this.extraFields[25461];
						if (e) {
							var t = r(e.value);
							return t.readInt(1) === 1 && o(this.fileComment) === t.readInt(4) ? s.utf8decode(t.readData(e.length - 5)) : null;
						}
						return null;
					}
				}, t.exports = u;
			}, {
				"./compressedObject": 2,
				"./compressions": 3,
				"./crc32": 4,
				"./reader/readerFor": 22,
				"./support": 30,
				"./utf8": 31,
				"./utils": 32
			}],
			35: [function(e, t, n) {
				function r(e, t, n) {
					this.name = e, this.dir = n.dir, this.date = n.date, this.comment = n.comment, this.unixPermissions = n.unixPermissions, this.dosPermissions = n.dosPermissions, this._data = t, this._dataBinary = n.binary, this.options = {
						compression: n.compression,
						compressionOptions: n.compressionOptions
					};
				}
				var i = e("./stream/StreamHelper"), a = e("./stream/DataWorker"), o = e("./utf8"), s = e("./compressedObject"), c = e("./stream/GenericWorker");
				r.prototype = {
					internalStream: function(e) {
						var t = null, n = "string";
						try {
							if (!e) throw Error("No output type specified.");
							var r = (n = e.toLowerCase()) === "string" || n === "text";
							n !== "binarystring" && n !== "text" || (n = "string"), t = this._decompressWorker();
							var a = !this._dataBinary;
							a && !r && (t = t.pipe(new o.Utf8EncodeWorker())), !a && r && (t = t.pipe(new o.Utf8DecodeWorker()));
						} catch (e) {
							(t = new c("error")).error(e);
						}
						return new i(t, n, "");
					},
					async: function(e, t) {
						return this.internalStream(e).accumulate(t);
					},
					nodeStream: function(e, t) {
						return this.internalStream(e || "nodebuffer").toNodejsStream(t);
					},
					_compressWorker: function(e, t) {
						if (this._data instanceof s && this._data.compression.magic === e.magic) return this._data.getCompressedWorker();
						var n = this._decompressWorker();
						return this._dataBinary || (n = n.pipe(new o.Utf8EncodeWorker())), s.createWorkerFrom(n, e, t);
					},
					_decompressWorker: function() {
						return this._data instanceof s ? this._data.getContentWorker() : this._data instanceof c ? this._data : new a(this._data);
					}
				};
				for (var l = [
					"asText",
					"asBinary",
					"asNodeBuffer",
					"asUint8Array",
					"asArrayBuffer"
				], u = function() {
					throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
				}, d = 0; d < l.length; d++) r.prototype[l[d]] = u;
				t.exports = r;
			}, {
				"./compressedObject": 2,
				"./stream/DataWorker": 27,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31
			}],
			36: [function(e, t, n) {
				(function(e) {
					var n, r, i = e.MutationObserver || e.WebKitMutationObserver;
					if (i) {
						var a = 0, o = new i(u), s = e.document.createTextNode("");
						o.observe(s, { characterData: !0 }), n = function() {
							s.data = a = ++a % 2;
						};
					} else if (e.setImmediate || e.MessageChannel === void 0) n = "document" in e && "onreadystatechange" in e.document.createElement("script") ? function() {
						var t = e.document.createElement("script");
						t.onreadystatechange = function() {
							u(), t.onreadystatechange = null, t.parentNode.removeChild(t), t = null;
						}, e.document.documentElement.appendChild(t);
					} : function() {
						setTimeout(u, 0);
					};
					else {
						var c = new e.MessageChannel();
						c.port1.onmessage = u, n = function() {
							c.port2.postMessage(0);
						};
					}
					var l = [];
					function u() {
						var e, t;
						r = !0;
						for (var n = l.length; n;) {
							for (t = l, l = [], e = -1; ++e < n;) t[e]();
							n = l.length;
						}
						r = !1;
					}
					t.exports = function(e) {
						l.push(e) !== 1 || r || n();
					};
				}).call(this, I === void 0 ? typeof self < "u" ? self : typeof window < "u" ? window : {} : I);
			}, {}],
			37: [function(e, t, n) {
				var r = e("immediate");
				function i() {}
				var a = {}, o = ["REJECTED"], s = ["FULFILLED"], c = ["PENDING"];
				function l(e) {
					if (typeof e != "function") throw TypeError("resolver must be a function");
					this.state = c, this.queue = [], this.outcome = void 0, e !== i && p(this, e);
				}
				function u(e, t, n) {
					this.promise = e, typeof t == "function" && (this.onFulfilled = t, this.callFulfilled = this.otherCallFulfilled), typeof n == "function" && (this.onRejected = n, this.callRejected = this.otherCallRejected);
				}
				function d(e, t, n) {
					r(function() {
						var r;
						try {
							r = t(n);
						} catch (t) {
							return a.reject(e, t);
						}
						r === e ? a.reject(e, /* @__PURE__ */ TypeError("Cannot resolve promise with itself")) : a.resolve(e, r);
					});
				}
				function f(e) {
					var t = e && e.then;
					if (e && (typeof e == "object" || typeof e == "function") && typeof t == "function") return function() {
						t.apply(e, arguments);
					};
				}
				function p(e, t) {
					var n = !1;
					function r(t) {
						n || (n = !0, a.reject(e, t));
					}
					function i(t) {
						n || (n = !0, a.resolve(e, t));
					}
					var o = m(function() {
						t(i, r);
					});
					o.status === "error" && r(o.value);
				}
				function m(e, t) {
					var n = {};
					try {
						n.value = e(t), n.status = "success";
					} catch (e) {
						n.status = "error", n.value = e;
					}
					return n;
				}
				(t.exports = l).prototype.finally = function(e) {
					if (typeof e != "function") return this;
					var t = this.constructor;
					return this.then(function(n) {
						return t.resolve(e()).then(function() {
							return n;
						});
					}, function(n) {
						return t.resolve(e()).then(function() {
							throw n;
						});
					});
				}, l.prototype.catch = function(e) {
					return this.then(null, e);
				}, l.prototype.then = function(e, t) {
					if (typeof e != "function" && this.state === s || typeof t != "function" && this.state === o) return this;
					var n = new this.constructor(i);
					return this.state === c ? this.queue.push(new u(n, e, t)) : d(n, this.state === s ? e : t, this.outcome), n;
				}, u.prototype.callFulfilled = function(e) {
					a.resolve(this.promise, e);
				}, u.prototype.otherCallFulfilled = function(e) {
					d(this.promise, this.onFulfilled, e);
				}, u.prototype.callRejected = function(e) {
					a.reject(this.promise, e);
				}, u.prototype.otherCallRejected = function(e) {
					d(this.promise, this.onRejected, e);
				}, a.resolve = function(e, t) {
					var n = m(f, t);
					if (n.status === "error") return a.reject(e, n.value);
					var r = n.value;
					if (r) p(e, r);
					else {
						e.state = s, e.outcome = t;
						for (var i = -1, o = e.queue.length; ++i < o;) e.queue[i].callFulfilled(t);
					}
					return e;
				}, a.reject = function(e, t) {
					e.state = o, e.outcome = t;
					for (var n = -1, r = e.queue.length; ++n < r;) e.queue[n].callRejected(t);
					return e;
				}, l.resolve = function(e) {
					return e instanceof this ? e : a.resolve(new this(i), e);
				}, l.reject = function(e) {
					var t = new this(i);
					return a.reject(t, e);
				}, l.all = function(e) {
					var t = this;
					if (Object.prototype.toString.call(e) !== "[object Array]") return this.reject(/* @__PURE__ */ TypeError("must be an array"));
					var n = e.length, r = !1;
					if (!n) return this.resolve([]);
					for (var o = Array(n), s = 0, c = -1, l = new this(i); ++c < n;) u(e[c], c);
					return l;
					function u(e, i) {
						t.resolve(e).then(function(e) {
							o[i] = e, ++s !== n || r || (r = !0, a.resolve(l, o));
						}, function(e) {
							r || (r = !0, a.reject(l, e));
						});
					}
				}, l.race = function(e) {
					var t = this;
					if (Object.prototype.toString.call(e) !== "[object Array]") return this.reject(/* @__PURE__ */ TypeError("must be an array"));
					var n = e.length, r = !1;
					if (!n) return this.resolve([]);
					for (var o = -1, s = new this(i); ++o < n;) c = e[o], t.resolve(c).then(function(e) {
						r || (r = !0, a.resolve(s, e));
					}, function(e) {
						r || (r = !0, a.reject(s, e));
					});
					var c;
					return s;
				};
			}, { immediate: 36 }],
			38: [function(e, t, n) {
				var r = {};
				(0, e("./lib/utils/common").assign)(r, e("./lib/deflate"), e("./lib/inflate"), e("./lib/zlib/constants")), t.exports = r;
			}, {
				"./lib/deflate": 39,
				"./lib/inflate": 40,
				"./lib/utils/common": 41,
				"./lib/zlib/constants": 44
			}],
			39: [function(e, t, n) {
				var r = e("./zlib/deflate"), i = e("./utils/common"), a = e("./utils/strings"), o = e("./zlib/messages"), s = e("./zlib/zstream"), c = Object.prototype.toString, l = 0, u = -1, d = 0, f = 8;
				function p(e) {
					if (!(this instanceof p)) return new p(e);
					this.options = i.assign({
						level: u,
						method: f,
						chunkSize: 16384,
						windowBits: 15,
						memLevel: 8,
						strategy: d,
						to: ""
					}, e || {});
					var t = this.options;
					t.raw && 0 < t.windowBits ? t.windowBits = -t.windowBits : t.gzip && 0 < t.windowBits && t.windowBits < 16 && (t.windowBits += 16), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new s(), this.strm.avail_out = 0;
					var n = r.deflateInit2(this.strm, t.level, t.method, t.windowBits, t.memLevel, t.strategy);
					if (n !== l) throw Error(o[n]);
					if (t.header && r.deflateSetHeader(this.strm, t.header), t.dictionary) {
						var m = typeof t.dictionary == "string" ? a.string2buf(t.dictionary) : c.call(t.dictionary) === "[object ArrayBuffer]" ? new Uint8Array(t.dictionary) : t.dictionary;
						if ((n = r.deflateSetDictionary(this.strm, m)) !== l) throw Error(o[n]);
						this._dict_set = !0;
					}
				}
				function m(e, t) {
					var n = new p(t);
					if (n.push(e, !0), n.err) throw n.msg || o[n.err];
					return n.result;
				}
				p.prototype.push = function(e, t) {
					var n, o, s = this.strm, u = this.options.chunkSize;
					if (this.ended) return !1;
					o = t === ~~t ? t : !0 === t ? 4 : 0, s.input = typeof e == "string" ? a.string2buf(e) : c.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, s.next_in = 0, s.avail_in = s.input.length;
					do {
						if (s.avail_out === 0 && (s.output = new i.Buf8(u), s.next_out = 0, s.avail_out = u), (n = r.deflate(s, o)) !== 1 && n !== l) return this.onEnd(n), !(this.ended = !0);
						s.avail_out !== 0 && (s.avail_in !== 0 || o !== 4 && o !== 2) || (this.options.to === "string" ? this.onData(a.buf2binstring(i.shrinkBuf(s.output, s.next_out))) : this.onData(i.shrinkBuf(s.output, s.next_out)));
					} while ((0 < s.avail_in || s.avail_out === 0) && n !== 1);
					return o === 4 ? (n = r.deflateEnd(this.strm), this.onEnd(n), this.ended = !0, n === l) : o !== 2 || (this.onEnd(l), !(s.avail_out = 0));
				}, p.prototype.onData = function(e) {
					this.chunks.push(e);
				}, p.prototype.onEnd = function(e) {
					e === l && (this.result = this.options.to === "string" ? this.chunks.join("") : i.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
				}, n.Deflate = p, n.deflate = m, n.deflateRaw = function(e, t) {
					return (t = t || {}).raw = !0, m(e, t);
				}, n.gzip = function(e, t) {
					return (t = t || {}).gzip = !0, m(e, t);
				};
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/deflate": 46,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			40: [function(e, t, n) {
				var r = e("./zlib/inflate"), i = e("./utils/common"), a = e("./utils/strings"), o = e("./zlib/constants"), s = e("./zlib/messages"), c = e("./zlib/zstream"), l = e("./zlib/gzheader"), u = Object.prototype.toString;
				function d(e) {
					if (!(this instanceof d)) return new d(e);
					this.options = i.assign({
						chunkSize: 16384,
						windowBits: 0,
						to: ""
					}, e || {});
					var t = this.options;
					t.raw && 0 <= t.windowBits && t.windowBits < 16 && (t.windowBits = -t.windowBits, t.windowBits === 0 && (t.windowBits = -15)), !(0 <= t.windowBits && t.windowBits < 16) || e && e.windowBits || (t.windowBits += 32), 15 < t.windowBits && t.windowBits < 48 && !(15 & t.windowBits) && (t.windowBits |= 15), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new c(), this.strm.avail_out = 0;
					var n = r.inflateInit2(this.strm, t.windowBits);
					if (n !== o.Z_OK) throw Error(s[n]);
					this.header = new l(), r.inflateGetHeader(this.strm, this.header);
				}
				function f(e, t) {
					var n = new d(t);
					if (n.push(e, !0), n.err) throw n.msg || s[n.err];
					return n.result;
				}
				d.prototype.push = function(e, t) {
					var n, s, c, l, d, f, p = this.strm, m = this.options.chunkSize, h = this.options.dictionary, g = !1;
					if (this.ended) return !1;
					s = t === ~~t ? t : !0 === t ? o.Z_FINISH : o.Z_NO_FLUSH, p.input = typeof e == "string" ? a.binstring2buf(e) : u.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, p.next_in = 0, p.avail_in = p.input.length;
					do {
						if (p.avail_out === 0 && (p.output = new i.Buf8(m), p.next_out = 0, p.avail_out = m), (n = r.inflate(p, o.Z_NO_FLUSH)) === o.Z_NEED_DICT && h && (f = typeof h == "string" ? a.string2buf(h) : u.call(h) === "[object ArrayBuffer]" ? new Uint8Array(h) : h, n = r.inflateSetDictionary(this.strm, f)), n === o.Z_BUF_ERROR && !0 === g && (n = o.Z_OK, g = !1), n !== o.Z_STREAM_END && n !== o.Z_OK) return this.onEnd(n), !(this.ended = !0);
						p.next_out && (p.avail_out !== 0 && n !== o.Z_STREAM_END && (p.avail_in !== 0 || s !== o.Z_FINISH && s !== o.Z_SYNC_FLUSH) || (this.options.to === "string" ? (c = a.utf8border(p.output, p.next_out), l = p.next_out - c, d = a.buf2string(p.output, c), p.next_out = l, p.avail_out = m - l, l && i.arraySet(p.output, p.output, c, l, 0), this.onData(d)) : this.onData(i.shrinkBuf(p.output, p.next_out)))), p.avail_in === 0 && p.avail_out === 0 && (g = !0);
					} while ((0 < p.avail_in || p.avail_out === 0) && n !== o.Z_STREAM_END);
					return n === o.Z_STREAM_END && (s = o.Z_FINISH), s === o.Z_FINISH ? (n = r.inflateEnd(this.strm), this.onEnd(n), this.ended = !0, n === o.Z_OK) : s !== o.Z_SYNC_FLUSH || (this.onEnd(o.Z_OK), !(p.avail_out = 0));
				}, d.prototype.onData = function(e) {
					this.chunks.push(e);
				}, d.prototype.onEnd = function(e) {
					e === o.Z_OK && (this.result = this.options.to === "string" ? this.chunks.join("") : i.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
				}, n.Inflate = d, n.inflate = f, n.inflateRaw = function(e, t) {
					return (t = t || {}).raw = !0, f(e, t);
				}, n.ungzip = f;
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/constants": 44,
				"./zlib/gzheader": 47,
				"./zlib/inflate": 49,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			41: [function(e, t, n) {
				var r = typeof Uint8Array < "u" && typeof Uint16Array < "u" && typeof Int32Array < "u";
				n.assign = function(e) {
					for (var t = Array.prototype.slice.call(arguments, 1); t.length;) {
						var n = t.shift();
						if (n) {
							if (typeof n != "object") throw TypeError(n + "must be non-object");
							for (var r in n) n.hasOwnProperty(r) && (e[r] = n[r]);
						}
					}
					return e;
				}, n.shrinkBuf = function(e, t) {
					return e.length === t ? e : e.subarray ? e.subarray(0, t) : (e.length = t, e);
				};
				var i = {
					arraySet: function(e, t, n, r, i) {
						if (t.subarray && e.subarray) e.set(t.subarray(n, n + r), i);
						else for (var a = 0; a < r; a++) e[i + a] = t[n + a];
					},
					flattenChunks: function(e) {
						for (var t = r = 0, n = e.length, r, i, a, o; t < n; t++) r += e[t].length;
						for (o = new Uint8Array(r), t = i = 0, n = e.length; t < n; t++) a = e[t], o.set(a, i), i += a.length;
						return o;
					}
				}, a = {
					arraySet: function(e, t, n, r, i) {
						for (var a = 0; a < r; a++) e[i + a] = t[n + a];
					},
					flattenChunks: function(e) {
						return [].concat.apply([], e);
					}
				};
				n.setTyped = function(e) {
					e ? (n.Buf8 = Uint8Array, n.Buf16 = Uint16Array, n.Buf32 = Int32Array, n.assign(n, i)) : (n.Buf8 = Array, n.Buf16 = Array, n.Buf32 = Array, n.assign(n, a));
				}, n.setTyped(r);
			}, {}],
			42: [function(e, t, n) {
				var r = e("./common"), i = !0, a = !0;
				try {
					String.fromCharCode.apply(null, [0]);
				} catch {
					i = !1;
				}
				try {
					String.fromCharCode.apply(null, /* @__PURE__ */ new Uint8Array(1));
				} catch {
					a = !1;
				}
				for (var o = new r.Buf8(256), s = 0; s < 256; s++) o[s] = 252 <= s ? 6 : 248 <= s ? 5 : 240 <= s ? 4 : 224 <= s ? 3 : 192 <= s ? 2 : 1;
				function c(e, t) {
					if (t < 65537 && (e.subarray && a || !e.subarray && i)) return String.fromCharCode.apply(null, r.shrinkBuf(e, t));
					for (var n = "", o = 0; o < t; o++) n += String.fromCharCode(e[o]);
					return n;
				}
				o[254] = o[254] = 1, n.string2buf = function(e) {
					var t, n, i, a, o, s = e.length, c = 0;
					for (a = 0; a < s; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (i = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (i - 56320), a++), c += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
					for (t = new r.Buf8(c), a = o = 0; o < c; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (i = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (i - 56320), a++), n < 128 ? t[o++] = n : (n < 2048 ? t[o++] = 192 | n >>> 6 : (n < 65536 ? t[o++] = 224 | n >>> 12 : (t[o++] = 240 | n >>> 18, t[o++] = 128 | n >>> 12 & 63), t[o++] = 128 | n >>> 6 & 63), t[o++] = 128 | 63 & n);
					return t;
				}, n.buf2binstring = function(e) {
					return c(e, e.length);
				}, n.binstring2buf = function(e) {
					for (var t = new r.Buf8(e.length), n = 0, i = t.length; n < i; n++) t[n] = e.charCodeAt(n);
					return t;
				}, n.buf2string = function(e, t) {
					var n, r, i, a, s = t || e.length, l = Array(2 * s);
					for (n = r = 0; n < s;) if ((i = e[n++]) < 128) l[r++] = i;
					else if (4 < (a = o[i])) l[r++] = 65533, n += a - 1;
					else {
						for (i &= a === 2 ? 31 : a === 3 ? 15 : 7; 1 < a && n < s;) i = i << 6 | 63 & e[n++], a--;
						1 < a ? l[r++] = 65533 : i < 65536 ? l[r++] = i : (i -= 65536, l[r++] = 55296 | i >> 10 & 1023, l[r++] = 56320 | 1023 & i);
					}
					return c(l, r);
				}, n.utf8border = function(e, t) {
					var n;
					for ((t = t || e.length) > e.length && (t = e.length), n = t - 1; 0 <= n && (192 & e[n]) == 128;) n--;
					return n < 0 || n === 0 ? t : n + o[e[n]] > t ? n : t;
				};
			}, { "./common": 41 }],
			43: [function(e, t, n) {
				t.exports = function(e, t, n, r) {
					for (var i = 65535 & e, a = e >>> 16 & 65535, o = 0; n !== 0;) {
						for (n -= o = 2e3 < n ? 2e3 : n; a = a + (i = i + t[r++] | 0) | 0, --o;);
						i %= 65521, a %= 65521;
					}
					return i | a << 16;
				};
			}, {}],
			44: [function(e, t, n) {
				t.exports = {
					Z_NO_FLUSH: 0,
					Z_PARTIAL_FLUSH: 1,
					Z_SYNC_FLUSH: 2,
					Z_FULL_FLUSH: 3,
					Z_FINISH: 4,
					Z_BLOCK: 5,
					Z_TREES: 6,
					Z_OK: 0,
					Z_STREAM_END: 1,
					Z_NEED_DICT: 2,
					Z_ERRNO: -1,
					Z_STREAM_ERROR: -2,
					Z_DATA_ERROR: -3,
					Z_BUF_ERROR: -5,
					Z_NO_COMPRESSION: 0,
					Z_BEST_SPEED: 1,
					Z_BEST_COMPRESSION: 9,
					Z_DEFAULT_COMPRESSION: -1,
					Z_FILTERED: 1,
					Z_HUFFMAN_ONLY: 2,
					Z_RLE: 3,
					Z_FIXED: 4,
					Z_DEFAULT_STRATEGY: 0,
					Z_BINARY: 0,
					Z_TEXT: 1,
					Z_UNKNOWN: 2,
					Z_DEFLATED: 8
				};
			}, {}],
			45: [function(e, t, n) {
				var r = function() {
					for (var e, t = [], n = 0; n < 256; n++) {
						e = n;
						for (var r = 0; r < 8; r++) e = 1 & e ? 3988292384 ^ e >>> 1 : e >>> 1;
						t[n] = e;
					}
					return t;
				}();
				t.exports = function(e, t, n, i) {
					var a = r, o = i + n;
					e ^= -1;
					for (var s = i; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t[s])];
					return -1 ^ e;
				};
			}, {}],
			46: [function(e, t, n) {
				var r, i = e("../utils/common"), a = e("./trees"), o = e("./adler32"), s = e("./crc32"), c = e("./messages"), l = 0, u = 4, d = 0, f = -2, p = -1, m = 4, h = 2, g = 8, _ = 9, v = 286, y = 30, b = 19, x = 2 * v + 1, S = 15, C = 3, w = 258, T = w + C + 1, E = 42, D = 113, O = 1, k = 2, A = 3, j = 4;
				function M(e, t) {
					return e.msg = c[t], t;
				}
				function N(e) {
					return (e << 1) - (4 < e ? 9 : 0);
				}
				function P(e) {
					for (var t = e.length; 0 <= --t;) e[t] = 0;
				}
				function F(e) {
					var t = e.state, n = t.pending;
					n > e.avail_out && (n = e.avail_out), n !== 0 && (i.arraySet(e.output, t.pending_buf, t.pending_out, n, e.next_out), e.next_out += n, t.pending_out += n, e.total_out += n, e.avail_out -= n, t.pending -= n, t.pending === 0 && (t.pending_out = 0));
				}
				function I(e, t) {
					a._tr_flush_block(e, 0 <= e.block_start ? e.block_start : -1, e.strstart - e.block_start, t), e.block_start = e.strstart, F(e.strm);
				}
				function L(e, t) {
					e.pending_buf[e.pending++] = t;
				}
				function R(e, t) {
					e.pending_buf[e.pending++] = t >>> 8 & 255, e.pending_buf[e.pending++] = 255 & t;
				}
				function z(e, t) {
					var n, r, i = e.max_chain_length, a = e.strstart, o = e.prev_length, s = e.nice_match, c = e.strstart > e.w_size - T ? e.strstart - (e.w_size - T) : 0, l = e.window, u = e.w_mask, d = e.prev, f = e.strstart + w, p = l[a + o - 1], m = l[a + o];
					e.prev_length >= e.good_match && (i >>= 2), s > e.lookahead && (s = e.lookahead);
					do
						if (l[(n = t) + o] === m && l[n + o - 1] === p && l[n] === l[a] && l[++n] === l[a + 1]) {
							a += 2, n++;
							do;
							while (l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && a < f);
							if (r = w - (f - a), a = f - w, o < r) {
								if (e.match_start = t, s <= (o = r)) break;
								p = l[a + o - 1], m = l[a + o];
							}
						}
					while ((t = d[t & u]) > c && --i != 0);
					return o <= e.lookahead ? o : e.lookahead;
				}
				function B(e) {
					var t, n, r, a, c, l, u, d, f, p, m = e.w_size;
					do {
						if (a = e.window_size - e.lookahead - e.strstart, e.strstart >= m + (m - T)) {
							for (i.arraySet(e.window, e.window, m, m, 0), e.match_start -= m, e.strstart -= m, e.block_start -= m, t = n = e.hash_size; r = e.head[--t], e.head[t] = m <= r ? r - m : 0, --n;);
							for (t = n = m; r = e.prev[--t], e.prev[t] = m <= r ? r - m : 0, --n;);
							a += m;
						}
						if (e.strm.avail_in === 0) break;
						if (l = e.strm, u = e.window, d = e.strstart + e.lookahead, f = a, p = void 0, p = l.avail_in, f < p && (p = f), n = p === 0 ? 0 : (l.avail_in -= p, i.arraySet(u, l.input, l.next_in, p, d), l.state.wrap === 1 ? l.adler = o(l.adler, u, p, d) : l.state.wrap === 2 && (l.adler = s(l.adler, u, p, d)), l.next_in += p, l.total_in += p, p), e.lookahead += n, e.lookahead + e.insert >= C) for (c = e.strstart - e.insert, e.ins_h = e.window[c], e.ins_h = (e.ins_h << e.hash_shift ^ e.window[c + 1]) & e.hash_mask; e.insert && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[c + C - 1]) & e.hash_mask, e.prev[c & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = c, c++, e.insert--, !(e.lookahead + e.insert < C)););
					} while (e.lookahead < T && e.strm.avail_in !== 0);
				}
				function ee(e, t) {
					for (var n, r;;) {
						if (e.lookahead < T) {
							if (B(e), e.lookahead < T && t === l) return O;
							if (e.lookahead === 0) break;
						}
						if (n = 0, e.lookahead >= C && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), n !== 0 && e.strstart - n <= e.w_size - T && (e.match_length = z(e, n)), e.match_length >= C) {
							if (r = a._tr_tally(e, e.strstart - e.match_start, e.match_length - C), e.lookahead -= e.match_length, e.match_length <= e.max_lazy_match && e.lookahead >= C) {
								for (e.match_length--; e.strstart++, e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart, --e.match_length != 0;);
								e.strstart++;
							} else e.strstart += e.match_length, e.match_length = 0, e.ins_h = e.window[e.strstart], e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + 1]) & e.hash_mask;
						} else r = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++;
						if (r && (I(e, !1), e.strm.avail_out === 0)) return O;
					}
					return e.insert = e.strstart < C - 1 ? e.strstart : C - 1, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
				}
				function te(e, t) {
					for (var n, r, i;;) {
						if (e.lookahead < T) {
							if (B(e), e.lookahead < T && t === l) return O;
							if (e.lookahead === 0) break;
						}
						if (n = 0, e.lookahead >= C && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), e.prev_length = e.match_length, e.prev_match = e.match_start, e.match_length = C - 1, n !== 0 && e.prev_length < e.max_lazy_match && e.strstart - n <= e.w_size - T && (e.match_length = z(e, n), e.match_length <= 5 && (e.strategy === 1 || e.match_length === C && 4096 < e.strstart - e.match_start) && (e.match_length = C - 1)), e.prev_length >= C && e.match_length <= e.prev_length) {
							for (i = e.strstart + e.lookahead - C, r = a._tr_tally(e, e.strstart - 1 - e.prev_match, e.prev_length - C), e.lookahead -= e.prev_length - 1, e.prev_length -= 2; ++e.strstart <= i && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), --e.prev_length != 0;);
							if (e.match_available = 0, e.match_length = C - 1, e.strstart++, r && (I(e, !1), e.strm.avail_out === 0)) return O;
						} else if (e.match_available) {
							if ((r = a._tr_tally(e, 0, e.window[e.strstart - 1])) && I(e, !1), e.strstart++, e.lookahead--, e.strm.avail_out === 0) return O;
						} else e.match_available = 1, e.strstart++, e.lookahead--;
					}
					return e.match_available && (r = a._tr_tally(e, 0, e.window[e.strstart - 1]), e.match_available = 0), e.insert = e.strstart < C - 1 ? e.strstart : C - 1, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
				}
				function V(e, t, n, r, i) {
					this.good_length = e, this.max_lazy = t, this.nice_length = n, this.max_chain = r, this.func = i;
				}
				function ne() {
					this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = g, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new i.Buf16(2 * x), this.dyn_dtree = new i.Buf16(2 * (2 * y + 1)), this.bl_tree = new i.Buf16(2 * (2 * b + 1)), P(this.dyn_ltree), P(this.dyn_dtree), P(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new i.Buf16(S + 1), this.heap = new i.Buf16(2 * v + 1), P(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new i.Buf16(2 * v + 1), P(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
				}
				function re(e) {
					var t;
					return e && e.state ? (e.total_in = e.total_out = 0, e.data_type = h, (t = e.state).pending = 0, t.pending_out = 0, t.wrap < 0 && (t.wrap = -t.wrap), t.status = t.wrap ? E : D, e.adler = t.wrap === 2 ? 0 : 1, t.last_flush = l, a._tr_init(t), d) : M(e, f);
				}
				function ie(e) {
					var t = re(e);
					return t === d && function(e) {
						e.window_size = 2 * e.w_size, P(e.head), e.max_lazy_match = r[e.level].max_lazy, e.good_match = r[e.level].good_length, e.nice_match = r[e.level].nice_length, e.max_chain_length = r[e.level].max_chain, e.strstart = 0, e.block_start = 0, e.lookahead = 0, e.insert = 0, e.match_length = e.prev_length = C - 1, e.match_available = 0, e.ins_h = 0;
					}(e.state), t;
				}
				function ae(e, t, n, r, a, o) {
					if (!e) return f;
					var s = 1;
					if (t === p && (t = 6), r < 0 ? (s = 0, r = -r) : 15 < r && (s = 2, r -= 16), a < 1 || _ < a || n !== g || r < 8 || 15 < r || t < 0 || 9 < t || o < 0 || m < o) return M(e, f);
					r === 8 && (r = 9);
					var c = new ne();
					return (e.state = c).strm = e, c.wrap = s, c.gzhead = null, c.w_bits = r, c.w_size = 1 << c.w_bits, c.w_mask = c.w_size - 1, c.hash_bits = a + 7, c.hash_size = 1 << c.hash_bits, c.hash_mask = c.hash_size - 1, c.hash_shift = ~~((c.hash_bits + C - 1) / C), c.window = new i.Buf8(2 * c.w_size), c.head = new i.Buf16(c.hash_size), c.prev = new i.Buf16(c.w_size), c.lit_bufsize = 1 << a + 6, c.pending_buf_size = 4 * c.lit_bufsize, c.pending_buf = new i.Buf8(c.pending_buf_size), c.d_buf = 1 * c.lit_bufsize, c.l_buf = 3 * c.lit_bufsize, c.level = t, c.strategy = o, c.method = n, ie(e);
				}
				r = [
					new V(0, 0, 0, 0, function(e, t) {
						var n = 65535;
						for (n > e.pending_buf_size - 5 && (n = e.pending_buf_size - 5);;) {
							if (e.lookahead <= 1) {
								if (B(e), e.lookahead === 0 && t === l) return O;
								if (e.lookahead === 0) break;
							}
							e.strstart += e.lookahead, e.lookahead = 0;
							var r = e.block_start + n;
							if ((e.strstart === 0 || e.strstart >= r) && (e.lookahead = e.strstart - r, e.strstart = r, I(e, !1), e.strm.avail_out === 0) || e.strstart - e.block_start >= e.w_size - T && (I(e, !1), e.strm.avail_out === 0)) return O;
						}
						return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : (e.strstart > e.block_start && (I(e, !1), e.strm.avail_out), O);
					}),
					new V(4, 4, 8, 4, ee),
					new V(4, 5, 16, 8, ee),
					new V(4, 6, 32, 32, ee),
					new V(4, 4, 16, 16, te),
					new V(8, 16, 32, 32, te),
					new V(8, 16, 128, 128, te),
					new V(8, 32, 128, 256, te),
					new V(32, 128, 258, 1024, te),
					new V(32, 258, 258, 4096, te)
				], n.deflateInit = function(e, t) {
					return ae(e, t, g, 15, 8, 0);
				}, n.deflateInit2 = ae, n.deflateReset = ie, n.deflateResetKeep = re, n.deflateSetHeader = function(e, t) {
					return e && e.state && e.state.wrap === 2 ? (e.state.gzhead = t, d) : f;
				}, n.deflate = function(e, t) {
					var n, i, o, c;
					if (!e || !e.state || 5 < t || t < 0) return e ? M(e, f) : f;
					if (i = e.state, !e.output || !e.input && e.avail_in !== 0 || i.status === 666 && t !== u) return M(e, e.avail_out === 0 ? -5 : f);
					if (i.strm = e, n = i.last_flush, i.last_flush = t, i.status === E) {
						if (i.wrap === 2) e.adler = 0, L(i, 31), L(i, 139), L(i, 8), i.gzhead ? (L(i, +!!i.gzhead.text + (i.gzhead.hcrc ? 2 : 0) + (i.gzhead.extra ? 4 : 0) + (i.gzhead.name ? 8 : 0) + (i.gzhead.comment ? 16 : 0)), L(i, 255 & i.gzhead.time), L(i, i.gzhead.time >> 8 & 255), L(i, i.gzhead.time >> 16 & 255), L(i, i.gzhead.time >> 24 & 255), L(i, i.level === 9 ? 2 : 2 <= i.strategy || i.level < 2 ? 4 : 0), L(i, 255 & i.gzhead.os), i.gzhead.extra && i.gzhead.extra.length && (L(i, 255 & i.gzhead.extra.length), L(i, i.gzhead.extra.length >> 8 & 255)), i.gzhead.hcrc && (e.adler = s(e.adler, i.pending_buf, i.pending, 0)), i.gzindex = 0, i.status = 69) : (L(i, 0), L(i, 0), L(i, 0), L(i, 0), L(i, 0), L(i, i.level === 9 ? 2 : 2 <= i.strategy || i.level < 2 ? 4 : 0), L(i, 3), i.status = D);
						else {
							var p = g + (i.w_bits - 8 << 4) << 8;
							p |= (2 <= i.strategy || i.level < 2 ? 0 : i.level < 6 ? 1 : i.level === 6 ? 2 : 3) << 6, i.strstart !== 0 && (p |= 32), p += 31 - p % 31, i.status = D, R(i, p), i.strstart !== 0 && (R(i, e.adler >>> 16), R(i, 65535 & e.adler)), e.adler = 1;
						}
					}
					if (i.status === 69) {
						if (i.gzhead.extra) {
							for (o = i.pending; i.gzindex < (65535 & i.gzhead.extra.length) && (i.pending !== i.pending_buf_size || (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending !== i.pending_buf_size));) L(i, 255 & i.gzhead.extra[i.gzindex]), i.gzindex++;
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), i.gzindex === i.gzhead.extra.length && (i.gzindex = 0, i.status = 73);
						} else i.status = 73;
					}
					if (i.status === 73) {
						if (i.gzhead.name) {
							o = i.pending;
							do {
								if (i.pending === i.pending_buf_size && (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending === i.pending_buf_size)) {
									c = 1;
									break;
								}
								c = i.gzindex < i.gzhead.name.length ? 255 & i.gzhead.name.charCodeAt(i.gzindex++) : 0, L(i, c);
							} while (c !== 0);
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), c === 0 && (i.gzindex = 0, i.status = 91);
						} else i.status = 91;
					}
					if (i.status === 91) {
						if (i.gzhead.comment) {
							o = i.pending;
							do {
								if (i.pending === i.pending_buf_size && (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending === i.pending_buf_size)) {
									c = 1;
									break;
								}
								c = i.gzindex < i.gzhead.comment.length ? 255 & i.gzhead.comment.charCodeAt(i.gzindex++) : 0, L(i, c);
							} while (c !== 0);
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), c === 0 && (i.status = 103);
						} else i.status = 103;
					}
					if (i.status === 103 && (i.gzhead.hcrc ? (i.pending + 2 > i.pending_buf_size && F(e), i.pending + 2 <= i.pending_buf_size && (L(i, 255 & e.adler), L(i, e.adler >> 8 & 255), e.adler = 0, i.status = D)) : i.status = D), i.pending !== 0) {
						if (F(e), e.avail_out === 0) return i.last_flush = -1, d;
					} else if (e.avail_in === 0 && N(t) <= N(n) && t !== u) return M(e, -5);
					if (i.status === 666 && e.avail_in !== 0) return M(e, -5);
					if (e.avail_in !== 0 || i.lookahead !== 0 || t !== l && i.status !== 666) {
						var m = i.strategy === 2 ? function(e, t) {
							for (var n;;) {
								if (e.lookahead === 0 && (B(e), e.lookahead === 0)) {
									if (t === l) return O;
									break;
								}
								if (e.match_length = 0, n = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++, n && (I(e, !1), e.strm.avail_out === 0)) return O;
							}
							return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
						}(i, t) : i.strategy === 3 ? function(e, t) {
							for (var n, r, i, o, s = e.window;;) {
								if (e.lookahead <= w) {
									if (B(e), e.lookahead <= w && t === l) return O;
									if (e.lookahead === 0) break;
								}
								if (e.match_length = 0, e.lookahead >= C && 0 < e.strstart && (r = s[i = e.strstart - 1]) === s[++i] && r === s[++i] && r === s[++i]) {
									o = e.strstart + w;
									do;
									while (r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && i < o);
									e.match_length = w - (o - i), e.match_length > e.lookahead && (e.match_length = e.lookahead);
								}
								if (e.match_length >= C ? (n = a._tr_tally(e, 1, e.match_length - C), e.lookahead -= e.match_length, e.strstart += e.match_length, e.match_length = 0) : (n = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++), n && (I(e, !1), e.strm.avail_out === 0)) return O;
							}
							return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
						}(i, t) : r[i.level].func(i, t);
						if (m !== A && m !== j || (i.status = 666), m === O || m === A) return e.avail_out === 0 && (i.last_flush = -1), d;
						if (m === k && (t === 1 ? a._tr_align(i) : t !== 5 && (a._tr_stored_block(i, 0, 0, !1), t === 3 && (P(i.head), i.lookahead === 0 && (i.strstart = 0, i.block_start = 0, i.insert = 0))), F(e), e.avail_out === 0)) return i.last_flush = -1, d;
					}
					return t === u ? i.wrap <= 0 ? 1 : (i.wrap === 2 ? (L(i, 255 & e.adler), L(i, e.adler >> 8 & 255), L(i, e.adler >> 16 & 255), L(i, e.adler >> 24 & 255), L(i, 255 & e.total_in), L(i, e.total_in >> 8 & 255), L(i, e.total_in >> 16 & 255), L(i, e.total_in >> 24 & 255)) : (R(i, e.adler >>> 16), R(i, 65535 & e.adler)), F(e), 0 < i.wrap && (i.wrap = -i.wrap), i.pending === 0 ? 1 : d) : d;
				}, n.deflateEnd = function(e) {
					var t;
					return e && e.state ? (t = e.state.status) !== E && t !== 69 && t !== 73 && t !== 91 && t !== 103 && t !== D && t !== 666 ? M(e, f) : (e.state = null, t === D ? M(e, -3) : d) : f;
				}, n.deflateSetDictionary = function(e, t) {
					var n, r, a, s, c, l, u, p, m = t.length;
					if (!e || !e.state || (s = (n = e.state).wrap) === 2 || s === 1 && n.status !== E || n.lookahead) return f;
					for (s === 1 && (e.adler = o(e.adler, t, m, 0)), n.wrap = 0, m >= n.w_size && (s === 0 && (P(n.head), n.strstart = 0, n.block_start = 0, n.insert = 0), p = new i.Buf8(n.w_size), i.arraySet(p, t, m - n.w_size, n.w_size, 0), t = p, m = n.w_size), c = e.avail_in, l = e.next_in, u = e.input, e.avail_in = m, e.next_in = 0, e.input = t, B(n); n.lookahead >= C;) {
						for (r = n.strstart, a = n.lookahead - (C - 1); n.ins_h = (n.ins_h << n.hash_shift ^ n.window[r + C - 1]) & n.hash_mask, n.prev[r & n.w_mask] = n.head[n.ins_h], n.head[n.ins_h] = r, r++, --a;);
						n.strstart = r, n.lookahead = C - 1, B(n);
					}
					return n.strstart += n.lookahead, n.block_start = n.strstart, n.insert = n.lookahead, n.lookahead = 0, n.match_length = n.prev_length = C - 1, n.match_available = 0, e.next_in = l, e.input = u, e.avail_in = c, n.wrap = s, d;
				}, n.deflateInfo = "pako deflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./messages": 51,
				"./trees": 52
			}],
			47: [function(e, t, n) {
				t.exports = function() {
					this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = !1;
				};
			}, {}],
			48: [function(e, t, n) {
				t.exports = function(e, t) {
					var n = e.state, r = e.next_in, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T = e.input, E;
					i = r + (e.avail_in - 5), a = e.next_out, E = e.output, o = a - (t - e.avail_out), s = a + (e.avail_out - 257), c = n.dmax, l = n.wsize, u = n.whave, d = n.wnext, f = n.window, p = n.hold, m = n.bits, h = n.lencode, g = n.distcode, _ = (1 << n.lenbits) - 1, v = (1 << n.distbits) - 1;
					e: do {
						m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = h[p & _];
						t: for (;;) {
							if (p >>>= b = y >>> 24, m -= b, (b = y >>> 16 & 255) == 0) E[a++] = 65535 & y;
							else {
								if (!(16 & b)) {
									if (!(64 & b)) {
										y = h[(65535 & y) + (p & (1 << b) - 1)];
										continue t;
									}
									if (32 & b) {
										n.mode = 12;
										break e;
									}
									e.msg = "invalid literal/length code", n.mode = 30;
									break e;
								}
								x = 65535 & y, (b &= 15) && (m < b && (p += T[r++] << m, m += 8), x += p & (1 << b) - 1, p >>>= b, m -= b), m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = g[p & v];
								r: for (;;) {
									if (p >>>= b = y >>> 24, m -= b, !(16 & (b = y >>> 16 & 255))) {
										if (!(64 & b)) {
											y = g[(65535 & y) + (p & (1 << b) - 1)];
											continue r;
										}
										e.msg = "invalid distance code", n.mode = 30;
										break e;
									}
									if (S = 65535 & y, m < (b &= 15) && (p += T[r++] << m, (m += 8) < b && (p += T[r++] << m, m += 8)), c < (S += p & (1 << b) - 1)) {
										e.msg = "invalid distance too far back", n.mode = 30;
										break e;
									}
									if (p >>>= b, m -= b, (b = a - o) < S) {
										if (u < (b = S - b) && n.sane) {
											e.msg = "invalid distance too far back", n.mode = 30;
											break e;
										}
										if (w = f, (C = 0) === d) {
											if (C += l - b, b < x) {
												for (x -= b; E[a++] = f[C++], --b;);
												C = a - S, w = E;
											}
										} else if (d < b) {
											if (C += l + d - b, (b -= d) < x) {
												for (x -= b; E[a++] = f[C++], --b;);
												if (C = 0, d < x) {
													for (x -= b = d; E[a++] = f[C++], --b;);
													C = a - S, w = E;
												}
											}
										} else if (C += d - b, b < x) {
											for (x -= b; E[a++] = f[C++], --b;);
											C = a - S, w = E;
										}
										for (; 2 < x;) E[a++] = w[C++], E[a++] = w[C++], E[a++] = w[C++], x -= 3;
										x && (E[a++] = w[C++], 1 < x && (E[a++] = w[C++]));
									} else {
										for (C = a - S; E[a++] = E[C++], E[a++] = E[C++], E[a++] = E[C++], 2 < (x -= 3););
										x && (E[a++] = E[C++], 1 < x && (E[a++] = E[C++]));
									}
									break;
								}
							}
							break;
						}
					} while (r < i && a < s);
					r -= x = m >> 3, p &= (1 << (m -= x << 3)) - 1, e.next_in = r, e.next_out = a, e.avail_in = r < i ? i - r + 5 : 5 - (r - i), e.avail_out = a < s ? s - a + 257 : 257 - (a - s), n.hold = p, n.bits = m;
				};
			}, {}],
			49: [function(e, t, n) {
				var r = e("../utils/common"), i = e("./adler32"), a = e("./crc32"), o = e("./inffast"), s = e("./inftrees"), c = 1, l = 2, u = 0, d = -2, f = 1, p = 852, m = 592;
				function h(e) {
					return (e >>> 24 & 255) + (e >>> 8 & 65280) + ((65280 & e) << 8) + ((255 & e) << 24);
				}
				function g() {
					this.mode = 0, this.last = !1, this.wrap = 0, this.havedict = !1, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new r.Buf16(320), this.work = new r.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
				}
				function _(e) {
					var t;
					return e && e.state ? (t = e.state, e.total_in = e.total_out = t.total = 0, e.msg = "", t.wrap && (e.adler = 1 & t.wrap), t.mode = f, t.last = 0, t.havedict = 0, t.dmax = 32768, t.head = null, t.hold = 0, t.bits = 0, t.lencode = t.lendyn = new r.Buf32(p), t.distcode = t.distdyn = new r.Buf32(m), t.sane = 1, t.back = -1, u) : d;
				}
				function v(e) {
					var t;
					return e && e.state ? ((t = e.state).wsize = 0, t.whave = 0, t.wnext = 0, _(e)) : d;
				}
				function y(e, t) {
					var n, r;
					return e && e.state ? (r = e.state, t < 0 ? (n = 0, t = -t) : (n = 1 + (t >> 4), t < 48 && (t &= 15)), t && (t < 8 || 15 < t) ? d : (r.window !== null && r.wbits !== t && (r.window = null), r.wrap = n, r.wbits = t, v(e))) : d;
				}
				function b(e, t) {
					var n, r;
					return e ? (r = new g(), (e.state = r).window = null, (n = y(e, t)) !== u && (e.state = null), n) : d;
				}
				var x, S, C = !0;
				function w(e) {
					if (C) {
						var t;
						for (x = new r.Buf32(512), S = new r.Buf32(32), t = 0; t < 144;) e.lens[t++] = 8;
						for (; t < 256;) e.lens[t++] = 9;
						for (; t < 280;) e.lens[t++] = 7;
						for (; t < 288;) e.lens[t++] = 8;
						for (s(c, e.lens, 0, 288, x, 0, e.work, { bits: 9 }), t = 0; t < 32;) e.lens[t++] = 5;
						s(l, e.lens, 0, 32, S, 0, e.work, { bits: 5 }), C = !1;
					}
					e.lencode = x, e.lenbits = 9, e.distcode = S, e.distbits = 5;
				}
				function T(e, t, n, i) {
					var a, o = e.state;
					return o.window === null && (o.wsize = 1 << o.wbits, o.wnext = 0, o.whave = 0, o.window = new r.Buf8(o.wsize)), i >= o.wsize ? (r.arraySet(o.window, t, n - o.wsize, o.wsize, 0), o.wnext = 0, o.whave = o.wsize) : (i < (a = o.wsize - o.wnext) && (a = i), r.arraySet(o.window, t, n - i, a, o.wnext), (i -= a) ? (r.arraySet(o.window, t, n - i, i, 0), o.wnext = i, o.whave = o.wsize) : (o.wnext += a, o.wnext === o.wsize && (o.wnext = 0), o.whave < o.wsize && (o.whave += a))), 0;
				}
				n.inflateReset = v, n.inflateReset2 = y, n.inflateResetKeep = _, n.inflateInit = function(e) {
					return b(e, 15);
				}, n.inflateInit2 = b, n.inflate = function(e, t) {
					var n, p, m, g, _, v, y, b, x, S, C, E, D, O, k, A, j, M, N, P, F, I, L, R, z = 0, B = new r.Buf8(4), ee = [
						16,
						17,
						18,
						0,
						8,
						7,
						9,
						6,
						10,
						5,
						11,
						4,
						12,
						3,
						13,
						2,
						14,
						1,
						15
					];
					if (!e || !e.state || !e.output || !e.input && e.avail_in !== 0) return d;
					(n = e.state).mode === 12 && (n.mode = 13), _ = e.next_out, m = e.output, y = e.avail_out, g = e.next_in, p = e.input, v = e.avail_in, b = n.hold, x = n.bits, S = v, C = y, I = u;
					e: for (;;) switch (n.mode) {
						case f:
							if (n.wrap === 0) {
								n.mode = 13;
								break;
							}
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (2 & n.wrap && b === 35615) {
								B[n.check = 0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0), x = b = 0, n.mode = 2;
								break;
							}
							if (n.flags = 0, n.head && (n.head.done = !1), !(1 & n.wrap) || (((255 & b) << 8) + (b >> 8)) % 31) {
								e.msg = "incorrect header check", n.mode = 30;
								break;
							}
							if ((15 & b) != 8) {
								e.msg = "unknown compression method", n.mode = 30;
								break;
							}
							if (x -= 4, F = 8 + (15 & (b >>>= 4)), n.wbits === 0) n.wbits = F;
							else if (F > n.wbits) {
								e.msg = "invalid window size", n.mode = 30;
								break;
							}
							n.dmax = 1 << F, e.adler = n.check = 1, n.mode = 512 & b ? 10 : 12, x = b = 0;
							break;
						case 2:
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (n.flags = b, (255 & n.flags) != 8) {
								e.msg = "unknown compression method", n.mode = 30;
								break;
							}
							if (57344 & n.flags) {
								e.msg = "unknown header flags set", n.mode = 30;
								break;
							}
							n.head && (n.head.text = b >> 8 & 1), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0, n.mode = 3;
						case 3:
							for (; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							n.head && (n.head.time = b), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, B[2] = b >>> 16 & 255, B[3] = b >>> 24 & 255, n.check = a(n.check, B, 4, 0)), x = b = 0, n.mode = 4;
						case 4:
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							n.head && (n.head.xflags = 255 & b, n.head.os = b >> 8), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0, n.mode = 5;
						case 5:
							if (1024 & n.flags) {
								for (; x < 16;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.length = b, n.head && (n.head.extra_len = b), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0;
							} else n.head && (n.head.extra = null);
							n.mode = 6;
						case 6:
							if (1024 & n.flags && (v < (E = n.length) && (E = v), E && (n.head && (F = n.head.extra_len - n.length, n.head.extra || (n.head.extra = Array(n.head.extra_len)), r.arraySet(n.head.extra, p, g, E, F)), 512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, n.length -= E), n.length)) break e;
							n.length = 0, n.mode = 7;
						case 7:
							if (2048 & n.flags) {
								if (v === 0) break e;
								for (E = 0; F = p[g + E++], n.head && F && n.length < 65536 && (n.head.name += String.fromCharCode(F)), F && E < v;);
								if (512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, F) break e;
							} else n.head && (n.head.name = null);
							n.length = 0, n.mode = 8;
						case 8:
							if (4096 & n.flags) {
								if (v === 0) break e;
								for (E = 0; F = p[g + E++], n.head && F && n.length < 65536 && (n.head.comment += String.fromCharCode(F)), F && E < v;);
								if (512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, F) break e;
							} else n.head && (n.head.comment = null);
							n.mode = 9;
						case 9:
							if (512 & n.flags) {
								for (; x < 16;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (b !== (65535 & n.check)) {
									e.msg = "header crc mismatch", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.head && (n.head.hcrc = n.flags >> 9 & 1, n.head.done = !0), e.adler = n.check = 0, n.mode = 12;
							break;
						case 10:
							for (; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							e.adler = n.check = h(b), x = b = 0, n.mode = 11;
						case 11:
							if (n.havedict === 0) return e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, 2;
							e.adler = n.check = 1, n.mode = 12;
						case 12: if (t === 5 || t === 6) break e;
						case 13:
							if (n.last) {
								b >>>= 7 & x, x -= 7 & x, n.mode = 27;
								break;
							}
							for (; x < 3;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							switch (n.last = 1 & b, --x, 3 & (b >>>= 1)) {
								case 0:
									n.mode = 14;
									break;
								case 1:
									if (w(n), n.mode = 20, t !== 6) break;
									b >>>= 2, x -= 2;
									break e;
								case 2:
									n.mode = 17;
									break;
								case 3: e.msg = "invalid block type", n.mode = 30;
							}
							b >>>= 2, x -= 2;
							break;
						case 14:
							for (b >>>= 7 & x, x -= 7 & x; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if ((65535 & b) != (b >>> 16 ^ 65535)) {
								e.msg = "invalid stored block lengths", n.mode = 30;
								break;
							}
							if (n.length = 65535 & b, x = b = 0, n.mode = 15, t === 6) break e;
						case 15: n.mode = 16;
						case 16:
							if (E = n.length) {
								if (v < E && (E = v), y < E && (E = y), E === 0) break e;
								r.arraySet(m, p, g, E, _), v -= E, g += E, y -= E, _ += E, n.length -= E;
								break;
							}
							n.mode = 12;
							break;
						case 17:
							for (; x < 14;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (n.nlen = 257 + (31 & b), b >>>= 5, x -= 5, n.ndist = 1 + (31 & b), b >>>= 5, x -= 5, n.ncode = 4 + (15 & b), b >>>= 4, x -= 4, 286 < n.nlen || 30 < n.ndist) {
								e.msg = "too many length or distance symbols", n.mode = 30;
								break;
							}
							n.have = 0, n.mode = 18;
						case 18:
							for (; n.have < n.ncode;) {
								for (; x < 3;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.lens[ee[n.have++]] = 7 & b, b >>>= 3, x -= 3;
							}
							for (; n.have < 19;) n.lens[ee[n.have++]] = 0;
							if (n.lencode = n.lendyn, n.lenbits = 7, L = { bits: n.lenbits }, I = s(0, n.lens, 0, 19, n.lencode, 0, n.work, L), n.lenbits = L.bits, I) {
								e.msg = "invalid code lengths set", n.mode = 30;
								break;
							}
							n.have = 0, n.mode = 19;
						case 19:
							for (; n.have < n.nlen + n.ndist;) {
								for (; A = (z = n.lencode[b & (1 << n.lenbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (j < 16) b >>>= k, x -= k, n.lens[n.have++] = j;
								else {
									if (j === 16) {
										for (R = k + 2; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										if (b >>>= k, x -= k, n.have === 0) {
											e.msg = "invalid bit length repeat", n.mode = 30;
											break;
										}
										F = n.lens[n.have - 1], E = 3 + (3 & b), b >>>= 2, x -= 2;
									} else if (j === 17) {
										for (R = k + 3; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										x -= k, F = 0, E = 3 + (7 & (b >>>= k)), b >>>= 3, x -= 3;
									} else {
										for (R = k + 7; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										x -= k, F = 0, E = 11 + (127 & (b >>>= k)), b >>>= 7, x -= 7;
									}
									if (n.have + E > n.nlen + n.ndist) {
										e.msg = "invalid bit length repeat", n.mode = 30;
										break;
									}
									for (; E--;) n.lens[n.have++] = F;
								}
							}
							if (n.mode === 30) break;
							if (n.lens[256] === 0) {
								e.msg = "invalid code -- missing end-of-block", n.mode = 30;
								break;
							}
							if (n.lenbits = 9, L = { bits: n.lenbits }, I = s(c, n.lens, 0, n.nlen, n.lencode, 0, n.work, L), n.lenbits = L.bits, I) {
								e.msg = "invalid literal/lengths set", n.mode = 30;
								break;
							}
							if (n.distbits = 6, n.distcode = n.distdyn, L = { bits: n.distbits }, I = s(l, n.lens, n.nlen, n.ndist, n.distcode, 0, n.work, L), n.distbits = L.bits, I) {
								e.msg = "invalid distances set", n.mode = 30;
								break;
							}
							if (n.mode = 20, t === 6) break e;
						case 20: n.mode = 21;
						case 21:
							if (6 <= v && 258 <= y) {
								e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, o(e, C), _ = e.next_out, m = e.output, y = e.avail_out, g = e.next_in, p = e.input, v = e.avail_in, b = n.hold, x = n.bits, n.mode === 12 && (n.back = -1);
								break;
							}
							for (n.back = 0; A = (z = n.lencode[b & (1 << n.lenbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (A && !(240 & A)) {
								for (M = k, N = A, P = j; A = (z = n.lencode[P + ((b & (1 << M + N) - 1) >> M)]) >>> 16 & 255, j = 65535 & z, !(M + (k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								b >>>= M, x -= M, n.back += M;
							}
							if (b >>>= k, x -= k, n.back += k, n.length = j, A === 0) {
								n.mode = 26;
								break;
							}
							if (32 & A) {
								n.back = -1, n.mode = 12;
								break;
							}
							if (64 & A) {
								e.msg = "invalid literal/length code", n.mode = 30;
								break;
							}
							n.extra = 15 & A, n.mode = 22;
						case 22:
							if (n.extra) {
								for (R = n.extra; x < R;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.length += b & (1 << n.extra) - 1, b >>>= n.extra, x -= n.extra, n.back += n.extra;
							}
							n.was = n.length, n.mode = 23;
						case 23:
							for (; A = (z = n.distcode[b & (1 << n.distbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (!(240 & A)) {
								for (M = k, N = A, P = j; A = (z = n.distcode[P + ((b & (1 << M + N) - 1) >> M)]) >>> 16 & 255, j = 65535 & z, !(M + (k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								b >>>= M, x -= M, n.back += M;
							}
							if (b >>>= k, x -= k, n.back += k, 64 & A) {
								e.msg = "invalid distance code", n.mode = 30;
								break;
							}
							n.offset = j, n.extra = 15 & A, n.mode = 24;
						case 24:
							if (n.extra) {
								for (R = n.extra; x < R;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.offset += b & (1 << n.extra) - 1, b >>>= n.extra, x -= n.extra, n.back += n.extra;
							}
							if (n.offset > n.dmax) {
								e.msg = "invalid distance too far back", n.mode = 30;
								break;
							}
							n.mode = 25;
						case 25:
							if (y === 0) break e;
							if (E = C - y, n.offset > E) {
								if ((E = n.offset - E) > n.whave && n.sane) {
									e.msg = "invalid distance too far back", n.mode = 30;
									break;
								}
								D = E > n.wnext ? (E -= n.wnext, n.wsize - E) : n.wnext - E, E > n.length && (E = n.length), O = n.window;
							} else O = m, D = _ - n.offset, E = n.length;
							for (y < E && (E = y), y -= E, n.length -= E; m[_++] = O[D++], --E;);
							n.length === 0 && (n.mode = 21);
							break;
						case 26:
							if (y === 0) break e;
							m[_++] = n.length, y--, n.mode = 21;
							break;
						case 27:
							if (n.wrap) {
								for (; x < 32;) {
									if (v === 0) break e;
									v--, b |= p[g++] << x, x += 8;
								}
								if (C -= y, e.total_out += C, n.total += C, C && (e.adler = n.check = n.flags ? a(n.check, m, C, _ - C) : i(n.check, m, C, _ - C)), C = y, (n.flags ? b : h(b)) !== n.check) {
									e.msg = "incorrect data check", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.mode = 28;
						case 28:
							if (n.wrap && n.flags) {
								for (; x < 32;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (b !== (0 | n.total)) {
									e.msg = "incorrect length check", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.mode = 29;
						case 29:
							I = 1;
							break e;
						case 30:
							I = -3;
							break e;
						case 31: return -4;
						default: return d;
					}
					return e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, (n.wsize || C !== e.avail_out && n.mode < 30 && (n.mode < 27 || t !== 4)) && T(e, e.output, e.next_out, C - e.avail_out) ? (n.mode = 31, -4) : (S -= e.avail_in, C -= e.avail_out, e.total_in += S, e.total_out += C, n.total += C, n.wrap && C && (e.adler = n.check = n.flags ? a(n.check, m, C, e.next_out - C) : i(n.check, m, C, e.next_out - C)), e.data_type = n.bits + (n.last ? 64 : 0) + (n.mode === 12 ? 128 : 0) + (n.mode === 20 || n.mode === 15 ? 256 : 0), (S == 0 && C === 0 || t === 4) && I === u && (I = -5), I);
				}, n.inflateEnd = function(e) {
					if (!e || !e.state) return d;
					var t = e.state;
					return t.window && (t.window = null), e.state = null, u;
				}, n.inflateGetHeader = function(e, t) {
					var n;
					return e && e.state && 2 & (n = e.state).wrap ? ((n.head = t).done = !1, u) : d;
				}, n.inflateSetDictionary = function(e, t) {
					var n, r = t.length;
					return e && e.state ? (n = e.state).wrap !== 0 && n.mode !== 11 ? d : n.mode === 11 && i(1, t, r, 0) !== n.check ? -3 : T(e, t, r, r) ? (n.mode = 31, -4) : (n.havedict = 1, u) : d;
				}, n.inflateInfo = "pako inflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./inffast": 48,
				"./inftrees": 50
			}],
			50: [function(e, t, n) {
				var r = e("../utils/common"), i = [
					3,
					4,
					5,
					6,
					7,
					8,
					9,
					10,
					11,
					13,
					15,
					17,
					19,
					23,
					27,
					31,
					35,
					43,
					51,
					59,
					67,
					83,
					99,
					115,
					131,
					163,
					195,
					227,
					258,
					0,
					0
				], a = [
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					17,
					17,
					17,
					17,
					18,
					18,
					18,
					18,
					19,
					19,
					19,
					19,
					20,
					20,
					20,
					20,
					21,
					21,
					21,
					21,
					16,
					72,
					78
				], o = [
					1,
					2,
					3,
					4,
					5,
					7,
					9,
					13,
					17,
					25,
					33,
					49,
					65,
					97,
					129,
					193,
					257,
					385,
					513,
					769,
					1025,
					1537,
					2049,
					3073,
					4097,
					6145,
					8193,
					12289,
					16385,
					24577,
					0,
					0
				], s = [
					16,
					16,
					16,
					16,
					17,
					17,
					18,
					18,
					19,
					19,
					20,
					20,
					21,
					21,
					22,
					22,
					23,
					23,
					24,
					24,
					25,
					25,
					26,
					26,
					27,
					27,
					28,
					28,
					29,
					29,
					64,
					64
				];
				t.exports = function(e, t, n, c, l, u, d, f) {
					var p, m, h, g, _, v, y, b, x, S = f.bits, C = 0, w = 0, T = 0, E = 0, D = 0, O = 0, k = 0, A = 0, j = 0, M = 0, N = null, P = 0, F = new r.Buf16(16), I = new r.Buf16(16), L = null, R = 0;
					for (C = 0; C <= 15; C++) F[C] = 0;
					for (w = 0; w < c; w++) F[t[n + w]]++;
					for (D = S, E = 15; 1 <= E && F[E] === 0; E--);
					if (E < D && (D = E), E === 0) return l[u++] = 20971520, l[u++] = 20971520, f.bits = 1, 0;
					for (T = 1; T < E && F[T] === 0; T++);
					for (D < T && (D = T), C = A = 1; C <= 15; C++) if (A <<= 1, (A -= F[C]) < 0) return -1;
					if (0 < A && (e === 0 || E !== 1)) return -1;
					for (I[1] = 0, C = 1; C < 15; C++) I[C + 1] = I[C] + F[C];
					for (w = 0; w < c; w++) t[n + w] !== 0 && (d[I[t[n + w]]++] = w);
					if (v = e === 0 ? (N = L = d, 19) : e === 1 ? (N = i, P -= 257, L = a, R -= 257, 256) : (N = o, L = s, -1), C = T, _ = u, k = w = M = 0, h = -1, g = (j = 1 << (O = D)) - 1, e === 1 && 852 < j || e === 2 && 592 < j) return 1;
					for (;;) {
						for (y = C - k, x = d[w] < v ? (b = 0, d[w]) : d[w] > v ? (b = L[R + d[w]], N[P + d[w]]) : (b = 96, 0), p = 1 << C - k, T = m = 1 << O; l[_ + (M >> k) + (m -= p)] = y << 24 | b << 16 | x, m !== 0;);
						for (p = 1 << C - 1; M & p;) p >>= 1;
						if (p === 0 ? M = 0 : (M &= p - 1, M += p), w++, --F[C] == 0) {
							if (C === E) break;
							C = t[n + d[w]];
						}
						if (D < C && (M & g) !== h) {
							for (k === 0 && (k = D), _ += T, A = 1 << (O = C - k); O + k < E && !((A -= F[O + k]) <= 0);) O++, A <<= 1;
							if (j += 1 << O, e === 1 && 852 < j || e === 2 && 592 < j) return 1;
							l[h = M & g] = D << 24 | O << 16 | _ - u;
						}
					}
					return M !== 0 && (l[_ + M] = C - k << 24 | 4194304), f.bits = D, 0;
				};
			}, { "../utils/common": 41 }],
			51: [function(e, t, n) {
				t.exports = {
					2: "need dictionary",
					1: "stream end",
					0: "",
					"-1": "file error",
					"-2": "stream error",
					"-3": "data error",
					"-4": "insufficient memory",
					"-5": "buffer error",
					"-6": "incompatible version"
				};
			}, {}],
			52: [function(e, t, n) {
				var r = e("../utils/common"), i = 0, a = 1;
				function o(e) {
					for (var t = e.length; 0 <= --t;) e[t] = 0;
				}
				var s = 0, c = 29, l = 256, u = l + 1 + c, d = 30, f = 19, p = 2 * u + 1, m = 15, h = 16, g = 7, _ = 256, v = 16, y = 17, b = 18, x = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					1,
					1,
					1,
					1,
					2,
					2,
					2,
					2,
					3,
					3,
					3,
					3,
					4,
					4,
					4,
					4,
					5,
					5,
					5,
					5,
					0
				], S = [
					0,
					0,
					0,
					0,
					1,
					1,
					2,
					2,
					3,
					3,
					4,
					4,
					5,
					5,
					6,
					6,
					7,
					7,
					8,
					8,
					9,
					9,
					10,
					10,
					11,
					11,
					12,
					12,
					13,
					13
				], C = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					2,
					3,
					7
				], w = [
					16,
					17,
					18,
					0,
					8,
					7,
					9,
					6,
					10,
					5,
					11,
					4,
					12,
					3,
					13,
					2,
					14,
					1,
					15
				], T = Array(2 * (u + 2));
				o(T);
				var E = Array(2 * d);
				o(E);
				var D = Array(512);
				o(D);
				var O = Array(256);
				o(O);
				var k = Array(c);
				o(k);
				var A, j, M, N = Array(d);
				function P(e, t, n, r, i) {
					this.static_tree = e, this.extra_bits = t, this.extra_base = n, this.elems = r, this.max_length = i, this.has_stree = e && e.length;
				}
				function F(e, t) {
					this.dyn_tree = e, this.max_code = 0, this.stat_desc = t;
				}
				function I(e) {
					return e < 256 ? D[e] : D[256 + (e >>> 7)];
				}
				function L(e, t) {
					e.pending_buf[e.pending++] = 255 & t, e.pending_buf[e.pending++] = t >>> 8 & 255;
				}
				function R(e, t, n) {
					e.bi_valid > h - n ? (e.bi_buf |= t << e.bi_valid & 65535, L(e, e.bi_buf), e.bi_buf = t >> h - e.bi_valid, e.bi_valid += n - h) : (e.bi_buf |= t << e.bi_valid & 65535, e.bi_valid += n);
				}
				function z(e, t, n) {
					R(e, n[2 * t], n[2 * t + 1]);
				}
				function B(e, t) {
					for (var n = 0; n |= 1 & e, e >>>= 1, n <<= 1, 0 < --t;);
					return n >>> 1;
				}
				function ee(e, t, n) {
					var r, i, a = Array(m + 1), o = 0;
					for (r = 1; r <= m; r++) a[r] = o = o + n[r - 1] << 1;
					for (i = 0; i <= t; i++) {
						var s = e[2 * i + 1];
						s !== 0 && (e[2 * i] = B(a[s]++, s));
					}
				}
				function te(e) {
					for (var t = 0; t < u; t++) e.dyn_ltree[2 * t] = 0;
					for (t = 0; t < d; t++) e.dyn_dtree[2 * t] = 0;
					for (t = 0; t < f; t++) e.bl_tree[2 * t] = 0;
					e.dyn_ltree[2 * _] = 1, e.opt_len = e.static_len = 0, e.last_lit = e.matches = 0;
				}
				function V(e) {
					8 < e.bi_valid ? L(e, e.bi_buf) : 0 < e.bi_valid && (e.pending_buf[e.pending++] = e.bi_buf), e.bi_buf = 0, e.bi_valid = 0;
				}
				function ne(e, t, n, r) {
					var i = 2 * t, a = 2 * n;
					return e[i] < e[a] || e[i] === e[a] && r[t] <= r[n];
				}
				function re(e, t, n) {
					for (var r = e.heap[n], i = n << 1; i <= e.heap_len && (i < e.heap_len && ne(t, e.heap[i + 1], e.heap[i], e.depth) && i++, !ne(t, r, e.heap[i], e.depth));) e.heap[n] = e.heap[i], n = i, i <<= 1;
					e.heap[n] = r;
				}
				function ie(e, t, n) {
					var r, i, a, o, s = 0;
					if (e.last_lit !== 0) for (; r = e.pending_buf[e.d_buf + 2 * s] << 8 | e.pending_buf[e.d_buf + 2 * s + 1], i = e.pending_buf[e.l_buf + s], s++, r === 0 ? z(e, i, t) : (z(e, (a = O[i]) + l + 1, t), (o = x[a]) !== 0 && R(e, i -= k[a], o), z(e, a = I(--r), n), (o = S[a]) !== 0 && R(e, r -= N[a], o)), s < e.last_lit;);
					z(e, _, t);
				}
				function ae(e, t) {
					var n, r, i, a = t.dyn_tree, o = t.stat_desc.static_tree, s = t.stat_desc.has_stree, c = t.stat_desc.elems, l = -1;
					for (e.heap_len = 0, e.heap_max = p, n = 0; n < c; n++) a[2 * n] === 0 ? a[2 * n + 1] = 0 : (e.heap[++e.heap_len] = l = n, e.depth[n] = 0);
					for (; e.heap_len < 2;) a[2 * (i = e.heap[++e.heap_len] = l < 2 ? ++l : 0)] = 1, e.depth[i] = 0, e.opt_len--, s && (e.static_len -= o[2 * i + 1]);
					for (t.max_code = l, n = e.heap_len >> 1; 1 <= n; n--) re(e, a, n);
					for (i = c; n = e.heap[1], e.heap[1] = e.heap[e.heap_len--], re(e, a, 1), r = e.heap[1], e.heap[--e.heap_max] = n, e.heap[--e.heap_max] = r, a[2 * i] = a[2 * n] + a[2 * r], e.depth[i] = (e.depth[n] >= e.depth[r] ? e.depth[n] : e.depth[r]) + 1, a[2 * n + 1] = a[2 * r + 1] = i, e.heap[1] = i++, re(e, a, 1), 2 <= e.heap_len;);
					e.heap[--e.heap_max] = e.heap[1], function(e, t) {
						var n, r, i, a, o, s, c = t.dyn_tree, l = t.max_code, u = t.stat_desc.static_tree, d = t.stat_desc.has_stree, f = t.stat_desc.extra_bits, h = t.stat_desc.extra_base, g = t.stat_desc.max_length, _ = 0;
						for (a = 0; a <= m; a++) e.bl_count[a] = 0;
						for (c[2 * e.heap[e.heap_max] + 1] = 0, n = e.heap_max + 1; n < p; n++) g < (a = c[2 * c[2 * (r = e.heap[n]) + 1] + 1] + 1) && (a = g, _++), c[2 * r + 1] = a, l < r || (e.bl_count[a]++, o = 0, h <= r && (o = f[r - h]), s = c[2 * r], e.opt_len += s * (a + o), d && (e.static_len += s * (u[2 * r + 1] + o)));
						if (_ !== 0) {
							do {
								for (a = g - 1; e.bl_count[a] === 0;) a--;
								e.bl_count[a]--, e.bl_count[a + 1] += 2, e.bl_count[g]--, _ -= 2;
							} while (0 < _);
							for (a = g; a !== 0; a--) for (r = e.bl_count[a]; r !== 0;) l < (i = e.heap[--n]) || (c[2 * i + 1] !== a && (e.opt_len += (a - c[2 * i + 1]) * c[2 * i], c[2 * i + 1] = a), r--);
						}
					}(e, t), ee(a, l, e.bl_count);
				}
				function H(e, t, n) {
					var r, i, a = -1, o = t[1], s = 0, c = 7, l = 4;
					for (o === 0 && (c = 138, l = 3), t[2 * (n + 1) + 1] = 65535, r = 0; r <= n; r++) i = o, o = t[2 * (r + 1) + 1], ++s < c && i === o || (s < l ? e.bl_tree[2 * i] += s : i === 0 ? s <= 10 ? e.bl_tree[2 * y]++ : e.bl_tree[2 * b]++ : (i !== a && e.bl_tree[2 * i]++, e.bl_tree[2 * v]++), a = i, l = (s = 0) === o ? (c = 138, 3) : i === o ? (c = 6, 3) : (c = 7, 4));
				}
				function oe(e, t, n) {
					var r, i, a = -1, o = t[1], s = 0, c = 7, l = 4;
					for (o === 0 && (c = 138, l = 3), r = 0; r <= n; r++) if (i = o, o = t[2 * (r + 1) + 1], !(++s < c && i === o)) {
						if (s < l) for (; z(e, i, e.bl_tree), --s != 0;);
						else i === 0 ? s <= 10 ? (z(e, y, e.bl_tree), R(e, s - 3, 3)) : (z(e, b, e.bl_tree), R(e, s - 11, 7)) : (i !== a && (z(e, i, e.bl_tree), s--), z(e, v, e.bl_tree), R(e, s - 3, 2));
						a = i, l = (s = 0) === o ? (c = 138, 3) : i === o ? (c = 6, 3) : (c = 7, 4);
					}
				}
				o(N);
				var se = !1;
				function ce(e, t, n, i) {
					R(e, (s << 1) + +!!i, 3), function(e, t, n, i) {
						V(e), L(e, n), L(e, ~n), r.arraySet(e.pending_buf, e.window, t, n, e.pending), e.pending += n;
					}(e, t, n, !0);
				}
				n._tr_init = function(e) {
					se || (function() {
						var e, t, n, r, i, a = Array(m + 1);
						for (r = n = 0; r < c - 1; r++) for (k[r] = n, e = 0; e < 1 << x[r]; e++) O[n++] = r;
						for (O[n - 1] = r, r = i = 0; r < 16; r++) for (N[r] = i, e = 0; e < 1 << S[r]; e++) D[i++] = r;
						for (i >>= 7; r < d; r++) for (N[r] = i << 7, e = 0; e < 1 << S[r] - 7; e++) D[256 + i++] = r;
						for (t = 0; t <= m; t++) a[t] = 0;
						for (e = 0; e <= 143;) T[2 * e + 1] = 8, e++, a[8]++;
						for (; e <= 255;) T[2 * e + 1] = 9, e++, a[9]++;
						for (; e <= 279;) T[2 * e + 1] = 7, e++, a[7]++;
						for (; e <= 287;) T[2 * e + 1] = 8, e++, a[8]++;
						for (ee(T, u + 1, a), e = 0; e < d; e++) E[2 * e + 1] = 5, E[2 * e] = B(e, 5);
						A = new P(T, x, l + 1, u, m), j = new P(E, S, 0, d, m), M = new P([], C, 0, f, g);
					}(), se = !0), e.l_desc = new F(e.dyn_ltree, A), e.d_desc = new F(e.dyn_dtree, j), e.bl_desc = new F(e.bl_tree, M), e.bi_buf = 0, e.bi_valid = 0, te(e);
				}, n._tr_stored_block = ce, n._tr_flush_block = function(e, t, n, r) {
					var o, s, c = 0;
					0 < e.level ? (e.strm.data_type === 2 && (e.strm.data_type = function(e) {
						var t, n = 4093624447;
						for (t = 0; t <= 31; t++, n >>>= 1) if (1 & n && e.dyn_ltree[2 * t] !== 0) return i;
						if (e.dyn_ltree[18] !== 0 || e.dyn_ltree[20] !== 0 || e.dyn_ltree[26] !== 0) return a;
						for (t = 32; t < l; t++) if (e.dyn_ltree[2 * t] !== 0) return a;
						return i;
					}(e)), ae(e, e.l_desc), ae(e, e.d_desc), c = function(e) {
						var t;
						for (H(e, e.dyn_ltree, e.l_desc.max_code), H(e, e.dyn_dtree, e.d_desc.max_code), ae(e, e.bl_desc), t = f - 1; 3 <= t && e.bl_tree[2 * w[t] + 1] === 0; t--);
						return e.opt_len += 3 * (t + 1) + 5 + 5 + 4, t;
					}(e), o = e.opt_len + 3 + 7 >>> 3, (s = e.static_len + 3 + 7 >>> 3) <= o && (o = s)) : o = s = n + 5, n + 4 <= o && t !== -1 ? ce(e, t, n, r) : e.strategy === 4 || s === o ? (R(e, 2 + +!!r, 3), ie(e, T, E)) : (R(e, 4 + +!!r, 3), function(e, t, n, r) {
						var i;
						for (R(e, t - 257, 5), R(e, n - 1, 5), R(e, r - 4, 4), i = 0; i < r; i++) R(e, e.bl_tree[2 * w[i] + 1], 3);
						oe(e, e.dyn_ltree, t - 1), oe(e, e.dyn_dtree, n - 1);
					}(e, e.l_desc.max_code + 1, e.d_desc.max_code + 1, c + 1), ie(e, e.dyn_ltree, e.dyn_dtree)), te(e), r && V(e);
				}, n._tr_tally = function(e, t, n) {
					return e.pending_buf[e.d_buf + 2 * e.last_lit] = t >>> 8 & 255, e.pending_buf[e.d_buf + 2 * e.last_lit + 1] = 255 & t, e.pending_buf[e.l_buf + e.last_lit] = 255 & n, e.last_lit++, t === 0 ? e.dyn_ltree[2 * n]++ : (e.matches++, t--, e.dyn_ltree[2 * (O[n] + l + 1)]++, e.dyn_dtree[2 * I(t)]++), e.last_lit === e.lit_bufsize - 1;
				}, n._tr_align = function(e) {
					R(e, 2, 3), z(e, _, T), function(e) {
						e.bi_valid === 16 ? (L(e, e.bi_buf), e.bi_buf = 0, e.bi_valid = 0) : 8 <= e.bi_valid && (e.pending_buf[e.pending++] = 255 & e.bi_buf, e.bi_buf >>= 8, e.bi_valid -= 8);
					}(e);
				};
			}, { "../utils/common": 41 }],
			53: [function(e, t, n) {
				t.exports = function() {
					this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
				};
			}, {}],
			54: [function(e, t, n) {
				(function(e) {
					(function(e, t) {
						if (!e.setImmediate) {
							var n, r, i, a, o = 1, s = {}, c = !1, l = e.document, u = Object.getPrototypeOf && Object.getPrototypeOf(e);
							u = u && u.setTimeout ? u : e, n = {}.toString.call(e.process) === "[object process]" ? function(e) {
								U.nextTick(function() {
									f(e);
								});
							} : function() {
								if (e.postMessage && !e.importScripts) {
									var t = !0, n = e.onmessage;
									return e.onmessage = function() {
										t = !1;
									}, e.postMessage("", "*"), e.onmessage = n, t;
								}
							}() ? (a = "setImmediate$" + Math.random() + "$", e.addEventListener ? e.addEventListener("message", p, !1) : e.attachEvent("onmessage", p), function(t) {
								e.postMessage(a + t, "*");
							}) : e.MessageChannel ? ((i = new MessageChannel()).port1.onmessage = function(e) {
								f(e.data);
							}, function(e) {
								i.port2.postMessage(e);
							}) : l && "onreadystatechange" in l.createElement("script") ? (r = l.documentElement, function(e) {
								var t = l.createElement("script");
								t.onreadystatechange = function() {
									f(e), t.onreadystatechange = null, r.removeChild(t), t = null;
								}, r.appendChild(t);
							}) : function(e) {
								setTimeout(f, 0, e);
							}, u.setImmediate = function(e) {
								typeof e != "function" && (e = Function("" + e));
								for (var t = Array(arguments.length - 1), r = 0; r < t.length; r++) t[r] = arguments[r + 1];
								return s[o] = {
									callback: e,
									args: t
								}, n(o), o++;
							}, u.clearImmediate = d;
						}
						function d(e) {
							delete s[e];
						}
						function f(e) {
							if (c) setTimeout(f, 0, e);
							else {
								var n = s[e];
								if (n) {
									c = !0;
									try {
										(function(e) {
											var n = e.callback, r = e.args;
											switch (r.length) {
												case 0:
													n();
													break;
												case 1:
													n(r[0]);
													break;
												case 2:
													n(r[0], r[1]);
													break;
												case 3:
													n(r[0], r[1], r[2]);
													break;
												default: n.apply(t, r);
											}
										})(n);
									} finally {
										d(e), c = !1;
									}
								}
							}
						}
						function p(t) {
							t.source === e && typeof t.data == "string" && t.data.indexOf(a) === 0 && f(+t.data.slice(a.length));
						}
					})(typeof self > "u" ? e === void 0 ? this : e : self);
				}).call(this, I === void 0 ? typeof self < "u" ? self : typeof window < "u" ? window : {} : I);
			}, {}]
		}, {}, [10])(10);
	});
})), Ts = /* @__PURE__ */ _(((e, t) => {
	var n = {
		"&": "&amp;",
		"\"": "&quot;",
		"'": "&apos;",
		"<": "&lt;",
		">": "&gt;"
	};
	function r(e) {
		return e && e.replace ? e.replace(/([&"<>'])/g, function(e, t) {
			return n[t];
		}) : e;
	}
	t.exports = r;
})), Es = /* @__PURE__ */ _(((e, t) => {
	pe();
	var n = Ts(), r = Mt().Stream, i = "    ";
	function a(e, t) {
		typeof t != "object" && (t = { indent: t });
		var n = t.stream ? new r() : null, a = "", o = !1, s = t.indent ? t.indent === !0 ? i : t.indent : "", u = !0;
		function d(e) {
			u ? U.nextTick(e) : e();
		}
		function f(e, t) {
			if (t !== void 0 && (a += t), e && !o && (n = n || new r(), o = !0), e && o) {
				var i = a;
				d(function() {
					n.emit("data", i);
				}), a = "";
			}
		}
		function p(e, t) {
			l(f, c(e, s, +!!s), t);
		}
		function m() {
			if (n) {
				var e = a;
				d(function() {
					n.emit("data", e), n.emit("end"), n.readable = !1, n.emit("close");
				});
			}
		}
		function h(e) {
			var t = {
				version: "1.0",
				encoding: e.encoding || "UTF-8"
			};
			e.standalone && (t.standalone = e.standalone), p({ "?xml": { _attr: t } }), a = a.replace("/>", "?>");
		}
		return d(function() {
			u = !1;
		}), t.declaration && h(t.declaration), e && e.forEach ? e.forEach(function(t, n) {
			var r;
			n + 1 === e.length && (r = m), p(t, r);
		}) : p(e, m), n ? (n.readable = !0, n) : a;
	}
	function o() {
		var e = { _elem: c(Array.prototype.slice.call(arguments)) };
		return e.push = function(e) {
			if (!this.append) throw Error("not assigned to a parent!");
			var t = this, n = this._elem.indent;
			l(this.append, c(e, n, this._elem.icount + +!!n), function() {
				t.append(!0);
			});
		}, e.close = function(e) {
			e !== void 0 && this.push(e), this.end && this.end();
		}, e;
	}
	function s(e, t) {
		return Array(t || 0).join(e || "");
	}
	function c(e, t, r) {
		r = r || 0;
		var i = s(t, r), a, o = e, l = !1;
		if (typeof e == "object" && (a = Object.keys(e)[0], o = e[a], o && o._elem)) return o._elem.name = a, o._elem.icount = r, o._elem.indent = t, o._elem.indents = i, o._elem.interrupt = o, o._elem;
		var d = [], f = [], p;
		function m(e) {
			Object.keys(e).forEach(function(t) {
				d.push(u(t, e[t]));
			});
		}
		switch (typeof o) {
			case "object":
				if (o === null) break;
				o._attr && m(o._attr), o._cdata && f.push(("<![CDATA[" + o._cdata).replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>"), o.forEach && (p = !1, f.push(""), o.forEach(function(e) {
					typeof e == "object" ? Object.keys(e)[0] == "_attr" ? m(e._attr) : f.push(c(e, t, r + 1)) : (f.pop(), p = !0, f.push(n(e)));
				}), p || f.push(""));
				break;
			default: f.push(n(o));
		}
		return {
			name: a,
			interrupt: l,
			attributes: d,
			content: f,
			icount: r,
			indents: i,
			indent: t
		};
	}
	function l(e, t, n) {
		if (typeof t != "object") return e(!1, t);
		var r = t.interrupt ? 1 : t.content.length;
		function i() {
			for (; t.content.length;) {
				var i = t.content.shift();
				if (i !== void 0) {
					if (a(i)) return;
					l(e, i);
				}
			}
			e(!1, (r > 1 ? t.indents : "") + (t.name ? "</" + t.name + ">" : "") + (t.indent && !n ? "\n" : "")), n && n();
		}
		function a(t) {
			return t.interrupt ? (t.interrupt.append = e, t.interrupt.end = i, t.interrupt = !1, e(!0), !0) : !1;
		}
		if (e(!1, t.indents + (t.name ? "<" + t.name : "") + (t.attributes.length ? " " + t.attributes.join(" ") : "") + (r ? t.name ? ">" : "" : t.name ? "/>" : "") + (t.indent && r > 1 ? "\n" : "")), !r) return e(!1, t.indent ? "\n" : "");
		a(t) || i();
	}
	function u(e, t) {
		return e + "=\"" + n(t) + "\"";
	}
	t.exports = a, t.exports.element = t.exports.Element = o;
})), Ds = Mt(), Os = /* @__PURE__ */ y(ws(), 1), ks = /* @__PURE__ */ y(Es(), 1), As = 0, js = 32, Ms = 32, Ns = (e, t) => {
	let n = t.replace(/-/g, "");
	if (n.length !== Ms) throw Error(`Error: Cannot extract GUID from font filename: ${t}`);
	let r = n.replace(/(..)/g, "$1 ").trim().split(" ").map((e) => parseInt(e, 16));
	r.reverse();
	let i = e.slice(As, js).map((e, t) => e ^ r[t % r.length]), a = new Uint8Array(As + i.length + Math.max(0, e.length - js));
	return a.set(e.slice(0, As)), a.set(i, As), a.set(e.slice(js), As + i.length), a;
}, Ps = class {
	format(e, t = { stack: [] }) {
		let n = e.prepForXml(t);
		if (n) return n;
		throw Error("XMLComponent did not format correctly");
	}
}, Fs = class {
	replace(e, t, n) {
		let r = e;
		return t.forEach((e, t) => {
			r = r.replace(RegExp(`{${e.fileName}}`, "g"), (n + t).toString());
		}), r;
	}
	getMediaData(e, t) {
		return t.Array.filter((t) => e.search(`{${t.fileName}}`) > 0);
	}
}, Is = class {
	replace(e, t) {
		let n = e;
		for (let e of t) n = n.replace(RegExp(`{${e.reference}-${e.instance}}`, "g"), e.numId.toString());
		return n;
	}
}, Ls = class {
	constructor() {
		w(this, "formatter", void 0), w(this, "imageReplacer", void 0), w(this, "numberingReplacer", void 0), this.formatter = new Ps(), this.imageReplacer = new Fs(), this.numberingReplacer = new Is();
	}
	compile(e, t, n = []) {
		let r = new Os.default(), i = this.xmlifyFile(e, t), a = new Map(Object.entries(i));
		for (let [, e] of a) if (Array.isArray(e)) for (let t of e) r.file(t.path, Er(t.data));
		else r.file(e.path, Er(e.data));
		for (let e of n) r.file(e.path, Er(e.data));
		for (let t of e.Media.Array) t.type === "svg" ? (r.file(`word/media/${t.fileName}`, t.data), r.file(`word/media/${t.fallback.fileName}`, t.fallback.data)) : r.file(`word/media/${t.fileName}`, t.data);
		for (let [t, { data: n, fontKey: i }] of e.FontTable.fontOptionsWithKey.entries()) r.file(`word/fonts/font${t + 1}.odttf`, Ns(n, i));
		return r;
	}
	xmlifyFile(e, t) {
		let n = e.Document.Relationships.RelationshipCount + 1, r = (0, ks.default)(this.formatter.format(e.Document.View, {
			viewWrapper: e.Document,
			file: e,
			stack: []
		}), {
			indent: t,
			declaration: {
				standalone: "yes",
				encoding: "UTF-8"
			}
		}), i = e.Comments.Relationships.RelationshipCount + 1, a = (0, ks.default)(this.formatter.format(e.Comments, {
			viewWrapper: {
				View: e.Comments,
				Relationships: e.Comments.Relationships
			},
			file: e,
			stack: []
		}), {
			indent: t,
			declaration: {
				standalone: "yes",
				encoding: "UTF-8"
			}
		}), o = e.FootNotes.Relationships.RelationshipCount + 1, s = (0, ks.default)(this.formatter.format(e.FootNotes.View, {
			viewWrapper: e.FootNotes,
			file: e,
			stack: []
		}), {
			indent: t,
			declaration: {
				standalone: "yes",
				encoding: "UTF-8"
			}
		}), c = this.imageReplacer.getMediaData(r, e.Media), l = this.imageReplacer.getMediaData(a, e.Media), u = this.imageReplacer.getMediaData(s, e.Media);
		return A(A({
			Relationships: {
				data: (c.forEach((t, r) => {
					e.Document.Relationships.addRelationship(n + r, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${t.fileName}`);
				}), e.Document.Relationships.addRelationship(e.Document.Relationships.RelationshipCount + 1, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable", "fontTable.xml"), (0, ks.default)(this.formatter.format(e.Document.Relationships, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				})),
				path: "word/_rels/document.xml.rels"
			},
			Document: {
				data: (() => {
					let t = this.imageReplacer.replace(r, c, n);
					return this.numberingReplacer.replace(t, e.Numbering.ConcreteNumbering);
				})(),
				path: "word/document.xml"
			},
			Styles: {
				data: (() => {
					let n = (0, ks.default)(this.formatter.format(e.Styles, {
						viewWrapper: e.Document,
						file: e,
						stack: []
					}), {
						indent: t,
						declaration: {
							standalone: "yes",
							encoding: "UTF-8"
						}
					});
					return this.numberingReplacer.replace(n, e.Numbering.ConcreteNumbering);
				})(),
				path: "word/styles.xml"
			},
			Properties: {
				data: (0, ks.default)(this.formatter.format(e.CoreProperties, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "docProps/core.xml"
			},
			Numbering: {
				data: (0, ks.default)(this.formatter.format(e.Numbering, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "word/numbering.xml"
			},
			FileRelationships: {
				data: (0, ks.default)(this.formatter.format(e.FileRelationships, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}),
				path: "_rels/.rels"
			},
			HeaderRelationships: e.Headers.map((n, r) => {
				let i = (0, ks.default)(this.formatter.format(n.View, {
					viewWrapper: n,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				});
				return this.imageReplacer.getMediaData(i, e.Media).forEach((e, t) => {
					n.Relationships.addRelationship(t, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${e.fileName}`);
				}), {
					data: (0, ks.default)(this.formatter.format(n.Relationships, {
						viewWrapper: n,
						file: e,
						stack: []
					}), {
						indent: t,
						declaration: { encoding: "UTF-8" }
					}),
					path: `word/_rels/header${r + 1}.xml.rels`
				};
			}),
			FooterRelationships: e.Footers.map((n, r) => {
				let i = (0, ks.default)(this.formatter.format(n.View, {
					viewWrapper: n,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				});
				return this.imageReplacer.getMediaData(i, e.Media).forEach((e, t) => {
					n.Relationships.addRelationship(t, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${e.fileName}`);
				}), {
					data: (0, ks.default)(this.formatter.format(n.Relationships, {
						viewWrapper: n,
						file: e,
						stack: []
					}), {
						indent: t,
						declaration: { encoding: "UTF-8" }
					}),
					path: `word/_rels/footer${r + 1}.xml.rels`
				};
			}),
			Headers: e.Headers.map((n, r) => {
				let i = (0, ks.default)(this.formatter.format(n.View, {
					viewWrapper: n,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}), a = this.imageReplacer.getMediaData(i, e.Media), o = this.imageReplacer.replace(i, a, 0);
				return {
					data: this.numberingReplacer.replace(o, e.Numbering.ConcreteNumbering),
					path: `word/header${r + 1}.xml`
				};
			}),
			Footers: e.Footers.map((n, r) => {
				let i = (0, ks.default)(this.formatter.format(n.View, {
					viewWrapper: n,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}), a = this.imageReplacer.getMediaData(i, e.Media), o = this.imageReplacer.replace(i, a, 0);
				return {
					data: this.numberingReplacer.replace(o, e.Numbering.ConcreteNumbering),
					path: `word/footer${r + 1}.xml`
				};
			}),
			ContentTypes: {
				data: (0, ks.default)(this.formatter.format(e.ContentTypes, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}),
				path: "[Content_Types].xml"
			},
			CustomProperties: {
				data: (0, ks.default)(this.formatter.format(e.CustomProperties, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "docProps/custom.xml"
			},
			AppProperties: {
				data: (0, ks.default)(this.formatter.format(e.AppProperties, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "docProps/app.xml"
			},
			FootNotes: {
				data: (() => {
					let t = this.imageReplacer.replace(s, u, o);
					return this.numberingReplacer.replace(t, e.Numbering.ConcreteNumbering);
				})(),
				path: "word/footnotes.xml"
			},
			FootNotesRelationships: {
				data: (u.forEach((t, n) => {
					e.FootNotes.Relationships.addRelationship(o + n, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${t.fileName}`);
				}), (0, ks.default)(this.formatter.format(e.FootNotes.Relationships, {
					viewWrapper: e.FootNotes,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				})),
				path: "word/_rels/footnotes.xml.rels"
			},
			Endnotes: {
				data: (0, ks.default)(this.formatter.format(e.Endnotes.View, {
					viewWrapper: e.Endnotes,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}),
				path: "word/endnotes.xml"
			},
			EndnotesRelationships: {
				data: (0, ks.default)(this.formatter.format(e.Endnotes.Relationships, {
					viewWrapper: e.Endnotes,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}),
				path: "word/_rels/endnotes.xml.rels"
			},
			Settings: {
				data: (0, ks.default)(this.formatter.format(e.Settings, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "word/settings.xml"
			},
			Comments: {
				data: (() => {
					let t = this.imageReplacer.replace(a, l, i);
					return this.numberingReplacer.replace(t, e.Numbering.ConcreteNumbering);
				})(),
				path: "word/comments.xml"
			},
			CommentsRelationships: {
				data: (l.forEach((t, n) => {
					e.Comments.Relationships.addRelationship(i + n, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${t.fileName}`);
				}), (0, ks.default)(this.formatter.format(e.Comments.Relationships, {
					viewWrapper: {
						View: e.Comments,
						Relationships: e.Comments.Relationships
					},
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				})),
				path: "word/_rels/comments.xml.rels"
			}
		}, e.CommentsExtended ? { CommentsExtended: {
			data: (0, ks.default)(this.formatter.format(e.CommentsExtended, {
				viewWrapper: {
					View: e.CommentsExtended,
					Relationships: e.Comments.Relationships
				},
				file: e,
				stack: []
			}), {
				indent: t,
				declaration: {
					standalone: "yes",
					encoding: "UTF-8"
				}
			}),
			path: "word/commentsExtended.xml"
		} } : {}), {}, {
			FontTable: {
				data: (0, ks.default)(this.formatter.format(e.FontTable.View, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: {
						standalone: "yes",
						encoding: "UTF-8"
					}
				}),
				path: "word/fontTable.xml"
			},
			FontTableRelationships: {
				data: (0, ks.default)(this.formatter.format(e.FontTable.Relationships, {
					viewWrapper: e.Document,
					file: e,
					stack: []
				}), {
					indent: t,
					declaration: { encoding: "UTF-8" }
				}),
				path: "word/_rels/fontTable.xml.rels"
			}
		});
	}
};
function Rs(e, t, n, r, i, a, o) {
	try {
		var s = e[a](o), c = s.value;
	} catch (e) {
		n(e);
		return;
	}
	s.done ? t(c) : Promise.resolve(c).then(r, i);
}
function zs(e) {
	return function() {
		var t = this, n = arguments;
		return new Promise(function(r, i) {
			var a = e.apply(t, n);
			function o(e) {
				Rs(a, r, i, o, s, "next", e);
			}
			function s(e) {
				Rs(a, r, i, o, s, "throw", e);
			}
			o(void 0);
		});
	};
}
var Bs = {
	NONE: "",
	WITH_2_BLANKS: "  ",
	WITH_4_BLANKS: "    ",
	WITH_TAB: "	"
}, Vs = (e) => e === !0 ? Bs.WITH_2_BLANKS : e === !1 ? void 0 : e, Hs = class e {
	static pack(e, t, n) {
		var r = this;
		return zs(function* (e, t, n, i = []) {
			return r.compiler.compile(e, Vs(n), i).generateAsync({
				type: t,
				mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
				compression: "DEFLATE"
			});
		}).apply(this, arguments);
	}
	static toString(t, n, r = []) {
		return e.pack(t, "string", n, r);
	}
	static toBuffer(t, n, r = []) {
		return e.pack(t, "nodebuffer", n, r);
	}
	static toBase64String(t, n, r = []) {
		return e.pack(t, "base64", n, r);
	}
	static toBlob(t, n, r = []) {
		return e.pack(t, "blob", n, r);
	}
	static toArrayBuffer(t, n, r = []) {
		return e.pack(t, "arraybuffer", n, r);
	}
	static toStream(e, t, n = []) {
		let r = new Ds.Stream();
		return this.compiler.compile(e, Vs(t), n).generateAsync({
			type: "nodebuffer",
			mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			compression: "DEFLATE"
		}).then((e) => {
			r.emit("data", e), r.emit("end");
		}), r;
	}
};
w(Hs, "compiler", new Ls());
var Us = new Ps(), Ws = (e) => (0, Bt.xml2js)(e, {
	compact: !1,
	captureSpacesBetweenElements: !0
}), Gs = (e) => Ws((0, ks.default)(Us.format(new $n({ text: e })))).elements[0].elements ?? [], Ks = (e) => A(A({}, e), {}, { attributes: { "xml:space": "preserve" } }), qs = (e, t) => e.elements?.filter((e) => e.name === t)[0].elements ?? [], Js = (e, t, n) => {
	let r = qs(e, "Types");
	r.some((e) => {
		var r, i;
		return e.type === "element" && e.name === "Default" && (e == null || (r = e.attributes) == null ? void 0 : r.ContentType) === t && (e == null || (i = e.attributes) == null ? void 0 : i.Extension) === n;
	}) || r.push({
		attributes: {
			ContentType: t,
			Extension: n
		},
		name: "Default",
		type: "element"
	});
}, Ys = (e) => {
	let t = parseInt(e.substring(3), 10);
	return isNaN(t) ? 0 : t;
}, Xs = (e) => qs(e, "Relationships").map((e) => {
	var t;
	return Ys(((t = e.attributes) == null || (t = t.Id) == null ? void 0 : t.toString()) ?? "");
}).reduce((e, t) => Math.max(e, t), 0) + 1, Zs = (e, t, n, r, i) => {
	let a = qs(e, "Relationships");
	return a.push({
		attributes: {
			Id: `rId${t}`,
			Type: n,
			Target: r,
			TargetMode: i
		},
		name: "Relationship",
		type: "element"
	}), a;
}, Qs = class extends Error {
	constructor(e) {
		super(`Token ${e} not found`), this.name = "TokenNotFoundError";
	}
}, $s = (e, t) => {
	for (let n = 0; n < (e.elements ?? []).length; n++) {
		let r = e.elements[n];
		if (r.type === "element" && r.name === "w:r") {
			let e = (r.elements ?? []).filter((e) => e.type === "element" && e.name === "w:t");
			for (let r of e) if (r.elements?.[0] && r.elements[0].text?.includes(t)) return n;
		}
	}
	throw new Qs(t);
}, ec = (e, t) => {
	let n = -1, r = e.elements?.map((e, r) => {
		if (n !== -1) return e;
		if (e.type === "element" && e.name === "w:t") {
			var i;
			let a = (((i = e.elements) == null || (i = i[0]) == null ? void 0 : i.text) ?? "").split(t), o = a.map((t) => A(A(A({}, e), Ks(e)), {}, { elements: Gs(t) }));
			return a.length > 1 && (n = r), o;
		}
		return e;
	}).flat() ?? [];
	return {
		left: A(A({}, JSON.parse(JSON.stringify(e))), {}, { elements: r.slice(0, n + 1) }),
		right: A(A({}, JSON.parse(JSON.stringify(e))), {}, { elements: r.slice(n + 1) })
	};
}, tc = {
	START: 0,
	MIDDLE: 1,
	END: 2
}, nc = ({ paragraphElement: e, renderedParagraph: t, originalText: n, replacementText: r }) => {
	let i = t.text.indexOf(n), a = i + n.length - 1, o = tc.START;
	for (let n of t.runs) for (let { text: t, index: s, start: c, end: l } of n.parts) switch (o) {
		case tc.START:
			if (i >= c && i <= l) {
				let u = i - c, d = Math.min(a, l) - c, f = n.text.substring(u, d + 1);
				if (f === "") continue;
				let p = t.replace(f, r);
				rc(e.elements[n.index].elements[s], p), o = tc.MIDDLE;
				continue;
			}
			break;
		case tc.MIDDLE: if (a <= l) {
			let r = t.substring(a - c + 1);
			rc(e.elements[n.index].elements[s], r);
			let i = e.elements[n.index].elements[s];
			e.elements[n.index].elements[s] = Ks(i), o = tc.END;
		} else rc(e.elements[n.index].elements[s], "");
	}
	return e;
}, rc = (e, t) => (e.elements = Gs(t), e), ic = (e) => {
	if (e.element.name !== "w:p") throw Error(`Invalid node type: ${e.element.name}`);
	if (!e.element.elements) return {
		text: "",
		runs: [],
		index: -1,
		pathToParagraph: []
	};
	let t = 0, n = e.element.elements.map((e, t) => ({
		element: e,
		i: t
	})).filter(({ element: e }) => e.name === "w:r").map(({ element: e, i: n }) => {
		let r = ac(e, n, t);
		return t += r.text.length, r;
	}).filter((e) => !!e);
	return {
		text: n.reduce((e, t) => e + t.text, ""),
		runs: n,
		index: e.index,
		pathToParagraph: oc(e)
	};
}, ac = (e, t, n) => {
	if (!e.elements) return {
		text: "",
		parts: [],
		index: -1,
		start: n,
		end: n
	};
	let r = n, i = e.elements.map((e, t) => e.name === "w:t" && e.elements && e.elements.length > 0 ? {
		text: e.elements[0].text?.toString() ?? "",
		index: t,
		start: r,
		end: (r += (e.elements[0].text?.toString() ?? "").length - 1, r)
	} : void 0).filter((e) => !!e).map((e) => e);
	return {
		text: i.reduce((e, t) => e + t.text, ""),
		parts: i,
		index: t,
		start: n,
		end: r
	};
}, oc = (e) => e.parent ? [...oc(e.parent), e.index] : [e.index], sc = (e) => e.element.elements?.map((t, n) => ({
	element: t,
	index: n,
	parent: e
})) ?? [], cc = (e) => {
	let t = [], n = [...sc({
		element: e,
		index: 0,
		parent: void 0
	})], r;
	for (; n.length > 0;) r = n.shift(), r.element.name === "w:p" && (t = [...t, ic(r)]), n.push(...sc(r));
	return t;
}, lc = (e, t) => cc(e).filter((e) => e.text.includes(t)), uc = new Ps(), dc = "ɵ", fc = ({ json: e, patch: t, patchText: n, context: r, keepOriginalStyles: i = !0 }) => {
	let a = lc(e, n);
	if (a.length === 0) return {
		element: e,
		didFindOccurrence: !1
	};
	for (let o of a) {
		let a = t.children.map((e) => Ws((0, ks.default)(uc.format(e, r)))).map((e) => e.elements[0]);
		switch (t.type) {
			case gc.DOCUMENT: {
				let t = mc(e, o.pathToParagraph), n = hc(o.pathToParagraph);
				t.elements.splice(n, 1, ...a);
				break;
			}
			case gc.PARAGRAPH:
			default: {
				let t = pc(e, o.pathToParagraph);
				nc({
					paragraphElement: t,
					renderedParagraph: o,
					originalText: n,
					replacementText: dc
				});
				let r = $s(t, dc), s = t.elements[r], { left: c, right: l } = ec(s, dc), u = a, d = l;
				if (i) {
					let e = s.elements.filter((e) => e.type === "element" && e.name === "w:rPr");
					u = a.map((t) => A(A({}, t), {}, { elements: [...e, ...t.elements ?? []] })), d = A(A({}, l), {}, { elements: [...e, ...l.elements] });
				}
				t.elements.splice(r, 1, c, ...u, d);
				break;
			}
		}
	}
	return {
		element: e,
		didFindOccurrence: !0
	};
}, pc = (e, t) => {
	let n = e;
	for (let e = 1; e < t.length; e++) {
		let r = t[e];
		n = n.elements[r];
	}
	return n;
}, mc = (e, t) => pc(e, t.slice(0, t.length - 1)), hc = (e) => e[e.length - 1], gc = {
	DOCUMENT: "file",
	PARAGRAPH: "paragraph"
}, _c = new Fs(), vc = new Uint8Array([255, 254]), yc = new Uint8Array([254, 255]), bc = (e, t) => {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return !1;
	return !0;
};
(function() {
	var e = zs(function* ({ outputType: e, data: t, patches: n, keepOriginalStyles: r, placeholderDelimiters: i = {
		start: "{{",
		end: "}}"
	}, recursive: a = !0 }) {
		let o = t instanceof Os.default ? t : yield Os.default.loadAsync(t), s = /* @__PURE__ */ new Map(), c = { Media: new bo() }, l = /* @__PURE__ */ new Map(), u = [], d = [], f = !1, p = /* @__PURE__ */ new Map();
		for (let [e, t] of Object.entries(o.files)) {
			let o = yield t.async("uint8array"), m = o.slice(0, 2);
			if (bc(m, vc) || bc(m, yc) || !e.endsWith(".xml") && !e.endsWith(".rels")) {
				p.set(e, o);
				continue;
			}
			let h = Ws(yield t.async("text"));
			if (e === "word/document.xml") {
				let e = h.elements?.find((e) => e.name === "w:document");
				if (e && e.attributes) {
					for (let t of [
						"mc",
						"wp",
						"r",
						"w15",
						"m"
					]) e.attributes[`xmlns:${t}`] = ma[t];
					e.attributes["mc:Ignorable"] = `${e.attributes["mc:Ignorable"] || ""} w15`.trim();
				}
			}
			if (e.startsWith("word/") && !e.endsWith(".xml.rels")) {
				let t = {
					file: c,
					viewWrapper: { Relationships: { addRelationship: (t, n, r, i) => {
						d.push({
							key: e,
							hyperlink: {
								id: t,
								link: r
							}
						});
					} } },
					stack: []
				};
				if (s.set(e, t), !i?.start.trim() || !i?.end.trim()) throw Error("Both start and end delimiters must be non-empty strings.");
				let { start: o, end: l } = i;
				for (let [i, s] of Object.entries(n)) {
					let n = `${o}${i}${l}`;
					for (;;) {
						let { didFindOccurrence: i } = fc({
							json: h,
							patch: A(A({}, s), {}, { children: s.children.map((t) => {
								if (t instanceof ti) {
									let n = new ei(t.options.children, Cr());
									return d.push({
										key: e,
										hyperlink: {
											id: n.linkId,
											link: t.options.link
										}
									}), n;
								}
								return t;
							}) }),
							patchText: n,
							context: t,
							keepOriginalStyles: r
						});
						if (!a || !i) break;
					}
				}
				let p = _c.getMediaData(JSON.stringify(h), t.file.Media);
				p.length > 0 && (f = !0, u.push({
					key: e,
					mediaDatas: p
				}));
			}
			l.set(e, h);
		}
		for (let { key: e, mediaDatas: t } of u) {
			let n = `word/_rels/${e.split("/").pop()}.rels`, r = l.get(n) ?? Sc();
			l.set(n, r);
			let i = Xs(r), a = _c.replace(JSON.stringify(l.get(e)), t, i);
			l.set(e, JSON.parse(a));
			for (let e = 0; e < t.length; e++) {
				let { fileName: n } = t[e];
				Zs(r, i + e, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${n}`);
			}
		}
		for (let { key: e, hyperlink: t } of d) {
			let n = `word/_rels/${e.split("/").pop()}.rels`, r = l.get(n) ?? Sc();
			l.set(n, r), Zs(r, t.id, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", t.link, Or.EXTERNAL);
		}
		if (f) {
			let e = l.get("[Content_Types].xml");
			if (!e) throw Error("Could not find content types file");
			Js(e, "image/png", "png"), Js(e, "image/jpeg", "jpeg"), Js(e, "image/jpeg", "jpg"), Js(e, "image/bmp", "bmp"), Js(e, "image/gif", "gif"), Js(e, "image/svg+xml", "svg");
		}
		let m = new Os.default();
		for (let [e, t] of l) {
			let n = xc(t);
			m.file(e, Er(n));
		}
		for (let [e, t] of p) m.file(e, t);
		for (let { data: e, fileName: t } of c.Media.Array) m.file(`word/media/${t}`, e);
		return m.generateAsync({
			type: e,
			mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			compression: "DEFLATE"
		});
	});
	return function(t) {
		return e.apply(this, arguments);
	};
})();
var xc = (e) => (0, Bt.js2xml)(e, { attributeValueFn: (e) => String(e).replace(/&(?!amp;|lt;|gt;|quot;|apos;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;") }), Sc = () => ({
	declaration: { attributes: {
		version: "1.0",
		encoding: "UTF-8",
		standalone: "yes"
	} },
	elements: [{
		type: "element",
		name: "Relationships",
		attributes: { xmlns: "http://schemas.openxmlformats.org/package/2006/relationships" },
		elements: []
	}]
});
(function() {
	var e = zs(function* ({ data: e }) {
		let t = e instanceof Os.default ? e : yield Os.default.loadAsync(e), n = /* @__PURE__ */ new Set();
		for (let [e, r] of Object.entries(t.files)) (e.endsWith(".xml") || e.endsWith(".rels")) && e.startsWith("word/") && !e.endsWith(".xml.rels") && cc(Ws(yield r.async("text"))).forEach((e) => Cc(e.text).forEach((e) => n.add(e)));
		return Array.from(n);
	});
	return function(t) {
		return e.apply(this, arguments);
	};
})();
var Cc = (e) => {
	let t = /* @__PURE__ */ RegExp("(?<=\\{\\{).+?(?=\\}\\})", "gs");
	return e.match(t) ?? [];
}, wc = /* @__PURE__ */ o(((e, t) => {
	(function(n) {
		typeof e == "object" && t !== void 0 ? t.exports = n() : typeof define == "function" && define.amd ? define([], n) : (typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : this).JSZip = n();
	})(function() {
		return function e(t, n, r) {
			function i(o, s) {
				if (!n[o]) {
					if (!t[o]) {
						var c = typeof l == "function" && l;
						if (!s && c) return c(o, !0);
						if (a) return a(o, !0);
						var u = /* @__PURE__ */ Error("Cannot find module '" + o + "'");
						throw u.code = "MODULE_NOT_FOUND", u;
					}
					var d = n[o] = { exports: {} };
					t[o][0].call(d.exports, function(e) {
						var n = t[o][1][e];
						return i(n || e);
					}, d, d.exports, e, t, n, r);
				}
				return n[o].exports;
			}
			for (var a = typeof l == "function" && l, o = 0; o < r.length; o++) i(r[o]);
			return i;
		}({
			1: [function(e, t, n) {
				var r = e("./utils"), i = e("./support"), a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
				n.encode = function(e) {
					for (var t, n, i, o, s, c, l, u = [], d = 0, f = e.length, p = f, m = r.getTypeOf(e) !== "string"; d < e.length;) p = f - d, i = m ? (t = e[d++], n = d < f ? e[d++] : 0, d < f ? e[d++] : 0) : (t = e.charCodeAt(d++), n = d < f ? e.charCodeAt(d++) : 0, d < f ? e.charCodeAt(d++) : 0), o = t >> 2, s = (3 & t) << 4 | n >> 4, c = 1 < p ? (15 & n) << 2 | i >> 6 : 64, l = 2 < p ? 63 & i : 64, u.push(a.charAt(o) + a.charAt(s) + a.charAt(c) + a.charAt(l));
					return u.join("");
				}, n.decode = function(e) {
					var t, n, r, o, s, c, l = 0, u = 0, d = "data:";
					if (e.substr(0, d.length) === d) throw Error("Invalid base64 input, it looks like a data url.");
					var f, p = 3 * (e = e.replace(/[^A-Za-z0-9+/=]/g, "")).length / 4;
					if (e.charAt(e.length - 1) === a.charAt(64) && p--, e.charAt(e.length - 2) === a.charAt(64) && p--, p % 1 != 0) throw Error("Invalid base64 input, bad content length.");
					for (f = i.uint8array ? new Uint8Array(0 | p) : Array(0 | p); l < e.length;) t = a.indexOf(e.charAt(l++)) << 2 | (o = a.indexOf(e.charAt(l++))) >> 4, n = (15 & o) << 4 | (s = a.indexOf(e.charAt(l++))) >> 2, r = (3 & s) << 6 | (c = a.indexOf(e.charAt(l++))), f[u++] = t, s !== 64 && (f[u++] = n), c !== 64 && (f[u++] = r);
					return f;
				};
			}, {
				"./support": 30,
				"./utils": 32
			}],
			2: [function(e, t, n) {
				var r = e("./external"), i = e("./stream/DataWorker"), a = e("./stream/Crc32Probe"), o = e("./stream/DataLengthProbe");
				function s(e, t, n, r, i) {
					this.compressedSize = e, this.uncompressedSize = t, this.crc32 = n, this.compression = r, this.compressedContent = i;
				}
				s.prototype = {
					getContentWorker: function() {
						var e = new i(r.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new o("data_length")), t = this;
						return e.on("end", function() {
							if (this.streamInfo.data_length !== t.uncompressedSize) throw Error("Bug : uncompressed data size mismatch");
						}), e;
					},
					getCompressedWorker: function() {
						return new i(r.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize", this.compressedSize).withStreamInfo("uncompressedSize", this.uncompressedSize).withStreamInfo("crc32", this.crc32).withStreamInfo("compression", this.compression);
					}
				}, s.createWorkerFrom = function(e, t, n) {
					return e.pipe(new a()).pipe(new o("uncompressedSize")).pipe(t.compressWorker(n)).pipe(new o("compressedSize")).withStreamInfo("compression", t);
				}, t.exports = s;
			}, {
				"./external": 6,
				"./stream/Crc32Probe": 25,
				"./stream/DataLengthProbe": 26,
				"./stream/DataWorker": 27
			}],
			3: [function(e, t, n) {
				var r = e("./stream/GenericWorker");
				n.STORE = {
					magic: "\0\0",
					compressWorker: function() {
						return new r("STORE compression");
					},
					uncompressWorker: function() {
						return new r("STORE decompression");
					}
				}, n.DEFLATE = e("./flate");
			}, {
				"./flate": 7,
				"./stream/GenericWorker": 28
			}],
			4: [function(e, t, n) {
				var r = e("./utils"), i = function() {
					for (var e, t = [], n = 0; n < 256; n++) {
						e = n;
						for (var r = 0; r < 8; r++) e = 1 & e ? 3988292384 ^ e >>> 1 : e >>> 1;
						t[n] = e;
					}
					return t;
				}();
				t.exports = function(e, t) {
					return e !== void 0 && e.length ? r.getTypeOf(e) === "string" ? function(e, t, n, r) {
						var a = i, o = r + n;
						e ^= -1;
						for (var s = r; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t.charCodeAt(s))];
						return -1 ^ e;
					}(0 | t, e, e.length, 0) : function(e, t, n, r) {
						var a = i, o = r + n;
						e ^= -1;
						for (var s = r; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t[s])];
						return -1 ^ e;
					}(0 | t, e, e.length, 0) : 0;
				};
			}, { "./utils": 32 }],
			5: [function(e, t, n) {
				n.base64 = !1, n.binary = !1, n.dir = !1, n.createFolders = !0, n.date = null, n.compression = null, n.compressionOptions = null, n.comment = null, n.unixPermissions = null, n.dosPermissions = null;
			}, {}],
			6: [function(e, t, n) {
				var r = null;
				r = typeof Promise < "u" ? Promise : e("lie"), t.exports = { Promise: r };
			}, { lie: 37 }],
			7: [function(e, t, n) {
				var r = typeof Uint8Array < "u" && typeof Uint16Array < "u" && typeof Uint32Array < "u", i = e("pako"), a = e("./utils"), o = e("./stream/GenericWorker"), s = r ? "uint8array" : "array";
				function c(e, t) {
					o.call(this, "FlateWorker/" + e), this._pako = null, this._pakoAction = e, this._pakoOptions = t, this.meta = {};
				}
				n.magic = "\b\0", a.inherits(c, o), c.prototype.processChunk = function(e) {
					this.meta = e.meta, this._pako === null && this._createPako(), this._pako.push(a.transformTo(s, e.data), !1);
				}, c.prototype.flush = function() {
					o.prototype.flush.call(this), this._pako === null && this._createPako(), this._pako.push([], !0);
				}, c.prototype.cleanUp = function() {
					o.prototype.cleanUp.call(this), this._pako = null;
				}, c.prototype._createPako = function() {
					this._pako = new i[this._pakoAction]({
						raw: !0,
						level: this._pakoOptions.level || -1
					});
					var e = this;
					this._pako.onData = function(t) {
						e.push({
							data: t,
							meta: e.meta
						});
					};
				}, n.compressWorker = function(e) {
					return new c("Deflate", e);
				}, n.uncompressWorker = function() {
					return new c("Inflate", {});
				};
			}, {
				"./stream/GenericWorker": 28,
				"./utils": 32,
				pako: 38
			}],
			8: [function(e, t, n) {
				function r(e, t) {
					var n, r = "";
					for (n = 0; n < t; n++) r += String.fromCharCode(255 & e), e >>>= 8;
					return r;
				}
				function i(e, t, n, i, o, u) {
					var d, f, p = e.file, m = e.compression, h = u !== s.utf8encode, g = a.transformTo("string", u(p.name)), _ = a.transformTo("string", s.utf8encode(p.name)), v = p.comment, y = a.transformTo("string", u(v)), b = a.transformTo("string", s.utf8encode(v)), x = _.length !== p.name.length, S = b.length !== v.length, C = "", w = "", T = "", E = p.dir, D = p.date, O = {
						crc32: 0,
						compressedSize: 0,
						uncompressedSize: 0
					};
					t && !n || (O.crc32 = e.crc32, O.compressedSize = e.compressedSize, O.uncompressedSize = e.uncompressedSize);
					var k = 0;
					t && (k |= 8), h || !x && !S || (k |= 2048);
					var A = 0, j = 0;
					E && (A |= 16), o === "UNIX" ? (j = 798, A |= function(e, t) {
						var n = e;
						return e || (n = t ? 16893 : 33204), (65535 & n) << 16;
					}(p.unixPermissions, E)) : (j = 20, A |= function(e) {
						return 63 & (e || 0);
					}(p.dosPermissions)), d = D.getUTCHours(), d <<= 6, d |= D.getUTCMinutes(), d <<= 5, d |= D.getUTCSeconds() / 2, f = D.getUTCFullYear() - 1980, f <<= 4, f |= D.getUTCMonth() + 1, f <<= 5, f |= D.getUTCDate(), x && (w = r(1, 1) + r(c(g), 4) + _, C += "up" + r(w.length, 2) + w), S && (T = r(1, 1) + r(c(y), 4) + b, C += "uc" + r(T.length, 2) + T);
					var M = "";
					return M += "\n\0", M += r(k, 2), M += m.magic, M += r(d, 2), M += r(f, 2), M += r(O.crc32, 4), M += r(O.compressedSize, 4), M += r(O.uncompressedSize, 4), M += r(g.length, 2), M += r(C.length, 2), {
						fileRecord: l.LOCAL_FILE_HEADER + M + g + C,
						dirRecord: l.CENTRAL_FILE_HEADER + r(j, 2) + M + r(y.length, 2) + "\0\0\0\0" + r(A, 4) + r(i, 4) + g + C + y
					};
				}
				var a = e("../utils"), o = e("../stream/GenericWorker"), s = e("../utf8"), c = e("../crc32"), l = e("../signature");
				function u(e, t, n, r) {
					o.call(this, "ZipFileWorker"), this.bytesWritten = 0, this.zipComment = t, this.zipPlatform = n, this.encodeFileName = r, this.streamFiles = e, this.accumulate = !1, this.contentBuffer = [], this.dirRecords = [], this.currentSourceOffset = 0, this.entriesCount = 0, this.currentFile = null, this._sources = [];
				}
				a.inherits(u, o), u.prototype.push = function(e) {
					var t = e.meta.percent || 0, n = this.entriesCount, r = this._sources.length;
					this.accumulate ? this.contentBuffer.push(e) : (this.bytesWritten += e.data.length, o.prototype.push.call(this, {
						data: e.data,
						meta: {
							currentFile: this.currentFile,
							percent: n ? (t + 100 * (n - r - 1)) / n : 100
						}
					}));
				}, u.prototype.openedSource = function(e) {
					this.currentSourceOffset = this.bytesWritten, this.currentFile = e.file.name;
					var t = this.streamFiles && !e.file.dir;
					if (t) {
						var n = i(e, t, !1, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
						this.push({
							data: n.fileRecord,
							meta: { percent: 0 }
						});
					} else this.accumulate = !0;
				}, u.prototype.closedSource = function(e) {
					this.accumulate = !1;
					var t = this.streamFiles && !e.file.dir, n = i(e, t, !0, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
					if (this.dirRecords.push(n.dirRecord), t) this.push({
						data: function(e) {
							return l.DATA_DESCRIPTOR + r(e.crc32, 4) + r(e.compressedSize, 4) + r(e.uncompressedSize, 4);
						}(e),
						meta: { percent: 100 }
					});
					else for (this.push({
						data: n.fileRecord,
						meta: { percent: 0 }
					}); this.contentBuffer.length;) this.push(this.contentBuffer.shift());
					this.currentFile = null;
				}, u.prototype.flush = function() {
					for (var e = this.bytesWritten, t = 0; t < this.dirRecords.length; t++) this.push({
						data: this.dirRecords[t],
						meta: { percent: 100 }
					});
					var n = this.bytesWritten - e, i = function(e, t, n, i, o) {
						var s = a.transformTo("string", o(i));
						return l.CENTRAL_DIRECTORY_END + "\0\0\0\0" + r(e, 2) + r(e, 2) + r(t, 4) + r(n, 4) + r(s.length, 2) + s;
					}(this.dirRecords.length, n, e, this.zipComment, this.encodeFileName);
					this.push({
						data: i,
						meta: { percent: 100 }
					});
				}, u.prototype.prepareNextSource = function() {
					this.previous = this._sources.shift(), this.openedSource(this.previous.streamInfo), this.isPaused ? this.previous.pause() : this.previous.resume();
				}, u.prototype.registerPrevious = function(e) {
					this._sources.push(e);
					var t = this;
					return e.on("data", function(e) {
						t.processChunk(e);
					}), e.on("end", function() {
						t.closedSource(t.previous.streamInfo), t._sources.length ? t.prepareNextSource() : t.end();
					}), e.on("error", function(e) {
						t.error(e);
					}), this;
				}, u.prototype.resume = function() {
					return !!o.prototype.resume.call(this) && (!this.previous && this._sources.length ? (this.prepareNextSource(), !0) : this.previous || this._sources.length || this.generatedError ? void 0 : (this.end(), !0));
				}, u.prototype.error = function(e) {
					var t = this._sources;
					if (!o.prototype.error.call(this, e)) return !1;
					for (var n = 0; n < t.length; n++) try {
						t[n].error(e);
					} catch {}
					return !0;
				}, u.prototype.lock = function() {
					o.prototype.lock.call(this);
					for (var e = this._sources, t = 0; t < e.length; t++) e[t].lock();
				}, t.exports = u;
			}, {
				"../crc32": 4,
				"../signature": 23,
				"../stream/GenericWorker": 28,
				"../utf8": 31,
				"../utils": 32
			}],
			9: [function(e, t, n) {
				var r = e("../compressions"), i = e("./ZipFileWorker");
				n.generateWorker = function(e, t, n) {
					var a = new i(t.streamFiles, n, t.platform, t.encodeFileName), o = 0;
					try {
						e.forEach(function(e, n) {
							o++;
							var i = function(e, t) {
								var n = e || t, i = r[n];
								if (!i) throw Error(n + " is not a valid compression method !");
								return i;
							}(n.options.compression, t.compression), s = n.options.compressionOptions || t.compressionOptions || {}, c = n.dir, l = n.date;
							n._compressWorker(i, s).withStreamInfo("file", {
								name: e,
								dir: c,
								date: l,
								comment: n.comment || "",
								unixPermissions: n.unixPermissions,
								dosPermissions: n.dosPermissions
							}).pipe(a);
						}), a.entriesCount = o;
					} catch (e) {
						a.error(e);
					}
					return a;
				};
			}, {
				"../compressions": 3,
				"./ZipFileWorker": 8
			}],
			10: [function(e, t, n) {
				function r() {
					if (!(this instanceof r)) return new r();
					if (arguments.length) throw Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");
					this.files = Object.create(null), this.comment = null, this.root = "", this.clone = function() {
						var e = new r();
						for (var t in this) typeof this[t] != "function" && (e[t] = this[t]);
						return e;
					};
				}
				(r.prototype = e("./object")).loadAsync = e("./load"), r.support = e("./support"), r.defaults = e("./defaults"), r.version = "3.10.1", r.loadAsync = function(e, t) {
					return new r().loadAsync(e, t);
				}, r.external = e("./external"), t.exports = r;
			}, {
				"./defaults": 5,
				"./external": 6,
				"./load": 11,
				"./object": 15,
				"./support": 30
			}],
			11: [function(e, t, n) {
				var r = e("./utils"), i = e("./external"), a = e("./utf8"), o = e("./zipEntries"), s = e("./stream/Crc32Probe"), c = e("./nodejsUtils");
				function l(e) {
					return new i.Promise(function(t, n) {
						var r = e.decompressed.getContentWorker().pipe(new s());
						r.on("error", function(e) {
							n(e);
						}).on("end", function() {
							r.streamInfo.crc32 === e.decompressed.crc32 ? t() : n(/* @__PURE__ */ Error("Corrupted zip : CRC32 mismatch"));
						}).resume();
					});
				}
				t.exports = function(e, t) {
					var n = this;
					return t = r.extend(t || {}, {
						base64: !1,
						checkCRC32: !1,
						optimizedBinaryString: !1,
						createFolders: !1,
						decodeFileName: a.utf8decode
					}), c.isNode && c.isStream(e) ? i.Promise.reject(/* @__PURE__ */ Error("JSZip can't accept a stream when loading a zip file.")) : r.prepareContent("the loaded zip file", e, !0, t.optimizedBinaryString, t.base64).then(function(e) {
						var n = new o(t);
						return n.load(e), n;
					}).then(function(e) {
						var n = [i.Promise.resolve(e)], r = e.files;
						if (t.checkCRC32) for (var a = 0; a < r.length; a++) n.push(l(r[a]));
						return i.Promise.all(n);
					}).then(function(e) {
						for (var i = e.shift(), a = i.files, o = 0; o < a.length; o++) {
							var s = a[o], c = s.fileNameStr, l = r.resolve(s.fileNameStr);
							n.file(l, s.decompressed, {
								binary: !0,
								optimizedBinaryString: !0,
								date: s.date,
								dir: s.dir,
								comment: s.fileCommentStr.length ? s.fileCommentStr : null,
								unixPermissions: s.unixPermissions,
								dosPermissions: s.dosPermissions,
								createFolders: t.createFolders
							}), s.dir || (n.file(l).unsafeOriginalName = c);
						}
						return i.zipComment.length && (n.comment = i.zipComment), n;
					});
				};
			}, {
				"./external": 6,
				"./nodejsUtils": 14,
				"./stream/Crc32Probe": 25,
				"./utf8": 31,
				"./utils": 32,
				"./zipEntries": 33
			}],
			12: [function(e, t, n) {
				var r = e("../utils"), i = e("../stream/GenericWorker");
				function a(e, t) {
					i.call(this, "Nodejs stream input adapter for " + e), this._upstreamEnded = !1, this._bindStream(t);
				}
				r.inherits(a, i), a.prototype._bindStream = function(e) {
					var t = this;
					(this._stream = e).pause(), e.on("data", function(e) {
						t.push({
							data: e,
							meta: { percent: 0 }
						});
					}).on("error", function(e) {
						t.isPaused ? this.generatedError = e : t.error(e);
					}).on("end", function() {
						t.isPaused ? t._upstreamEnded = !0 : t.end();
					});
				}, a.prototype.pause = function() {
					return !!i.prototype.pause.call(this) && (this._stream.pause(), !0);
				}, a.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (this._upstreamEnded ? this.end() : this._stream.resume(), !0);
				}, t.exports = a;
			}, {
				"../stream/GenericWorker": 28,
				"../utils": 32
			}],
			13: [function(e, t, n) {
				var r = e("readable-stream").Readable;
				function i(e, t, n) {
					r.call(this, t), this._helper = e;
					var i = this;
					e.on("data", function(e, t) {
						i.push(e) || i._helper.pause(), n && n(t);
					}).on("error", function(e) {
						i.emit("error", e);
					}).on("end", function() {
						i.push(null);
					});
				}
				e("../utils").inherits(i, r), i.prototype._read = function() {
					this._helper.resume();
				}, t.exports = i;
			}, {
				"../utils": 32,
				"readable-stream": 16
			}],
			14: [function(e, t, n) {
				t.exports = {
					isNode: typeof Buffer < "u",
					newBufferFrom: function(e, t) {
						if (Buffer.from && Buffer.from !== Uint8Array.from) return Buffer.from(e, t);
						if (typeof e == "number") throw Error("The \"data\" argument must not be a number");
						return new Buffer(e, t);
					},
					allocBuffer: function(e) {
						if (Buffer.alloc) return Buffer.alloc(e);
						var t = new Buffer(e);
						return t.fill(0), t;
					},
					isBuffer: function(e) {
						return Buffer.isBuffer(e);
					},
					isStream: function(e) {
						return e && typeof e.on == "function" && typeof e.pause == "function" && typeof e.resume == "function";
					}
				};
			}, {}],
			15: [function(e, t, n) {
				function r(e, t, n) {
					var r, i = a.getTypeOf(t), s = a.extend(n || {}, c);
					s.date = s.date || /* @__PURE__ */ new Date(), s.compression !== null && (s.compression = s.compression.toUpperCase()), typeof s.unixPermissions == "string" && (s.unixPermissions = parseInt(s.unixPermissions, 8)), s.unixPermissions && 16384 & s.unixPermissions && (s.dir = !0), s.dosPermissions && 16 & s.dosPermissions && (s.dir = !0), s.dir && (e = h(e)), s.createFolders && (r = m(e)) && g.call(this, r, !0);
					var d = i === "string" && !1 === s.binary && !1 === s.base64;
					n && n.binary !== void 0 || (s.binary = !d), (t instanceof l && t.uncompressedSize === 0 || s.dir || !t || t.length === 0) && (s.base64 = !1, s.binary = !0, t = "", s.compression = "STORE", i = "string");
					var _ = null;
					_ = t instanceof l || t instanceof o ? t : f.isNode && f.isStream(t) ? new p(e, t) : a.prepareContent(e, t, s.binary, s.optimizedBinaryString, s.base64);
					var v = new u(e, _, s);
					this.files[e] = v;
				}
				var i = e("./utf8"), a = e("./utils"), o = e("./stream/GenericWorker"), s = e("./stream/StreamHelper"), c = e("./defaults"), l = e("./compressedObject"), u = e("./zipObject"), d = e("./generate"), f = e("./nodejsUtils"), p = e("./nodejs/NodejsStreamInputAdapter"), m = function(e) {
					e.slice(-1) === "/" && (e = e.substring(0, e.length - 1));
					var t = e.lastIndexOf("/");
					return 0 < t ? e.substring(0, t) : "";
				}, h = function(e) {
					return e.slice(-1) !== "/" && (e += "/"), e;
				}, g = function(e, t) {
					return t = t === void 0 ? c.createFolders : t, e = h(e), this.files[e] || r.call(this, e, null, {
						dir: !0,
						createFolders: t
					}), this.files[e];
				};
				function _(e) {
					return Object.prototype.toString.call(e) === "[object RegExp]";
				}
				t.exports = {
					load: function() {
						throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					forEach: function(e) {
						var t, n, r;
						for (t in this.files) r = this.files[t], (n = t.slice(this.root.length, t.length)) && t.slice(0, this.root.length) === this.root && e(n, r);
					},
					filter: function(e) {
						var t = [];
						return this.forEach(function(n, r) {
							e(n, r) && t.push(r);
						}), t;
					},
					file: function(e, t, n) {
						if (arguments.length !== 1) return e = this.root + e, r.call(this, e, t, n), this;
						if (_(e)) {
							var i = e;
							return this.filter(function(e, t) {
								return !t.dir && i.test(e);
							});
						}
						var a = this.files[this.root + e];
						return a && !a.dir ? a : null;
					},
					folder: function(e) {
						if (!e) return this;
						if (_(e)) return this.filter(function(t, n) {
							return n.dir && e.test(t);
						});
						var t = this.root + e, n = g.call(this, t), r = this.clone();
						return r.root = n.name, r;
					},
					remove: function(e) {
						e = this.root + e;
						var t = this.files[e];
						if (t || (e.slice(-1) !== "/" && (e += "/"), t = this.files[e]), t && !t.dir) delete this.files[e];
						else for (var n = this.filter(function(t, n) {
							return n.name.slice(0, e.length) === e;
						}), r = 0; r < n.length; r++) delete this.files[n[r].name];
						return this;
					},
					generate: function() {
						throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					generateInternalStream: function(e) {
						var t, n = {};
						try {
							if ((n = a.extend(e || {}, {
								streamFiles: !1,
								compression: "STORE",
								compressionOptions: null,
								type: "",
								platform: "DOS",
								comment: null,
								mimeType: "application/zip",
								encodeFileName: i.utf8encode
							})).type = n.type.toLowerCase(), n.compression = n.compression.toUpperCase(), n.type === "binarystring" && (n.type = "string"), !n.type) throw Error("No output type specified.");
							a.checkSupport(n.type), n.platform !== "darwin" && n.platform !== "freebsd" && n.platform !== "linux" && n.platform !== "sunos" || (n.platform = "UNIX"), n.platform === "win32" && (n.platform = "DOS");
							var r = n.comment || this.comment || "";
							t = d.generateWorker(this, n, r);
						} catch (e) {
							(t = new o("error")).error(e);
						}
						return new s(t, n.type || "string", n.mimeType);
					},
					generateAsync: function(e, t) {
						return this.generateInternalStream(e).accumulate(t);
					},
					generateNodeStream: function(e, t) {
						return (e = e || {}).type || (e.type = "nodebuffer"), this.generateInternalStream(e).toNodejsStream(t);
					}
				};
			}, {
				"./compressedObject": 2,
				"./defaults": 5,
				"./generate": 9,
				"./nodejs/NodejsStreamInputAdapter": 12,
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31,
				"./utils": 32,
				"./zipObject": 35
			}],
			16: [function(e, t, n) {
				t.exports = e("stream");
			}, { stream: void 0 }],
			17: [function(e, t, n) {
				var r = e("./DataReader");
				function i(e) {
					r.call(this, e);
					for (var t = 0; t < this.data.length; t++) e[t] = 255 & e[t];
				}
				e("../utils").inherits(i, r), i.prototype.byteAt = function(e) {
					return this.data[this.zero + e];
				}, i.prototype.lastIndexOfSignature = function(e) {
					for (var t = e.charCodeAt(0), n = e.charCodeAt(1), r = e.charCodeAt(2), i = e.charCodeAt(3), a = this.length - 4; 0 <= a; --a) if (this.data[a] === t && this.data[a + 1] === n && this.data[a + 2] === r && this.data[a + 3] === i) return a - this.zero;
					return -1;
				}, i.prototype.readAndCheckSignature = function(e) {
					var t = e.charCodeAt(0), n = e.charCodeAt(1), r = e.charCodeAt(2), i = e.charCodeAt(3), a = this.readData(4);
					return t === a[0] && n === a[1] && r === a[2] && i === a[3];
				}, i.prototype.readData = function(e) {
					if (this.checkOffset(e), e === 0) return [];
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			18: [function(e, t, n) {
				var r = e("../utils");
				function i(e) {
					this.data = e, this.length = e.length, this.index = 0, this.zero = 0;
				}
				i.prototype = {
					checkOffset: function(e) {
						this.checkIndex(this.index + e);
					},
					checkIndex: function(e) {
						if (this.length < this.zero + e || e < 0) throw Error("End of data reached (data length = " + this.length + ", asked index = " + e + "). Corrupted zip ?");
					},
					setIndex: function(e) {
						this.checkIndex(e), this.index = e;
					},
					skip: function(e) {
						this.setIndex(this.index + e);
					},
					byteAt: function() {},
					readInt: function(e) {
						var t, n = 0;
						for (this.checkOffset(e), t = this.index + e - 1; t >= this.index; t--) n = (n << 8) + this.byteAt(t);
						return this.index += e, n;
					},
					readString: function(e) {
						return r.transformTo("string", this.readData(e));
					},
					readData: function() {},
					lastIndexOfSignature: function() {},
					readAndCheckSignature: function() {},
					readDate: function() {
						var e = this.readInt(4);
						return new Date(Date.UTC(1980 + (e >> 25 & 127), (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (31 & e) << 1));
					}
				}, t.exports = i;
			}, { "../utils": 32 }],
			19: [function(e, t, n) {
				var r = e("./Uint8ArrayReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.readData = function(e) {
					this.checkOffset(e);
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./Uint8ArrayReader": 21
			}],
			20: [function(e, t, n) {
				var r = e("./DataReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.byteAt = function(e) {
					return this.data.charCodeAt(this.zero + e);
				}, i.prototype.lastIndexOfSignature = function(e) {
					return this.data.lastIndexOf(e) - this.zero;
				}, i.prototype.readAndCheckSignature = function(e) {
					return e === this.readData(4);
				}, i.prototype.readData = function(e) {
					this.checkOffset(e);
					var t = this.data.slice(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			21: [function(e, t, n) {
				var r = e("./ArrayReader");
				function i(e) {
					r.call(this, e);
				}
				e("../utils").inherits(i, r), i.prototype.readData = function(e) {
					if (this.checkOffset(e), e === 0) return /* @__PURE__ */ new Uint8Array();
					var t = this.data.subarray(this.zero + this.index, this.zero + this.index + e);
					return this.index += e, t;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./ArrayReader": 17
			}],
			22: [function(e, t, n) {
				var r = e("../utils"), i = e("../support"), a = e("./ArrayReader"), o = e("./StringReader"), s = e("./NodeBufferReader"), c = e("./Uint8ArrayReader");
				t.exports = function(e) {
					var t = r.getTypeOf(e);
					return r.checkSupport(t), t !== "string" || i.uint8array ? t === "nodebuffer" ? new s(e) : i.uint8array ? new c(r.transformTo("uint8array", e)) : new a(r.transformTo("array", e)) : new o(e);
				};
			}, {
				"../support": 30,
				"../utils": 32,
				"./ArrayReader": 17,
				"./NodeBufferReader": 19,
				"./StringReader": 20,
				"./Uint8ArrayReader": 21
			}],
			23: [function(e, t, n) {
				n.LOCAL_FILE_HEADER = "PK", n.CENTRAL_FILE_HEADER = "PK", n.CENTRAL_DIRECTORY_END = "PK", n.ZIP64_CENTRAL_DIRECTORY_LOCATOR = "PK\x07", n.ZIP64_CENTRAL_DIRECTORY_END = "PK", n.DATA_DESCRIPTOR = "PK\x07\b";
			}, {}],
			24: [function(e, t, n) {
				var r = e("./GenericWorker"), i = e("../utils");
				function a(e) {
					r.call(this, "ConvertWorker to " + e), this.destType = e;
				}
				i.inherits(a, r), a.prototype.processChunk = function(e) {
					this.push({
						data: i.transformTo(this.destType, e.data),
						meta: e.meta
					});
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			25: [function(e, t, n) {
				var r = e("./GenericWorker"), i = e("../crc32");
				function a() {
					r.call(this, "Crc32Probe"), this.withStreamInfo("crc32", 0);
				}
				e("../utils").inherits(a, r), a.prototype.processChunk = function(e) {
					this.streamInfo.crc32 = i(e.data, this.streamInfo.crc32 || 0), this.push(e);
				}, t.exports = a;
			}, {
				"../crc32": 4,
				"../utils": 32,
				"./GenericWorker": 28
			}],
			26: [function(e, t, n) {
				var r = e("../utils"), i = e("./GenericWorker");
				function a(e) {
					i.call(this, "DataLengthProbe for " + e), this.propName = e, this.withStreamInfo(e, 0);
				}
				r.inherits(a, i), a.prototype.processChunk = function(e) {
					if (e) {
						var t = this.streamInfo[this.propName] || 0;
						this.streamInfo[this.propName] = t + e.data.length;
					}
					i.prototype.processChunk.call(this, e);
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			27: [function(e, t, n) {
				var r = e("../utils"), i = e("./GenericWorker");
				function a(e) {
					i.call(this, "DataWorker");
					var t = this;
					this.dataIsReady = !1, this.index = 0, this.max = 0, this.data = null, this.type = "", this._tickScheduled = !1, e.then(function(e) {
						t.dataIsReady = !0, t.data = e, t.max = e && e.length || 0, t.type = r.getTypeOf(e), t.isPaused || t._tickAndRepeat();
					}, function(e) {
						t.error(e);
					});
				}
				r.inherits(a, i), a.prototype.cleanUp = function() {
					i.prototype.cleanUp.call(this), this.data = null;
				}, a.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (!this._tickScheduled && this.dataIsReady && (this._tickScheduled = !0, r.delay(this._tickAndRepeat, [], this)), !0);
				}, a.prototype._tickAndRepeat = function() {
					this._tickScheduled = !1, this.isPaused || this.isFinished || (this._tick(), this.isFinished || (r.delay(this._tickAndRepeat, [], this), this._tickScheduled = !0));
				}, a.prototype._tick = function() {
					if (this.isPaused || this.isFinished) return !1;
					var e = null, t = Math.min(this.max, this.index + 16384);
					if (this.index >= this.max) return this.end();
					switch (this.type) {
						case "string":
							e = this.data.substring(this.index, t);
							break;
						case "uint8array":
							e = this.data.subarray(this.index, t);
							break;
						case "array":
						case "nodebuffer": e = this.data.slice(this.index, t);
					}
					return this.index = t, this.push({
						data: e,
						meta: { percent: this.max ? this.index / this.max * 100 : 0 }
					});
				}, t.exports = a;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			28: [function(e, t, n) {
				function r(e) {
					this.name = e || "default", this.streamInfo = {}, this.generatedError = null, this.extraStreamInfo = {}, this.isPaused = !0, this.isFinished = !1, this.isLocked = !1, this._listeners = {
						data: [],
						end: [],
						error: []
					}, this.previous = null;
				}
				r.prototype = {
					push: function(e) {
						this.emit("data", e);
					},
					end: function() {
						if (this.isFinished) return !1;
						this.flush();
						try {
							this.emit("end"), this.cleanUp(), this.isFinished = !0;
						} catch (e) {
							this.emit("error", e);
						}
						return !0;
					},
					error: function(e) {
						return !this.isFinished && (this.isPaused ? this.generatedError = e : (this.isFinished = !0, this.emit("error", e), this.previous && this.previous.error(e), this.cleanUp()), !0);
					},
					on: function(e, t) {
						return this._listeners[e].push(t), this;
					},
					cleanUp: function() {
						this.streamInfo = this.generatedError = this.extraStreamInfo = null, this._listeners = [];
					},
					emit: function(e, t) {
						if (this._listeners[e]) for (var n = 0; n < this._listeners[e].length; n++) this._listeners[e][n].call(this, t);
					},
					pipe: function(e) {
						return e.registerPrevious(this);
					},
					registerPrevious: function(e) {
						if (this.isLocked) throw Error("The stream '" + this + "' has already been used.");
						this.streamInfo = e.streamInfo, this.mergeStreamInfo(), this.previous = e;
						var t = this;
						return e.on("data", function(e) {
							t.processChunk(e);
						}), e.on("end", function() {
							t.end();
						}), e.on("error", function(e) {
							t.error(e);
						}), this;
					},
					pause: function() {
						return !this.isPaused && !this.isFinished && (this.isPaused = !0, this.previous && this.previous.pause(), !0);
					},
					resume: function() {
						if (!this.isPaused || this.isFinished) return !1;
						var e = this.isPaused = !1;
						return this.generatedError && (this.error(this.generatedError), e = !0), this.previous && this.previous.resume(), !e;
					},
					flush: function() {},
					processChunk: function(e) {
						this.push(e);
					},
					withStreamInfo: function(e, t) {
						return this.extraStreamInfo[e] = t, this.mergeStreamInfo(), this;
					},
					mergeStreamInfo: function() {
						for (var e in this.extraStreamInfo) Object.prototype.hasOwnProperty.call(this.extraStreamInfo, e) && (this.streamInfo[e] = this.extraStreamInfo[e]);
					},
					lock: function() {
						if (this.isLocked) throw Error("The stream '" + this + "' has already been used.");
						this.isLocked = !0, this.previous && this.previous.lock();
					},
					toString: function() {
						var e = "Worker " + this.name;
						return this.previous ? this.previous + " -> " + e : e;
					}
				}, t.exports = r;
			}, {}],
			29: [function(e, t, n) {
				var r = e("../utils"), i = e("./ConvertWorker"), a = e("./GenericWorker"), o = e("../base64"), s = e("../support"), c = e("../external"), l = null;
				if (s.nodestream) try {
					l = e("../nodejs/NodejsStreamOutputAdapter");
				} catch {}
				function u(e, t) {
					return new c.Promise(function(n, i) {
						var a = [], s = e._internalType, c = e._outputType, l = e._mimeType;
						e.on("data", function(e, n) {
							a.push(e), t && t(n);
						}).on("error", function(e) {
							a = [], i(e);
						}).on("end", function() {
							try {
								n(function(e, t, n) {
									switch (e) {
										case "blob": return r.newBlob(r.transformTo("arraybuffer", t), n);
										case "base64": return o.encode(t);
										default: return r.transformTo(e, t);
									}
								}(c, function(e, t) {
									var n, r = 0, i = null, a = 0;
									for (n = 0; n < t.length; n++) a += t[n].length;
									switch (e) {
										case "string": return t.join("");
										case "array": return Array.prototype.concat.apply([], t);
										case "uint8array":
											for (i = new Uint8Array(a), n = 0; n < t.length; n++) i.set(t[n], r), r += t[n].length;
											return i;
										case "nodebuffer": return Buffer.concat(t);
										default: throw Error("concat : unsupported type '" + e + "'");
									}
								}(s, a), l));
							} catch (e) {
								i(e);
							}
							a = [];
						}).resume();
					});
				}
				function d(e, t, n) {
					var o = t;
					switch (t) {
						case "blob":
						case "arraybuffer":
							o = "uint8array";
							break;
						case "base64": o = "string";
					}
					try {
						this._internalType = o, this._outputType = t, this._mimeType = n, r.checkSupport(o), this._worker = e.pipe(new i(o)), e.lock();
					} catch (e) {
						this._worker = new a("error"), this._worker.error(e);
					}
				}
				d.prototype = {
					accumulate: function(e) {
						return u(this, e);
					},
					on: function(e, t) {
						var n = this;
						return e === "data" ? this._worker.on(e, function(e) {
							t.call(n, e.data, e.meta);
						}) : this._worker.on(e, function() {
							r.delay(t, arguments, n);
						}), this;
					},
					resume: function() {
						return r.delay(this._worker.resume, [], this._worker), this;
					},
					pause: function() {
						return this._worker.pause(), this;
					},
					toNodejsStream: function(e) {
						if (r.checkSupport("nodestream"), this._outputType !== "nodebuffer") throw Error(this._outputType + " is not supported by this method");
						return new l(this, { objectMode: this._outputType !== "nodebuffer" }, e);
					}
				}, t.exports = d;
			}, {
				"../base64": 1,
				"../external": 6,
				"../nodejs/NodejsStreamOutputAdapter": 13,
				"../support": 30,
				"../utils": 32,
				"./ConvertWorker": 24,
				"./GenericWorker": 28
			}],
			30: [function(e, t, n) {
				if (n.base64 = !0, n.array = !0, n.string = !0, n.arraybuffer = typeof ArrayBuffer < "u" && typeof Uint8Array < "u", n.nodebuffer = typeof Buffer < "u", n.uint8array = typeof Uint8Array < "u", typeof ArrayBuffer > "u") n.blob = !1;
				else {
					var r = /* @__PURE__ */ new ArrayBuffer(0);
					try {
						n.blob = new Blob([r], { type: "application/zip" }).size === 0;
					} catch {
						try {
							var i = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							i.append(r), n.blob = i.getBlob("application/zip").size === 0;
						} catch {
							n.blob = !1;
						}
					}
				}
				try {
					n.nodestream = !!e("readable-stream").Readable;
				} catch {
					n.nodestream = !1;
				}
			}, { "readable-stream": 16 }],
			31: [function(e, t, n) {
				for (var r = e("./utils"), i = e("./support"), a = e("./nodejsUtils"), o = e("./stream/GenericWorker"), s = Array(256), c = 0; c < 256; c++) s[c] = 252 <= c ? 6 : 248 <= c ? 5 : 240 <= c ? 4 : 224 <= c ? 3 : 192 <= c ? 2 : 1;
				s[254] = s[254] = 1;
				function l() {
					o.call(this, "utf-8 decode"), this.leftOver = null;
				}
				function u() {
					o.call(this, "utf-8 encode");
				}
				n.utf8encode = function(e) {
					return i.nodebuffer ? a.newBufferFrom(e, "utf-8") : function(e) {
						var t, n, r, a, o, s = e.length, c = 0;
						for (a = 0; a < s; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (r = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), a++), c += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
						for (t = i.uint8array ? new Uint8Array(c) : Array(c), a = o = 0; o < c; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (r = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (r - 56320), a++), n < 128 ? t[o++] = n : (n < 2048 ? t[o++] = 192 | n >>> 6 : (n < 65536 ? t[o++] = 224 | n >>> 12 : (t[o++] = 240 | n >>> 18, t[o++] = 128 | n >>> 12 & 63), t[o++] = 128 | n >>> 6 & 63), t[o++] = 128 | 63 & n);
						return t;
					}(e);
				}, n.utf8decode = function(e) {
					return i.nodebuffer ? r.transformTo("nodebuffer", e).toString("utf-8") : function(e) {
						var t, n, i, a, o = e.length, c = Array(2 * o);
						for (t = n = 0; t < o;) if ((i = e[t++]) < 128) c[n++] = i;
						else if (4 < (a = s[i])) c[n++] = 65533, t += a - 1;
						else {
							for (i &= a === 2 ? 31 : a === 3 ? 15 : 7; 1 < a && t < o;) i = i << 6 | 63 & e[t++], a--;
							1 < a ? c[n++] = 65533 : i < 65536 ? c[n++] = i : (i -= 65536, c[n++] = 55296 | i >> 10 & 1023, c[n++] = 56320 | 1023 & i);
						}
						return c.length !== n && (c.subarray ? c = c.subarray(0, n) : c.length = n), r.applyFromCharCode(c);
					}(e = r.transformTo(i.uint8array ? "uint8array" : "array", e));
				}, r.inherits(l, o), l.prototype.processChunk = function(e) {
					var t = r.transformTo(i.uint8array ? "uint8array" : "array", e.data);
					if (this.leftOver && this.leftOver.length) {
						if (i.uint8array) {
							var a = t;
							(t = new Uint8Array(a.length + this.leftOver.length)).set(this.leftOver, 0), t.set(a, this.leftOver.length);
						} else t = this.leftOver.concat(t);
						this.leftOver = null;
					}
					var o = function(e, t) {
						var n;
						for ((t = t || e.length) > e.length && (t = e.length), n = t - 1; 0 <= n && (192 & e[n]) == 128;) n--;
						return n < 0 || n === 0 ? t : n + s[e[n]] > t ? n : t;
					}(t), c = t;
					o !== t.length && (i.uint8array ? (c = t.subarray(0, o), this.leftOver = t.subarray(o, t.length)) : (c = t.slice(0, o), this.leftOver = t.slice(o, t.length))), this.push({
						data: n.utf8decode(c),
						meta: e.meta
					});
				}, l.prototype.flush = function() {
					this.leftOver && this.leftOver.length && (this.push({
						data: n.utf8decode(this.leftOver),
						meta: {}
					}), this.leftOver = null);
				}, n.Utf8DecodeWorker = l, r.inherits(u, o), u.prototype.processChunk = function(e) {
					this.push({
						data: n.utf8encode(e.data),
						meta: e.meta
					});
				}, n.Utf8EncodeWorker = u;
			}, {
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./support": 30,
				"./utils": 32
			}],
			32: [function(e, t, n) {
				var r = e("./support"), i = e("./base64"), a = e("./nodejsUtils"), o = e("./external");
				function s(e) {
					return e;
				}
				function c(e, t) {
					for (var n = 0; n < e.length; ++n) t[n] = 255 & e.charCodeAt(n);
					return t;
				}
				e("setimmediate"), n.newBlob = function(e, t) {
					n.checkSupport("blob");
					try {
						return new Blob([e], { type: t });
					} catch {
						try {
							var r = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							return r.append(e), r.getBlob(t);
						} catch {
							throw Error("Bug : can't construct the Blob.");
						}
					}
				};
				var l = {
					stringifyByChunk: function(e, t, n) {
						var r = [], i = 0, a = e.length;
						if (a <= n) return String.fromCharCode.apply(null, e);
						for (; i < a;) t === "array" || t === "nodebuffer" ? r.push(String.fromCharCode.apply(null, e.slice(i, Math.min(i + n, a)))) : r.push(String.fromCharCode.apply(null, e.subarray(i, Math.min(i + n, a)))), i += n;
						return r.join("");
					},
					stringifyByChar: function(e) {
						for (var t = "", n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
						return t;
					},
					applyCanBeUsed: {
						uint8array: function() {
							try {
								return r.uint8array && String.fromCharCode.apply(null, /* @__PURE__ */ new Uint8Array(1)).length === 1;
							} catch {
								return !1;
							}
						}(),
						nodebuffer: function() {
							try {
								return r.nodebuffer && String.fromCharCode.apply(null, a.allocBuffer(1)).length === 1;
							} catch {
								return !1;
							}
						}()
					}
				};
				function u(e) {
					var t = 65536, r = n.getTypeOf(e), i = !0;
					if (r === "uint8array" ? i = l.applyCanBeUsed.uint8array : r === "nodebuffer" && (i = l.applyCanBeUsed.nodebuffer), i) for (; 1 < t;) try {
						return l.stringifyByChunk(e, r, t);
					} catch {
						t = Math.floor(t / 2);
					}
					return l.stringifyByChar(e);
				}
				function d(e, t) {
					for (var n = 0; n < e.length; n++) t[n] = e[n];
					return t;
				}
				n.applyFromCharCode = u;
				var f = {};
				f.string = {
					string: s,
					array: function(e) {
						return c(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return f.string.uint8array(e).buffer;
					},
					uint8array: function(e) {
						return c(e, new Uint8Array(e.length));
					},
					nodebuffer: function(e) {
						return c(e, a.allocBuffer(e.length));
					}
				}, f.array = {
					string: u,
					array: s,
					arraybuffer: function(e) {
						return new Uint8Array(e).buffer;
					},
					uint8array: function(e) {
						return new Uint8Array(e);
					},
					nodebuffer: function(e) {
						return a.newBufferFrom(e);
					}
				}, f.arraybuffer = {
					string: function(e) {
						return u(new Uint8Array(e));
					},
					array: function(e) {
						return d(new Uint8Array(e), Array(e.byteLength));
					},
					arraybuffer: s,
					uint8array: function(e) {
						return new Uint8Array(e);
					},
					nodebuffer: function(e) {
						return a.newBufferFrom(new Uint8Array(e));
					}
				}, f.uint8array = {
					string: u,
					array: function(e) {
						return d(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return e.buffer;
					},
					uint8array: s,
					nodebuffer: function(e) {
						return a.newBufferFrom(e);
					}
				}, f.nodebuffer = {
					string: u,
					array: function(e) {
						return d(e, Array(e.length));
					},
					arraybuffer: function(e) {
						return f.nodebuffer.uint8array(e).buffer;
					},
					uint8array: function(e) {
						return d(e, new Uint8Array(e.length));
					},
					nodebuffer: s
				}, n.transformTo = function(e, t) {
					return t = t || "", e ? (n.checkSupport(e), f[n.getTypeOf(t)][e](t)) : t;
				}, n.resolve = function(e) {
					for (var t = e.split("/"), n = [], r = 0; r < t.length; r++) {
						var i = t[r];
						i === "." || i === "" && r !== 0 && r !== t.length - 1 || (i === ".." ? n.pop() : n.push(i));
					}
					return n.join("/");
				}, n.getTypeOf = function(e) {
					return typeof e == "string" ? "string" : Object.prototype.toString.call(e) === "[object Array]" ? "array" : r.nodebuffer && a.isBuffer(e) ? "nodebuffer" : r.uint8array && e instanceof Uint8Array ? "uint8array" : r.arraybuffer && e instanceof ArrayBuffer ? "arraybuffer" : void 0;
				}, n.checkSupport = function(e) {
					if (!r[e.toLowerCase()]) throw Error(e + " is not supported by this platform");
				}, n.MAX_VALUE_16BITS = 65535, n.MAX_VALUE_32BITS = -1, n.pretty = function(e) {
					var t, n, r = "";
					for (n = 0; n < (e || "").length; n++) r += "\\x" + ((t = e.charCodeAt(n)) < 16 ? "0" : "") + t.toString(16).toUpperCase();
					return r;
				}, n.delay = function(e, t, n) {
					setImmediate(function() {
						e.apply(n || null, t || []);
					});
				}, n.inherits = function(e, t) {
					function n() {}
					n.prototype = t.prototype, e.prototype = new n();
				}, n.extend = function() {
					var e, t, n = {};
					for (e = 0; e < arguments.length; e++) for (t in arguments[e]) Object.prototype.hasOwnProperty.call(arguments[e], t) && n[t] === void 0 && (n[t] = arguments[e][t]);
					return n;
				}, n.prepareContent = function(e, t, a, s, l) {
					return o.Promise.resolve(t).then(function(e) {
						return r.blob && (e instanceof Blob || ["[object File]", "[object Blob]"].indexOf(Object.prototype.toString.call(e)) !== -1) && typeof FileReader < "u" ? new o.Promise(function(t, n) {
							var r = new FileReader();
							r.onload = function(e) {
								t(e.target.result);
							}, r.onerror = function(e) {
								n(e.target.error);
							}, r.readAsArrayBuffer(e);
						}) : e;
					}).then(function(t) {
						var u = n.getTypeOf(t);
						return u ? (u === "arraybuffer" ? t = n.transformTo("uint8array", t) : u === "string" && (l ? t = i.decode(t) : a && !0 !== s && (t = function(e) {
							return c(e, r.uint8array ? new Uint8Array(e.length) : Array(e.length));
						}(t))), t) : o.Promise.reject(/* @__PURE__ */ Error("Can't read the data of '" + e + "'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?"));
					});
				};
			}, {
				"./base64": 1,
				"./external": 6,
				"./nodejsUtils": 14,
				"./support": 30,
				setimmediate: 54
			}],
			33: [function(e, t, n) {
				var r = e("./reader/readerFor"), i = e("./utils"), a = e("./signature"), o = e("./zipEntry"), s = e("./support");
				function c(e) {
					this.files = [], this.loadOptions = e;
				}
				c.prototype = {
					checkSignature: function(e) {
						if (!this.reader.readAndCheckSignature(e)) {
							this.reader.index -= 4;
							var t = this.reader.readString(4);
							throw Error("Corrupted zip or bug: unexpected signature (" + i.pretty(t) + ", expected " + i.pretty(e) + ")");
						}
					},
					isSignature: function(e, t) {
						var n = this.reader.index;
						this.reader.setIndex(e);
						var r = this.reader.readString(4) === t;
						return this.reader.setIndex(n), r;
					},
					readBlockEndOfCentral: function() {
						this.diskNumber = this.reader.readInt(2), this.diskWithCentralDirStart = this.reader.readInt(2), this.centralDirRecordsOnThisDisk = this.reader.readInt(2), this.centralDirRecords = this.reader.readInt(2), this.centralDirSize = this.reader.readInt(4), this.centralDirOffset = this.reader.readInt(4), this.zipCommentLength = this.reader.readInt(2);
						var e = this.reader.readData(this.zipCommentLength), t = s.uint8array ? "uint8array" : "array", n = i.transformTo(t, e);
						this.zipComment = this.loadOptions.decodeFileName(n);
					},
					readBlockZip64EndOfCentral: function() {
						this.zip64EndOfCentralSize = this.reader.readInt(8), this.reader.skip(4), this.diskNumber = this.reader.readInt(4), this.diskWithCentralDirStart = this.reader.readInt(4), this.centralDirRecordsOnThisDisk = this.reader.readInt(8), this.centralDirRecords = this.reader.readInt(8), this.centralDirSize = this.reader.readInt(8), this.centralDirOffset = this.reader.readInt(8), this.zip64ExtensibleData = {};
						for (var e, t, n, r = this.zip64EndOfCentralSize - 44; 0 < r;) e = this.reader.readInt(2), t = this.reader.readInt(4), n = this.reader.readData(t), this.zip64ExtensibleData[e] = {
							id: e,
							length: t,
							value: n
						};
					},
					readBlockZip64EndOfCentralLocator: function() {
						if (this.diskWithZip64CentralDirStart = this.reader.readInt(4), this.relativeOffsetEndOfZip64CentralDir = this.reader.readInt(8), this.disksCount = this.reader.readInt(4), 1 < this.disksCount) throw Error("Multi-volumes zip are not supported");
					},
					readLocalFiles: function() {
						for (var e = 0, t; e < this.files.length; e++) t = this.files[e], this.reader.setIndex(t.localHeaderOffset), this.checkSignature(a.LOCAL_FILE_HEADER), t.readLocalPart(this.reader), t.handleUTF8(), t.processAttributes();
					},
					readCentralDir: function() {
						var e;
						for (this.reader.setIndex(this.centralDirOffset); this.reader.readAndCheckSignature(a.CENTRAL_FILE_HEADER);) (e = new o({ zip64: this.zip64 }, this.loadOptions)).readCentralPart(this.reader), this.files.push(e);
						if (this.centralDirRecords !== this.files.length && this.centralDirRecords !== 0 && this.files.length === 0) throw Error("Corrupted zip or bug: expected " + this.centralDirRecords + " records in central dir, got " + this.files.length);
					},
					readEndOfCentral: function() {
						var e = this.reader.lastIndexOfSignature(a.CENTRAL_DIRECTORY_END);
						if (e < 0) throw this.isSignature(0, a.LOCAL_FILE_HEADER) ? /* @__PURE__ */ Error("Corrupted zip: can't find end of central directory") : /* @__PURE__ */ Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html");
						this.reader.setIndex(e);
						var t = e;
						if (this.checkSignature(a.CENTRAL_DIRECTORY_END), this.readBlockEndOfCentral(), this.diskNumber === i.MAX_VALUE_16BITS || this.diskWithCentralDirStart === i.MAX_VALUE_16BITS || this.centralDirRecordsOnThisDisk === i.MAX_VALUE_16BITS || this.centralDirRecords === i.MAX_VALUE_16BITS || this.centralDirSize === i.MAX_VALUE_32BITS || this.centralDirOffset === i.MAX_VALUE_32BITS) {
							if (this.zip64 = !0, (e = this.reader.lastIndexOfSignature(a.ZIP64_CENTRAL_DIRECTORY_LOCATOR)) < 0) throw Error("Corrupted zip: can't find the ZIP64 end of central directory locator");
							if (this.reader.setIndex(e), this.checkSignature(a.ZIP64_CENTRAL_DIRECTORY_LOCATOR), this.readBlockZip64EndOfCentralLocator(), !this.isSignature(this.relativeOffsetEndOfZip64CentralDir, a.ZIP64_CENTRAL_DIRECTORY_END) && (this.relativeOffsetEndOfZip64CentralDir = this.reader.lastIndexOfSignature(a.ZIP64_CENTRAL_DIRECTORY_END), this.relativeOffsetEndOfZip64CentralDir < 0)) throw Error("Corrupted zip: can't find the ZIP64 end of central directory");
							this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir), this.checkSignature(a.ZIP64_CENTRAL_DIRECTORY_END), this.readBlockZip64EndOfCentral();
						}
						var n = this.centralDirOffset + this.centralDirSize;
						this.zip64 && (n += 20, n += 12 + this.zip64EndOfCentralSize);
						var r = t - n;
						if (0 < r) this.isSignature(t, a.CENTRAL_FILE_HEADER) || (this.reader.zero = r);
						else if (r < 0) throw Error("Corrupted zip: missing " + Math.abs(r) + " bytes.");
					},
					prepareReader: function(e) {
						this.reader = r(e);
					},
					load: function(e) {
						this.prepareReader(e), this.readEndOfCentral(), this.readCentralDir(), this.readLocalFiles();
					}
				}, t.exports = c;
			}, {
				"./reader/readerFor": 22,
				"./signature": 23,
				"./support": 30,
				"./utils": 32,
				"./zipEntry": 34
			}],
			34: [function(e, t, n) {
				var r = e("./reader/readerFor"), i = e("./utils"), a = e("./compressedObject"), o = e("./crc32"), s = e("./utf8"), c = e("./compressions"), l = e("./support");
				function u(e, t) {
					this.options = e, this.loadOptions = t;
				}
				u.prototype = {
					isEncrypted: function() {
						return (1 & this.bitFlag) == 1;
					},
					useUTF8: function() {
						return (2048 & this.bitFlag) == 2048;
					},
					readLocalPart: function(e) {
						var t, n;
						if (e.skip(22), this.fileNameLength = e.readInt(2), n = e.readInt(2), this.fileName = e.readData(this.fileNameLength), e.skip(n), this.compressedSize === -1 || this.uncompressedSize === -1) throw Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");
						if ((t = function(e) {
							for (var t in c) if (Object.prototype.hasOwnProperty.call(c, t) && c[t].magic === e) return c[t];
							return null;
						}(this.compressionMethod)) === null) throw Error("Corrupted zip : compression " + i.pretty(this.compressionMethod) + " unknown (inner file : " + i.transformTo("string", this.fileName) + ")");
						this.decompressed = new a(this.compressedSize, this.uncompressedSize, this.crc32, t, e.readData(this.compressedSize));
					},
					readCentralPart: function(e) {
						this.versionMadeBy = e.readInt(2), e.skip(2), this.bitFlag = e.readInt(2), this.compressionMethod = e.readString(2), this.date = e.readDate(), this.crc32 = e.readInt(4), this.compressedSize = e.readInt(4), this.uncompressedSize = e.readInt(4);
						var t = e.readInt(2);
						if (this.extraFieldsLength = e.readInt(2), this.fileCommentLength = e.readInt(2), this.diskNumberStart = e.readInt(2), this.internalFileAttributes = e.readInt(2), this.externalFileAttributes = e.readInt(4), this.localHeaderOffset = e.readInt(4), this.isEncrypted()) throw Error("Encrypted zip are not supported");
						e.skip(t), this.readExtraFields(e), this.parseZIP64ExtraField(e), this.fileComment = e.readData(this.fileCommentLength);
					},
					processAttributes: function() {
						this.unixPermissions = null, this.dosPermissions = null;
						var e = this.versionMadeBy >> 8;
						this.dir = !!(16 & this.externalFileAttributes), e == 0 && (this.dosPermissions = 63 & this.externalFileAttributes), e == 3 && (this.unixPermissions = this.externalFileAttributes >> 16 & 65535), this.dir || this.fileNameStr.slice(-1) !== "/" || (this.dir = !0);
					},
					parseZIP64ExtraField: function() {
						if (this.extraFields[1]) {
							var e = r(this.extraFields[1].value);
							this.uncompressedSize === i.MAX_VALUE_32BITS && (this.uncompressedSize = e.readInt(8)), this.compressedSize === i.MAX_VALUE_32BITS && (this.compressedSize = e.readInt(8)), this.localHeaderOffset === i.MAX_VALUE_32BITS && (this.localHeaderOffset = e.readInt(8)), this.diskNumberStart === i.MAX_VALUE_32BITS && (this.diskNumberStart = e.readInt(4));
						}
					},
					readExtraFields: function(e) {
						var t, n, r, i = e.index + this.extraFieldsLength;
						for (this.extraFields || (this.extraFields = {}); e.index + 4 < i;) t = e.readInt(2), n = e.readInt(2), r = e.readData(n), this.extraFields[t] = {
							id: t,
							length: n,
							value: r
						};
						e.setIndex(i);
					},
					handleUTF8: function() {
						var e = l.uint8array ? "uint8array" : "array";
						if (this.useUTF8()) this.fileNameStr = s.utf8decode(this.fileName), this.fileCommentStr = s.utf8decode(this.fileComment);
						else {
							var t = this.findExtraFieldUnicodePath();
							if (t !== null) this.fileNameStr = t;
							else {
								var n = i.transformTo(e, this.fileName);
								this.fileNameStr = this.loadOptions.decodeFileName(n);
							}
							var r = this.findExtraFieldUnicodeComment();
							if (r !== null) this.fileCommentStr = r;
							else {
								var a = i.transformTo(e, this.fileComment);
								this.fileCommentStr = this.loadOptions.decodeFileName(a);
							}
						}
					},
					findExtraFieldUnicodePath: function() {
						var e = this.extraFields[28789];
						if (e) {
							var t = r(e.value);
							return t.readInt(1) === 1 && o(this.fileName) === t.readInt(4) ? s.utf8decode(t.readData(e.length - 5)) : null;
						}
						return null;
					},
					findExtraFieldUnicodeComment: function() {
						var e = this.extraFields[25461];
						if (e) {
							var t = r(e.value);
							return t.readInt(1) === 1 && o(this.fileComment) === t.readInt(4) ? s.utf8decode(t.readData(e.length - 5)) : null;
						}
						return null;
					}
				}, t.exports = u;
			}, {
				"./compressedObject": 2,
				"./compressions": 3,
				"./crc32": 4,
				"./reader/readerFor": 22,
				"./support": 30,
				"./utf8": 31,
				"./utils": 32
			}],
			35: [function(e, t, n) {
				function r(e, t, n) {
					this.name = e, this.dir = n.dir, this.date = n.date, this.comment = n.comment, this.unixPermissions = n.unixPermissions, this.dosPermissions = n.dosPermissions, this._data = t, this._dataBinary = n.binary, this.options = {
						compression: n.compression,
						compressionOptions: n.compressionOptions
					};
				}
				var i = e("./stream/StreamHelper"), a = e("./stream/DataWorker"), o = e("./utf8"), s = e("./compressedObject"), c = e("./stream/GenericWorker");
				r.prototype = {
					internalStream: function(e) {
						var t = null, n = "string";
						try {
							if (!e) throw Error("No output type specified.");
							var r = (n = e.toLowerCase()) === "string" || n === "text";
							n !== "binarystring" && n !== "text" || (n = "string"), t = this._decompressWorker();
							var a = !this._dataBinary;
							a && !r && (t = t.pipe(new o.Utf8EncodeWorker())), !a && r && (t = t.pipe(new o.Utf8DecodeWorker()));
						} catch (e) {
							(t = new c("error")).error(e);
						}
						return new i(t, n, "");
					},
					async: function(e, t) {
						return this.internalStream(e).accumulate(t);
					},
					nodeStream: function(e, t) {
						return this.internalStream(e || "nodebuffer").toNodejsStream(t);
					},
					_compressWorker: function(e, t) {
						if (this._data instanceof s && this._data.compression.magic === e.magic) return this._data.getCompressedWorker();
						var n = this._decompressWorker();
						return this._dataBinary || (n = n.pipe(new o.Utf8EncodeWorker())), s.createWorkerFrom(n, e, t);
					},
					_decompressWorker: function() {
						return this._data instanceof s ? this._data.getContentWorker() : this._data instanceof c ? this._data : new a(this._data);
					}
				};
				for (var l = [
					"asText",
					"asBinary",
					"asNodeBuffer",
					"asUint8Array",
					"asArrayBuffer"
				], u = function() {
					throw Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
				}, d = 0; d < l.length; d++) r.prototype[l[d]] = u;
				t.exports = r;
			}, {
				"./compressedObject": 2,
				"./stream/DataWorker": 27,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31
			}],
			36: [function(e, t, n) {
				(function(e) {
					var n, r, i = e.MutationObserver || e.WebKitMutationObserver;
					if (i) {
						var a = 0, o = new i(u), s = e.document.createTextNode("");
						o.observe(s, { characterData: !0 }), n = function() {
							s.data = a = ++a % 2;
						};
					} else if (e.setImmediate || e.MessageChannel === void 0) n = "document" in e && "onreadystatechange" in e.document.createElement("script") ? function() {
						var t = e.document.createElement("script");
						t.onreadystatechange = function() {
							u(), t.onreadystatechange = null, t.parentNode.removeChild(t), t = null;
						}, e.document.documentElement.appendChild(t);
					} : function() {
						setTimeout(u, 0);
					};
					else {
						var c = new e.MessageChannel();
						c.port1.onmessage = u, n = function() {
							c.port2.postMessage(0);
						};
					}
					var l = [];
					function u() {
						var e, t;
						r = !0;
						for (var n = l.length; n;) {
							for (t = l, l = [], e = -1; ++e < n;) t[e]();
							n = l.length;
						}
						r = !1;
					}
					t.exports = function(e) {
						l.push(e) !== 1 || r || n();
					};
				}).call(this, typeof global < "u" ? global : typeof self < "u" ? self : typeof window < "u" ? window : {});
			}, {}],
			37: [function(e, t, n) {
				var r = e("immediate");
				function i() {}
				var a = {}, o = ["REJECTED"], s = ["FULFILLED"], c = ["PENDING"];
				function l(e) {
					if (typeof e != "function") throw TypeError("resolver must be a function");
					this.state = c, this.queue = [], this.outcome = void 0, e !== i && p(this, e);
				}
				function u(e, t, n) {
					this.promise = e, typeof t == "function" && (this.onFulfilled = t, this.callFulfilled = this.otherCallFulfilled), typeof n == "function" && (this.onRejected = n, this.callRejected = this.otherCallRejected);
				}
				function d(e, t, n) {
					r(function() {
						var r;
						try {
							r = t(n);
						} catch (t) {
							return a.reject(e, t);
						}
						r === e ? a.reject(e, /* @__PURE__ */ TypeError("Cannot resolve promise with itself")) : a.resolve(e, r);
					});
				}
				function f(e) {
					var t = e && e.then;
					if (e && (typeof e == "object" || typeof e == "function") && typeof t == "function") return function() {
						t.apply(e, arguments);
					};
				}
				function p(e, t) {
					var n = !1;
					function r(t) {
						n || (n = !0, a.reject(e, t));
					}
					function i(t) {
						n || (n = !0, a.resolve(e, t));
					}
					var o = m(function() {
						t(i, r);
					});
					o.status === "error" && r(o.value);
				}
				function m(e, t) {
					var n = {};
					try {
						n.value = e(t), n.status = "success";
					} catch (e) {
						n.status = "error", n.value = e;
					}
					return n;
				}
				(t.exports = l).prototype.finally = function(e) {
					if (typeof e != "function") return this;
					var t = this.constructor;
					return this.then(function(n) {
						return t.resolve(e()).then(function() {
							return n;
						});
					}, function(n) {
						return t.resolve(e()).then(function() {
							throw n;
						});
					});
				}, l.prototype.catch = function(e) {
					return this.then(null, e);
				}, l.prototype.then = function(e, t) {
					if (typeof e != "function" && this.state === s || typeof t != "function" && this.state === o) return this;
					var n = new this.constructor(i);
					return this.state === c ? this.queue.push(new u(n, e, t)) : d(n, this.state === s ? e : t, this.outcome), n;
				}, u.prototype.callFulfilled = function(e) {
					a.resolve(this.promise, e);
				}, u.prototype.otherCallFulfilled = function(e) {
					d(this.promise, this.onFulfilled, e);
				}, u.prototype.callRejected = function(e) {
					a.reject(this.promise, e);
				}, u.prototype.otherCallRejected = function(e) {
					d(this.promise, this.onRejected, e);
				}, a.resolve = function(e, t) {
					var n = m(f, t);
					if (n.status === "error") return a.reject(e, n.value);
					var r = n.value;
					if (r) p(e, r);
					else {
						e.state = s, e.outcome = t;
						for (var i = -1, o = e.queue.length; ++i < o;) e.queue[i].callFulfilled(t);
					}
					return e;
				}, a.reject = function(e, t) {
					e.state = o, e.outcome = t;
					for (var n = -1, r = e.queue.length; ++n < r;) e.queue[n].callRejected(t);
					return e;
				}, l.resolve = function(e) {
					return e instanceof this ? e : a.resolve(new this(i), e);
				}, l.reject = function(e) {
					var t = new this(i);
					return a.reject(t, e);
				}, l.all = function(e) {
					var t = this;
					if (Object.prototype.toString.call(e) !== "[object Array]") return this.reject(/* @__PURE__ */ TypeError("must be an array"));
					var n = e.length, r = !1;
					if (!n) return this.resolve([]);
					for (var o = Array(n), s = 0, c = -1, l = new this(i); ++c < n;) u(e[c], c);
					return l;
					function u(e, i) {
						t.resolve(e).then(function(e) {
							o[i] = e, ++s !== n || r || (r = !0, a.resolve(l, o));
						}, function(e) {
							r || (r = !0, a.reject(l, e));
						});
					}
				}, l.race = function(e) {
					var t = this;
					if (Object.prototype.toString.call(e) !== "[object Array]") return this.reject(/* @__PURE__ */ TypeError("must be an array"));
					var n = e.length, r = !1;
					if (!n) return this.resolve([]);
					for (var o = -1, s = new this(i); ++o < n;) c = e[o], t.resolve(c).then(function(e) {
						r || (r = !0, a.resolve(s, e));
					}, function(e) {
						r || (r = !0, a.reject(s, e));
					});
					var c;
					return s;
				};
			}, { immediate: 36 }],
			38: [function(e, t, n) {
				var r = {};
				(0, e("./lib/utils/common").assign)(r, e("./lib/deflate"), e("./lib/inflate"), e("./lib/zlib/constants")), t.exports = r;
			}, {
				"./lib/deflate": 39,
				"./lib/inflate": 40,
				"./lib/utils/common": 41,
				"./lib/zlib/constants": 44
			}],
			39: [function(e, t, n) {
				var r = e("./zlib/deflate"), i = e("./utils/common"), a = e("./utils/strings"), o = e("./zlib/messages"), s = e("./zlib/zstream"), c = Object.prototype.toString, l = 0, u = -1, d = 0, f = 8;
				function p(e) {
					if (!(this instanceof p)) return new p(e);
					this.options = i.assign({
						level: u,
						method: f,
						chunkSize: 16384,
						windowBits: 15,
						memLevel: 8,
						strategy: d,
						to: ""
					}, e || {});
					var t = this.options;
					t.raw && 0 < t.windowBits ? t.windowBits = -t.windowBits : t.gzip && 0 < t.windowBits && t.windowBits < 16 && (t.windowBits += 16), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new s(), this.strm.avail_out = 0;
					var n = r.deflateInit2(this.strm, t.level, t.method, t.windowBits, t.memLevel, t.strategy);
					if (n !== l) throw Error(o[n]);
					if (t.header && r.deflateSetHeader(this.strm, t.header), t.dictionary) {
						var m = typeof t.dictionary == "string" ? a.string2buf(t.dictionary) : c.call(t.dictionary) === "[object ArrayBuffer]" ? new Uint8Array(t.dictionary) : t.dictionary;
						if ((n = r.deflateSetDictionary(this.strm, m)) !== l) throw Error(o[n]);
						this._dict_set = !0;
					}
				}
				function m(e, t) {
					var n = new p(t);
					if (n.push(e, !0), n.err) throw n.msg || o[n.err];
					return n.result;
				}
				p.prototype.push = function(e, t) {
					var n, o, s = this.strm, u = this.options.chunkSize;
					if (this.ended) return !1;
					o = t === ~~t ? t : !0 === t ? 4 : 0, s.input = typeof e == "string" ? a.string2buf(e) : c.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, s.next_in = 0, s.avail_in = s.input.length;
					do {
						if (s.avail_out === 0 && (s.output = new i.Buf8(u), s.next_out = 0, s.avail_out = u), (n = r.deflate(s, o)) !== 1 && n !== l) return this.onEnd(n), !(this.ended = !0);
						s.avail_out !== 0 && (s.avail_in !== 0 || o !== 4 && o !== 2) || (this.options.to === "string" ? this.onData(a.buf2binstring(i.shrinkBuf(s.output, s.next_out))) : this.onData(i.shrinkBuf(s.output, s.next_out)));
					} while ((0 < s.avail_in || s.avail_out === 0) && n !== 1);
					return o === 4 ? (n = r.deflateEnd(this.strm), this.onEnd(n), this.ended = !0, n === l) : o !== 2 || (this.onEnd(l), !(s.avail_out = 0));
				}, p.prototype.onData = function(e) {
					this.chunks.push(e);
				}, p.prototype.onEnd = function(e) {
					e === l && (this.result = this.options.to === "string" ? this.chunks.join("") : i.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
				}, n.Deflate = p, n.deflate = m, n.deflateRaw = function(e, t) {
					return (t = t || {}).raw = !0, m(e, t);
				}, n.gzip = function(e, t) {
					return (t = t || {}).gzip = !0, m(e, t);
				};
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/deflate": 46,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			40: [function(e, t, n) {
				var r = e("./zlib/inflate"), i = e("./utils/common"), a = e("./utils/strings"), o = e("./zlib/constants"), s = e("./zlib/messages"), c = e("./zlib/zstream"), l = e("./zlib/gzheader"), u = Object.prototype.toString;
				function d(e) {
					if (!(this instanceof d)) return new d(e);
					this.options = i.assign({
						chunkSize: 16384,
						windowBits: 0,
						to: ""
					}, e || {});
					var t = this.options;
					t.raw && 0 <= t.windowBits && t.windowBits < 16 && (t.windowBits = -t.windowBits, t.windowBits === 0 && (t.windowBits = -15)), !(0 <= t.windowBits && t.windowBits < 16) || e && e.windowBits || (t.windowBits += 32), 15 < t.windowBits && t.windowBits < 48 && !(15 & t.windowBits) && (t.windowBits |= 15), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new c(), this.strm.avail_out = 0;
					var n = r.inflateInit2(this.strm, t.windowBits);
					if (n !== o.Z_OK) throw Error(s[n]);
					this.header = new l(), r.inflateGetHeader(this.strm, this.header);
				}
				function f(e, t) {
					var n = new d(t);
					if (n.push(e, !0), n.err) throw n.msg || s[n.err];
					return n.result;
				}
				d.prototype.push = function(e, t) {
					var n, s, c, l, d, f, p = this.strm, m = this.options.chunkSize, h = this.options.dictionary, g = !1;
					if (this.ended) return !1;
					s = t === ~~t ? t : !0 === t ? o.Z_FINISH : o.Z_NO_FLUSH, p.input = typeof e == "string" ? a.binstring2buf(e) : u.call(e) === "[object ArrayBuffer]" ? new Uint8Array(e) : e, p.next_in = 0, p.avail_in = p.input.length;
					do {
						if (p.avail_out === 0 && (p.output = new i.Buf8(m), p.next_out = 0, p.avail_out = m), (n = r.inflate(p, o.Z_NO_FLUSH)) === o.Z_NEED_DICT && h && (f = typeof h == "string" ? a.string2buf(h) : u.call(h) === "[object ArrayBuffer]" ? new Uint8Array(h) : h, n = r.inflateSetDictionary(this.strm, f)), n === o.Z_BUF_ERROR && !0 === g && (n = o.Z_OK, g = !1), n !== o.Z_STREAM_END && n !== o.Z_OK) return this.onEnd(n), !(this.ended = !0);
						p.next_out && (p.avail_out !== 0 && n !== o.Z_STREAM_END && (p.avail_in !== 0 || s !== o.Z_FINISH && s !== o.Z_SYNC_FLUSH) || (this.options.to === "string" ? (c = a.utf8border(p.output, p.next_out), l = p.next_out - c, d = a.buf2string(p.output, c), p.next_out = l, p.avail_out = m - l, l && i.arraySet(p.output, p.output, c, l, 0), this.onData(d)) : this.onData(i.shrinkBuf(p.output, p.next_out)))), p.avail_in === 0 && p.avail_out === 0 && (g = !0);
					} while ((0 < p.avail_in || p.avail_out === 0) && n !== o.Z_STREAM_END);
					return n === o.Z_STREAM_END && (s = o.Z_FINISH), s === o.Z_FINISH ? (n = r.inflateEnd(this.strm), this.onEnd(n), this.ended = !0, n === o.Z_OK) : s !== o.Z_SYNC_FLUSH || (this.onEnd(o.Z_OK), !(p.avail_out = 0));
				}, d.prototype.onData = function(e) {
					this.chunks.push(e);
				}, d.prototype.onEnd = function(e) {
					e === o.Z_OK && (this.result = this.options.to === "string" ? this.chunks.join("") : i.flattenChunks(this.chunks)), this.chunks = [], this.err = e, this.msg = this.strm.msg;
				}, n.Inflate = d, n.inflate = f, n.inflateRaw = function(e, t) {
					return (t = t || {}).raw = !0, f(e, t);
				}, n.ungzip = f;
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/constants": 44,
				"./zlib/gzheader": 47,
				"./zlib/inflate": 49,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			41: [function(e, t, n) {
				var r = typeof Uint8Array < "u" && typeof Uint16Array < "u" && typeof Int32Array < "u";
				n.assign = function(e) {
					for (var t = Array.prototype.slice.call(arguments, 1); t.length;) {
						var n = t.shift();
						if (n) {
							if (typeof n != "object") throw TypeError(n + "must be non-object");
							for (var r in n) n.hasOwnProperty(r) && (e[r] = n[r]);
						}
					}
					return e;
				}, n.shrinkBuf = function(e, t) {
					return e.length === t ? e : e.subarray ? e.subarray(0, t) : (e.length = t, e);
				};
				var i = {
					arraySet: function(e, t, n, r, i) {
						if (t.subarray && e.subarray) e.set(t.subarray(n, n + r), i);
						else for (var a = 0; a < r; a++) e[i + a] = t[n + a];
					},
					flattenChunks: function(e) {
						for (var t = r = 0, n = e.length, r, i, a, o; t < n; t++) r += e[t].length;
						for (o = new Uint8Array(r), t = i = 0, n = e.length; t < n; t++) a = e[t], o.set(a, i), i += a.length;
						return o;
					}
				}, a = {
					arraySet: function(e, t, n, r, i) {
						for (var a = 0; a < r; a++) e[i + a] = t[n + a];
					},
					flattenChunks: function(e) {
						return [].concat.apply([], e);
					}
				};
				n.setTyped = function(e) {
					e ? (n.Buf8 = Uint8Array, n.Buf16 = Uint16Array, n.Buf32 = Int32Array, n.assign(n, i)) : (n.Buf8 = Array, n.Buf16 = Array, n.Buf32 = Array, n.assign(n, a));
				}, n.setTyped(r);
			}, {}],
			42: [function(e, t, n) {
				var r = e("./common"), i = !0, a = !0;
				try {
					String.fromCharCode.apply(null, [0]);
				} catch {
					i = !1;
				}
				try {
					String.fromCharCode.apply(null, /* @__PURE__ */ new Uint8Array(1));
				} catch {
					a = !1;
				}
				for (var o = new r.Buf8(256), s = 0; s < 256; s++) o[s] = 252 <= s ? 6 : 248 <= s ? 5 : 240 <= s ? 4 : 224 <= s ? 3 : 192 <= s ? 2 : 1;
				function c(e, t) {
					if (t < 65537 && (e.subarray && a || !e.subarray && i)) return String.fromCharCode.apply(null, r.shrinkBuf(e, t));
					for (var n = "", o = 0; o < t; o++) n += String.fromCharCode(e[o]);
					return n;
				}
				o[254] = o[254] = 1, n.string2buf = function(e) {
					var t, n, i, a, o, s = e.length, c = 0;
					for (a = 0; a < s; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (i = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (i - 56320), a++), c += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
					for (t = new r.Buf8(c), a = o = 0; o < c; a++) (64512 & (n = e.charCodeAt(a))) == 55296 && a + 1 < s && (64512 & (i = e.charCodeAt(a + 1))) == 56320 && (n = 65536 + (n - 55296 << 10) + (i - 56320), a++), n < 128 ? t[o++] = n : (n < 2048 ? t[o++] = 192 | n >>> 6 : (n < 65536 ? t[o++] = 224 | n >>> 12 : (t[o++] = 240 | n >>> 18, t[o++] = 128 | n >>> 12 & 63), t[o++] = 128 | n >>> 6 & 63), t[o++] = 128 | 63 & n);
					return t;
				}, n.buf2binstring = function(e) {
					return c(e, e.length);
				}, n.binstring2buf = function(e) {
					for (var t = new r.Buf8(e.length), n = 0, i = t.length; n < i; n++) t[n] = e.charCodeAt(n);
					return t;
				}, n.buf2string = function(e, t) {
					var n, r, i, a, s = t || e.length, l = Array(2 * s);
					for (n = r = 0; n < s;) if ((i = e[n++]) < 128) l[r++] = i;
					else if (4 < (a = o[i])) l[r++] = 65533, n += a - 1;
					else {
						for (i &= a === 2 ? 31 : a === 3 ? 15 : 7; 1 < a && n < s;) i = i << 6 | 63 & e[n++], a--;
						1 < a ? l[r++] = 65533 : i < 65536 ? l[r++] = i : (i -= 65536, l[r++] = 55296 | i >> 10 & 1023, l[r++] = 56320 | 1023 & i);
					}
					return c(l, r);
				}, n.utf8border = function(e, t) {
					var n;
					for ((t = t || e.length) > e.length && (t = e.length), n = t - 1; 0 <= n && (192 & e[n]) == 128;) n--;
					return n < 0 || n === 0 ? t : n + o[e[n]] > t ? n : t;
				};
			}, { "./common": 41 }],
			43: [function(e, t, n) {
				t.exports = function(e, t, n, r) {
					for (var i = 65535 & e, a = e >>> 16 & 65535, o = 0; n !== 0;) {
						for (n -= o = 2e3 < n ? 2e3 : n; a = a + (i = i + t[r++] | 0) | 0, --o;);
						i %= 65521, a %= 65521;
					}
					return i | a << 16;
				};
			}, {}],
			44: [function(e, t, n) {
				t.exports = {
					Z_NO_FLUSH: 0,
					Z_PARTIAL_FLUSH: 1,
					Z_SYNC_FLUSH: 2,
					Z_FULL_FLUSH: 3,
					Z_FINISH: 4,
					Z_BLOCK: 5,
					Z_TREES: 6,
					Z_OK: 0,
					Z_STREAM_END: 1,
					Z_NEED_DICT: 2,
					Z_ERRNO: -1,
					Z_STREAM_ERROR: -2,
					Z_DATA_ERROR: -3,
					Z_BUF_ERROR: -5,
					Z_NO_COMPRESSION: 0,
					Z_BEST_SPEED: 1,
					Z_BEST_COMPRESSION: 9,
					Z_DEFAULT_COMPRESSION: -1,
					Z_FILTERED: 1,
					Z_HUFFMAN_ONLY: 2,
					Z_RLE: 3,
					Z_FIXED: 4,
					Z_DEFAULT_STRATEGY: 0,
					Z_BINARY: 0,
					Z_TEXT: 1,
					Z_UNKNOWN: 2,
					Z_DEFLATED: 8
				};
			}, {}],
			45: [function(e, t, n) {
				var r = function() {
					for (var e, t = [], n = 0; n < 256; n++) {
						e = n;
						for (var r = 0; r < 8; r++) e = 1 & e ? 3988292384 ^ e >>> 1 : e >>> 1;
						t[n] = e;
					}
					return t;
				}();
				t.exports = function(e, t, n, i) {
					var a = r, o = i + n;
					e ^= -1;
					for (var s = i; s < o; s++) e = e >>> 8 ^ a[255 & (e ^ t[s])];
					return -1 ^ e;
				};
			}, {}],
			46: [function(e, t, n) {
				var r, i = e("../utils/common"), a = e("./trees"), o = e("./adler32"), s = e("./crc32"), c = e("./messages"), l = 0, u = 4, d = 0, f = -2, p = -1, m = 4, h = 2, g = 8, _ = 9, v = 286, y = 30, b = 19, x = 2 * v + 1, S = 15, C = 3, w = 258, T = w + C + 1, E = 42, D = 113, O = 1, k = 2, A = 3, j = 4;
				function M(e, t) {
					return e.msg = c[t], t;
				}
				function N(e) {
					return (e << 1) - (4 < e ? 9 : 0);
				}
				function P(e) {
					for (var t = e.length; 0 <= --t;) e[t] = 0;
				}
				function F(e) {
					var t = e.state, n = t.pending;
					n > e.avail_out && (n = e.avail_out), n !== 0 && (i.arraySet(e.output, t.pending_buf, t.pending_out, n, e.next_out), e.next_out += n, t.pending_out += n, e.total_out += n, e.avail_out -= n, t.pending -= n, t.pending === 0 && (t.pending_out = 0));
				}
				function I(e, t) {
					a._tr_flush_block(e, 0 <= e.block_start ? e.block_start : -1, e.strstart - e.block_start, t), e.block_start = e.strstart, F(e.strm);
				}
				function L(e, t) {
					e.pending_buf[e.pending++] = t;
				}
				function R(e, t) {
					e.pending_buf[e.pending++] = t >>> 8 & 255, e.pending_buf[e.pending++] = 255 & t;
				}
				function z(e, t) {
					var n, r, i = e.max_chain_length, a = e.strstart, o = e.prev_length, s = e.nice_match, c = e.strstart > e.w_size - T ? e.strstart - (e.w_size - T) : 0, l = e.window, u = e.w_mask, d = e.prev, f = e.strstart + w, p = l[a + o - 1], m = l[a + o];
					e.prev_length >= e.good_match && (i >>= 2), s > e.lookahead && (s = e.lookahead);
					do
						if (l[(n = t) + o] === m && l[n + o - 1] === p && l[n] === l[a] && l[++n] === l[a + 1]) {
							a += 2, n++;
							do;
							while (l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && l[++a] === l[++n] && a < f);
							if (r = w - (f - a), a = f - w, o < r) {
								if (e.match_start = t, s <= (o = r)) break;
								p = l[a + o - 1], m = l[a + o];
							}
						}
					while ((t = d[t & u]) > c && --i != 0);
					return o <= e.lookahead ? o : e.lookahead;
				}
				function B(e) {
					var t, n, r, a, c, l, u, d, f, p, m = e.w_size;
					do {
						if (a = e.window_size - e.lookahead - e.strstart, e.strstart >= m + (m - T)) {
							for (i.arraySet(e.window, e.window, m, m, 0), e.match_start -= m, e.strstart -= m, e.block_start -= m, t = n = e.hash_size; r = e.head[--t], e.head[t] = m <= r ? r - m : 0, --n;);
							for (t = n = m; r = e.prev[--t], e.prev[t] = m <= r ? r - m : 0, --n;);
							a += m;
						}
						if (e.strm.avail_in === 0) break;
						if (l = e.strm, u = e.window, d = e.strstart + e.lookahead, f = a, p = void 0, p = l.avail_in, f < p && (p = f), n = p === 0 ? 0 : (l.avail_in -= p, i.arraySet(u, l.input, l.next_in, p, d), l.state.wrap === 1 ? l.adler = o(l.adler, u, p, d) : l.state.wrap === 2 && (l.adler = s(l.adler, u, p, d)), l.next_in += p, l.total_in += p, p), e.lookahead += n, e.lookahead + e.insert >= C) for (c = e.strstart - e.insert, e.ins_h = e.window[c], e.ins_h = (e.ins_h << e.hash_shift ^ e.window[c + 1]) & e.hash_mask; e.insert && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[c + C - 1]) & e.hash_mask, e.prev[c & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = c, c++, e.insert--, !(e.lookahead + e.insert < C)););
					} while (e.lookahead < T && e.strm.avail_in !== 0);
				}
				function ee(e, t) {
					for (var n, r;;) {
						if (e.lookahead < T) {
							if (B(e), e.lookahead < T && t === l) return O;
							if (e.lookahead === 0) break;
						}
						if (n = 0, e.lookahead >= C && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), n !== 0 && e.strstart - n <= e.w_size - T && (e.match_length = z(e, n)), e.match_length >= C) {
							if (r = a._tr_tally(e, e.strstart - e.match_start, e.match_length - C), e.lookahead -= e.match_length, e.match_length <= e.max_lazy_match && e.lookahead >= C) {
								for (e.match_length--; e.strstart++, e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart, --e.match_length != 0;);
								e.strstart++;
							} else e.strstart += e.match_length, e.match_length = 0, e.ins_h = e.window[e.strstart], e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + 1]) & e.hash_mask;
						} else r = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++;
						if (r && (I(e, !1), e.strm.avail_out === 0)) return O;
					}
					return e.insert = e.strstart < C - 1 ? e.strstart : C - 1, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
				}
				function te(e, t) {
					for (var n, r, i;;) {
						if (e.lookahead < T) {
							if (B(e), e.lookahead < T && t === l) return O;
							if (e.lookahead === 0) break;
						}
						if (n = 0, e.lookahead >= C && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), e.prev_length = e.match_length, e.prev_match = e.match_start, e.match_length = C - 1, n !== 0 && e.prev_length < e.max_lazy_match && e.strstart - n <= e.w_size - T && (e.match_length = z(e, n), e.match_length <= 5 && (e.strategy === 1 || e.match_length === C && 4096 < e.strstart - e.match_start) && (e.match_length = C - 1)), e.prev_length >= C && e.match_length <= e.prev_length) {
							for (i = e.strstart + e.lookahead - C, r = a._tr_tally(e, e.strstart - 1 - e.prev_match, e.prev_length - C), e.lookahead -= e.prev_length - 1, e.prev_length -= 2; ++e.strstart <= i && (e.ins_h = (e.ins_h << e.hash_shift ^ e.window[e.strstart + C - 1]) & e.hash_mask, n = e.prev[e.strstart & e.w_mask] = e.head[e.ins_h], e.head[e.ins_h] = e.strstart), --e.prev_length != 0;);
							if (e.match_available = 0, e.match_length = C - 1, e.strstart++, r && (I(e, !1), e.strm.avail_out === 0)) return O;
						} else if (e.match_available) {
							if ((r = a._tr_tally(e, 0, e.window[e.strstart - 1])) && I(e, !1), e.strstart++, e.lookahead--, e.strm.avail_out === 0) return O;
						} else e.match_available = 1, e.strstart++, e.lookahead--;
					}
					return e.match_available && (r = a._tr_tally(e, 0, e.window[e.strstart - 1]), e.match_available = 0), e.insert = e.strstart < C - 1 ? e.strstart : C - 1, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
				}
				function V(e, t, n, r, i) {
					this.good_length = e, this.max_lazy = t, this.nice_length = n, this.max_chain = r, this.func = i;
				}
				function ne() {
					this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = g, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new i.Buf16(2 * x), this.dyn_dtree = new i.Buf16(2 * (2 * y + 1)), this.bl_tree = new i.Buf16(2 * (2 * b + 1)), P(this.dyn_ltree), P(this.dyn_dtree), P(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new i.Buf16(S + 1), this.heap = new i.Buf16(2 * v + 1), P(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new i.Buf16(2 * v + 1), P(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
				}
				function re(e) {
					var t;
					return e && e.state ? (e.total_in = e.total_out = 0, e.data_type = h, (t = e.state).pending = 0, t.pending_out = 0, t.wrap < 0 && (t.wrap = -t.wrap), t.status = t.wrap ? E : D, e.adler = t.wrap === 2 ? 0 : 1, t.last_flush = l, a._tr_init(t), d) : M(e, f);
				}
				function ie(e) {
					var t = re(e);
					return t === d && function(e) {
						e.window_size = 2 * e.w_size, P(e.head), e.max_lazy_match = r[e.level].max_lazy, e.good_match = r[e.level].good_length, e.nice_match = r[e.level].nice_length, e.max_chain_length = r[e.level].max_chain, e.strstart = 0, e.block_start = 0, e.lookahead = 0, e.insert = 0, e.match_length = e.prev_length = C - 1, e.match_available = 0, e.ins_h = 0;
					}(e.state), t;
				}
				function ae(e, t, n, r, a, o) {
					if (!e) return f;
					var s = 1;
					if (t === p && (t = 6), r < 0 ? (s = 0, r = -r) : 15 < r && (s = 2, r -= 16), a < 1 || _ < a || n !== g || r < 8 || 15 < r || t < 0 || 9 < t || o < 0 || m < o) return M(e, f);
					r === 8 && (r = 9);
					var c = new ne();
					return (e.state = c).strm = e, c.wrap = s, c.gzhead = null, c.w_bits = r, c.w_size = 1 << c.w_bits, c.w_mask = c.w_size - 1, c.hash_bits = a + 7, c.hash_size = 1 << c.hash_bits, c.hash_mask = c.hash_size - 1, c.hash_shift = ~~((c.hash_bits + C - 1) / C), c.window = new i.Buf8(2 * c.w_size), c.head = new i.Buf16(c.hash_size), c.prev = new i.Buf16(c.w_size), c.lit_bufsize = 1 << a + 6, c.pending_buf_size = 4 * c.lit_bufsize, c.pending_buf = new i.Buf8(c.pending_buf_size), c.d_buf = 1 * c.lit_bufsize, c.l_buf = 3 * c.lit_bufsize, c.level = t, c.strategy = o, c.method = n, ie(e);
				}
				r = [
					new V(0, 0, 0, 0, function(e, t) {
						var n = 65535;
						for (n > e.pending_buf_size - 5 && (n = e.pending_buf_size - 5);;) {
							if (e.lookahead <= 1) {
								if (B(e), e.lookahead === 0 && t === l) return O;
								if (e.lookahead === 0) break;
							}
							e.strstart += e.lookahead, e.lookahead = 0;
							var r = e.block_start + n;
							if ((e.strstart === 0 || e.strstart >= r) && (e.lookahead = e.strstart - r, e.strstart = r, I(e, !1), e.strm.avail_out === 0) || e.strstart - e.block_start >= e.w_size - T && (I(e, !1), e.strm.avail_out === 0)) return O;
						}
						return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : (e.strstart > e.block_start && (I(e, !1), e.strm.avail_out), O);
					}),
					new V(4, 4, 8, 4, ee),
					new V(4, 5, 16, 8, ee),
					new V(4, 6, 32, 32, ee),
					new V(4, 4, 16, 16, te),
					new V(8, 16, 32, 32, te),
					new V(8, 16, 128, 128, te),
					new V(8, 32, 128, 256, te),
					new V(32, 128, 258, 1024, te),
					new V(32, 258, 258, 4096, te)
				], n.deflateInit = function(e, t) {
					return ae(e, t, g, 15, 8, 0);
				}, n.deflateInit2 = ae, n.deflateReset = ie, n.deflateResetKeep = re, n.deflateSetHeader = function(e, t) {
					return e && e.state && e.state.wrap === 2 ? (e.state.gzhead = t, d) : f;
				}, n.deflate = function(e, t) {
					var n, i, o, c;
					if (!e || !e.state || 5 < t || t < 0) return e ? M(e, f) : f;
					if (i = e.state, !e.output || !e.input && e.avail_in !== 0 || i.status === 666 && t !== u) return M(e, e.avail_out === 0 ? -5 : f);
					if (i.strm = e, n = i.last_flush, i.last_flush = t, i.status === E) {
						if (i.wrap === 2) e.adler = 0, L(i, 31), L(i, 139), L(i, 8), i.gzhead ? (L(i, +!!i.gzhead.text + (i.gzhead.hcrc ? 2 : 0) + (i.gzhead.extra ? 4 : 0) + (i.gzhead.name ? 8 : 0) + (i.gzhead.comment ? 16 : 0)), L(i, 255 & i.gzhead.time), L(i, i.gzhead.time >> 8 & 255), L(i, i.gzhead.time >> 16 & 255), L(i, i.gzhead.time >> 24 & 255), L(i, i.level === 9 ? 2 : 2 <= i.strategy || i.level < 2 ? 4 : 0), L(i, 255 & i.gzhead.os), i.gzhead.extra && i.gzhead.extra.length && (L(i, 255 & i.gzhead.extra.length), L(i, i.gzhead.extra.length >> 8 & 255)), i.gzhead.hcrc && (e.adler = s(e.adler, i.pending_buf, i.pending, 0)), i.gzindex = 0, i.status = 69) : (L(i, 0), L(i, 0), L(i, 0), L(i, 0), L(i, 0), L(i, i.level === 9 ? 2 : 2 <= i.strategy || i.level < 2 ? 4 : 0), L(i, 3), i.status = D);
						else {
							var p = g + (i.w_bits - 8 << 4) << 8;
							p |= (2 <= i.strategy || i.level < 2 ? 0 : i.level < 6 ? 1 : i.level === 6 ? 2 : 3) << 6, i.strstart !== 0 && (p |= 32), p += 31 - p % 31, i.status = D, R(i, p), i.strstart !== 0 && (R(i, e.adler >>> 16), R(i, 65535 & e.adler)), e.adler = 1;
						}
					}
					if (i.status === 69) {
						if (i.gzhead.extra) {
							for (o = i.pending; i.gzindex < (65535 & i.gzhead.extra.length) && (i.pending !== i.pending_buf_size || (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending !== i.pending_buf_size));) L(i, 255 & i.gzhead.extra[i.gzindex]), i.gzindex++;
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), i.gzindex === i.gzhead.extra.length && (i.gzindex = 0, i.status = 73);
						} else i.status = 73;
					}
					if (i.status === 73) {
						if (i.gzhead.name) {
							o = i.pending;
							do {
								if (i.pending === i.pending_buf_size && (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending === i.pending_buf_size)) {
									c = 1;
									break;
								}
								c = i.gzindex < i.gzhead.name.length ? 255 & i.gzhead.name.charCodeAt(i.gzindex++) : 0, L(i, c);
							} while (c !== 0);
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), c === 0 && (i.gzindex = 0, i.status = 91);
						} else i.status = 91;
					}
					if (i.status === 91) {
						if (i.gzhead.comment) {
							o = i.pending;
							do {
								if (i.pending === i.pending_buf_size && (i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), F(e), o = i.pending, i.pending === i.pending_buf_size)) {
									c = 1;
									break;
								}
								c = i.gzindex < i.gzhead.comment.length ? 255 & i.gzhead.comment.charCodeAt(i.gzindex++) : 0, L(i, c);
							} while (c !== 0);
							i.gzhead.hcrc && i.pending > o && (e.adler = s(e.adler, i.pending_buf, i.pending - o, o)), c === 0 && (i.status = 103);
						} else i.status = 103;
					}
					if (i.status === 103 && (i.gzhead.hcrc ? (i.pending + 2 > i.pending_buf_size && F(e), i.pending + 2 <= i.pending_buf_size && (L(i, 255 & e.adler), L(i, e.adler >> 8 & 255), e.adler = 0, i.status = D)) : i.status = D), i.pending !== 0) {
						if (F(e), e.avail_out === 0) return i.last_flush = -1, d;
					} else if (e.avail_in === 0 && N(t) <= N(n) && t !== u) return M(e, -5);
					if (i.status === 666 && e.avail_in !== 0) return M(e, -5);
					if (e.avail_in !== 0 || i.lookahead !== 0 || t !== l && i.status !== 666) {
						var m = i.strategy === 2 ? function(e, t) {
							for (var n;;) {
								if (e.lookahead === 0 && (B(e), e.lookahead === 0)) {
									if (t === l) return O;
									break;
								}
								if (e.match_length = 0, n = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++, n && (I(e, !1), e.strm.avail_out === 0)) return O;
							}
							return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
						}(i, t) : i.strategy === 3 ? function(e, t) {
							for (var n, r, i, o, s = e.window;;) {
								if (e.lookahead <= w) {
									if (B(e), e.lookahead <= w && t === l) return O;
									if (e.lookahead === 0) break;
								}
								if (e.match_length = 0, e.lookahead >= C && 0 < e.strstart && (r = s[i = e.strstart - 1]) === s[++i] && r === s[++i] && r === s[++i]) {
									o = e.strstart + w;
									do;
									while (r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && r === s[++i] && i < o);
									e.match_length = w - (o - i), e.match_length > e.lookahead && (e.match_length = e.lookahead);
								}
								if (e.match_length >= C ? (n = a._tr_tally(e, 1, e.match_length - C), e.lookahead -= e.match_length, e.strstart += e.match_length, e.match_length = 0) : (n = a._tr_tally(e, 0, e.window[e.strstart]), e.lookahead--, e.strstart++), n && (I(e, !1), e.strm.avail_out === 0)) return O;
							}
							return e.insert = 0, t === u ? (I(e, !0), e.strm.avail_out === 0 ? A : j) : e.last_lit && (I(e, !1), e.strm.avail_out === 0) ? O : k;
						}(i, t) : r[i.level].func(i, t);
						if (m !== A && m !== j || (i.status = 666), m === O || m === A) return e.avail_out === 0 && (i.last_flush = -1), d;
						if (m === k && (t === 1 ? a._tr_align(i) : t !== 5 && (a._tr_stored_block(i, 0, 0, !1), t === 3 && (P(i.head), i.lookahead === 0 && (i.strstart = 0, i.block_start = 0, i.insert = 0))), F(e), e.avail_out === 0)) return i.last_flush = -1, d;
					}
					return t === u ? i.wrap <= 0 ? 1 : (i.wrap === 2 ? (L(i, 255 & e.adler), L(i, e.adler >> 8 & 255), L(i, e.adler >> 16 & 255), L(i, e.adler >> 24 & 255), L(i, 255 & e.total_in), L(i, e.total_in >> 8 & 255), L(i, e.total_in >> 16 & 255), L(i, e.total_in >> 24 & 255)) : (R(i, e.adler >>> 16), R(i, 65535 & e.adler)), F(e), 0 < i.wrap && (i.wrap = -i.wrap), i.pending === 0 ? 1 : d) : d;
				}, n.deflateEnd = function(e) {
					var t;
					return e && e.state ? (t = e.state.status) !== E && t !== 69 && t !== 73 && t !== 91 && t !== 103 && t !== D && t !== 666 ? M(e, f) : (e.state = null, t === D ? M(e, -3) : d) : f;
				}, n.deflateSetDictionary = function(e, t) {
					var n, r, a, s, c, l, u, p, m = t.length;
					if (!e || !e.state || (s = (n = e.state).wrap) === 2 || s === 1 && n.status !== E || n.lookahead) return f;
					for (s === 1 && (e.adler = o(e.adler, t, m, 0)), n.wrap = 0, m >= n.w_size && (s === 0 && (P(n.head), n.strstart = 0, n.block_start = 0, n.insert = 0), p = new i.Buf8(n.w_size), i.arraySet(p, t, m - n.w_size, n.w_size, 0), t = p, m = n.w_size), c = e.avail_in, l = e.next_in, u = e.input, e.avail_in = m, e.next_in = 0, e.input = t, B(n); n.lookahead >= C;) {
						for (r = n.strstart, a = n.lookahead - (C - 1); n.ins_h = (n.ins_h << n.hash_shift ^ n.window[r + C - 1]) & n.hash_mask, n.prev[r & n.w_mask] = n.head[n.ins_h], n.head[n.ins_h] = r, r++, --a;);
						n.strstart = r, n.lookahead = C - 1, B(n);
					}
					return n.strstart += n.lookahead, n.block_start = n.strstart, n.insert = n.lookahead, n.lookahead = 0, n.match_length = n.prev_length = C - 1, n.match_available = 0, e.next_in = l, e.input = u, e.avail_in = c, n.wrap = s, d;
				}, n.deflateInfo = "pako deflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./messages": 51,
				"./trees": 52
			}],
			47: [function(e, t, n) {
				t.exports = function() {
					this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = !1;
				};
			}, {}],
			48: [function(e, t, n) {
				t.exports = function(e, t) {
					var n = e.state, r = e.next_in, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T = e.input, E;
					i = r + (e.avail_in - 5), a = e.next_out, E = e.output, o = a - (t - e.avail_out), s = a + (e.avail_out - 257), c = n.dmax, l = n.wsize, u = n.whave, d = n.wnext, f = n.window, p = n.hold, m = n.bits, h = n.lencode, g = n.distcode, _ = (1 << n.lenbits) - 1, v = (1 << n.distbits) - 1;
					e: do {
						m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = h[p & _];
						t: for (;;) {
							if (p >>>= b = y >>> 24, m -= b, (b = y >>> 16 & 255) == 0) E[a++] = 65535 & y;
							else {
								if (!(16 & b)) {
									if (!(64 & b)) {
										y = h[(65535 & y) + (p & (1 << b) - 1)];
										continue t;
									}
									if (32 & b) {
										n.mode = 12;
										break e;
									}
									e.msg = "invalid literal/length code", n.mode = 30;
									break e;
								}
								x = 65535 & y, (b &= 15) && (m < b && (p += T[r++] << m, m += 8), x += p & (1 << b) - 1, p >>>= b, m -= b), m < 15 && (p += T[r++] << m, m += 8, p += T[r++] << m, m += 8), y = g[p & v];
								r: for (;;) {
									if (p >>>= b = y >>> 24, m -= b, !(16 & (b = y >>> 16 & 255))) {
										if (!(64 & b)) {
											y = g[(65535 & y) + (p & (1 << b) - 1)];
											continue r;
										}
										e.msg = "invalid distance code", n.mode = 30;
										break e;
									}
									if (S = 65535 & y, m < (b &= 15) && (p += T[r++] << m, (m += 8) < b && (p += T[r++] << m, m += 8)), c < (S += p & (1 << b) - 1)) {
										e.msg = "invalid distance too far back", n.mode = 30;
										break e;
									}
									if (p >>>= b, m -= b, (b = a - o) < S) {
										if (u < (b = S - b) && n.sane) {
											e.msg = "invalid distance too far back", n.mode = 30;
											break e;
										}
										if (w = f, (C = 0) === d) {
											if (C += l - b, b < x) {
												for (x -= b; E[a++] = f[C++], --b;);
												C = a - S, w = E;
											}
										} else if (d < b) {
											if (C += l + d - b, (b -= d) < x) {
												for (x -= b; E[a++] = f[C++], --b;);
												if (C = 0, d < x) {
													for (x -= b = d; E[a++] = f[C++], --b;);
													C = a - S, w = E;
												}
											}
										} else if (C += d - b, b < x) {
											for (x -= b; E[a++] = f[C++], --b;);
											C = a - S, w = E;
										}
										for (; 2 < x;) E[a++] = w[C++], E[a++] = w[C++], E[a++] = w[C++], x -= 3;
										x && (E[a++] = w[C++], 1 < x && (E[a++] = w[C++]));
									} else {
										for (C = a - S; E[a++] = E[C++], E[a++] = E[C++], E[a++] = E[C++], 2 < (x -= 3););
										x && (E[a++] = E[C++], 1 < x && (E[a++] = E[C++]));
									}
									break;
								}
							}
							break;
						}
					} while (r < i && a < s);
					r -= x = m >> 3, p &= (1 << (m -= x << 3)) - 1, e.next_in = r, e.next_out = a, e.avail_in = r < i ? i - r + 5 : 5 - (r - i), e.avail_out = a < s ? s - a + 257 : 257 - (a - s), n.hold = p, n.bits = m;
				};
			}, {}],
			49: [function(e, t, n) {
				var r = e("../utils/common"), i = e("./adler32"), a = e("./crc32"), o = e("./inffast"), s = e("./inftrees"), c = 1, l = 2, u = 0, d = -2, f = 1, p = 852, m = 592;
				function h(e) {
					return (e >>> 24 & 255) + (e >>> 8 & 65280) + ((65280 & e) << 8) + ((255 & e) << 24);
				}
				function g() {
					this.mode = 0, this.last = !1, this.wrap = 0, this.havedict = !1, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new r.Buf16(320), this.work = new r.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
				}
				function _(e) {
					var t;
					return e && e.state ? (t = e.state, e.total_in = e.total_out = t.total = 0, e.msg = "", t.wrap && (e.adler = 1 & t.wrap), t.mode = f, t.last = 0, t.havedict = 0, t.dmax = 32768, t.head = null, t.hold = 0, t.bits = 0, t.lencode = t.lendyn = new r.Buf32(p), t.distcode = t.distdyn = new r.Buf32(m), t.sane = 1, t.back = -1, u) : d;
				}
				function v(e) {
					var t;
					return e && e.state ? ((t = e.state).wsize = 0, t.whave = 0, t.wnext = 0, _(e)) : d;
				}
				function y(e, t) {
					var n, r;
					return e && e.state ? (r = e.state, t < 0 ? (n = 0, t = -t) : (n = 1 + (t >> 4), t < 48 && (t &= 15)), t && (t < 8 || 15 < t) ? d : (r.window !== null && r.wbits !== t && (r.window = null), r.wrap = n, r.wbits = t, v(e))) : d;
				}
				function b(e, t) {
					var n, r;
					return e ? (r = new g(), (e.state = r).window = null, (n = y(e, t)) !== u && (e.state = null), n) : d;
				}
				var x, S, C = !0;
				function w(e) {
					if (C) {
						var t;
						for (x = new r.Buf32(512), S = new r.Buf32(32), t = 0; t < 144;) e.lens[t++] = 8;
						for (; t < 256;) e.lens[t++] = 9;
						for (; t < 280;) e.lens[t++] = 7;
						for (; t < 288;) e.lens[t++] = 8;
						for (s(c, e.lens, 0, 288, x, 0, e.work, { bits: 9 }), t = 0; t < 32;) e.lens[t++] = 5;
						s(l, e.lens, 0, 32, S, 0, e.work, { bits: 5 }), C = !1;
					}
					e.lencode = x, e.lenbits = 9, e.distcode = S, e.distbits = 5;
				}
				function T(e, t, n, i) {
					var a, o = e.state;
					return o.window === null && (o.wsize = 1 << o.wbits, o.wnext = 0, o.whave = 0, o.window = new r.Buf8(o.wsize)), i >= o.wsize ? (r.arraySet(o.window, t, n - o.wsize, o.wsize, 0), o.wnext = 0, o.whave = o.wsize) : (i < (a = o.wsize - o.wnext) && (a = i), r.arraySet(o.window, t, n - i, a, o.wnext), (i -= a) ? (r.arraySet(o.window, t, n - i, i, 0), o.wnext = i, o.whave = o.wsize) : (o.wnext += a, o.wnext === o.wsize && (o.wnext = 0), o.whave < o.wsize && (o.whave += a))), 0;
				}
				n.inflateReset = v, n.inflateReset2 = y, n.inflateResetKeep = _, n.inflateInit = function(e) {
					return b(e, 15);
				}, n.inflateInit2 = b, n.inflate = function(e, t) {
					var n, p, m, g, _, v, y, b, x, S, C, E, D, O, k, A, j, M, N, P, F, I, L, R, z = 0, B = new r.Buf8(4), ee = [
						16,
						17,
						18,
						0,
						8,
						7,
						9,
						6,
						10,
						5,
						11,
						4,
						12,
						3,
						13,
						2,
						14,
						1,
						15
					];
					if (!e || !e.state || !e.output || !e.input && e.avail_in !== 0) return d;
					(n = e.state).mode === 12 && (n.mode = 13), _ = e.next_out, m = e.output, y = e.avail_out, g = e.next_in, p = e.input, v = e.avail_in, b = n.hold, x = n.bits, S = v, C = y, I = u;
					e: for (;;) switch (n.mode) {
						case f:
							if (n.wrap === 0) {
								n.mode = 13;
								break;
							}
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (2 & n.wrap && b === 35615) {
								B[n.check = 0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0), x = b = 0, n.mode = 2;
								break;
							}
							if (n.flags = 0, n.head && (n.head.done = !1), !(1 & n.wrap) || (((255 & b) << 8) + (b >> 8)) % 31) {
								e.msg = "incorrect header check", n.mode = 30;
								break;
							}
							if ((15 & b) != 8) {
								e.msg = "unknown compression method", n.mode = 30;
								break;
							}
							if (x -= 4, F = 8 + (15 & (b >>>= 4)), n.wbits === 0) n.wbits = F;
							else if (F > n.wbits) {
								e.msg = "invalid window size", n.mode = 30;
								break;
							}
							n.dmax = 1 << F, e.adler = n.check = 1, n.mode = 512 & b ? 10 : 12, x = b = 0;
							break;
						case 2:
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (n.flags = b, (255 & n.flags) != 8) {
								e.msg = "unknown compression method", n.mode = 30;
								break;
							}
							if (57344 & n.flags) {
								e.msg = "unknown header flags set", n.mode = 30;
								break;
							}
							n.head && (n.head.text = b >> 8 & 1), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0, n.mode = 3;
						case 3:
							for (; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							n.head && (n.head.time = b), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, B[2] = b >>> 16 & 255, B[3] = b >>> 24 & 255, n.check = a(n.check, B, 4, 0)), x = b = 0, n.mode = 4;
						case 4:
							for (; x < 16;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							n.head && (n.head.xflags = 255 & b, n.head.os = b >> 8), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0, n.mode = 5;
						case 5:
							if (1024 & n.flags) {
								for (; x < 16;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.length = b, n.head && (n.head.extra_len = b), 512 & n.flags && (B[0] = 255 & b, B[1] = b >>> 8 & 255, n.check = a(n.check, B, 2, 0)), x = b = 0;
							} else n.head && (n.head.extra = null);
							n.mode = 6;
						case 6:
							if (1024 & n.flags && (v < (E = n.length) && (E = v), E && (n.head && (F = n.head.extra_len - n.length, n.head.extra || (n.head.extra = Array(n.head.extra_len)), r.arraySet(n.head.extra, p, g, E, F)), 512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, n.length -= E), n.length)) break e;
							n.length = 0, n.mode = 7;
						case 7:
							if (2048 & n.flags) {
								if (v === 0) break e;
								for (E = 0; F = p[g + E++], n.head && F && n.length < 65536 && (n.head.name += String.fromCharCode(F)), F && E < v;);
								if (512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, F) break e;
							} else n.head && (n.head.name = null);
							n.length = 0, n.mode = 8;
						case 8:
							if (4096 & n.flags) {
								if (v === 0) break e;
								for (E = 0; F = p[g + E++], n.head && F && n.length < 65536 && (n.head.comment += String.fromCharCode(F)), F && E < v;);
								if (512 & n.flags && (n.check = a(n.check, p, E, g)), v -= E, g += E, F) break e;
							} else n.head && (n.head.comment = null);
							n.mode = 9;
						case 9:
							if (512 & n.flags) {
								for (; x < 16;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (b !== (65535 & n.check)) {
									e.msg = "header crc mismatch", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.head && (n.head.hcrc = n.flags >> 9 & 1, n.head.done = !0), e.adler = n.check = 0, n.mode = 12;
							break;
						case 10:
							for (; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							e.adler = n.check = h(b), x = b = 0, n.mode = 11;
						case 11:
							if (n.havedict === 0) return e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, 2;
							e.adler = n.check = 1, n.mode = 12;
						case 12: if (t === 5 || t === 6) break e;
						case 13:
							if (n.last) {
								b >>>= 7 & x, x -= 7 & x, n.mode = 27;
								break;
							}
							for (; x < 3;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							switch (n.last = 1 & b, --x, 3 & (b >>>= 1)) {
								case 0:
									n.mode = 14;
									break;
								case 1:
									if (w(n), n.mode = 20, t !== 6) break;
									b >>>= 2, x -= 2;
									break e;
								case 2:
									n.mode = 17;
									break;
								case 3: e.msg = "invalid block type", n.mode = 30;
							}
							b >>>= 2, x -= 2;
							break;
						case 14:
							for (b >>>= 7 & x, x -= 7 & x; x < 32;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if ((65535 & b) != (b >>> 16 ^ 65535)) {
								e.msg = "invalid stored block lengths", n.mode = 30;
								break;
							}
							if (n.length = 65535 & b, x = b = 0, n.mode = 15, t === 6) break e;
						case 15: n.mode = 16;
						case 16:
							if (E = n.length) {
								if (v < E && (E = v), y < E && (E = y), E === 0) break e;
								r.arraySet(m, p, g, E, _), v -= E, g += E, y -= E, _ += E, n.length -= E;
								break;
							}
							n.mode = 12;
							break;
						case 17:
							for (; x < 14;) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (n.nlen = 257 + (31 & b), b >>>= 5, x -= 5, n.ndist = 1 + (31 & b), b >>>= 5, x -= 5, n.ncode = 4 + (15 & b), b >>>= 4, x -= 4, 286 < n.nlen || 30 < n.ndist) {
								e.msg = "too many length or distance symbols", n.mode = 30;
								break;
							}
							n.have = 0, n.mode = 18;
						case 18:
							for (; n.have < n.ncode;) {
								for (; x < 3;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.lens[ee[n.have++]] = 7 & b, b >>>= 3, x -= 3;
							}
							for (; n.have < 19;) n.lens[ee[n.have++]] = 0;
							if (n.lencode = n.lendyn, n.lenbits = 7, L = { bits: n.lenbits }, I = s(0, n.lens, 0, 19, n.lencode, 0, n.work, L), n.lenbits = L.bits, I) {
								e.msg = "invalid code lengths set", n.mode = 30;
								break;
							}
							n.have = 0, n.mode = 19;
						case 19:
							for (; n.have < n.nlen + n.ndist;) {
								for (; A = (z = n.lencode[b & (1 << n.lenbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (j < 16) b >>>= k, x -= k, n.lens[n.have++] = j;
								else {
									if (j === 16) {
										for (R = k + 2; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										if (b >>>= k, x -= k, n.have === 0) {
											e.msg = "invalid bit length repeat", n.mode = 30;
											break;
										}
										F = n.lens[n.have - 1], E = 3 + (3 & b), b >>>= 2, x -= 2;
									} else if (j === 17) {
										for (R = k + 3; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										x -= k, F = 0, E = 3 + (7 & (b >>>= k)), b >>>= 3, x -= 3;
									} else {
										for (R = k + 7; x < R;) {
											if (v === 0) break e;
											v--, b += p[g++] << x, x += 8;
										}
										x -= k, F = 0, E = 11 + (127 & (b >>>= k)), b >>>= 7, x -= 7;
									}
									if (n.have + E > n.nlen + n.ndist) {
										e.msg = "invalid bit length repeat", n.mode = 30;
										break;
									}
									for (; E--;) n.lens[n.have++] = F;
								}
							}
							if (n.mode === 30) break;
							if (n.lens[256] === 0) {
								e.msg = "invalid code -- missing end-of-block", n.mode = 30;
								break;
							}
							if (n.lenbits = 9, L = { bits: n.lenbits }, I = s(c, n.lens, 0, n.nlen, n.lencode, 0, n.work, L), n.lenbits = L.bits, I) {
								e.msg = "invalid literal/lengths set", n.mode = 30;
								break;
							}
							if (n.distbits = 6, n.distcode = n.distdyn, L = { bits: n.distbits }, I = s(l, n.lens, n.nlen, n.ndist, n.distcode, 0, n.work, L), n.distbits = L.bits, I) {
								e.msg = "invalid distances set", n.mode = 30;
								break;
							}
							if (n.mode = 20, t === 6) break e;
						case 20: n.mode = 21;
						case 21:
							if (6 <= v && 258 <= y) {
								e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, o(e, C), _ = e.next_out, m = e.output, y = e.avail_out, g = e.next_in, p = e.input, v = e.avail_in, b = n.hold, x = n.bits, n.mode === 12 && (n.back = -1);
								break;
							}
							for (n.back = 0; A = (z = n.lencode[b & (1 << n.lenbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (A && !(240 & A)) {
								for (M = k, N = A, P = j; A = (z = n.lencode[P + ((b & (1 << M + N) - 1) >> M)]) >>> 16 & 255, j = 65535 & z, !(M + (k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								b >>>= M, x -= M, n.back += M;
							}
							if (b >>>= k, x -= k, n.back += k, n.length = j, A === 0) {
								n.mode = 26;
								break;
							}
							if (32 & A) {
								n.back = -1, n.mode = 12;
								break;
							}
							if (64 & A) {
								e.msg = "invalid literal/length code", n.mode = 30;
								break;
							}
							n.extra = 15 & A, n.mode = 22;
						case 22:
							if (n.extra) {
								for (R = n.extra; x < R;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.length += b & (1 << n.extra) - 1, b >>>= n.extra, x -= n.extra, n.back += n.extra;
							}
							n.was = n.length, n.mode = 23;
						case 23:
							for (; A = (z = n.distcode[b & (1 << n.distbits) - 1]) >>> 16 & 255, j = 65535 & z, !((k = z >>> 24) <= x);) {
								if (v === 0) break e;
								v--, b += p[g++] << x, x += 8;
							}
							if (!(240 & A)) {
								for (M = k, N = A, P = j; A = (z = n.distcode[P + ((b & (1 << M + N) - 1) >> M)]) >>> 16 & 255, j = 65535 & z, !(M + (k = z >>> 24) <= x);) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								b >>>= M, x -= M, n.back += M;
							}
							if (b >>>= k, x -= k, n.back += k, 64 & A) {
								e.msg = "invalid distance code", n.mode = 30;
								break;
							}
							n.offset = j, n.extra = 15 & A, n.mode = 24;
						case 24:
							if (n.extra) {
								for (R = n.extra; x < R;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								n.offset += b & (1 << n.extra) - 1, b >>>= n.extra, x -= n.extra, n.back += n.extra;
							}
							if (n.offset > n.dmax) {
								e.msg = "invalid distance too far back", n.mode = 30;
								break;
							}
							n.mode = 25;
						case 25:
							if (y === 0) break e;
							if (E = C - y, n.offset > E) {
								if ((E = n.offset - E) > n.whave && n.sane) {
									e.msg = "invalid distance too far back", n.mode = 30;
									break;
								}
								D = E > n.wnext ? (E -= n.wnext, n.wsize - E) : n.wnext - E, E > n.length && (E = n.length), O = n.window;
							} else O = m, D = _ - n.offset, E = n.length;
							for (y < E && (E = y), y -= E, n.length -= E; m[_++] = O[D++], --E;);
							n.length === 0 && (n.mode = 21);
							break;
						case 26:
							if (y === 0) break e;
							m[_++] = n.length, y--, n.mode = 21;
							break;
						case 27:
							if (n.wrap) {
								for (; x < 32;) {
									if (v === 0) break e;
									v--, b |= p[g++] << x, x += 8;
								}
								if (C -= y, e.total_out += C, n.total += C, C && (e.adler = n.check = n.flags ? a(n.check, m, C, _ - C) : i(n.check, m, C, _ - C)), C = y, (n.flags ? b : h(b)) !== n.check) {
									e.msg = "incorrect data check", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.mode = 28;
						case 28:
							if (n.wrap && n.flags) {
								for (; x < 32;) {
									if (v === 0) break e;
									v--, b += p[g++] << x, x += 8;
								}
								if (b !== (0 | n.total)) {
									e.msg = "incorrect length check", n.mode = 30;
									break;
								}
								x = b = 0;
							}
							n.mode = 29;
						case 29:
							I = 1;
							break e;
						case 30:
							I = -3;
							break e;
						case 31: return -4;
						default: return d;
					}
					return e.next_out = _, e.avail_out = y, e.next_in = g, e.avail_in = v, n.hold = b, n.bits = x, (n.wsize || C !== e.avail_out && n.mode < 30 && (n.mode < 27 || t !== 4)) && T(e, e.output, e.next_out, C - e.avail_out) ? (n.mode = 31, -4) : (S -= e.avail_in, C -= e.avail_out, e.total_in += S, e.total_out += C, n.total += C, n.wrap && C && (e.adler = n.check = n.flags ? a(n.check, m, C, e.next_out - C) : i(n.check, m, C, e.next_out - C)), e.data_type = n.bits + (n.last ? 64 : 0) + (n.mode === 12 ? 128 : 0) + (n.mode === 20 || n.mode === 15 ? 256 : 0), (S == 0 && C === 0 || t === 4) && I === u && (I = -5), I);
				}, n.inflateEnd = function(e) {
					if (!e || !e.state) return d;
					var t = e.state;
					return t.window && (t.window = null), e.state = null, u;
				}, n.inflateGetHeader = function(e, t) {
					var n;
					return e && e.state && 2 & (n = e.state).wrap ? ((n.head = t).done = !1, u) : d;
				}, n.inflateSetDictionary = function(e, t) {
					var n, r = t.length;
					return e && e.state ? (n = e.state).wrap !== 0 && n.mode !== 11 ? d : n.mode === 11 && i(1, t, r, 0) !== n.check ? -3 : T(e, t, r, r) ? (n.mode = 31, -4) : (n.havedict = 1, u) : d;
				}, n.inflateInfo = "pako inflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./inffast": 48,
				"./inftrees": 50
			}],
			50: [function(e, t, n) {
				var r = e("../utils/common"), i = [
					3,
					4,
					5,
					6,
					7,
					8,
					9,
					10,
					11,
					13,
					15,
					17,
					19,
					23,
					27,
					31,
					35,
					43,
					51,
					59,
					67,
					83,
					99,
					115,
					131,
					163,
					195,
					227,
					258,
					0,
					0
				], a = [
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					17,
					17,
					17,
					17,
					18,
					18,
					18,
					18,
					19,
					19,
					19,
					19,
					20,
					20,
					20,
					20,
					21,
					21,
					21,
					21,
					16,
					72,
					78
				], o = [
					1,
					2,
					3,
					4,
					5,
					7,
					9,
					13,
					17,
					25,
					33,
					49,
					65,
					97,
					129,
					193,
					257,
					385,
					513,
					769,
					1025,
					1537,
					2049,
					3073,
					4097,
					6145,
					8193,
					12289,
					16385,
					24577,
					0,
					0
				], s = [
					16,
					16,
					16,
					16,
					17,
					17,
					18,
					18,
					19,
					19,
					20,
					20,
					21,
					21,
					22,
					22,
					23,
					23,
					24,
					24,
					25,
					25,
					26,
					26,
					27,
					27,
					28,
					28,
					29,
					29,
					64,
					64
				];
				t.exports = function(e, t, n, c, l, u, d, f) {
					var p, m, h, g, _, v, y, b, x, S = f.bits, C = 0, w = 0, T = 0, E = 0, D = 0, O = 0, k = 0, A = 0, j = 0, M = 0, N = null, P = 0, F = new r.Buf16(16), I = new r.Buf16(16), L = null, R = 0;
					for (C = 0; C <= 15; C++) F[C] = 0;
					for (w = 0; w < c; w++) F[t[n + w]]++;
					for (D = S, E = 15; 1 <= E && F[E] === 0; E--);
					if (E < D && (D = E), E === 0) return l[u++] = 20971520, l[u++] = 20971520, f.bits = 1, 0;
					for (T = 1; T < E && F[T] === 0; T++);
					for (D < T && (D = T), C = A = 1; C <= 15; C++) if (A <<= 1, (A -= F[C]) < 0) return -1;
					if (0 < A && (e === 0 || E !== 1)) return -1;
					for (I[1] = 0, C = 1; C < 15; C++) I[C + 1] = I[C] + F[C];
					for (w = 0; w < c; w++) t[n + w] !== 0 && (d[I[t[n + w]]++] = w);
					if (v = e === 0 ? (N = L = d, 19) : e === 1 ? (N = i, P -= 257, L = a, R -= 257, 256) : (N = o, L = s, -1), C = T, _ = u, k = w = M = 0, h = -1, g = (j = 1 << (O = D)) - 1, e === 1 && 852 < j || e === 2 && 592 < j) return 1;
					for (;;) {
						for (y = C - k, x = d[w] < v ? (b = 0, d[w]) : d[w] > v ? (b = L[R + d[w]], N[P + d[w]]) : (b = 96, 0), p = 1 << C - k, T = m = 1 << O; l[_ + (M >> k) + (m -= p)] = y << 24 | b << 16 | x, m !== 0;);
						for (p = 1 << C - 1; M & p;) p >>= 1;
						if (p === 0 ? M = 0 : (M &= p - 1, M += p), w++, --F[C] == 0) {
							if (C === E) break;
							C = t[n + d[w]];
						}
						if (D < C && (M & g) !== h) {
							for (k === 0 && (k = D), _ += T, A = 1 << (O = C - k); O + k < E && !((A -= F[O + k]) <= 0);) O++, A <<= 1;
							if (j += 1 << O, e === 1 && 852 < j || e === 2 && 592 < j) return 1;
							l[h = M & g] = D << 24 | O << 16 | _ - u;
						}
					}
					return M !== 0 && (l[_ + M] = C - k << 24 | 4194304), f.bits = D, 0;
				};
			}, { "../utils/common": 41 }],
			51: [function(e, t, n) {
				t.exports = {
					2: "need dictionary",
					1: "stream end",
					0: "",
					"-1": "file error",
					"-2": "stream error",
					"-3": "data error",
					"-4": "insufficient memory",
					"-5": "buffer error",
					"-6": "incompatible version"
				};
			}, {}],
			52: [function(e, t, n) {
				var r = e("../utils/common"), i = 0, a = 1;
				function o(e) {
					for (var t = e.length; 0 <= --t;) e[t] = 0;
				}
				var s = 0, c = 29, l = 256, u = l + 1 + c, d = 30, f = 19, p = 2 * u + 1, m = 15, h = 16, g = 7, _ = 256, v = 16, y = 17, b = 18, x = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					1,
					1,
					1,
					1,
					2,
					2,
					2,
					2,
					3,
					3,
					3,
					3,
					4,
					4,
					4,
					4,
					5,
					5,
					5,
					5,
					0
				], S = [
					0,
					0,
					0,
					0,
					1,
					1,
					2,
					2,
					3,
					3,
					4,
					4,
					5,
					5,
					6,
					6,
					7,
					7,
					8,
					8,
					9,
					9,
					10,
					10,
					11,
					11,
					12,
					12,
					13,
					13
				], C = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					2,
					3,
					7
				], w = [
					16,
					17,
					18,
					0,
					8,
					7,
					9,
					6,
					10,
					5,
					11,
					4,
					12,
					3,
					13,
					2,
					14,
					1,
					15
				], T = Array(2 * (u + 2));
				o(T);
				var E = Array(2 * d);
				o(E);
				var D = Array(512);
				o(D);
				var O = Array(256);
				o(O);
				var k = Array(c);
				o(k);
				var A, j, M, N = Array(d);
				function P(e, t, n, r, i) {
					this.static_tree = e, this.extra_bits = t, this.extra_base = n, this.elems = r, this.max_length = i, this.has_stree = e && e.length;
				}
				function F(e, t) {
					this.dyn_tree = e, this.max_code = 0, this.stat_desc = t;
				}
				function I(e) {
					return e < 256 ? D[e] : D[256 + (e >>> 7)];
				}
				function L(e, t) {
					e.pending_buf[e.pending++] = 255 & t, e.pending_buf[e.pending++] = t >>> 8 & 255;
				}
				function R(e, t, n) {
					e.bi_valid > h - n ? (e.bi_buf |= t << e.bi_valid & 65535, L(e, e.bi_buf), e.bi_buf = t >> h - e.bi_valid, e.bi_valid += n - h) : (e.bi_buf |= t << e.bi_valid & 65535, e.bi_valid += n);
				}
				function z(e, t, n) {
					R(e, n[2 * t], n[2 * t + 1]);
				}
				function B(e, t) {
					for (var n = 0; n |= 1 & e, e >>>= 1, n <<= 1, 0 < --t;);
					return n >>> 1;
				}
				function ee(e, t, n) {
					var r, i, a = Array(m + 1), o = 0;
					for (r = 1; r <= m; r++) a[r] = o = o + n[r - 1] << 1;
					for (i = 0; i <= t; i++) {
						var s = e[2 * i + 1];
						s !== 0 && (e[2 * i] = B(a[s]++, s));
					}
				}
				function te(e) {
					for (var t = 0; t < u; t++) e.dyn_ltree[2 * t] = 0;
					for (t = 0; t < d; t++) e.dyn_dtree[2 * t] = 0;
					for (t = 0; t < f; t++) e.bl_tree[2 * t] = 0;
					e.dyn_ltree[2 * _] = 1, e.opt_len = e.static_len = 0, e.last_lit = e.matches = 0;
				}
				function V(e) {
					8 < e.bi_valid ? L(e, e.bi_buf) : 0 < e.bi_valid && (e.pending_buf[e.pending++] = e.bi_buf), e.bi_buf = 0, e.bi_valid = 0;
				}
				function ne(e, t, n, r) {
					var i = 2 * t, a = 2 * n;
					return e[i] < e[a] || e[i] === e[a] && r[t] <= r[n];
				}
				function re(e, t, n) {
					for (var r = e.heap[n], i = n << 1; i <= e.heap_len && (i < e.heap_len && ne(t, e.heap[i + 1], e.heap[i], e.depth) && i++, !ne(t, r, e.heap[i], e.depth));) e.heap[n] = e.heap[i], n = i, i <<= 1;
					e.heap[n] = r;
				}
				function ie(e, t, n) {
					var r, i, a, o, s = 0;
					if (e.last_lit !== 0) for (; r = e.pending_buf[e.d_buf + 2 * s] << 8 | e.pending_buf[e.d_buf + 2 * s + 1], i = e.pending_buf[e.l_buf + s], s++, r === 0 ? z(e, i, t) : (z(e, (a = O[i]) + l + 1, t), (o = x[a]) !== 0 && R(e, i -= k[a], o), z(e, a = I(--r), n), (o = S[a]) !== 0 && R(e, r -= N[a], o)), s < e.last_lit;);
					z(e, _, t);
				}
				function ae(e, t) {
					var n, r, i, a = t.dyn_tree, o = t.stat_desc.static_tree, s = t.stat_desc.has_stree, c = t.stat_desc.elems, l = -1;
					for (e.heap_len = 0, e.heap_max = p, n = 0; n < c; n++) a[2 * n] === 0 ? a[2 * n + 1] = 0 : (e.heap[++e.heap_len] = l = n, e.depth[n] = 0);
					for (; e.heap_len < 2;) a[2 * (i = e.heap[++e.heap_len] = l < 2 ? ++l : 0)] = 1, e.depth[i] = 0, e.opt_len--, s && (e.static_len -= o[2 * i + 1]);
					for (t.max_code = l, n = e.heap_len >> 1; 1 <= n; n--) re(e, a, n);
					for (i = c; n = e.heap[1], e.heap[1] = e.heap[e.heap_len--], re(e, a, 1), r = e.heap[1], e.heap[--e.heap_max] = n, e.heap[--e.heap_max] = r, a[2 * i] = a[2 * n] + a[2 * r], e.depth[i] = (e.depth[n] >= e.depth[r] ? e.depth[n] : e.depth[r]) + 1, a[2 * n + 1] = a[2 * r + 1] = i, e.heap[1] = i++, re(e, a, 1), 2 <= e.heap_len;);
					e.heap[--e.heap_max] = e.heap[1], function(e, t) {
						var n, r, i, a, o, s, c = t.dyn_tree, l = t.max_code, u = t.stat_desc.static_tree, d = t.stat_desc.has_stree, f = t.stat_desc.extra_bits, h = t.stat_desc.extra_base, g = t.stat_desc.max_length, _ = 0;
						for (a = 0; a <= m; a++) e.bl_count[a] = 0;
						for (c[2 * e.heap[e.heap_max] + 1] = 0, n = e.heap_max + 1; n < p; n++) g < (a = c[2 * c[2 * (r = e.heap[n]) + 1] + 1] + 1) && (a = g, _++), c[2 * r + 1] = a, l < r || (e.bl_count[a]++, o = 0, h <= r && (o = f[r - h]), s = c[2 * r], e.opt_len += s * (a + o), d && (e.static_len += s * (u[2 * r + 1] + o)));
						if (_ !== 0) {
							do {
								for (a = g - 1; e.bl_count[a] === 0;) a--;
								e.bl_count[a]--, e.bl_count[a + 1] += 2, e.bl_count[g]--, _ -= 2;
							} while (0 < _);
							for (a = g; a !== 0; a--) for (r = e.bl_count[a]; r !== 0;) l < (i = e.heap[--n]) || (c[2 * i + 1] !== a && (e.opt_len += (a - c[2 * i + 1]) * c[2 * i], c[2 * i + 1] = a), r--);
						}
					}(e, t), ee(a, l, e.bl_count);
				}
				function H(e, t, n) {
					var r, i, a = -1, o = t[1], s = 0, c = 7, l = 4;
					for (o === 0 && (c = 138, l = 3), t[2 * (n + 1) + 1] = 65535, r = 0; r <= n; r++) i = o, o = t[2 * (r + 1) + 1], ++s < c && i === o || (s < l ? e.bl_tree[2 * i] += s : i === 0 ? s <= 10 ? e.bl_tree[2 * y]++ : e.bl_tree[2 * b]++ : (i !== a && e.bl_tree[2 * i]++, e.bl_tree[2 * v]++), a = i, l = (s = 0) === o ? (c = 138, 3) : i === o ? (c = 6, 3) : (c = 7, 4));
				}
				function oe(e, t, n) {
					var r, i, a = -1, o = t[1], s = 0, c = 7, l = 4;
					for (o === 0 && (c = 138, l = 3), r = 0; r <= n; r++) if (i = o, o = t[2 * (r + 1) + 1], !(++s < c && i === o)) {
						if (s < l) for (; z(e, i, e.bl_tree), --s != 0;);
						else i === 0 ? s <= 10 ? (z(e, y, e.bl_tree), R(e, s - 3, 3)) : (z(e, b, e.bl_tree), R(e, s - 11, 7)) : (i !== a && (z(e, i, e.bl_tree), s--), z(e, v, e.bl_tree), R(e, s - 3, 2));
						a = i, l = (s = 0) === o ? (c = 138, 3) : i === o ? (c = 6, 3) : (c = 7, 4);
					}
				}
				o(N);
				var se = !1;
				function ce(e, t, n, i) {
					R(e, (s << 1) + +!!i, 3), function(e, t, n, i) {
						V(e), L(e, n), L(e, ~n), r.arraySet(e.pending_buf, e.window, t, n, e.pending), e.pending += n;
					}(e, t, n, !0);
				}
				n._tr_init = function(e) {
					se || (function() {
						var e, t, n, r, i, a = Array(m + 1);
						for (r = n = 0; r < c - 1; r++) for (k[r] = n, e = 0; e < 1 << x[r]; e++) O[n++] = r;
						for (O[n - 1] = r, r = i = 0; r < 16; r++) for (N[r] = i, e = 0; e < 1 << S[r]; e++) D[i++] = r;
						for (i >>= 7; r < d; r++) for (N[r] = i << 7, e = 0; e < 1 << S[r] - 7; e++) D[256 + i++] = r;
						for (t = 0; t <= m; t++) a[t] = 0;
						for (e = 0; e <= 143;) T[2 * e + 1] = 8, e++, a[8]++;
						for (; e <= 255;) T[2 * e + 1] = 9, e++, a[9]++;
						for (; e <= 279;) T[2 * e + 1] = 7, e++, a[7]++;
						for (; e <= 287;) T[2 * e + 1] = 8, e++, a[8]++;
						for (ee(T, u + 1, a), e = 0; e < d; e++) E[2 * e + 1] = 5, E[2 * e] = B(e, 5);
						A = new P(T, x, l + 1, u, m), j = new P(E, S, 0, d, m), M = new P([], C, 0, f, g);
					}(), se = !0), e.l_desc = new F(e.dyn_ltree, A), e.d_desc = new F(e.dyn_dtree, j), e.bl_desc = new F(e.bl_tree, M), e.bi_buf = 0, e.bi_valid = 0, te(e);
				}, n._tr_stored_block = ce, n._tr_flush_block = function(e, t, n, r) {
					var o, s, c = 0;
					0 < e.level ? (e.strm.data_type === 2 && (e.strm.data_type = function(e) {
						var t, n = 4093624447;
						for (t = 0; t <= 31; t++, n >>>= 1) if (1 & n && e.dyn_ltree[2 * t] !== 0) return i;
						if (e.dyn_ltree[18] !== 0 || e.dyn_ltree[20] !== 0 || e.dyn_ltree[26] !== 0) return a;
						for (t = 32; t < l; t++) if (e.dyn_ltree[2 * t] !== 0) return a;
						return i;
					}(e)), ae(e, e.l_desc), ae(e, e.d_desc), c = function(e) {
						var t;
						for (H(e, e.dyn_ltree, e.l_desc.max_code), H(e, e.dyn_dtree, e.d_desc.max_code), ae(e, e.bl_desc), t = f - 1; 3 <= t && e.bl_tree[2 * w[t] + 1] === 0; t--);
						return e.opt_len += 3 * (t + 1) + 5 + 5 + 4, t;
					}(e), o = e.opt_len + 3 + 7 >>> 3, (s = e.static_len + 3 + 7 >>> 3) <= o && (o = s)) : o = s = n + 5, n + 4 <= o && t !== -1 ? ce(e, t, n, r) : e.strategy === 4 || s === o ? (R(e, 2 + +!!r, 3), ie(e, T, E)) : (R(e, 4 + +!!r, 3), function(e, t, n, r) {
						var i;
						for (R(e, t - 257, 5), R(e, n - 1, 5), R(e, r - 4, 4), i = 0; i < r; i++) R(e, e.bl_tree[2 * w[i] + 1], 3);
						oe(e, e.dyn_ltree, t - 1), oe(e, e.dyn_dtree, n - 1);
					}(e, e.l_desc.max_code + 1, e.d_desc.max_code + 1, c + 1), ie(e, e.dyn_ltree, e.dyn_dtree)), te(e), r && V(e);
				}, n._tr_tally = function(e, t, n) {
					return e.pending_buf[e.d_buf + 2 * e.last_lit] = t >>> 8 & 255, e.pending_buf[e.d_buf + 2 * e.last_lit + 1] = 255 & t, e.pending_buf[e.l_buf + e.last_lit] = 255 & n, e.last_lit++, t === 0 ? e.dyn_ltree[2 * n]++ : (e.matches++, t--, e.dyn_ltree[2 * (O[n] + l + 1)]++, e.dyn_dtree[2 * I(t)]++), e.last_lit === e.lit_bufsize - 1;
				}, n._tr_align = function(e) {
					R(e, 2, 3), z(e, _, T), function(e) {
						e.bi_valid === 16 ? (L(e, e.bi_buf), e.bi_buf = 0, e.bi_valid = 0) : 8 <= e.bi_valid && (e.pending_buf[e.pending++] = 255 & e.bi_buf, e.bi_buf >>= 8, e.bi_valid -= 8);
					}(e);
				};
			}, { "../utils/common": 41 }],
			53: [function(e, t, n) {
				t.exports = function() {
					this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
				};
			}, {}],
			54: [function(e, t, n) {
				(function(e) {
					(function(e, t) {
						if (!e.setImmediate) {
							var n, r, i, a, o = 1, s = {}, c = !1, l = e.document, u = Object.getPrototypeOf && Object.getPrototypeOf(e);
							u = u && u.setTimeout ? u : e, n = {}.toString.call(e.process) === "[object process]" ? function(e) {
								process.nextTick(function() {
									f(e);
								});
							} : function() {
								if (e.postMessage && !e.importScripts) {
									var t = !0, n = e.onmessage;
									return e.onmessage = function() {
										t = !1;
									}, e.postMessage("", "*"), e.onmessage = n, t;
								}
							}() ? (a = "setImmediate$" + Math.random() + "$", e.addEventListener ? e.addEventListener("message", p, !1) : e.attachEvent("onmessage", p), function(t) {
								e.postMessage(a + t, "*");
							}) : e.MessageChannel ? ((i = new MessageChannel()).port1.onmessage = function(e) {
								f(e.data);
							}, function(e) {
								i.port2.postMessage(e);
							}) : l && "onreadystatechange" in l.createElement("script") ? (r = l.documentElement, function(e) {
								var t = l.createElement("script");
								t.onreadystatechange = function() {
									f(e), t.onreadystatechange = null, r.removeChild(t), t = null;
								}, r.appendChild(t);
							}) : function(e) {
								setTimeout(f, 0, e);
							}, u.setImmediate = function(e) {
								typeof e != "function" && (e = Function("" + e));
								for (var t = Array(arguments.length - 1), r = 0; r < t.length; r++) t[r] = arguments[r + 1];
								return s[o] = {
									callback: e,
									args: t
								}, n(o), o++;
							}, u.clearImmediate = d;
						}
						function d(e) {
							delete s[e];
						}
						function f(e) {
							if (c) setTimeout(f, 0, e);
							else {
								var n = s[e];
								if (n) {
									c = !0;
									try {
										(function(e) {
											var n = e.callback, r = e.args;
											switch (r.length) {
												case 0:
													n();
													break;
												case 1:
													n(r[0]);
													break;
												case 2:
													n(r[0], r[1]);
													break;
												case 3:
													n(r[0], r[1], r[2]);
													break;
												default: n.apply(t, r);
											}
										})(n);
									} finally {
										d(e), c = !1;
									}
								}
							}
						}
						function p(t) {
							t.source === e && typeof t.data == "string" && t.data.indexOf(a) === 0 && f(+t.data.slice(a.length));
						}
					})(typeof self > "u" ? e === void 0 ? this : e : self);
				}).call(this, typeof global < "u" ? global : typeof self < "u" ? self : typeof window < "u" ? window : {});
			}, {}]
		}, {}, [10])(10);
	});
})), Tc = /* @__PURE__ */ o(((e, t) => {
	t.exports = {};
})), Ec = /* @__PURE__ */ c(wc());
function Dc(e, t, n, r) {
	function i(e) {
		return e instanceof n ? e : new n(function(t) {
			t(e);
		});
	}
	return new (n || (n = Promise))(function(n, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? n(e.value) : i(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}
var K = 914400, Oc = 12700, kc = "\r\n", Ac = 2147483649, jc = /^[0-9a-fA-F]{6}$/, Mc = 1.67, Nc = 27, Pc = {
	type: "solid",
	color: "666666",
	pt: 1
}, Fc = [
	.05,
	.1,
	.05,
	.1
], Ic = {
	color: "363636",
	pt: 1
}, Lc = {
	color: "888888",
	style: "solid",
	size: 1,
	cap: "flat"
}, Rc = "000000", zc = 12, Bc = 18, Vc = "LAYOUT_16x9", Hc = "DEFAULT", Uc = "333333", Wc = {
	type: "outer",
	blur: 3,
	offset: 23e3 / 12700,
	angle: 90,
	color: "000000",
	opacity: .35,
	rotateWithShape: !0
}, Gc = [
	.5,
	.5,
	.5,
	.5
], Kc = { color: "000000" }, qc = {
	size: 8,
	color: "FFFFFF",
	opacity: .75
}, Jc = "2094734552", Yc = "2094734553", Xc = "2094734554", Zc = "2094734555", Qc = "2094734556", $c = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), el = [
	"C0504D",
	"4F81BD",
	"9BBB59",
	"8064A2",
	"4BACC6",
	"F79646",
	"628FC6",
	"C86360",
	"C0504D",
	"4F81BD",
	"9BBB59",
	"8064A2",
	"4BACC6",
	"F79646",
	"628FC6",
	"C86360"
], tl = [
	"5DA5DA",
	"FAA43A",
	"60BD68",
	"F17CB0",
	"B2912F",
	"B276B2",
	"DECF3F",
	"F15854",
	"A7A7A7",
	"5DA5DA",
	"FAA43A",
	"60BD68",
	"F17CB0",
	"B2912F",
	"B276B2",
	"DECF3F",
	"F15854",
	"A7A7A7"
], nl;
(function(e) {
	e.left = "left", e.center = "center", e.right = "right", e.justify = "justify";
})(nl || (nl = {}));
var rl;
(function(e) {
	e.b = "b", e.ctr = "ctr", e.t = "t";
})(rl || (rl = {}));
var il = "{F7021451-1387-4CA6-816F-3879F97B5CBC}", al;
(function(e) {
	e.arraybuffer = "arraybuffer", e.base64 = "base64", e.binarystring = "binarystring", e.blob = "blob", e.nodebuffer = "nodebuffer", e.uint8array = "uint8array";
})(al || (al = {}));
var ol;
(function(e) {
	e.area = "area", e.bar = "bar", e.bar3d = "bar3D", e.bubble = "bubble", e.bubble3d = "bubble3D", e.doughnut = "doughnut", e.line = "line", e.pie = "pie", e.radar = "radar", e.scatter = "scatter";
})(ol || (ol = {}));
var sl;
(function(e) {
	e.accentBorderCallout1 = "accentBorderCallout1", e.accentBorderCallout2 = "accentBorderCallout2", e.accentBorderCallout3 = "accentBorderCallout3", e.accentCallout1 = "accentCallout1", e.accentCallout2 = "accentCallout2", e.accentCallout3 = "accentCallout3", e.actionButtonBackPrevious = "actionButtonBackPrevious", e.actionButtonBeginning = "actionButtonBeginning", e.actionButtonBlank = "actionButtonBlank", e.actionButtonDocument = "actionButtonDocument", e.actionButtonEnd = "actionButtonEnd", e.actionButtonForwardNext = "actionButtonForwardNext", e.actionButtonHelp = "actionButtonHelp", e.actionButtonHome = "actionButtonHome", e.actionButtonInformation = "actionButtonInformation", e.actionButtonMovie = "actionButtonMovie", e.actionButtonReturn = "actionButtonReturn", e.actionButtonSound = "actionButtonSound", e.arc = "arc", e.bentArrow = "bentArrow", e.bentUpArrow = "bentUpArrow", e.bevel = "bevel", e.blockArc = "blockArc", e.borderCallout1 = "borderCallout1", e.borderCallout2 = "borderCallout2", e.borderCallout3 = "borderCallout3", e.bracePair = "bracePair", e.bracketPair = "bracketPair", e.callout1 = "callout1", e.callout2 = "callout2", e.callout3 = "callout3", e.can = "can", e.chartPlus = "chartPlus", e.chartStar = "chartStar", e.chartX = "chartX", e.chevron = "chevron", e.chord = "chord", e.circularArrow = "circularArrow", e.cloud = "cloud", e.cloudCallout = "cloudCallout", e.corner = "corner", e.cornerTabs = "cornerTabs", e.cube = "cube", e.curvedDownArrow = "curvedDownArrow", e.curvedLeftArrow = "curvedLeftArrow", e.curvedRightArrow = "curvedRightArrow", e.curvedUpArrow = "curvedUpArrow", e.custGeom = "custGeom", e.decagon = "decagon", e.diagStripe = "diagStripe", e.diamond = "diamond", e.dodecagon = "dodecagon", e.donut = "donut", e.doubleWave = "doubleWave", e.downArrow = "downArrow", e.downArrowCallout = "downArrowCallout", e.ellipse = "ellipse", e.ellipseRibbon = "ellipseRibbon", e.ellipseRibbon2 = "ellipseRibbon2", e.flowChartAlternateProcess = "flowChartAlternateProcess", e.flowChartCollate = "flowChartCollate", e.flowChartConnector = "flowChartConnector", e.flowChartDecision = "flowChartDecision", e.flowChartDelay = "flowChartDelay", e.flowChartDisplay = "flowChartDisplay", e.flowChartDocument = "flowChartDocument", e.flowChartExtract = "flowChartExtract", e.flowChartInputOutput = "flowChartInputOutput", e.flowChartInternalStorage = "flowChartInternalStorage", e.flowChartMagneticDisk = "flowChartMagneticDisk", e.flowChartMagneticDrum = "flowChartMagneticDrum", e.flowChartMagneticTape = "flowChartMagneticTape", e.flowChartManualInput = "flowChartManualInput", e.flowChartManualOperation = "flowChartManualOperation", e.flowChartMerge = "flowChartMerge", e.flowChartMultidocument = "flowChartMultidocument", e.flowChartOfflineStorage = "flowChartOfflineStorage", e.flowChartOffpageConnector = "flowChartOffpageConnector", e.flowChartOnlineStorage = "flowChartOnlineStorage", e.flowChartOr = "flowChartOr", e.flowChartPredefinedProcess = "flowChartPredefinedProcess", e.flowChartPreparation = "flowChartPreparation", e.flowChartProcess = "flowChartProcess", e.flowChartPunchedCard = "flowChartPunchedCard", e.flowChartPunchedTape = "flowChartPunchedTape", e.flowChartSort = "flowChartSort", e.flowChartSummingJunction = "flowChartSummingJunction", e.flowChartTerminator = "flowChartTerminator", e.folderCorner = "folderCorner", e.frame = "frame", e.funnel = "funnel", e.gear6 = "gear6", e.gear9 = "gear9", e.halfFrame = "halfFrame", e.heart = "heart", e.heptagon = "heptagon", e.hexagon = "hexagon", e.homePlate = "homePlate", e.horizontalScroll = "horizontalScroll", e.irregularSeal1 = "irregularSeal1", e.irregularSeal2 = "irregularSeal2", e.leftArrow = "leftArrow", e.leftArrowCallout = "leftArrowCallout", e.leftBrace = "leftBrace", e.leftBracket = "leftBracket", e.leftCircularArrow = "leftCircularArrow", e.leftRightArrow = "leftRightArrow", e.leftRightArrowCallout = "leftRightArrowCallout", e.leftRightCircularArrow = "leftRightCircularArrow", e.leftRightRibbon = "leftRightRibbon", e.leftRightUpArrow = "leftRightUpArrow", e.leftUpArrow = "leftUpArrow", e.lightningBolt = "lightningBolt", e.line = "line", e.lineInv = "lineInv", e.mathDivide = "mathDivide", e.mathEqual = "mathEqual", e.mathMinus = "mathMinus", e.mathMultiply = "mathMultiply", e.mathNotEqual = "mathNotEqual", e.mathPlus = "mathPlus", e.moon = "moon", e.noSmoking = "noSmoking", e.nonIsoscelesTrapezoid = "nonIsoscelesTrapezoid", e.notchedRightArrow = "notchedRightArrow", e.octagon = "octagon", e.parallelogram = "parallelogram", e.pentagon = "pentagon", e.pie = "pie", e.pieWedge = "pieWedge", e.plaque = "plaque", e.plaqueTabs = "plaqueTabs", e.plus = "plus", e.quadArrow = "quadArrow", e.quadArrowCallout = "quadArrowCallout", e.rect = "rect", e.ribbon = "ribbon", e.ribbon2 = "ribbon2", e.rightArrow = "rightArrow", e.rightArrowCallout = "rightArrowCallout", e.rightBrace = "rightBrace", e.rightBracket = "rightBracket", e.round1Rect = "round1Rect", e.round2DiagRect = "round2DiagRect", e.round2SameRect = "round2SameRect", e.roundRect = "roundRect", e.rtTriangle = "rtTriangle", e.smileyFace = "smileyFace", e.snip1Rect = "snip1Rect", e.snip2DiagRect = "snip2DiagRect", e.snip2SameRect = "snip2SameRect", e.snipRoundRect = "snipRoundRect", e.squareTabs = "squareTabs", e.star10 = "star10", e.star12 = "star12", e.star16 = "star16", e.star24 = "star24", e.star32 = "star32", e.star4 = "star4", e.star5 = "star5", e.star6 = "star6", e.star7 = "star7", e.star8 = "star8", e.stripedRightArrow = "stripedRightArrow", e.sun = "sun", e.swooshArrow = "swooshArrow", e.teardrop = "teardrop", e.trapezoid = "trapezoid", e.triangle = "triangle", e.upArrow = "upArrow", e.upArrowCallout = "upArrowCallout", e.upDownArrow = "upDownArrow", e.upDownArrowCallout = "upDownArrowCallout", e.uturnArrow = "uturnArrow", e.verticalScroll = "verticalScroll", e.wave = "wave", e.wedgeEllipseCallout = "wedgeEllipseCallout", e.wedgeRectCallout = "wedgeRectCallout", e.wedgeRoundRectCallout = "wedgeRoundRectCallout";
})(sl || (sl = {}));
var cl;
(function(e) {
	e.text1 = "tx1", e.text2 = "tx2", e.background1 = "bg1", e.background2 = "bg2", e.accent1 = "accent1", e.accent2 = "accent2", e.accent3 = "accent3", e.accent4 = "accent4", e.accent5 = "accent5", e.accent6 = "accent6";
})(cl || (cl = {}));
var ll;
(function(e) {
	e.left = "left", e.center = "center", e.right = "right", e.justify = "justify";
})(ll || (ll = {}));
var ul;
(function(e) {
	e.top = "top", e.middle = "middle", e.bottom = "bottom";
})(ul || (ul = {}));
var dl;
(function(e) {
	e.ACTION_BUTTON_BACK_OR_PREVIOUS = "actionButtonBackPrevious", e.ACTION_BUTTON_BEGINNING = "actionButtonBeginning", e.ACTION_BUTTON_CUSTOM = "actionButtonBlank", e.ACTION_BUTTON_DOCUMENT = "actionButtonDocument", e.ACTION_BUTTON_END = "actionButtonEnd", e.ACTION_BUTTON_FORWARD_OR_NEXT = "actionButtonForwardNext", e.ACTION_BUTTON_HELP = "actionButtonHelp", e.ACTION_BUTTON_HOME = "actionButtonHome", e.ACTION_BUTTON_INFORMATION = "actionButtonInformation", e.ACTION_BUTTON_MOVIE = "actionButtonMovie", e.ACTION_BUTTON_RETURN = "actionButtonReturn", e.ACTION_BUTTON_SOUND = "actionButtonSound", e.ARC = "arc", e.BALLOON = "wedgeRoundRectCallout", e.BENT_ARROW = "bentArrow", e.BENT_UP_ARROW = "bentUpArrow", e.BEVEL = "bevel", e.BLOCK_ARC = "blockArc", e.CAN = "can", e.CHART_PLUS = "chartPlus", e.CHART_STAR = "chartStar", e.CHART_X = "chartX", e.CHEVRON = "chevron", e.CHORD = "chord", e.CIRCULAR_ARROW = "circularArrow", e.CLOUD = "cloud", e.CLOUD_CALLOUT = "cloudCallout", e.CORNER = "corner", e.CORNER_TABS = "cornerTabs", e.CROSS = "plus", e.CUBE = "cube", e.CURVED_DOWN_ARROW = "curvedDownArrow", e.CURVED_DOWN_RIBBON = "ellipseRibbon", e.CURVED_LEFT_ARROW = "curvedLeftArrow", e.CURVED_RIGHT_ARROW = "curvedRightArrow", e.CURVED_UP_ARROW = "curvedUpArrow", e.CURVED_UP_RIBBON = "ellipseRibbon2", e.CUSTOM_GEOMETRY = "custGeom", e.DECAGON = "decagon", e.DIAGONAL_STRIPE = "diagStripe", e.DIAMOND = "diamond", e.DODECAGON = "dodecagon", e.DONUT = "donut", e.DOUBLE_BRACE = "bracePair", e.DOUBLE_BRACKET = "bracketPair", e.DOUBLE_WAVE = "doubleWave", e.DOWN_ARROW = "downArrow", e.DOWN_ARROW_CALLOUT = "downArrowCallout", e.DOWN_RIBBON = "ribbon", e.EXPLOSION1 = "irregularSeal1", e.EXPLOSION2 = "irregularSeal2", e.FLOWCHART_ALTERNATE_PROCESS = "flowChartAlternateProcess", e.FLOWCHART_CARD = "flowChartPunchedCard", e.FLOWCHART_COLLATE = "flowChartCollate", e.FLOWCHART_CONNECTOR = "flowChartConnector", e.FLOWCHART_DATA = "flowChartInputOutput", e.FLOWCHART_DECISION = "flowChartDecision", e.FLOWCHART_DELAY = "flowChartDelay", e.FLOWCHART_DIRECT_ACCESS_STORAGE = "flowChartMagneticDrum", e.FLOWCHART_DISPLAY = "flowChartDisplay", e.FLOWCHART_DOCUMENT = "flowChartDocument", e.FLOWCHART_EXTRACT = "flowChartExtract", e.FLOWCHART_INTERNAL_STORAGE = "flowChartInternalStorage", e.FLOWCHART_MAGNETIC_DISK = "flowChartMagneticDisk", e.FLOWCHART_MANUAL_INPUT = "flowChartManualInput", e.FLOWCHART_MANUAL_OPERATION = "flowChartManualOperation", e.FLOWCHART_MERGE = "flowChartMerge", e.FLOWCHART_MULTIDOCUMENT = "flowChartMultidocument", e.FLOWCHART_OFFLINE_STORAGE = "flowChartOfflineStorage", e.FLOWCHART_OFFPAGE_CONNECTOR = "flowChartOffpageConnector", e.FLOWCHART_OR = "flowChartOr", e.FLOWCHART_PREDEFINED_PROCESS = "flowChartPredefinedProcess", e.FLOWCHART_PREPARATION = "flowChartPreparation", e.FLOWCHART_PROCESS = "flowChartProcess", e.FLOWCHART_PUNCHED_TAPE = "flowChartPunchedTape", e.FLOWCHART_SEQUENTIAL_ACCESS_STORAGE = "flowChartMagneticTape", e.FLOWCHART_SORT = "flowChartSort", e.FLOWCHART_STORED_DATA = "flowChartOnlineStorage", e.FLOWCHART_SUMMING_JUNCTION = "flowChartSummingJunction", e.FLOWCHART_TERMINATOR = "flowChartTerminator", e.FOLDED_CORNER = "folderCorner", e.FRAME = "frame", e.FUNNEL = "funnel", e.GEAR_6 = "gear6", e.GEAR_9 = "gear9", e.HALF_FRAME = "halfFrame", e.HEART = "heart", e.HEPTAGON = "heptagon", e.HEXAGON = "hexagon", e.HORIZONTAL_SCROLL = "horizontalScroll", e.ISOSCELES_TRIANGLE = "triangle", e.LEFT_ARROW = "leftArrow", e.LEFT_ARROW_CALLOUT = "leftArrowCallout", e.LEFT_BRACE = "leftBrace", e.LEFT_BRACKET = "leftBracket", e.LEFT_CIRCULAR_ARROW = "leftCircularArrow", e.LEFT_RIGHT_ARROW = "leftRightArrow", e.LEFT_RIGHT_ARROW_CALLOUT = "leftRightArrowCallout", e.LEFT_RIGHT_CIRCULAR_ARROW = "leftRightCircularArrow", e.LEFT_RIGHT_RIBBON = "leftRightRibbon", e.LEFT_RIGHT_UP_ARROW = "leftRightUpArrow", e.LEFT_UP_ARROW = "leftUpArrow", e.LIGHTNING_BOLT = "lightningBolt", e.LINE_CALLOUT_1 = "borderCallout1", e.LINE_CALLOUT_1_ACCENT_BAR = "accentCallout1", e.LINE_CALLOUT_1_BORDER_AND_ACCENT_BAR = "accentBorderCallout1", e.LINE_CALLOUT_1_NO_BORDER = "callout1", e.LINE_CALLOUT_2 = "borderCallout2", e.LINE_CALLOUT_2_ACCENT_BAR = "accentCallout2", e.LINE_CALLOUT_2_BORDER_AND_ACCENT_BAR = "accentBorderCallout2", e.LINE_CALLOUT_2_NO_BORDER = "callout2", e.LINE_CALLOUT_3 = "borderCallout3", e.LINE_CALLOUT_3_ACCENT_BAR = "accentCallout3", e.LINE_CALLOUT_3_BORDER_AND_ACCENT_BAR = "accentBorderCallout3", e.LINE_CALLOUT_3_NO_BORDER = "callout3", e.LINE_CALLOUT_4 = "borderCallout4", e.LINE_CALLOUT_4_ACCENT_BAR = "accentCallout3=4", e.LINE_CALLOUT_4_BORDER_AND_ACCENT_BAR = "accentBorderCallout4", e.LINE_CALLOUT_4_NO_BORDER = "callout4", e.LINE = "line", e.LINE_INVERSE = "lineInv", e.MATH_DIVIDE = "mathDivide", e.MATH_EQUAL = "mathEqual", e.MATH_MINUS = "mathMinus", e.MATH_MULTIPLY = "mathMultiply", e.MATH_NOT_EQUAL = "mathNotEqual", e.MATH_PLUS = "mathPlus", e.MOON = "moon", e.NON_ISOSCELES_TRAPEZOID = "nonIsoscelesTrapezoid", e.NOTCHED_RIGHT_ARROW = "notchedRightArrow", e.NO_SYMBOL = "noSmoking", e.OCTAGON = "octagon", e.OVAL = "ellipse", e.OVAL_CALLOUT = "wedgeEllipseCallout", e.PARALLELOGRAM = "parallelogram", e.PENTAGON = "homePlate", e.PIE = "pie", e.PIE_WEDGE = "pieWedge", e.PLAQUE = "plaque", e.PLAQUE_TABS = "plaqueTabs", e.QUAD_ARROW = "quadArrow", e.QUAD_ARROW_CALLOUT = "quadArrowCallout", e.RECTANGLE = "rect", e.RECTANGULAR_CALLOUT = "wedgeRectCallout", e.REGULAR_PENTAGON = "pentagon", e.RIGHT_ARROW = "rightArrow", e.RIGHT_ARROW_CALLOUT = "rightArrowCallout", e.RIGHT_BRACE = "rightBrace", e.RIGHT_BRACKET = "rightBracket", e.RIGHT_TRIANGLE = "rtTriangle", e.ROUNDED_RECTANGLE = "roundRect", e.ROUNDED_RECTANGULAR_CALLOUT = "wedgeRoundRectCallout", e.ROUND_1_RECTANGLE = "round1Rect", e.ROUND_2_DIAG_RECTANGLE = "round2DiagRect", e.ROUND_2_SAME_RECTANGLE = "round2SameRect", e.SMILEY_FACE = "smileyFace", e.SNIP_1_RECTANGLE = "snip1Rect", e.SNIP_2_DIAG_RECTANGLE = "snip2DiagRect", e.SNIP_2_SAME_RECTANGLE = "snip2SameRect", e.SNIP_ROUND_RECTANGLE = "snipRoundRect", e.SQUARE_TABS = "squareTabs", e.STAR_10_POINT = "star10", e.STAR_12_POINT = "star12", e.STAR_16_POINT = "star16", e.STAR_24_POINT = "star24", e.STAR_32_POINT = "star32", e.STAR_4_POINT = "star4", e.STAR_5_POINT = "star5", e.STAR_6_POINT = "star6", e.STAR_7_POINT = "star7", e.STAR_8_POINT = "star8", e.STRIPED_RIGHT_ARROW = "stripedRightArrow", e.SUN = "sun", e.SWOOSH_ARROW = "swooshArrow", e.TEAR = "teardrop", e.TRAPEZOID = "trapezoid", e.UP_ARROW = "upArrow", e.UP_ARROW_CALLOUT = "upArrowCallout", e.UP_DOWN_ARROW = "upDownArrow", e.UP_DOWN_ARROW_CALLOUT = "upDownArrowCallout", e.UP_RIBBON = "ribbon2", e.U_TURN_ARROW = "uturnArrow", e.VERTICAL_SCROLL = "verticalScroll", e.WAVE = "wave";
})(dl || (dl = {}));
var q;
(function(e) {
	e.AREA = "area", e.BAR = "bar", e.BAR3D = "bar3D", e.BUBBLE = "bubble", e.BUBBLE3D = "bubble3D", e.DOUGHNUT = "doughnut", e.LINE = "line", e.PIE = "pie", e.RADAR = "radar", e.SCATTER = "scatter";
})(q || (q = {}));
var fl;
(function(e) {
	e.TEXT1 = "tx1", e.TEXT2 = "tx2", e.BACKGROUND1 = "bg1", e.BACKGROUND2 = "bg2", e.ACCENT1 = "accent1", e.ACCENT2 = "accent2", e.ACCENT3 = "accent3", e.ACCENT4 = "accent4", e.ACCENT5 = "accent5", e.ACCENT6 = "accent6";
})(fl || (fl = {}));
var pl;
(function(e) {
	e.chart = "chart", e.image = "image", e.line = "line", e.rect = "rect", e.text = "text", e.placeholder = "placeholder";
})(pl || (pl = {}));
var J;
(function(e) {
	e.chart = "chart", e.hyperlink = "hyperlink", e.image = "image", e.media = "media", e.online = "online", e.placeholder = "placeholder", e.table = "table", e.tablecell = "tablecell", e.text = "text", e.notes = "notes";
})(J || (J = {}));
var ml;
(function(e) {
	e.title = "title", e.body = "body", e.image = "pic", e.chart = "chart", e.table = "tbl", e.media = "media";
})(ml || (ml = {}));
var hl;
(function(e) {
	e.DEFAULT = "&#x2022;", e.CHECK = "&#x2713;", e.STAR = "&#x2605;", e.TRIANGLE = "&#x25B6;";
})(hl || (hl = {}));
var gl = "data:image/png;base64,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", _l = "data:image/png;base64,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AAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKSEAhgAAAAAAAAgJRTAAAAAAAAAACmhAAYAAAAAAABICQUwAAAAAAAAQEoogAEAAAAAAABSQgEMAAAAAAAAkBIKYAAAAAAAAICUUAADAAAAAAAApIQCGAAAAAAAACAlFMAAAAAAAAAAKaEABgAAAAAAAEgJBTAAAAAAAABASiiAAQAAAAAAAFJCAQwAAAAAAACQEgpgAAAAAAAAgJRQAAMAAAAAAACkhAIYAAAAAAAAICUUwAAAAAAAAAApoQAGAAAAAAAASAkFMAAAAAAAAEBKKIABAAAAAAAAUkIBDAAAAAAAAJASCmAAAAAAAACAlFAAAwAAAAAAAKREkRUAAACwrUpLSwuGDRvWfMCAAS26du3avKysrLiioqKkZcuWzZs1a1bcvHnz0tLS0rJsNtusuLi4ebNmzUoLCgo+8/eijY2N9Zs3b66pra2tqqur21xTU1NdVVVVs2nTptqNGzdWbdiwoeYvf/nL5hUrVlQtWLBgw6xZs6pqamoaJQYAAEDaKYABAACIiIghQ4aUHnTQQW379u3bql27dq3at2/fpkWLFq2bN29eWVpa2qpZs2bNCwsLm2ez2fLCwsLyoqKi8sLCwtKknK+hoaG6vr6+qqGh4S91dXV/aWhoqNq8eXNVTU3NuqqqqvUbNmxYu2rVqjWrV69e99Zbb6177rnnPpgzZ06NTwYAAABJogAGAADIA8OGDWt+xBFHdBwwYECnLl26dGjdunXHFi1adCgtLe1YUlLSvlmzZq0KCgqK07yDwsLCssLCwrKIaPdp/zuNjY21mzdvXrdp06ZVNTU172/YsGHl2rVr31+2bNnKBQsWrHjyySffnzVrVpVPGAAAAE1Fpuexsd9HfaF+ZcSal0ptCAAAIAE6deqUPf744zvtueeeXbp3796lbdu2XSorKzuXlpZ2KS0t7VBYWFhhSztGQ0PDxpqampU1NTXL169fv+yDDz5Y9s477yybPXv2sj/96U8rVqxYUWdLAAAAbE9t9q6Jog4f/TUFMAAAQEJks9nMt7/97Y4jRozo1bdv397t2rXrXl5e3rWsrKxzcXFx+4gosKUmp7G2tnZVTU3Nso0bNy5btWrV0tdff/2tJ598cvG999672noAAADYFgpgAACAhPne977X6a9Fb/v27Xu1bNmyV1lZWa8kvXOXLauvr9/wl7/8ZdG6desWL1u2bNHChQsX/fGPf1w8derUjbYDAADAliiAAQAAmqhsNps59dRTuxx66KH9+/Tp87n27dv3Ly8v719UVOSRzXlq06ZNKzZu3Pj6+++//8abb775xqOPPvrG3XffvcpmAAAA+CsFMAAAQBNx6qmndvniF784qHfv3v3btWv3uYqKis8VFhaW2wxbUl9fv37Dhg1vfPDBB68vXrz4jccee2z+jTfeuNxmAAAA8pMCGAAAYBc45phjWn/rW9/aq3///kPatGnTv6Kiop9HOLO9NDQ0VG/cuPGtNWvWLFy4cOGcO+6445WHHnporc0AAACknwIYAABgJzjjjDO6f+lLX9qrV69eg1u3bj2orKysR0RkbIadJFddXb103bp18xcvXjz30UcffeXqq69+x1oAAADSRwEMAACwnZWWlhb86le/2u3QQw8d1r17931btmw5qLCwsMxmaEoaGhqqP/zww/nvvPPOzGeeeWbW2LFj36ipqWm0GQAAgGRTAAMAAGwHP/7xj7t+9atf3bdXr15D27Ztu1c2m21jKyRJXV3dmg8++OCVRYsWvfznP/95xh/+8IdltgIAAJA8CmAAAIBtcOKJJ7Y75ZRTDujXr9+w1q1bD81ms61shTSpq6tbt3bt2pfffPPNWbfccsvUe++9d7WtAAAANH0KYAAAgE+hoqKi4IILLhg0YsSI/bp27bpfy5YtB2YymUKbIR/kcrmGDz/8cP6777474/nnn59x4YUXvrZx40aPiwYAAGiCFMAAAAAf4/jjj2/7/e9//8D+/fsf2Lp1630KCgpKbAUiGhsbN61fv37eW2+9NeWGG2545u67715lKwAAAE2DAhgAAOB/ZLPZzAUXXPC5I4888sDu3bsfWFFRsVtEFNgMbFl1dfWSd999d8qsWbNmnnvuuS+vW7euwVYAAAB2DQUwAACQ10pLSwsuvfTSQYcccsjBXbt2HVFWVtbDVmDb1dbWrnr//fdfmDp16uRf/vKXL65evbreVgAAAHYeBTAAAJB3Bg0aVHrBBRd8fs899zywQ4cOBxQVFbWwFdj+Ghsba9euXTtrzpw5T59//vmTX3755WpbAQAA2LEUwAAAQF4YNmxY8/POO+/gIUOGHOZ9vrDz/W0ZfNFFFz07a9asKlsBAADY/hTAAABAarVq1arwyiuv3HfEiBEjO3TocFBhYWGZrcCu19DQUP3+++8/O2XKlIk/+clPZm7cuLHRVgAAALYPBTAAAJAqrVq1Kvztb3+7/3777Xd4x44dRxQWFpbbCjRdDQ0NG99///0pM2bMeOqHP/zhC8pgAACAz0YBDAAApMJZZ53V45vf/OaRvXr1GllaWtrVRiB5ampq3l28ePHEO++8c9LVV1/9jo0AAABsPQUwAACQWMOHDy+/6KKLvjB48OCjW7RoMdBGID0+/PDDV+fNmzfhvPPOe3L69Ol/sREAAIBPRwEMAAAkSqtWrQpvuOGGQ/bbb79/atOmzX6ZTCZrK5BeuVyubs2aNTNmzJjx2JgxYyavW7euwVYAAAA+ngIYAABIhB//+Mddv/e9732lZ8+e/1RcXNzWRiD/1NbWfvD2228/dssttzz029/+9l0bAQAA+L8UwAAAQJNVUVFRcO21137+4IMPPrZ169b7ZTKZAlsBIqJxzZo1M59//vnxp5122hR3BQMAAPx/CmAAAKDJOeWUUzqefvrpx/bu3ftL2Wy2jY0AH6e+vn7j0qVLH/vd7373x+uvv36ZjQAAAPlOAQwAADQJ2Ww2c+uttx5wyCGHnNC6deu9I8LdvsDWaFy7du1L06ZN+/OPfvSjZ1evXl1vJQAAQD5SAAMAALtU//79S6655pp/2nPPPY8tLy/vayPAZ1VTU7NswYIF488999wHp06dutFGAACAfKIABgAAdomf//znPU855ZQTu3btemRhYWGZjQDbW2NjY92KFSuevOWWW+689NJLF9kIAACQDxTAAADATuMxz8Cusn79+rlPP/30f5188slT6+rqcjYCAACklQIYAADY4fr27Vv8hz/84a+Pee5nI8CuUlNT8+68efPu/8EPfvDgwoULN9kIAACQNgpgAABghxkyZEjpNddc89XBgwefWFxc3MFGgKaitrZ21dy5c+/5yU9+8uc5c+bU2AgAAJAWWyqAPYoNAADYJqNHj+4wb968n06ZMuXRYcOGnaH8BZqa4uLi9sOGDTtjypQpj86bN++nJ510UntbAQAA0s4dwAAAwFY599xze33/+9//dufOnY/IZDJZGwGSIpfL1S1fvvzJG2644fbLLrvsbRsBAACSyiOgAQCAz+y8887r+53vfOfbHTt2PDyTyRTaCJBUuVyuYcWKFU/cdNNN//XrX/96sY0AAABJowAGAAC22WWXXTboG9/4xg9at249zDaAtFm7du2su++++9pzzjnnNdsAAACSQgEMAABsNcUvkE8UwQAAQJIogAEAgE9N8Qvks7Vr18665557rvv5z38+3zYAAICmaksFcGHlwOj6UV9orIqoWZG1PQAAyBO/+MUvet9xxx3nHHrooT8pLS3tYiNAPiotLe2y7777HvP973+/X1lZ2ZIpU6assxUAAKCpKetcHwXlH/01BTAAAOS5M844o/u99957zpe//OWflZeX94qIjK0AeS5TXl7e8+CDDx71/e9/v3dEvDVjxowPrQUAAGgqFMAAAMD/ceKJJ7a77777fjJq1Kh/KS8v7xOKX4B/lCkvL+99+OGHj/rWt77VfvXq1Qvnz59fbS0AAMCutqUC2DuAAQAgzwwdOrTs+uuvP6l///4nFRYWltkI20NjY2Ns2rQpqquro6amJurr62PTpk2xefPmqK+vj+rq6qivr4/NmzfHpk2boqGhYZv/fxUWFkZJSUk0a9YsioqKoqysLIqKiqJZs2ZRUlISRUVFUVpa+r9/FRQUCIjtoqGhoeq11167a8yYMffMmTOnxkYAAIBdZUvvAFYAAwBAnujUqVP2nnvuGbXXXnudnM1mK22Ej9PQ0BAbN26MDRs2/J+/Nm7cGBs3boyamprYtGlTbNq0KWpqaqK2trbJnqe4uDhKSkqitLT0f/9eUVERFRUV0aJFi//zV0VFRRQWFvog8LHq6urWvvjii7eceOKJf169enW9jQAAADubAhgAAPLcXXfdddAXv/jF00tLS7vZRn7L5XKxYcOGWLt2baxbty7Wrl37d3+tW7cuNmzYkPd7atGiRbRu3TpatWoVrVu3jjZt2vzvf27dunW0aNHCh4morq5e+sgjj1zzne98Z6ptAAAAO5MCGAAA8tTVV189+MQTTzyzoqJioG3kj8bGxli5cmUsX748Pvjgg1i9evX//n3t2rXR2NhoSZ9RYWFhtGrVKtq1axdt27b937937tw5OnTo4LHTeWbDhg3z77333qvOPPPMebYBAADsDApgAADIM1/72tfaXHrppad27979qIjQRKVUQ0NDrFq1KlasWBHvv//+//595cqVTfqRzGlXXFwcHTp0iI4dO0bnzp2jY8eO0alTp2jXrp1HS6dYLpdrfOeddx76+c9/fv2ECRPW2QgAALAjKYABACBP9OrVq9ldd931jT322OM7hYWFZTaSHh9++GG88847sXTp0njvvfdixYoVsXr16mhoaLCchCgsLIz27dtHp06dolu3btG9e/fo3r27x0mnTENDQ9W8efNu++Y3v/nHJUuWbLYRAABgR1AAAwBAHrjrrrtG/NM//dOZJSUlXWwj2davXx9Lly6Nd955539L3w8//NBiUqqysvJ/y+C//tWqVSuLSbiamppljz322G9Gjx49xTYAAIDtTQEMAAAp9qtf/arPD3/4w5+1atVqL9tIno0bN8aSJUvirbfeikWLFsV7770XmzZtspg8V1JSEl27do0+ffpE3759o3fv3lFeXm4xCbRu3bqXr7322ivGjh27yDYAAIDtRQEMAAApNGjQoNI77rjju7vttttJBQUFWRtJhtWrV8ebb74ZixcvjiVLlsTy5cujsbHRYtiigoKC6Ny5c/Tu3Tt69+4d/fr1i7Zt21pMQjQ2Nta98cYbd33rW9+6ff78+TU2AgAAfFYKYAAASJHS0tKCBx988Jj99tvvn7PZbBsbaboaGhri7bffjrfeeisWLFgQS5YscXcv201FRUX06tUr+vbtG3379o2ePXtGYWGhxTRhdXV1a2bMmHHjV77ylYdqamr85gcAALDNFMAAAJASp59+erdf/vKX51ZWVu5jG03T6tWr47XXXouFCxfGm2++GRs3brQUdooWLVpE3759Y8CAATFw4EB3CDdh69evf/E//uM//vPqq69+xzYAAIBtoQAGAICEGzRoUOm99977w969ex+byWTc4teErF+/PubNmxcLFiyIN954Q+FLk9GiRYvo169fDBgwIPbYY4+orKy0lCYkl8s1LF68eNyJJ554rcdCAwAAW0sBDAAACXbNNdcMOemkk35RVlbWyzZ2vVwuF++++27MnTs3XnvttViyZIl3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B7lcrm7y5Mm//vKXv/yIbQAAwK63pXcAK4ABAMg7paWlBTNnzjyzT58+x9vG39uwYUOMGzcuZsyY4VHPQF7KZDKx3377xde//vWoqKiwkH+waNGiP+27775X1dTUeCwEAADsQgpgAAD4H926dctOnjz5V506dRppG/9fLpeLqVOnxp///OfYuHGjhQB5r6KiIkaNGhX777+/x0L/g+XLlz9+6KGHXvLuu+/W2QYAAOwaWyqAvQMYAIC8MXz48PInnnjiynbt2o2wjf/vnXfeiWuvvTaee+652Lx5s4UARMTmzZtjzpw58dprr0XPnj2jRYsWlvI/Kioq+n7rW98aMnXq1Ofee+89f3AAAMAusKV3ACuAAQDIC9/+9rc73n777X9o0aLFANv4b1VVVXHXXXfFvffeG+vXr7cQgI+wbt26eP7552P9+vWx2267RVFRkaVERElJSefjjjvuoA8++GDKK6+88hcbAQCAnUsBDABAXjv//PP7XXzxxX8oKSnpbBv/bfr06XHttdfGokWLLAPgU3jnnXdi2rRp0bp16+jc2R8nERHZbLbyC1/4whElJSUvTp48eY2NAADAzqMABgAgb/3ud7/b60c/+tFVRUVFrWwjYs2aNXHzzTfHpEmTora21kIAtkJtbW289NJL8c4770Tfvn2jtLQ073dSWFhYNnz48C/26dNn4UMPPbTMpwQAAHYOBTAAAHnp1ltv3f+b3/zmfxYWFjbP913kcrl4/vnn4/rrr4/ly5f7cAB8BitXroxp06ZFRUVFdOvWLTKZTF7vo6CgIDto0KBDBw0atOiBBx54xycEAAB2vC0VwJmex8Z+H/WF+pURa17ym6wAACTTww8//KXDDjvsXzKZTN6/rPGDDz6I22+/Pd544w0fDIDtbMCAAfGtb30r2rRpk/e7yOVyjVOmTPn1yJEjH/LJAACAHavN3jVR1OGjv6YABgAgdV555ZXTPve5z30r3/fQ0NAQjz32WDz++ONRV1fngwGwg2Sz2Tj66KPjC1/4QhQUFOT9Pl5//fU79tprr9/7ZAAAwI6jAAYAIC9ks9nMyy+/fFafPn2Oz/ddvPvuu3HbbbfFe++954MBsJN069YtvvOd70S3bt3yfhdLliy5f5999rmypqam0ScDAAC2PwUwAACpV1paWjBr1qyzevfufVw+7yGXy8WTTz4ZDz74oLt+AXaBbDYbxxxzTBxxxBF5fzfw0qVLHxg6dOjlSmAAANj+FMAAAKRar169mk2ePHlsu3btDsrnPaxcuTJuueWWePvtt30oAHaxnj17ximnnBIdOnTI6z2sXr16yiGHHPIvS5Ys2exTAQAA28+WCuDCyoHR9aO+0FgVUbMia3sAADRpQ4cOLXvqqacub9Omzf75uoNcLhfPPPNMXH/99bF27VofCoAmYP369TFlypQoKSmJnj17RiaTycs9NG/evPtJJ500ZPLkyc+sWLHCoykAAGA7KetcHwXlH/01BTAAAIk1ZMiQ0kceeeSKVq1a7Z2vO6iuro7bb789nnjiiWhs9IRNgKaksbEx5s+fH++//34MGDAgstn8/DlLaWlpp6997WuDn3rqqadXrlxZ75MBAACfnQIYAIDUOfTQQ1s8+OCDv2/ZsuUe+bqDOXPmxNVXX+2RzwBN3PLly+OFF16Ijh075u0joUtLSzudcMIJ+7/00ktPv/3227U+FQAA8NkogAEASJVhw4Y1v++++37TsmXLQfl4/vr6+hg/fnz88Y9/jNpaP0MHSILNmzfHiy++GJs3b47ddtstCgoK8m4HxcXFbY866qg9n3vuuaeXL1/ucdAAAPAZKIABAEiNI488snLcuHG/b9GixcB8PP97770XV111VcyZM8eHASCBFi1aFC+//HL069cvWrRokXfnLykp6XDcccftP2fOnGcWLVq0yScCAAC2jQIYAIBUOPLIIyvvvPPO35aXl++Wj+d/+umn48Ybb4wPP/zQhwEgwf7yl7/ECy+8ECUlJdGrV6+8O3+zZs3aHHXUUfspgQEAYNspgAEASLxjjz227W233faH5s2b98m3s1dVVcXNN98cTz31VDQ2NvowAKRAY2NjzJ8/P5YtWxYDBgyIZs2a5dX5mzVr1uaYY4458M0333xm4cKFNT4RAACwdRTAAAAk2qGHHtritttuuzofy9+33347rrnmmli8eLEPAkAKvf/++/HKK69Enz59orKyMq/Ons1mK4888sh9Zs6c+dTSpUs3+zQAAMCnpwAGACCxjjjiiJb33nvvteXl5f3y6dy5XC4mTZoUN998c1RVVfkgAKRYVVVVTJ06NbLZbPTp0ycymUzenL24uLjtV7/61c+/8sorTy1evLjWpwEAAD4dBTAAAIl06KGHtrj33nt/l2/lb3V1ddx0000xefLkyOVyPggAeSCXy8WCBQvi3Xffjd133z2y2fz5mUyzZs1aH3300fvNmDHjSXcCAwDAp6MABgAgcYYOHVo2fvz4qysqKgbk07mXLVsWV111lUc+A+SplStXxiuvvBKf+9znoqKiIm/O3axZszZHH3300GeeeebJFStW1PkkAADAlimAAQBIlCFDhpQ++uij17Rs2XL3fDr31KlT49prr42NGzf6EADksaqqqpg+fXq0bds2unTpkjfnLikpaT9q1KihTz755JMrV66s90kAAICPt6UCuMB6AABoSjp16pSdMGHCv1dWVu6RL2dubGyMcePGxR133BF1dW56AiCitrY2br755hg/fnw0NjbmzbkrKyv3mDBhwr9369bNXQkAALCNFMAAADQZrVq1Kpw+ffolbdq02T9fzlxdXR2/+93vYtKkSd73C8DfyeVy8fjjj8fvf//7qK6uzptzt2nTZv8pU6Zc0qpVq0KfAgAA2HoKYAAAmoSKioqC2bNnX9KuXbuD8uXMS5cujYsuuijmz5/vAwDAx3r11VfjoosuiqVLl+bNmdu1a3fQ7Nmz/72iosLPrgAAYCu5iAYAoEmYOXPmz9q1a3dIvpz35ZdfjiuuuCLWrVsnfAA+0bp16+KKK66Il19+OW/O3K5du4Nnzpz5M+kDAMDWUQADALDLvfjii2N69OgxKh/Omsvl4oEHHogbbrghamtrhQ/Ap1ZbWxs33HBDPPDAA3nz2oAePXqMevHFF8dIHwAAPj0FMAAAu9SkSZO+NnDgwFPy4ax1dXVx8803x8SJE73vF4BtksvlYuLEiXHLLbdEXV1dXpx54MCBJ0+aNOlr0gcAgE9HAQwAwC7z6KOPHnXggQeekw9nXbduXfz617+OWbNmCR6Az2zmzJnx61//Ol9eJZA58MADz3n00UePkjwAAHyywsqB0fWjvtBYFVGzImtDAADsEDfeeOO+Rx999EWZTKYw7Wddvnx5XHXVVbFy5UrBA7DdbNiwIWbPnh0DBw6MioqKtB8307179/179uz56sMPP7xc+gAA5LuyzvVRUP7RX1MAAwCw011xxRV7fPe7372qoKCgWdrPOmfOnPjtb38bGzduFDwA2111dXVMmzYtOnfuHB07dkz1WTOZTOHuu+9+eJs2bV6aNGnSKukDAJDPFMAAADQZZ5xxRvef/exnvy0sLCxP+1knTJgQd999d9TX1wsegB2moaEhXnrppchms9G3b99UnzWTyRTttddeB/3lL395dubMmRukDwBAvlIAAwDQJBx00EEVf/jDH64pLi7ulOZz5nK5eOCBB+Kxxx4TOgA77c+eBQsWRF1dXfTv3z8ymUxqz1pQUFBywAEHDJs+ffqkpUuXbpY+AAD5aEsFcIH1AACwMwwaNKj0vvvuu7qsrKxXms9ZV1cX1113XUyaNEnoAOx0EydOjOuvvz7q6upSfc6ysrJef/rTn67u379/idQBAODvKYABANjhKioqCh577LGLKyoqBqb5nNXV1XHNNdfE7NmzhQ7ALvPKK6/ElVdeGVVVVak+Z4sWLQZOnDhxbEVFhZ9vAQDA33CBDADADjdz5syftW3b9sA0n3HdunVx2WWXxRtvvCFwAHa5xYsXx2WXXRZr165N9TnbtWt34MyZM38mcQAA+P8UwAAA7FBPPvnkqB49eoxK8xlXrVoVV1xxRSxfvlzgADQZK1asiCuuuCJWrlyZ6nP26NFj1KRJk0ZJHAAA/lth5cDo+lFfaKyKqFmRtSEAALbZjTfeuO+XvvSlCzOZTGp/8fDdd9+NK6+8MtatWydwAJqc6urqmDVrVvTv3z8qKytTe85u3boN79mz57yHH37Yb2MBAJAXyjrXR0H5R39NAQwAwA5x3nnn9T311FOvLigoKE7rGV977bW45pprorq6WuAANFmbN2+OGTNmRI8ePaJ9+/apPGMmkykYNGjQIYWFhVOee+45v5UFAEDqKYABANipjjrqqFb/8R//8YdmzZq1SusZX3755bj++uujrq5O4AA0eQ0NDfHSSy9Fp06dolOnTqk8Y0FBQXbYsGGfnz9//qQ33nhjk9QBAEizLRXA3gEMAMB21a1bt+wNN9zwnyUlJR3TesYpU6bEjTfeGPX19QIHIDHq6+vjxhtvjKlTp6b2jCUlJZ1uuOGG/+jWrZu7GgAAyFsKYAAAtqunn376XyorK/dI6/kmTZoUd955ZzQ2NgobgMRpbGyMO+64I5588snUnrGysnLw008//UtpAwCQrxTAAABsN88///w3unTp8k9pPd/EiRNj3LhxkcvlhA1AYuVyubj//vtTXQJ36dLlS88+++yJ0gYAIB95BzAAANvFTTfdNPzII488L5PJZNJ4vsceeyzGjx8vaABS47XXXotmzZpF3759U3m+zp0779urV695Dz/88DJpAwCQNlt6B7ACGACAz+wXv/hF7x/+8IdXFxQUNEvj+R544IF45JFHBA1A6ixYsCDq6upiwIABqTtbJpPJDBo06ODGxsbnpk6dul7aAACkiQIYAIAd5oADDqj43e9+99tmzZq1TeP5xo0bF5MmTRI0AKm1aNGi2Lx5cwwcODB1ZysoKMjut99+w5577rnH33vvvc3SBgAgLbZUAHsHMAAA2yybzWbuvPPOfyktLe2exvNNmDBB+QtAXpg0aVI89NBDqTxbaWlpj3vuuedfstlsRtIAAOQDBTAAANvs+eef/06HDh0OTePZHn744Xj44YeFDEDeeOSRR+LPf/5zKs/WoUOHw5599tlvSxkAgHygAAYAYJvcd999hw8ePPjUNJ7t/vvvjwkTJggZgLzz2GOPxX333ZfKs+25554/+NOf/nSYlAEASDvvAAYAYKudccYZ3ceMGXN5QUFBcdrONnHixHjkkUeEDEDeWrx4cWSz2ejbt2/ajpbp06fPvn/5y18mz5w5c4OkAQBIsi29A1gBDADAVhk2bFjzG2+88Q/NmjVrl7azPfroo6l99CUAbI2FCxdGUVFR9OvXL1XnKigoKD7wwAP3e/LJJx9dsWJFnaQBAEiqLRXAHgENAMBWuffee39ZWlraPW3nevzxx+PBBx8UMAD8jz//+c8xceLE1J2rtLS0x3333fdLCQMAkFYKYAAAPrVJkyaN6tSp0xEpPFeMHz9ewADwD8aPHx+TJ09O3bk6der0hUmTJn1VwgAApJFHQAMA8Kmcd955fU888cR/z2QyRWk618yZM+Puu+8WMAB8jNdeey06duwYnTt3TtW5unbtuk9BQcHzzz333DopAwCQNN4BDADAZ3LEEUe0vOKKK67NZrOVaTrXyy+/HDfffHPkcjkhA8DHyOVyMXv27OjSpUt06tQpNefKZDJF++yzz/CpU6c+9u67726WNAAASeIdwAAAbLNsNpu55ZZb/q2kpKRjms61YMGCuPnmm6OxsVHIAPAJGhsb4+abb44333wzVecqLS3tcvfdd5+fzWYzUgYAIC0UwAAAbNGkSZO+3rZt2wPTdKZly5bFDTfcEPX19QIGgE+prq4urr322li+fHmqztWuXbsDH3/88VESBgAgLTwCGgCAj3XZZZcN+upXvzo2k8mk5hcH33///bjyyiujqqpKwACwlerq6uLll1+OIUOGRHl5eWrO1aVLl31LS0unPvPMM2ukDABAEngENAAAW61///4lJ5988q8ymUxRWs60YcOG+P3vfx8bN24UMABso40bN8bvfve7VP15WlBQkP3hD394ft++fYslDABA4q9vrQAAgI/y4IMPnl1WVtYrLeeprq6O3/zmN7Fq1SrhAsBntGrVqrjyyiujuro6NWcqKyvr8/DDD58lXQAAkk4BDADA/zF+/Pgju3XrdnRazlNfX5/KdxYCwK60fPnyuO6666K+vj41Z+rRo8dXx40bd4R0AQBIMgUwAAB/53vf+16nI4444py0nCeXy8Vtt90Wb7zxhnABYDt7/fXX47bbbotcLpeaMx155JHnfvvb3+4oXQAAkkoBDADA/6qoqCi4+OKLLywsLCxPy5nGjx8fs2bNEi4A7CCzZs2Khx56KDXnKSwsrPj1r399QUVFhZ+bAQCQSC5kAQD4XxMnThxdWVk5OC3nef7552PixImCBYAd7LHHHosXXnghNeeprKzc89FHHz1RsgAAJFFh5cDo+lFfaKyKqFmRtSEAgDxxwQUX7DZq1KgLM5lMYRrO8+qrr8Ytt9ySqkdSAkBT/7O3d+/e0a5du1Scp2PHjkNzudxzU6ZMWSddAACamrLO9VHwMc/wcwcwAADRt2/f4h//+McXZzKZVPwG4HvvvRc33HBDNDY2ChcAdpKGhoa47rrrYtmyZak4T0FBQfbss88e27dv32LpAgCQqGtZKwAAYPz48T8qKyvrkYazbNiwIX7/+99HbW2tYAFgJ9u0aVP8/ve/j40bN6biPGVlZb3GjRs3RrIAACSJAhgAIM/ddNNNw/v06XN8Gs5SX18f1157baxdu1awALCLrFmzJq699tqor69PxXn69ev3jd///vdDJQsAQFIogAEA8thBBx1Uceyxx/5rRGTScJ477rgjFi9eLFgA2MUWLVoUd955Z1qOU/CNb3zj34YNG9ZcsgAAJOIC1goAAPLXzTfffFZxcXG7NJxl4sSJMX36dKECQBMxbdq0mDRpUirOUlJS0unOO+88Q6oAACSBAhgAIE/913/914FdunT5UhrO8tprr8Wf//xnoQJAEzN+/PhYsGBBKs7SrVu3o2+66abhUgUAoKlTAAMA5KEvfelLlV/5yld+lYazrFixIq6//vpobGwULAA0MY2NjXHdddfFihUr0nCczHHHHfergw46qEKyAAA0ZQpgAIA8dPXVV5+ezWYrk36OmpqauPbaa2PTpk1CBYAmatOmTXHttddGTU1N4s+SzWbb3njjjT+RKgAATZkCGAAgz9x6663Du3Tp8uWknyOXy8Utt9wSK1euFCoANHErV66MW2+9NXK5XOLP4lHQAAA0dQpgAIA8MnTo0LKvfvWrv0jDWSZMmBBz584VKgAkxJw5c+Kxxx5LxVlGjRr1i6FDh5ZJFQCApkgBDACQR+64444fFRcXd0z6OV5++eV45JFHBAoACfPQQw+l4he4SkpKOt5xxx0/lCgAAE2RAhgAIE9cfvnlu/fs2XNU0s/xwQcfxB133JGKR0gCQL7J5XJx2223xZo1axJ/lp49ex57+eWX7y5VAACaGgUwAEAe6NatW/a73/3uv2YymURf/9XX18cNN9wQ1dXVQgWAhKqqqoobb7wx6uvrE32OTCZT8N3vfvdX3bp1y0oVAICmRAEMAJAHxo8ff0pZWVmvpJ/jnnvuiaVLlwoUABJuyZIlcd999yX+HGVlZT3Hjx9/ikQBAGhKFMAAACn385//vOeAAQNGJ/0c06dPjylTpggUAFJi8uTJMWPGjMSfY8CAAaN//vOf95QoAABNhQIYACDFstls5qyzzjo3k8kk+tGEK1asiLvvvlugAJAyd911V6xYsSLRZ8hkMtmzzjrr3Gw2m5EoAABNgQIYACDFxo0b98XKysq9knyG2trauOGGG6K2tlagAJAyf/1zfvPmzYk+R2Vl5V7jxo0bKVEAAJoCBTAAQEoNHz68/OCDDz4t6ee4//77Y/ny5QIFgJRavnx5jBs3LvHnGDFixI+HDRvWXKIAAOxqCmAAgJS69dZbT8tms22TfIYZM2bEc889J0wASLnJkyfHzJkzE32G4uLitrfffvtp0gQAYFdTAAMApNBVV121R48ePb6S5DOsXLky7rrrLmECQJ64++6744MPPkj0GXr27PnVK664Yg9pAgCwKymAAQBSprS0tOAb3/jGT5N8rdfY2Bi333679/4CQB6pqamJ2267LRobG5N8jIJvfvObZ5aWlvqZGwAAu+6i1AoAANJlwoQJX6uoqBiQ5DOMHz8+Fi1aJEwAyDNvvvlmPPjgg4k+Q4sWLQY9+OCDx0gTAIBdRQEMAJAiRx55ZOWwYcN+kOQzzJ07N5544glhAkCemjhxYixYsCDRZxg+fPiPjjjiiJbSBABgV1AAAwCkyBVXXHFyUVFRRVLnr6qqijvvvDNyuZwwASBP5XK5uP3226O6ujqxZygqKmrxm9/85mRpAgCwKyiAAQBS4vzzz+/Xu3fv45J8httvvz0+/PBDYQJAnlu3bl3cfvvtiT5D7969jz///PP7SRMAgJ1NAQwAkALZbDZz6qmn/jyTyST2+m769OkxZ84cYQIAERExe/bsmDFjRmLnz2QyBaeeeurPs9lsRpoAAOxMCmAAgBT44x//eERlZeXgpM6/du3auPfeewUJAPyde+65J9atW5fY+SsrKwf/6U9/+oIkAQDYmRTAAAAJ17dv3+JDDjnkR0k+w9133x01NTXCBAD+Tk1NTdx9992JPsPBBx/8o759+xZLEwCAnUUBDACQcHfdddc3S0pKOiV1/smTJ8e8efMECQB8pLlz58azzz6b2PlLSko63nPPPd+SJAAAO4sCGAAgwb70pS9VDhw48KSkzr9mzZoYP368IAGALXrggQdizZo1iZ2/f//+Jx111FGtJAkAwM6gAAYASLArrrji1MLCwvIkzp7L5eK2226LTZs2CRIA2KJNmzbFbbfdFrlcLpHzFxYWll1++eU/kCQAADuDAhgAIKF+8Ytf9O7evftXkjr/s88+G2+88YYgAYBP5Y033ojnn38+sfN369bt6F/96ld9JAkAwI6mAAYASKgf/vCHP8pkMom8nvvggw/igQceECIAsFXGjRsX69atS+TsmUym4NRTT/2xFAEA2NEUwAAACXTdddcNa9eu3YFJnD2Xy8Udd9wRtbW1ggQAtsqmTZvizjvvTOz8bdq02f+mm27aT5IAAOxICmAAgIQpLS0t+NrXvnZ6Uud/4YUXYuHChYIEALbJq6++GjNmzEjs/Mccc8zpFRUVfiYHAMAO42ITACBhbr/99oMrKip2S+LsGzZsiHHjxgkRAPhM7r///qiqqkrk7OXl5X3/67/+6wgpAgCwoyiAAQASpKKiouCwww47Nanz33vvvYn9YS0A0HRs2LAh7r///sTOf9BBB/1zq1atCiUJAMCOoAAGAEiQ+++//+iysrKeSZx9zpw58dJLLwkRANguXnjhhViwYEEiZy8tLe32xz/+8StSBABgR1AAAwAkRN++fYv33Xfff07i7LW1tXHvvfcKEQDYru6+++6oq6tL5Oz77bffKf379y+RIgAA25sCGAAgIW6++eZRxcXFbZM4+yOPPBJr164VIgCwXa1atSoee+yxRM6ezWbb3njjjV+TIgAA25sCGAAgAYYOHVq21157fSeJs7/33nvxxBNPCBEA2CEmTpwYK1asSOTsQ4YM+c7QoUPLpAgAwPakAAYASIBrr732xKKiosqkzZ3L5eKee+6JxsZGIQIAO0R9fX3cddddkcvlEjd7UVFR5bXXXnuCFAEA2J4UwAAATdwBBxxQMWDAgG8kcfYZM2bEW2+9JUQAYId6880348UXX0zk7AMGDPjG8OHDy6UIAMD2ogAGAGjirrrqqhOKiooqkjb3pk2b4oEHHhAgALBT3H///VFbW5u4uYuKilpcffXV7gIGAGC7UQADADRhBx10UEX//v0Teffvww8/HB9++KEQAYCdYv369TFhwoREzj5w4MBvHHDAARVSBABge1AAAwA0Yf/5n/95bGFhYfOkzb1q1aqYPHmyAAGAnerpp5+O1atXJ27uwsLC8ssuu2yUBAEA2B4UwAAATdQBBxxQMWjQoNFJnP3uu++O+vp6IQIAO1V9fX3cddddiZx99913/+bQoUPLpAgAwGelAAYAaKIuv/zyYwsLC8uTNvfcuXNjwYIFAgQAdokFCxbE3LlzEzd3UVFRi9/97ndflyAAAJ+VAhgAoAkaOnRo2aBBgxL37t+6urr405/+JEAAYJf605/+FHV1dYmbe/fdd//mkCFDSiUIAMBnoQAGAGiCfvOb33ylqKioZdLmfu655xL53j0AIF1Wr14dzz33XOLmLioqann11VcfLUEAAD4LBTAAQBPTq1evZoMHD/5m0uaurq6ORx55RIAAQJPwyCOPRHV1deLmHjJkyLe6deuWlSAAANtKAQwA0MTcdNNNxxQXF7dN2twTJkyIqqoqAQIATUJVVVUifzmtuLi43a233uouYAAAtpkCGACgCWnVqlXhXnvtdVLS5l61alU8++yzAgQAmpTJkyfHqlWrEjf30KFDR7dq1apQggAAbAsFMABAE3LLLbccXlJS0jlpcz/44INRX18vQACgSamvr48HH3wwcXOXlJR0vummmw6VIAAA20IBDADQRGSz2cwBBxzw7aTNvWjRonjppZcECAA0SS+99FIsXrw4cXOPGDHiO9lsNiNBAAC2lgIYAKCJuOaaa/YuLy/vm7S5H3roocjlcgIEAJqkXC6XyLuAy8vL+1111VV7SRAAgK2lAAYAaCK+8pWvfDdpM8+bNy8WLlwoPACgSVu4cGG8+uqrrg8BAMgLCmAAgCbgsssuG1RZWblPkmbO5XIxfvx44QEAifDAAw8k7qklrVu33veSSy7pLz0AALaGAhgAoAkYNWrUCUmbefbs2bFs2TLhAQCJsGzZsnjllVcSN/cJJ5xwovQAANgaCmAAgF3sn//5nzt37NjxiCTN3NjYGA888IDwAIBEGT9+fDQ0NCRq5k6dOn1h9OjRHaQHAMCnpQAGANjFfvSjH30tk8kk6rps2rRpsWrVKuEBAImyatWqeOGFFxI1cyaTKfzpT386SnoAAHxaCmAAgF1o0KBBpX369Plqkmaur6+PCRMmCA8ASKQJEyZEXV1dombu27fvV/r27VssPQAAPg0FMADALnTZZZcdXlRUVJGkmadOnRpr164VHgCQSOvXr48pU6YkauaioqLK3/zmN0dIDwCAT0MBDACwi2Sz2cy+++57UpJmrqurc/cvAJB4jz76aOLuAt5///1PymazGekBAPBJFMAAALvI1VdfPbSsrKx3kmaeMmVKbNiwQXgAQKJt2LAhnn/++UTNXFZW1ueqq67aS3oAAHwSBTAAwC7y5S9/+bgkzVtfXx8TJ04UHACQCo8//nji7gL+0pe+dLzkAAD4JApgAIBdYPTo0R3atm07IkkzT5s2LdatWyc8ACAVPvzww5g+fXqiZm7fvv2I0aNHd5AeAABbogAGANgFfvrTn47KZDKFSZm3vr4+HnnkEcEBAKnyyCOPRH19fWLmzWQyhT/96U+/JjkAALZEAQwAsJN16tQp26dPn6OTNLO7fwGANFq3bl1MmzYtUTP36dPnmE6dOmWlBwDAx1EAAwDsZFddddUB2Wy2dVLmbWxsjEmTJgmOVOvYsWN06OCJmgD5aNKkSdHY2JiYebPZbOurrrrqAMkBAPBxFMAAADvZiBEjvp6keV988cVYtWqV4Ei1Ll26xIUXXhinnXZadO3a1UIA8siqVavipZdecj0JAEBqKIABAHaiM844o3tlZeXeSZk3l8vFxIkTBUdeyGQyMXjw4PjVr34VY8aMcUcwQB55/PHHI5fLJWbeysrKvc8444zukgMA4KMogAEAdqJTTjnlqxGRScq8CxYsiPfee09w5JVMJhN77713XHjhhTFmzJho3769pQCk3HvvvRcLFy5M1B9X/3NdCQAA/4cCGABgJ+nVq1ezXr16fTlJM3v3L/nsr0XwBRdcECeffHK0bdvWUgBSLGnXPb169fpyr169mkkOAIB/pAAGANhJrrjiioOLiopaJmXeBN4JAztEYWFhDB8+PC688MIYPXp0VFZWWgpACi1YsCCWLVuWmHmLiopaXnnllYdIDgCAf6QABgDYSYYPH/6VJM2btHfhwY5WVFQUI0aMiEsuuSRGjx4dLVu2tBSAFMnlcvH4448naub99tvvK5IDAOAfKYABAHaC0aNHd6isrByalHnXrl0bL7/8suDgI/y1CL744ovjhBNOiBYtWlgKQEq89NJLsW7dusTMW1lZudfo0aM7SA4AgL+lAAYA2AlOP/30o5J07fXMM89EQ0OD4GALiouL47DDDouxY8fGqFGjoqyszFIAEq6hoSGeeeaZJI1c8D/XmQAA8P8vEq0AAGDHymazmX79+n05KfPW1tbGlClTBAefUnFxcYwcOTIuvfTSGDVqVJSWlloKQII9//zzUVtbm5h5+/Xr9+VsNpuRHAAAf6UABgDYwX7zm9/sWVJS0jkp886YMSOqq6sFB1uppKQkRo4cGZdcckkcffTRUVJSYikACVRdXR0zZ85M0p8/na+44orBkgMA4K8UwAAAO9gXvvCFLyVl1lwuF08//bTQ4DNo3rx5HHXUUXHJJZfEyJEjI5vNWgpAwjz11FORy+USM++RRx75ZakBAPBXCmAAgB1oyJAhpZ07dz4iKfO+/vrrsWLFCsHBdlBeXh6jRo2KSy+9VBEMkDArVqyI119/PTHzdunS5fD+/ft79AQAABGhAAYA2KHGjh17aGFhYWJeCOruX9j+KioqYtSoUXHxxRfH4YcfHkVFRZYC4LpouyosLGz+H//xHwdLDQCACAUwAMAOteeeex6ZlFnXrl0b8+bNExrsIK1atYrjjz8+LrroohgxYkQUFPh2DKApmzdvXqxZsyYx8+61115HSg0AgAgFMADADnPMMce0bt269b5Jmfe5556LxsZGwcEO1qZNmxg9enRcfPHFimCAJqyxsTGee+65JP35MvyYY45pLTkAAPykAQBgBznzzDMPz2Qyibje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FpafffbZvaQFAJA+CmAAgE9p//3375+EOV9//XVhAXmjvLw8Ro0aFf/+7/8eI0eOjGw2aymA67FP6fOf//xAaQEApI8CGADgU+rRo8fuTX3G2traePvtt4UF5J2KiooYNWpUXHzxxXH44Yc3+XdvAum2ePHiRLySo1evXoOkBQCQPgpgAIBPqXXr1k3+DoklS5ZEQ0ODsIC81apVqzj++OPj4osvjhEjRkRBgW97gZ2voaEhlixZ0uTnbNOmjQIYACCFfCcMAPApDBkypLR58+a9m/qcb775prAAIqJ169YxevToGDt2rCIYcF32MZo3b95n0KBBpdICAEgX3wEDAHwKp556av9MJtPkr53eeustYQH8jTZt2sTo0aPjvPPOi+HDhyuCAddlfyOTyRT84Ac/+Jy0AADSxXe+AACfwuDBg5v84/Hq6+tj0aJFwgL4CJ06dYqTTz45/u3f/i323nvvyGQylgLsUIsXL07Eqzn23HPPgdICAEgXBTAAwKfQpUuXAU19xnfeeSfq6uqEBbAFnTt3jjFjxiiCgR2utrY23n333SRc53oPMABAyiiAAQA+hZYtW/Zv6jN6/DPAp9elS5cYM2ZMnHvuuTF48GALAfL2+iwJ17kAAGwdBTAAwCcYPnx4eUlJSeemPqfHPwNsvV69esVpp50W55xzTvTvrwMB8u/6rLS0tPPw4cPLpQUAkB4KYACAT/Ctb31rt4ho8s8IXbx4sbAAtlGfPn3irLPOinPOOSd22203CwG2i4T8gl7m29/+dj9pAQCkhwIYAOAT7L777k2+CVi7dm1s2LBBWACfUZ8+feLss8+OM888M3r27GkhwGfy4Ycfxrp165r8nAMHDlQAAwCkSJEVAABsWadOnZr8D8TefvttQQFsRwMGDIgBAwbEggULYvz48bF06VJLAbb5Oq1Vq1audwEA2GkUwAAAn6CyslIBDJCnBgwYEP3794958+bFQw89FO+++66lAFtlyZIlsddeezX1613PvgcASBEFMADAFnTq1CnbvHnzXk19ziVLlggLYAfJZDIxePDg2GOPPeLll1+OBx98MFauXGkxQGqu05o3b967Xbt2RatXr66XGABA8nkHMADAFowZM6ZnJpPJNuUZGxsbPZoUYCfIZDKx9957x4UXXhhjxoyJ9u3bWwrwiZYuXRqNjY1NesaCgoLsqaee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k8nE7NmzY+LEibFmzRoNAXif/VNSzJo161kTAwBongTAAAC70O233/7KOeecszU/P78022sdMGBAtG/f3tWu0My9+uqrMWnSpFi1apVmALyPjh07xgEHHJCIWhsbG6u/8Y1v/NXUAACaJwEwAMAutHLlyob169fP6tat2+hsrzWVSsXhhx8ekyZNMjhohubMmROTJ0+OJUuWaAbAh3D44YdHKpVKRK3r16+fVVFR0WhqAADNU54WAADsWq+++mpirts77LDDDAyamTfffDP+/d//PX7yk58IfwE+pFQqFSNGjEhMva+88sozpgYA0Hw5AQwAsIvddNNNz5166qnV+fn5rbO91m7dukX//v1j4cKFBgc5btmyZfHYY4/F/PnzNQPgIzrggAOic+fOiai1sbFxy4033jjL1AAAmi8BMADALrZy5cqG8vLyGT179vx0Euo9+uijBcCQw5YvXx7jxo0T/AJ8wv1SUpSXlz9TXl7eYGoAAM2XABgAYDeYMWPGUxdccEEiAuAhQ4ZE69ato7q62uAgh6xcuTImTJgQc+fOjUwmoyEAH1ObNm3i0EMPTUy9zz777FOmBgDQvPkGMADAbvDVr371lYaGhk1JqLWgoCCOOOIIQ4McsW7duvj5z38ed955Z8yZM0f4C/AJjRw5MvLz8xNRa0NDw8abbrrpVVMDAGjenAAGANgNKisrm1atWjW9T58+5ySh3qOPPjqefPJJQREk2Pr16+Oxxx6L2bNn+3cZYBdJpVIxatSoxNS7cuXKadXV1WmTAwBo3pwABgDYTaZNm5aY6/c6duwYAwYMMDRIoA0bNsSvf/3r+Nd//dd49dVXhb8Au9CAAQOiY8eOian36aefftLUAAAQAAMA7CZf+9rX5tTX11ckpd6jjjrK0CBBqqqq4v77749vf/vb8eKLL0ZTU5OmAOxiRx55ZGJqra+vX/eNb3zjdVMDAMAV0AAAu0ltbW16xYoVT++///6fT0K9hx56aLRt2zaqqqoMD7LYli1bYsqUKfHcc8/F9u3bNQRgN2nbtm0MGTIkMfUuX778qdraWtc/AwDgBDAAwO70xz/+cUJSas3Pz4/jjjvO0CBL1dTUxKOPPhq33XZb/OUvfxH+Auxmxx57bOTn5yel3Myvf/3rCaYGAECEABgAYLe66667llZXV89PSr1HH310tGjRwuAgi7wd/H7jG9+IqVOnRn19vaYA7GYtWrSIo48+OjH1btmy5Y177rlnhckBABDhCmgAgN3u9ddfn3T44YcPSEKtxcXFcdhhh8XMmTMNDvayurq6ePrpp2PatGmxbds2DQHYgw477LAoKSlJTL3z5s17wtQAAHibE8AAALvZ9773vanpdLohKfWecMIJkUqlDA72koaGhpg6dWrceuut8fjjjwt/AfawVCoVJ5xwQmLqTafT27/73e8+ZXIAALzNCWAAgN1s+vTpWyoqKmZ26dIlER/Y7d69e/Tv3z/efPNNw4M9qKGhIaZNmxZPPfVUVFdXawjAXnLAAQdE9+7dE1NvRUXFczNmzPAXBwAA/+QEMADAHjBr1qxEXcuXpFMvkHTpdDqee+65uP322+PRRx8V/gLsZccff3yi6p0xY8YkUwMA4J2cAAYA2AO++tWvvnT66adXFRYWtk1CvQMHDoyOHTvGhg0bDA92k3Q6HbNmzYrJkyfHxo0bNQQgC3Ts2DEGDhyYmHobGhoqb7755pdMDgCAd3ICGABgDygvL29YsWLF1MRsEvPy4sQTTzQ42A3S6XS8+OKL8Z3vfCfuv/9+4S9AFjnppJMiLy85r8tWrFgxpaKiotHkAAB4JwEwAMAe8qtf/erRiMgkpd6jjjoqysrKDA52kUwmE6+++mp873vfi1//+texdu1aTQHIImVlZXHUUUcl6q+W//7v//6zyQEA8G4CYACAPeQ///M/l1dWVv4tKfUWFhbGMcccY3CwC7wd/P785z+PNWvWaAhAFjruuOOioCA5X0urqqqa/dOf/nS1yQEA8G4CYACAPeill14al6R6jzvuuCgqKjI4+JjmzJkTd911V/z85z+P1au9owfIVkVFRYn7xbcXXnhhnMkBALAzBVoAALDnjB079pkFCxZUFhYWtktCvSUlJXHEEUfE9OnTDQ8+gjfffDPGjx8fb731lmYAJMCRRx4ZJSUliam3oaFh0zXXXPOsyQEAsDMCYACAPai8vLxh6dKlE/v3739xUmo+8cQT49lnn410Om2A8AEWLVoUjz32WCxevFgzABIiLy8vTjzxxETVvGTJkifKy8sbTA8AgJ3ucbUAAGDP+u1vfzsxIjJJqbdjx44xdOhQg4P3sXz58rj77rvjRz/6kfAXIGGGDRsWHTp0SFLJmd/85jePmxwAAO9FAAwAsIf953/+5/JNmza9kqSaTz/99EilUoYH77Jy5cr4yU9+Et///vdj/vz5GgKQMHl5eXHGGWckquZNmza9fM8996wwPQAA3osroAEA9oKXXnpp/KmnnnpYUurt2rVrDBkyJGbPnm14EBHr1q2L8ePHx+zZsyOTyWgIQEINHTo0OnfunKiaX3jhhQkmBwDA+xEAAwDsBZdffvkzS5YsWVdUVNQlKTWfccYZ8be//U3YRbO2fv36eOyxxwS/ADkglUrF6aefnqia6+rq1lx22WXTTQ8AgPcjAAYA2AsqKyub5s+f/8ihhx56dVJq7tatm1PANFsbNmyIxx9/PF555ZVoamrSEIAc8KlPfSq6du2aqJrfeOONcdXV1WnTAwDg/fgGMADAXvL1r399XDqdrktSzb4FTHNTVVUV999/f3z729+OF198UfgLkCNSqVR8+tOfTlTN6XS69pvf/OZjpgcAwAdxAhgAYC+ZMWNG9Zo1a/7Ss2fPxLx97N69ewwcODDmzJljgOS0LVu2xIQJE+KFF16IxsZGDQHIMYceemh069YtUTWvXr36qRkzZlSbHgAAH8QJYACAvejXv/71HyMiUR8SPeuss5wCJmdt27YtHn300bjtttviueeeE/4C5KC8vLwYM2ZM0srO/OpXv/qT6QEA8KH2vFoAALD3fP/733+rqqoqUR/V7dGjR3zqU58yPHJKfX19TJ06Nb71rW/F1KlTo76+XlMActSIESOiS5cuiap506ZNf73rrruWmh4AAB+GABgAYC975plnHkpazWeccUbk5dlKkjvmzZsXjz76aGzdulUzAHJYQUFBnH766Ymre9q0aQ+aHgAAH5a3dgAAe9nYsWNn1tfXr01SzZ07d47DDjvM8ACARBk5cmR06NAhUTXX1dWtHjt27POmBwDAhyUABgDYyyorK5tee+21Pyat7jPPPDMKCgoMEABIhBYtWiTy9O/s2bP/UF1dnTZBAAA+LAEwAEAWuOqqqyY0NjZWJanm9u3bx9FHH214AEAiHHfccdGmTZtE1dzQ0LDxiiuumGh6AAB8FAJgAIAssGDBgrqFCxc+lrS6R48eHYWFhQYIAGS1li1bxsknn5y4uhcuXDhu6dKl200QAICPQgAMAJAlvv71r/8pnU7XJqnmtm3bximnnGJ4AEBWO+2006K0tDRRNTc1NdV+7Wtfe8j0AAD4qATAAABZ4umnn968fPnyxF3xN3r06GjXrp0BAgBZqUOHDnH88ccnru5ly5ZNmD59+hYTBADgoxIAAwBkkbvvvvtPmUymKUk1FxYWxumnn254AEBWOvPMMxP3yYpMJtN41113/dH0AAD4OATAAABZ5Be/+MWatWvXTkta3UcccUT06tXLAAGArNK7d+847LDDEld3eXn5X+6///51JggAwMchAAYAyDIPP/zwn5JWcyqVijPPPNPwAICsMmbMmEilUomr+8EHH/yT6QEA8HEJgAEAsszXv/71NzZs2DAraXUPHDgwDj74YAMEALLCoEGDYsCAAYmru6KiYuatt966wAQBAPi4BMAAAFlo3Lhxv01i3WPGjIm8PFtMAGDvysvLizFjxiSy9j//+c+/NUEAAD7RflgLAACyz/XXXz+nqqrqr0mru1evXnHUUUcZIACwVx1zzDHRvXv3xNW9adOmV2666aa5JggAwCchAAYAyFJ/+tOf7k1i3WPGjInS0lIDBAD2ijZt2sRZZ52VyNofeOCBe00QAIBPSgAMAJClbrrpprlJPAVcXFwcZ555pgECAHvFWWedFS1btkxc3Zs2bXrl5ptvnmeCAAB8UgJgAIAsNm7cuF8lse5Ro0ZF7969DRAA2KP69OkTI0eOTGTtjz322K9MEACAXUEADACQxcaOHTu7qqrqb0mrO5VKxfnnnx+pVMoQAYA9tv/4/Oc/n8j9R2Vl5d+uueaav5kiAAC7ggAYACDLTZ069bdJrLtv374xZMgQAwQA9ojDDjsssTeQTJ48+TcmCADAriIABgDIcpdeeumLVVVVryax9s9//vNRXFxsiADAblVaWhrnn39+Imuvqqr66+WXX/6SKQIAsKsIgAEAEuChhx76WRLrLisri9NPP90AAYDd6qyzzoqSkpIklp753e9+91MTBABgVxIAAwAkwA033DB3w4YNs5JY+3HHHRd9+vQxRABgt+jbt28cddRRiay9oqJi1te//vU3TBEAgF1JAAwAkBA///nPfxoR6aTVnUql4vOf/3zk5dl6AgC7Vn5+flx00UWRSqWSWH76F7/4xX+bIgAAu5q3cAAACXHHHXe8tW7duulJrL13795xzDHHGCIAsEudcMIJ0b1790TWXl5e/pc77rjjLVMEAGBXEwADACTI3XfffW8mk2lKYu1nnXVWtG3b1hAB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onv37vEv//IvccABBzSrdWcymaYnnnji9s997nPPeAoAAODDEQADAJBYDz/88NJjjjlmY+/evY+KiGZzFKq0tDSGDx8eq1evjvXr13sQAHLcwIED45prrol27do1t6VnZsyY8YOzzjprqqcAAAA+PAEwAACJdv/99795zDHHVO6zzz5HRDMKgVu0aBGHHXZYtGzZMhYuXBjpdNrDAJBjCgoK4pxzzonzzz8/WrRo0dyWn37uuefuOuWUUyZ4EgAA4KMRAAMAkHi///3v5w8bNmxF3759j2lO10GnUqno27dvDB06NBYvXhxbtmzxMADkiJ49e8YNN9wQgwcPblbf+434x7XPU6ZM+fbpp58+2ZMAAAAfnQAYAICc8OCDDy4ZNmzYin79+jWrEDgionXr1nHEEUdEfX19LF261MMAkGCpVCpOOOGEuOKKK6JNmzbNbv07wt9vnXPOOX/xNAAAwMcjAAYAIGc89NBDS4YNG7a8X79+xza3EDg/Pz8OPvjg6NWrV8yfPz8aGho8EAAJU1JSEpdffnmccMIJkZ+f3+zWn8lkGp944olvffazn53maQAAgI9PAAwAQE556KGHlo4cOXJdnz59RqWa252ZEdG1a9cYNmxYLFu2LCorKz0QAAnRt2/fuO6662K//fZrluvPZDLpp59++rvnnHPO054GAAD4ZATAAADknD/96U+LDj300KX7779/s7sOOiKiuLg4jjzyyCgpKYk333wz0um0hwIgSxUUFMRnP/vZuPDCC6OkpKRZ9iCdTjc88sgjt5x//vnTPREAAPDJCYABAMhJDz/88NId3wQelUqlmt09mqlUKvr06RMHH3xwLFy4MLZt2+ahAMgynTt3jrFjx8bQoUOjGV5aERH/CH+feOKJ2y+88MLnPBEAALBrCIABAMhZDz300JIePXq8NmjQoGPz8vJaNMcetG3bNkaNGhVNTU2xZMkSDwVAFkilUjF69Oi48soro0OHDs22D01NTdt++9vf/stll132oqcCAAB2HQEwAAA5bdKkSeXdu3efM3jw4GYbAufn58eAAQOiV69esWDBgti+fbsHA2Avad26dVx66aVx/PHHR35+frPtQ2NjY/WvfvWrf7nuuute81QAAMCuJQAGACDnTZ48eW1jY+OMI4444uiCgoKS5tqHrl27xqhRo2Lbtm2xcuVKDwbAHpRKpWLUqFExduzY6NWrV7PuRX19/fo77rjjK9/61rcWejIAAGDXEwADANAsPP/881UbNmx45rjjjjuqsLCwrLn2obCwMAYNGhT77bdfLF68OGpraz0cALtZ+/bt44orrogTTzwxCgub9/uU2tralTfffPPVP/nJT1Z7MgAAYPcQAAMA0Gz87W9/27p27doZJ5xwwsjCwsK2zbkXnTp1ipEjR0Z1dbXTwAC70ciRI+Pqq6+OHj16NPte1NTULL/hhhuu/e1vf7vOkwEAALuPABgAgGbltdde2zpv3rynTznllKFFRUWdmnMvCgsL49BDD4399tsvFi1a5DQwwC709qnfk08+udmf+o2I2Lx587yLL774unHjxm30dAAAwO71fgFwat9zYsTOftC4LmLjq610DwCAxOrVq1fhs88++69du3Y9QTciGhoaYurUqTF58uRobGzUEICPqaCgIE499dQYPXq04HeH8vLyp4499tjvrly5skE3AABg9+swrDYKuuz8ZwJgAAByWuvWrfNeeumlm/fdd9+zdeMfVq9eHffff38sWbJEMwA+ov322y8uuugi1z2/w8KFC38/fPjwnzY0NGR0AwAA9gwBMAAAzd7zzz9/8aGHHnp1RKR0IyKTycTMmTPjz3/+c9TV1WkIwAcoKSmJ8847L0aMGBGplL9Kdki//PLL9xx77LEPagUAAOxZ7xcA+wYwAADNwn333Tfn+OOP39yrV6/DQwgcqVQqevfuHcOHD49169ZFRUWFhwTgPRxyyCExduzY6N+/v/B3h0wm0/jMM8/828knnzxONwAAYM97v28AC4ABAGg2fve7370xePDgJf369Ts6lUrl60hEcXFxjBgxInr06BFLly6N2tpaTQHYoUOHDvGFL3whzjzzzCguLtaQHZqammoeeOCBWz73uc9N1w0AANg7BMAAALDDww8/vKygoOC54cOHH1FQUFCqI//QrVu3OO6446K0tDQWL14cTU1NmgI0Wy1btoxzzjknLr300ujevbuGvENtbe2K22677arbbrvtDd0AAIC9RwAMAADv8Oyzz25avHjx0yeddNKQoqKiTjryD3l5edGnT58YOXJkbN26NVatWqUpQLNz+OGHx1e+8pUYMGBA5OXlacg7VFVV/e3CCy+8/oEHHvDdAAAA2MsEwAAA8C7z58+vefbZZ58+44wz+hcXF/fSkf/RsmXLGDJkSOyzzz6xdOnSqKmp0RQg53Xs2DG++MUvximnnBItW7bUkHdZt27dMyeffPI3Xn755W26AQAAe9/7BcCpfc+JETv7QeO6iI2vttI9AAByWmFhYer555//0sEHH3y5bvxfTU1N8fzzz8f48eOjurpaQ4Cc07p16zjzzDPjyCOPdOJ35zJ///vff3rMMcfc39DQkNEOAADIDh2G1UZBl53/TAAMAAARMWnSpM8cc8wxt6RSKdfg7ERNTU1MmTIlpk2bFg0NDRoCJF5hYWGccsopcdJJJ0VRUZGG7EQ6na6fOnXqd88555y/6AYAAGSX9wuAXQENAAAR8Yc//GHhfvvt98aAAQOOysvLkwS8S2FhYQwYMCCGDh0amzZtinXr1mkKkFiDBw+Oq666KoYOHRoFBQUashONjY1Vv//972/5whe+MEs3AAAg+/gGMAAAfAgTJkxYXV1dPf3II4/8VGFhYTsd+b9KS0vjsMMOi/79+8eaNWti8+bNmgIkRu/evePyyy+PU045JUpLSzXkPWzdunXxLbfccs33vve9hboBAADZyTeAAQDgI+jTp0+LJ5988us9evQ4TTfe3/z58+ORRx6JlStXagaQtXr16hXnnHNODBgwQDM+wKpVq5444YQTfrBy5Ur3/QMAQBbzDWAAAPgYnnnmmfOHDx9+fSqVytON95bJZGL27Nkxbty4qKio0BAga3Tu3DnOOuusGDp0aKRSKQ15/z/Lm2bNmvXDk08++THdAACA7OcbwAAA8DH85je/eX3//fd//cADDzzSd4HfWyqViu7du8cxxxwT7dq1i2XLlkV9fb3GAHtN27Zt49xzz42LL744evToIfz9AI2NjdUPPvjgLZ/97Gf/ohsAAJAMvgEMAAAf0/jx41dFxPOHHXbYiMLCwjIdeW95eXnRu3fvOOqoo6KgoCBWrlwZjY2NGgPsMcXFxXHKKafEl770pejbt2/k5bnA4YPU1tau+MEPfnD9LbfcMk83AAAgQf/94xvAAADwyQwePLjVo48++s1u3bqdpBsfTn19fTzzzDMxderU2LZtm4YAu01ZWVmceuqpceSRR0ZRkQsbPqyVK1c+/ulPf/pHixcvdm0DAAAkjG8AAwDALvLkk0+edeSRR96USqVcl/MhCYKB3eXtE7/HHnus4PcjyGQyDbNmzfoP3/sFAIDk8g1gAADYRX7/+98v6NGjx2uHHHLIyPz8fL8x+SEUFBREv3794qijjoq8vLxYtWqVq6GBT6Rly5ZxwgknxBVXXBEHHXRQFBQUaMqH1NDQsOG3v/3t1z7/+c8/oxsAAJBcroAGAIBd7Lzzzut4991339m2bdvBuvHR1NTUxLPPPhvTpk2LLVu2aAjwoZWVlcXxxx8fxxxzTBQXF2vIR1RVVfW3a6+99vZHHnlkg24AAECyuQIaAAB2g06dOhVMmzZtbN++fT8XESkd+WgaGhri+eefjyeffDI2bJBFAO/7522cdNJJccQRR0RhodvKPobMokWL/nTsscf+pLKyskk7AAAg+QTAAACwG/3hD38Ydfrpp99WUFDQRjc+unQ6Ha+++mpMnTo1Vq5cqSHAP/Xq1StOOeWUGDp0aOTl5WnIx9DY2Fg1YcKEOy666KKZugEAALlDAAwAALvZaaed1vbee+/9docOHUbqxse3fPnymDZtWrz88suRTqc1BJqhvLy8OOyww+L444+P3r17a8gnsHHjxue//OUvf3fSpElVugEAALlFAAwAAHtAYWFh6qmnnjpv+PDh16RSKXeUfgIbNmyIGTNmxHPPPRc1NTUaAs1AcXFxjBo1Ko4++ujo2LGjhnwCmUym4ZVXXvl/J5100kMNDQ0ZHQEAgNzzfgFwftuDoufOfpDeFlFb7p0VAAB8WOl0On7zm9+8Xlpa+uLgwYM/VVhYWKYrH09xcXEMGDAgjj322GjTpk2sXbs2amtrNQZyUIcOHeKMM86ISy+9NAYOHBjFxcWa8gnU1tau+slPfnLjxRdf/IybFAAAIHcVd2+MvNKd/8wJYAAA2A1OPPHENvfdd9+tnTp1Olo3PrnGxsb429/+Fs8++2wsWrRIQyAH9OvXL44++ugYNmxYFBQUaMguUFFR8cwXv/jFf5s+ffoW3QAAgNzmCmgAANhLHn744RNGjx799YKCgta6sWusX78+Zs6cGc8//3xUV1drCCRIaWlpHHnkkXHUUUdF586dNWQXaWxs3DJ16tS7PvvZz/5FNwAAoHkQAAMAwF50ySWXdP3+97//rXbt2g3VjV2nsbExXnvttXjuuedi/vz5GgJZbMCAATFq1KgYPHiw0767WFVV1atf//rXv/e73/1urW4AAEDzIQAGAIC9rF27dvlTp0699OCDD740lUrl68iutXz58nj++efj5ZdfjpqaGg2BLFBSUhLDhw+PI444Inr37q0hu1gmk2mcN2/efSeeeOJvq6urfewXAACaGQEwAABkia9//ev73Xjjjf9aWlraXzd2vXQ6HW+++WY899xz8dprr0VjY6OmwB5UUFAQgwcPjlGjRsUBBxwQeXl5mrIbVFdXL/zP//zPf/3BD36wRDcAAKB5EgADAEAWOfjgg1v9+c9/vrZ3795jIiKlI7tHZWVlvPjii/HCCy/EunXrNAR2o65du8bIkSPj8MMPj7Zt22rI7pNZunTpn88888z/t3jx4nrtAACA5ksADAAAWejuu+8eePHFF9/WqlUrd6PuZuXl5fHqq6/GSy+9FOvXr9cQ2AU6d+4cI0aMiGHDhkW3bt00ZDerqalZ9tvf/vbOm266aa5uAAAAAmAAAMhS/fr1K3r44Ycv79+//4WpVMpdqXvA8uXL46WXXoqXX345qqurNQQ+grKyshg+fHiMGDHCd333kEwmk164cOEfzj777F8sXbp0u44AAAARAmAAAMh6P/3pT4d97nOf+2bLli176Mae0dDQEHPnzo2//vWvMXfu3Ni+Xa4CO9OyZcsYNGhQDBs2LA455JAoKCjQlD2ktrZ21R//+Mc7rr322r/rBgAA8E4CYAAASIA+ffq0ePTRR69wGnjPS6fTsXTp0nj11VedDIaIaNu2bQwbNiyGDRsWffr0ibw8fyTtSZlMpuG11177+ZlnnvmnioqKRh0BAADeTQAMAAAJ8uMf//jQCy644JutWrXaRzf2vLdPBs+ePTvmzp0bdXV1mkKzUFZWFoMHD45hw4ZF//79Iz8/X1P2gpqammX333//nTfccINv/QIAAO9JAAwAAAnTrl27/HHjxp37qU996qq8vDwb870kk8nEihUrYu7cuTFnzpxYsWJFZDIZjSEnpFKp6Nu3bwwbNiwGDRoUHTt21JS9qKmpqfbVV1/92ZgxY/5cWVnZpCMAAMD7EQADAEBCffnLX+5x++23f7V9+/aH68bet2XLlnjjjTdizpw5MW/evKivr9cUEqVly5Zx8MEHx6BBg+KQQw6J0tJSTckCGzdufPG73/3uv//iF79YoxsAAMCHIQAGAIAEKywsTE2cOPGMkSNHXlNQUNBaR7JDXV1dvPnmm/HGG2/EG2+8EevXr9cUslKXLl3ioIMOioMOOigOOOCAKCoq0pQs0djYuGXmzJk/PvPMMyc2NDS4XgAAAPjQBMAAAJADjjzyyNY/+9nPrujbt++5EZGnI9mluro6Fi5cGPPnz4958+ZFZWWlprBXtGvXLg455JAYMGBA9O/fP1q39nsjWSj91ltv/fmqq676xaxZs6q1AwAA+KgEwAAAkEN++ctfjhgzZsyNrVq16q0b2SmdTsfKlStj0aJFsXDhwli8eHFs27ZNY9gtSkpKol+/ftG/f//Yf//9o1evXpGX53dEslVNTc3yRx999EdXXnnlK7oBAAB8XAJgAADIMd26dSt8+OGHPzd48ODL8vPzbdyzXCaTiTVr1sTChQtj0aJFsWjRotiyZYvG8LGUlZVF//79/xn6du/ePVKplMZkuaampprXXnvtV2PGjHmgoqKiUUcAAIBPQgAMAAA56rjjjiv7r//6r8tdC508mzdvjuXLl8eKFSti+fLlsXjx4qipqdEY/pfi4uLo169f9O7dO/bZZ5/Yd999o6ysTGMSJJPJpJcsWfLn66677pfTp0/3mx8AAMAuIQAGAIAc99Of/nTIueeee3NpaWlf3UimxsbGWLlyZSxdujSWLVsWy5cvj3Xr1kUmk9GcZiKVSkWXLl1in332iT59+kSfPn2iV69eUVBQoDkJtXXr1sUPPvjgj6699tq/6wYAALArCYABAKAZaNeuXf64cePOGTp06BUFBQWtdST56uvrY+XKlf88KbxixYpYu3ZtpNNpzUm4vLy86Nq1a+yzzz7//KdXr17RsmVLzckBjY2NW/7617/+4pxzznm0srKySUcAAIBdTQAMAADNyIknntjmnnvuuXzfffcdk0qlHB3MMdu3b481a9bEmjVrYu3atbF27dooLy+PDRs2CIazUF5eXnTs2DG6desWXbt2jW7dukW3bt2iR48eUVhYqEE5JpPJNC5ZsuRR1z0DAAC7mwAYAACaoa9+9av7Xnfdddd16NDhCN3IfY2Njf8MhNetWxfr1q2LioqKWLduXWzbtk2DdrPS0tLo3LnzP//p0qVLdO3aNbp27eoK52Ziw4YNM//rv/7rxz/60Y+W6wYAALC7CYABAKAZ++UvfznirLPOuq64uNj3gZupmpqaWL9+/T//qaioiMrKyqisrIxNmzZFY2OjJn2AgoKCaN++fbRr1y7at28fHTt2jC5dukSnTp2ic+fOUVxcrEnN1NatW98aP378PVdcccXLugEAAOwpAmAAAGjm2rVrl//ggw+eOWLEiCsLCwvb6gjvtHnz5n+GwZs2bYrKysqorq6OLVu2xJYtW6K6ujqqq6sjk8nk3NpTqVS0bt06WrduHWVlZdGmTZsoLS39X2Fvu3btok2bNh4U/peGhobKl1566efnnHPO+OrqavevAwAAe5QAGAAAiIiIoUOHFt97770XHHjggRfk5+c7ssiHlk6n/xkEV1dXR01Nzfv+k8lkora2NtLpdNTX10dTU1PU1dXt0u8U5+XlRcuWLSM/Pz+KiooiLy8vWrVqFalUKoqLi3f6T0lJSbRq1eqfgW9paWnk5eUZMB9aU1NTzYIFC/745S9/+Y+zZ8+u0REAAGBvEAADAAD/y2mnndb2rrvuurRPnz5n5+XlFeoIe9LbgfDbtm/f/r7XUBcUFESLFi3++b/fDnxhT8pkMg1LliwZd8stt/xq0qRJVToCAADsTQJgAABgp0477bS2d95554X777//5wTBAP9XJpNpWLhw4QO33nrrHwS/AABAtni/ADi/7UHRc2c/SG+LqC33/gcAAHLZokWL6u69995X0un0swcddFCnkpKS3roC8A8VFRUz/7//7/+77aKLLpq6aNGiOh0BAACyRXH3xsgr3fnPBMAAAEDMnDmz8u67736qqalpWr9+/Ypbt27dN5VKpXQGaG4ymUx6zZo1U+65555/Peeccx6cOXNmpa4AAADZRgAMAAB8KDNnzqz88Y9//Gw6nZ4uCAaak7eD37vvvvtfzz///McEvwAAQDYTAAMAAB+JIBhoLgS/AABAEgmAAQCAj+XtILisrOyFvn37diwuLu4VEYJgIBdkKioqnrv33nu/PWbMmEcEvwAAQJK8XwCc2vecGLGzHzSui9j4aivdAwAA/unqq6/u8ZWvfOX8Pn36nJWXl9dCR4CkSafT9UuXLh3/X//1Xw/84he/WKMjAABAEnUYVhsFXXb+MwEwAADwkZ1xxhntb7/99rMPPPDA8/Pz81vrCJDtmpqaqhcsWPDgd77znUcmTpzotC8AAJBoAmAAAGC3GD58eMkPf/jDzwwePPjioqKijjoCZJv6+voNr7322u9vvPHGx2fPnl2jIwAAQC4QAAMAALvV0KFDi++5556zDjnkkPOKioq66giwt9XV1a19/fXXH7z++uvHC34BAIBcIwAGAAD2iFatWuXdc889w0455ZTzO3bseJSOAHtYZsOGDbOmTJny4PXXX/9qbW1tWksAAIBcJAAGAAD2uH/913/tf/7555/dq1ev0/Ly8lroCLC7pNPp+pUrV05+4IEHHvnOd76zSEcAAIBcJwAGAAD2mjPOOKP97bfffvYBBxzw2YKCgjY6AuwqjY2NVW+++eafv/e97z06YcKETToCAAA0FwJgAABgrxs+fHjJ97///dGDBg0aU1paur+OAB9XdXX1wtdee+3Rr371q1Nfe+21Wh0BAACaGwEwAACQVb761a/ue8EFF3y6b9++ZxUUFLTWEeCDNDY2bnnrrbfG/+EPf5j4ox/9aLmOAAAAzZkAGAAAyEpDhw4t/sEPfnDy4MGDz27dunV/HQHerbq6+s2XX375weuuu+7ppUuXbtcRAAAAATAAAJDlCgsLU3ffffeQ0aNHn9G1a9fj8vLyinQFmq90Ol1XXl4+bcqUKROuvfbav+sIAADA/yYABgAAEqNPnz4t/v3f/33UyJEjz2rfvv2nIiKlK9AsZDZt2vTXF1544bGvfe1rzzntCwAA8N4EwAAAQCJddNFFXa6++uqTDzzwwLNbtmzZTUcg99TV1a1ZsGDBuJ/+9KdP3n///et0BAAA4IMJgAEAgETr1q1b4d13333k4YcffmqHDh2OyMvLK9QVSK50Ot2wcePGWbNmzZp8/fXXz6qoqGjUFQAAgA9PAAwAAOSMo48+uvWtt956/CGHHHJKu3btBkdEnq5AIqQrKytfmzdv3uQ777xz+owZM6q1BAAA4OMRAAMAADnpuOOOK/vGN75x/CGHHHJa27ZtB4bvBUO2yVRVVc2dN2/epO9///vTpk+fvkVLAAAAPjkBMAAAkPNuu+22vmedddZJffr0Oa5Vq1a9dQT2ntra2uXLly+f/uijjz51xx13vKUjAAAAu5YAGAAAaFa+9KUvdbv44ouP7t+//wlOBsMekamqqpq7cOHCv/z+97+fcd9995VrCQAAwO4jAAYAAJqtSy65pOtll112jDAYdrl0VVXVvIULF/7lV7/61bO/+93v1moJAADAniEABgAAiIirr766x/nnnz9q//33P7JNmzZDUqlUga7Ah5fJZBoqKyv/vnjx4uf+9Kc/zbr33ntX6woAAMCeJwAGAAB4l379+hV97WtfGzRy5MhRPXv2PLaoqKizrsD/VV9fv37VqlXPvPDCC8/9+7//+5zFixfX6woAAMDeJQAGAAB4H61bt8678847Bx599NFHde/efURpaen+4apomq/M1q1bF69Zs+bF5557btY3v/nNOdXV1WltAQAAyB4CYAAAgI9g8ODBrcaOHXvI8OHDD+vevfvw1q1bHxACYXJXprq6+s01a9a88sorr7z8k5/8ZN5rr71Wqy0AAADZSwAMAADwCVx//fX7nHHGGYf169dvePv27Yfm5+e31hWSrLGxsXrjxo2vvvXWWy+PHz/+lR//+McrdQUAACA5BMAAAAC70Je//OUe55xzzvA+ffoM7tix45CioqKuukI2q6+vX7t27doXFy9ePGfixImv3Xvvvat1BQAAILkEwAAAALvRl7/85R6f+cxnBvfr129Qly5dDm/ZsqVAmL2qrq5u7bp16wS+AAAAOUoADAAAsIe0atUq75prrtnn2GOPPXi//fY7uH379oeUlpb2TaVS+brDbpKuqalZtnHjxnlvvfXW3GeffXbef/3Xfy2vra1Naw0AAEBuEgADAADsRQceeGDLq6+++oAhQ4Yc3LNnz4Pbtm17sGuj+biampqqq6qqXi8vL583Z86ceb/85S/nvfjii1t1BgAAoPkQAAMAAGSZoUOHFn/xi1/cf9CgQQf26NHjwHbt2h3YqlWr3qlUKk932CFdU1OzvLKycsHq1asXzJkzZ8Gf//znJTNmzKjWGgAAgOZNAAwAAJAAxx13XNkFF1xw4MEHH3xA165dDywtLd23pKRkn1QqVag7uS2TyTRs27ZtRXV19dJ169YtfOONNxZOmDBh4YQJEzbpDgAAAO8mAAYAAEiw8847r+OJJ57Yp3///vt16dKlT5s2bfZr3bp1v/z8/GLdSZampqaa6urqxZs3b16ybt26pQsXLlzy9NNPL33ooYc26A4AAAAflgAYAAAgx7Rr1y7/kksu6TFkyJCe++67b89OnTr1Kisr61VcXNyzZcuW3VKpVL4u7R2ZTKaprq6uvKamZtWWLVtWVlRUrFy6dOnK2bNnr7r//vvXVFZWNukSAAAAn4QAGAAAoBnp1KlTwec+97luQ4cO7bnPPvv0aNeuXafWrVt3Li4u7tqyZcvORUVFnfLy8lro1MeTTqe319fXr6+rq6uoqalZW11dvb6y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AACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoIQADAAAAAAAAlBCAAQAAAAAAAEoIwAAAAAAAAAAlBGAAAAAAAACAEgIwAAAAAAAAQAkBGAAAAAAAAKCEAAwAAAAAAABQQgAGAAAAAAAAKCEAAwAAAAAAAJQQgAEAAAAAAABKCMAAAAAAAAAAJQRgAAAAAAAAgBICMAAAAAAAAEAJARgAAAAAAACghAAMAAAAAAAAUEIABgAAAAAAACghAAMAAAAAAACUEIABAAAAAAAASgjAAAAAAAAAACUEYAAAAAAAAIASAjAAAAAAAABACQEYAAAAAAAAoIQADAAAAAAAAFBCAAYAAAAAAAAoMY3JP//9K8My551lzpAk293a7QAAAAAAAAD8iIw3r+SL7TpPxuSt4/ibJJuz20QDBgAAAAAAAHhzrJPp6NvHYcyyjLl7dJTPbl/Jp6sPLufSsM+5ec7q5YOrF0OeP/SVaAAAAAAAAIA3weH7u6zfm79dWDIMSw6225w785vsx3XyzasOby5ssz69c4sAAAAAAAAAr9n69C6bC9sT93a7rKdnORin5Otxynzi1JQcfiwCAwAAAAAAALxO69O7HH68TaaT98cp85R8vbp3Nfszv8q0LHn7xMF1sjk/ZzUPmZ/MmWefhAYAAAAAAAD4oayPdjn7223Gn7x6ZrXPnetX8mBKkpv3cufDd/Pufn5FL56SzcVtNheT3dNt8tQlAwAAAAAAAHyv1sm0ySv/9XtsNWZ3I/lHkgzHi7/4XY7WYz5yiwAAAAAAAAA/Ivtcv/3nPEyS1fHa42t5+vNLyX7JoRsCAAAAAAAAePPt1/nbV3/KvePn1Xc371/NYxEYAAAAAAAA4M0yTHk2rvNo2WdzvHZqzN9v/SF3vju3evng/at5fPDLPDu1yuGyZHSVAAAAAAAAAK/XOGe4ueSvZ4e8M8xZbVe5ceuPufvy3Oqkw4+v5emDX+fuuTlLhhwsEYIBAAAAAAAAXpclGR8OuXP0TR4cPM/9z/+SRyfNDf/1TZezOp/87KdjzizJZkhO7edMy/w/nAUAAAAAAADg/zaMWcZkP8/ZLsmLacr2/MV8+cnvs/tP5/4FmLjAq1ifcioAAAAASUVORK5CYII=";
function Y(e, t, n) {
	return typeof e == "string" && !isNaN(Number(e)) && (e = Number(e)), typeof e == "number" && e < 100 ? Z(e) : typeof e == "number" && e >= 100 ? e : typeof e == "string" && e.includes("%") ? Math.round(t && t === "X" ? parseFloat(e) / 100 * n.width : t && t === "Y" ? parseFloat(e) / 100 * n.height : parseFloat(e) / 100 * n.width) : 0;
}
function vl(e) {
	return e.replace(/[xy]/g, function(e) {
		let t = Math.random() * 16 | 0;
		return (e === "x" ? t : t & 3 | 8).toString(16);
	});
}
function X(e) {
	return e === void 0 || e == null ? "" : e.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function Z(e) {
	return typeof e == "number" && e > 100 ? e : (typeof e == "string" && (e = Number(e.replace(/in*/gi, ""))), Math.round(K * e));
}
function Q(e) {
	let t = Number(e) || 0;
	return isNaN(t) ? 0 : Math.round(t * Oc);
}
function yl(e) {
	return e = e || 0, Math.round((e > 360 ? e - 360 : e) * 6e4);
}
function bl(e) {
	let t = e.toString(16);
	return t.length === 1 ? "0" + t : t;
}
function xl(e, t, n) {
	return (bl(e) + bl(t) + bl(n)).toUpperCase();
}
function $(e, t) {
	let n = (e || "").replace("#", "");
	!jc.test(n) && n !== cl.background1 && n !== cl.background2 && n !== cl.text1 && n !== cl.text2 && n !== cl.accent1 && n !== cl.accent2 && n !== cl.accent3 && n !== cl.accent4 && n !== cl.accent5 && n !== cl.accent6 && (console.warn(`"${n}" is not a valid scheme color or hex RGB! "${Rc}" used instead. Only provide 6-digit RGB or 'pptx.SchemeColor' values!`), n = Rc);
	let r = jc.test(n) ? "srgbClr" : "schemeClr", i = "val=\"" + (jc.test(n) ? n.toUpperCase() : n) + "\"";
	return t ? `<a:${r} ${i}>${t}</a:${r}>` : `<a:${r} ${i}/>`;
}
function Sl(e, t) {
	let n = "", r = Object.assign(Object.assign({}, t), e), i = Math.round(r.size * Oc), a = r.color, o = Math.round(r.opacity * 1e5);
	return n += `<a:glow rad="${i}">`, n += $(a, `<a:alpha val="${o}"/>`), n += "</a:glow>", n;
}
function Cl(e) {
	let t = "solid", n = "", r = "", i = "";
	if (e) switch (typeof e == "string" ? n = e : (e.type && (t = e.type), e.color && (n = e.color), e.alpha && (r += `<a:alpha val="${Math.round((100 - e.alpha) * 1e3)}"/>`), e.transparency && (r += `<a:alpha val="${Math.round((100 - e.transparency) * 1e3)}"/>`)), t) {
		case "solid":
			i += `<a:solidFill>${$(n, r)}</a:solidFill>`;
			break;
		default: i += "";
	}
	return i;
}
function wl(e) {
	return e._rels.length + e._relsChart.length + e._relsMedia.length + 1;
}
function Tl(e) {
	if (e && typeof e == "object") return e.type !== "outer" && e.type !== "inner" && e.type !== "none" && (console.warn("Warning: shadow.type options are `outer`, `inner` or `none`."), e.type = "outer"), e.angle && ((isNaN(Number(e.angle)) || e.angle < 0 || e.angle > 359) && (console.warn("Warning: shadow.angle can only be 0-359"), e.angle = 270), e.angle = Math.round(Number(e.angle))), e.opacity && ((isNaN(Number(e.opacity)) || e.opacity < 0 || e.opacity > 1) && (console.warn("Warning: shadow.opacity can only be 0-1"), e.opacity = .75), e.opacity = Number(e.opacity)), e.color && e.color.startsWith("#") && (console.warn("Warning: shadow.color should not include hash (#) character, , e.g. \"FF0000\""), e.color = e.color.replace("#", "")), e;
}
function El(e, t, n) {
	let r = 2.3 + (e.options?.autoPageCharWeight ? e.options.autoPageCharWeight : 0), i = Math.floor(t / Oc * K) / ((e.options?.fontSize ? e.options.fontSize : zc) / r), a = [], o = [], s = [], c = [];
	e.text && e.text.toString().trim().length === 0 ? o.push({
		_type: J.tablecell,
		text: " "
	}) : typeof e.text == "number" || typeof e.text == "string" ? o.push({
		_type: J.tablecell,
		text: (e.text || "").toString().trim()
	}) : Array.isArray(e.text) && (o = e.text);
	let l = [];
	return o.forEach((e) => {
		typeof e.text == "string" && (e.text.split("\n").length > 1 ? e.text.split("\n").forEach((t) => {
			l.push({
				_type: J.tablecell,
				text: t,
				options: Object.assign(Object.assign({}, e.options), { breakLine: !0 })
			});
		}) : l.push({
			_type: J.tablecell,
			text: e.text.trim(),
			options: e.options
		}), e.options?.breakLine && (s.push(l), l = [])), l.length > 0 && (s.push(l), l = []);
	}), s.forEach((e) => {
		e.forEach((e) => {
			let t = [], n = String(e.text).split(" ");
			n.forEach((r, i) => {
				let a = Object.assign({}, e.options);
				a?.breakLine && (a.breakLine = i + 1 === n.length), t.push({
					_type: J.tablecell,
					text: r + (i + 1 < n.length ? " " : ""),
					options: a
				});
			}), c.push(t);
		});
	}), c.forEach((e) => {
		let t = [], n = "";
		e.forEach((e) => {
			n.length + e.text.length > i && (a.push(t), t = [], n = ""), t.push(e), n += e.text.toString();
		}), t.length > 0 && a.push(t);
	}), a;
}
function Dl(e = [], t = {}, n, r) {
	let i = Gc, a = K * 1, o = K * 1, s = 0, c = 0, l = [], u = Y(t.x, "X", n), d = Y(t.y, "Y", n), f = Y(t.w, "X", n), p = Y(t.h, "Y", n), m = f;
	function h() {
		let e = 0;
		l.length === 0 && (e = d || Z(i[0])), l.length > 0 && (e = Z(t.autoPageSlideStartY || t.newSlideStartY || i[0])), o = (p || n.height) - e - Z(i[2]), l.length > 1 && (typeof t.autoPageSlideStartY == "number" ? o = (p || n.height) - Z(t.autoPageSlideStartY + i[2]) : typeof t.newSlideStartY == "number" ? o = (p || n.height) - Z(t.newSlideStartY + i[2]) : d && (o = (p || n.height) - Z((d / K < i[0] ? d / K : i[0]) + i[2]), o < p && (o = p)));
	}
	if (t.verbose && (console.log("[[VERBOSE MODE]]"), console.log("|-- TABLE PROPS --------------------------------------------------------|"), console.log(`| presLayout.width ................................ = ${(n.width / K).toFixed(1)}`), console.log(`| presLayout.height ............................... = ${(n.height / K).toFixed(1)}`), console.log(`| tableProps.x .................................... = ${typeof t.x == "number" ? (t.x / K).toFixed(1) : t.x}`), console.log(`| tableProps.y .................................... = ${typeof t.y == "number" ? (t.y / K).toFixed(1) : t.y}`), console.log(`| tableProps.w .................................... = ${typeof t.w == "number" ? (t.w / K).toFixed(1) : t.w}`), console.log(`| tableProps.h .................................... = ${typeof t.h == "number" ? (t.h / K).toFixed(1) : t.h}`), console.log(`| tableProps.slideMargin .......................... = ${t.slideMargin ? String(t.slideMargin) : ""}`), console.log(`| tableProps.margin ............................... = ${String(t.margin)}`), console.log(`| tableProps.colW ................................. = ${String(t.colW)}`), console.log(`| tableProps.autoPageSlideStartY .................. = ${t.autoPageSlideStartY}`), console.log(`| tableProps.autoPageCharWeight ................... = ${t.autoPageCharWeight}`), console.log("|-- CALCULATIONS -------------------------------------------------------|"), console.log(`| tablePropX ...................................... = ${u / K}`), console.log(`| tablePropY ...................................... = ${d / K}`), console.log(`| tablePropW ...................................... = ${f / K}`), console.log(`| tablePropH ...................................... = ${p / K}`), console.log(`| tableCalcW ...................................... = ${m / K}`)), !t.slideMargin && t.slideMargin !== 0 && (t.slideMargin = Gc[0]), r && r._margin !== void 0 ? Array.isArray(r._margin) ? i = r._margin : isNaN(Number(r._margin)) || (i = [
		Number(r._margin),
		Number(r._margin),
		Number(r._margin),
		Number(r._margin)
	]) : (t.slideMargin || t.slideMargin === 0) && (Array.isArray(t.slideMargin) ? i = t.slideMargin : isNaN(t.slideMargin) || (i = [
		t.slideMargin,
		t.slideMargin,
		t.slideMargin,
		t.slideMargin
	])), t.verbose && console.log(`| arrInchMargins .................................. = [${i.join(", ")}]`), (e[0] || []).forEach((e) => {
		e || (e = { _type: J.tablecell });
		let t = e.options || null;
		c += Number(t?.colspan ? t.colspan : 1);
	}), t.verbose && console.log(`| numCols ......................................... = ${c}`), !f && t.colW && (m = Array.isArray(t.colW) ? t.colW.reduce((e, t) => e + t) * K : t.colW * c || 0, t.verbose && console.log(`| tableCalcW ...................................... = ${m / K}`)), a = m || Z((u ? u / K : i[1]) + i[3]), t.verbose && console.log(`| emuSlideTabW .................................... = ${(a / K).toFixed(1)}`), !t.colW || !Array.isArray(t.colW)) {
		if (t.colW && !isNaN(Number(t.colW))) {
			let n = [];
			(e[0] || []).forEach(() => n.push(t.colW)), t.colW = [], n.forEach((e) => {
				Array.isArray(t.colW) && t.colW.push(e);
			});
		} else {
			t.colW = [];
			for (let e = 0; e < c; e++) t.colW.push(a / K / c);
		}
	}
	let g = { rows: [] };
	return e.forEach((e, n) => {
		let r = [], i = 0, a = 0, c = [];
		e.forEach((e) => {
			c.push({
				_type: J.tablecell,
				text: [],
				options: e.options
			}), e.options.margin && e.options.margin[0] >= 1 ? (e.options?.margin && e.options.margin[0] && Q(e.options.margin[0]) > i ? i = Q(e.options.margin[0]) : t?.margin && t.margin[0] && Q(t.margin[0]) > i && (i = Q(t.margin[0])), e.options?.margin && e.options.margin[2] && Q(e.options.margin[2]) > a ? a = Q(e.options.margin[2]) : t?.margin && t.margin[2] && Q(t.margin[2]) > a && (a = Q(t.margin[2]))) : (e.options?.margin && e.options.margin[0] && Z(e.options.margin[0]) > i ? i = Z(e.options.margin[0]) : t?.margin && t.margin[0] && Z(t.margin[0]) > i && (i = Z(t.margin[0])), e.options?.margin && e.options.margin[2] && Z(e.options.margin[2]) > a ? a = Z(e.options.margin[2]) : t?.margin && t.margin[2] && Z(t.margin[2]) > a && (a = Z(t.margin[2])));
		}), h(), s += i + a, t.verbose && n === 0 && console.log(`| SLIDE [${l.length}]: emuSlideTabH ...... = ${(o / K).toFixed(1)} `), e.forEach((e, n) => {
			let i = {
				_type: J.tablecell,
				_lines: null,
				_lineHeight: Z((e.options?.fontSize ? e.options.fontSize : t.fontSize ? t.fontSize : zc) * (Mc + (t.autoPageLineWeight ? t.autoPageLineWeight : 0)) / 100),
				text: [],
				options: e.options
			};
			i.options.rowspan && (i._lineHeight = 0), i.options.autoPageCharWeight = t.autoPageCharWeight ? t.autoPageCharWeight : null;
			let a = t.colW[n];
			e.options.colspan && Array.isArray(t.colW) && (a = t.colW.filter((t, r) => r >= n && r < r + e.options.colspan).reduce((e, t) => e + t)), i._lines = El(e, a), r.push(i);
		}), t.verbose && console.log(`\n| SLIDE [${l.length}]: ROW [${n}]: START...`);
		let u = 0, d = 0, f = !1;
		for (; !f;) {
			let n = r[u], p = c[u];
			r.forEach((e) => {
				e._lineHeight >= d && (d = e._lineHeight);
			}), s + d > o && (t.verbose && (console.log("\n|-----------------------------------------------------------------------|"), console.log(`|-- NEW SLIDE CREATED (currTabH+currLineH > maxH) => ${(s / K).toFixed(2)} + ${(n._lineHeight / K).toFixed(2)} > ${o / K}`), console.log("|-----------------------------------------------------------------------|\n\n")), c.length > 0 && c.map((e) => e.text.length).reduce((e, t) => e + t) > 0 && g.rows.push(c), l.push(g), g = { rows: [] }, c = [], e.forEach((e) => c.push({
				_type: J.tablecell,
				text: [],
				options: e.options
			})), h(), s += i + a, t.verbose && console.log(`| SLIDE [${l.length}]: emuSlideTabH ...... = ${(o / K).toFixed(1)} `), s = 0, (t.addHeaderToEach || t.autoPageRepeatHeader) && t._arrObjTabHeadRows && t._arrObjTabHeadRows.forEach((e) => {
				let t = [], n = 0;
				e.forEach((e) => {
					t.push(e), e._lineHeight > n && (n = e._lineHeight);
				}), g.rows.push(t), s += n;
			}), p = c[u]);
			let m = n._lines.shift();
			Array.isArray(p.text) && (m ? p.text = p.text.concat(m) : p.text.length === 0 && (p.text = p.text.concat({
				_type: J.tablecell,
				text: ""
			}))), u === r.length - 1 && (s += d), u = u < r.length - 1 ? u + 1 : 0, r.map((e) => e._lines.length).reduce((e, t) => e + t) === 0 && (f = !0);
		}
		c.length > 0 && g.rows.push(c), t.verbose && console.log(`- SLIDE [${l.length}]: ROW [${n}]: ...COMPLETE ...... emuTabCurrH = ${(s / K).toFixed(2)} ( emuSlideTabH = ${(o / K).toFixed(2)} )`);
	}), l.push(g), t.verbose && (console.log("\n|================================================|"), console.log(`| FINAL: tableRowSlides.length = ${l.length}`), l.forEach((e) => console.log(e)), console.log("|================================================|\n\n")), l;
}
function Ol(e, t, n = {}, r) {
	let i = n || {};
	i.slideMargin = i.slideMargin || i.slideMargin === 0 ? i.slideMargin : .5;
	let a = i.w || e.presLayout.width, o = [], s = [], c = [], l = [], u = [], d = [
		.5,
		.5,
		.5,
		.5
	], f = 0;
	if (!document.getElementById(t)) throw Error("tableToSlides: Table ID \"" + t + "\" does not exist!");
	r?._margin ? (Array.isArray(r._margin) ? d = r._margin : isNaN(r._margin) || (d = [
		r._margin,
		r._margin,
		r._margin,
		r._margin
	]), i.slideMargin = d) : i?.slideMargin && (Array.isArray(i.slideMargin) ? d = i.slideMargin : isNaN(i.slideMargin) || (d = [
		i.slideMargin,
		i.slideMargin,
		i.slideMargin,
		i.slideMargin
	])), a = (i.w ? Z(i.w) : e.presLayout.width) - Z(d[1] + d[3]), i.verbose && (console.log("[[VERBOSE MODE]]"), console.log("|-- `tableToSlides` ----------------------------------------------------|"), console.log(`| tableProps.h .................................... = ${i.h}`), console.log(`| tableProps.w .................................... = ${i.w}`), console.log(`| pptx.presLayout.width ........................... = ${(e.presLayout.width / K).toFixed(1)}`), console.log(`| pptx.presLayout.height .......................... = ${(e.presLayout.height / K).toFixed(1)}`), console.log(`| emuSlideTabW .................................... = ${(a / K).toFixed(1)}`));
	let p = document.querySelectorAll(`#${t} tr:first-child th`);
	p.length === 0 && (p = document.querySelectorAll(`#${t} tr:first-child td`)), p.forEach((e) => {
		let t = e;
		if (t.getAttribute("colspan")) for (let e = 0; e < Number(t.getAttribute("colspan")); e++) u.push(Math.round(t.offsetWidth / Number(t.getAttribute("colspan"))));
		else u.push(t.offsetWidth);
	}), u.forEach((e) => {
		f += e;
	}), u.forEach((e, n) => {
		let r = Number((Number(a) * (e / f * 100) / 100 / K).toFixed(2)), i = 0, o = document.querySelector(`#${t} thead tr:first-child th:nth-child(${n + 1})`);
		o && (i = Number(o.getAttribute("data-pptx-min-width")));
		let s = document.querySelector(`#${t} thead tr:first-child th:nth-child(${n + 1})`);
		s && (i = Number(s.getAttribute("data-pptx-width"))), l.push(i > r ? i : r);
	}), i.verbose && console.log(`| arrColW ......................................... = [${l.join(", ")}]`), [
		"thead",
		"tbody",
		"tfoot"
	].forEach((e) => {
		document.querySelectorAll(`#${t} ${e} tr`).forEach((t) => {
			let n = t, r = [];
			switch (Array.from(n.cells).forEach((e) => {
				let t = window.getComputedStyle(e).getPropertyValue("color").replace(/\s+/gi, "").replace("rgba(", "").replace("rgb(", "").replace(")", "").split(","), n = window.getComputedStyle(e).getPropertyValue("background-color").replace(/\s+/gi, "").replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",");
				(window.getComputedStyle(e).getPropertyValue("background-color") === "rgba(0, 0, 0, 0)" || window.getComputedStyle(e).getPropertyValue("transparent")) && (n = [
					"255",
					"255",
					"255"
				]);
				let i = {
					align: null,
					bold: window.getComputedStyle(e).getPropertyValue("font-weight") === "bold" || Number(window.getComputedStyle(e).getPropertyValue("font-weight")) >= 500,
					border: null,
					color: xl(Number(t[0]), Number(t[1]), Number(t[2])),
					fill: { color: xl(Number(n[0]), Number(n[1]), Number(n[2])) },
					fontFace: (window.getComputedStyle(e).getPropertyValue("font-family") || "").split(",")[0].replace(/"/g, "").replace("inherit", "").replace("initial", "") || null,
					fontSize: Number(window.getComputedStyle(e).getPropertyValue("font-size").replace(/[a-z]/gi, "")),
					margin: null,
					colspan: Number(e.getAttribute("colspan")) || null,
					rowspan: Number(e.getAttribute("rowspan")) || null,
					valign: null
				};
				if ([
					"left",
					"center",
					"right",
					"start",
					"end"
				].includes(window.getComputedStyle(e).getPropertyValue("text-align"))) {
					let t = window.getComputedStyle(e).getPropertyValue("text-align").replace("start", "left").replace("end", "right");
					i.align = t === "center" ? "center" : t === "left" ? "left" : t === "right" ? "right" : null;
				}
				if ([
					"top",
					"middle",
					"bottom"
				].includes(window.getComputedStyle(e).getPropertyValue("vertical-align"))) {
					let t = window.getComputedStyle(e).getPropertyValue("vertical-align");
					i.valign = t === "top" ? "top" : t === "middle" ? "middle" : t === "bottom" ? "bottom" : null;
				}
				window.getComputedStyle(e).getPropertyValue("padding-left") && (i.margin = [
					0,
					0,
					0,
					0
				], [
					"padding-top",
					"padding-right",
					"padding-bottom",
					"padding-left"
				].forEach((t, n) => {
					i.margin[n] = Math.round(Number(window.getComputedStyle(e).getPropertyValue(t).replace(/\D/gi, "")));
				})), (window.getComputedStyle(e).getPropertyValue("border-top-width") || window.getComputedStyle(e).getPropertyValue("border-right-width") || window.getComputedStyle(e).getPropertyValue("border-bottom-width") || window.getComputedStyle(e).getPropertyValue("border-left-width")) && (i.border = [
					null,
					null,
					null,
					null
				], [
					"top",
					"right",
					"bottom",
					"left"
				].forEach((t, n) => {
					let r = Math.round(Number(window.getComputedStyle(e).getPropertyValue("border-" + t + "-width").replace("px", ""))), a = [];
					a = window.getComputedStyle(e).getPropertyValue("border-" + t + "-color").replace(/\s+/gi, "").replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",");
					let o = xl(Number(a[0]), Number(a[1]), Number(a[2]));
					i.border[n] = {
						pt: r,
						color: o
					};
				})), r.push({
					_type: J.tablecell,
					text: e.innerText,
					options: i
				});
			}), e) {
				case "thead":
					o.push(r);
					break;
				case "tbody":
					s.push(r);
					break;
				case "tfoot":
					c.push(r);
					break;
				default: console.log(`table parsing: unexpected table part: ${e}`);
			}
		});
	}), i._arrObjTabHeadRows = o || null, i.colW = l, Dl([
		...o,
		...s,
		...c
	], i, e.presLayout, r).forEach((t, n) => {
		let r = e.addSlide({ masterName: i.masterSlideName || null });
		n === 0 && (i.y = i.y || d[0]), n > 0 && (i.y = i.autoPageSlideStartY || i.newSlideStartY || d[0]), i.verbose && console.log(`| opts.autoPageSlideStartY: ${i.autoPageSlideStartY} / arrInchMargins[0]: ${d[0]} => opts.y = ${i.y}`), r.addTable(t.rows, {
			x: i.x || d[3],
			y: i.y,
			w: Number(a) / K,
			colW: l,
			autoPage: !1
		}), i.addImage && (i.addImage.options = i.addImage.options || {}, !i.addImage.image || !i.addImage.image.path && !i.addImage.image.data ? console.warn("Warning: tableToSlides.addImage requires either `path` or `data`") : r.addImage({
			path: i.addImage.image.path,
			data: i.addImage.image.data,
			x: i.addImage.options.x,
			y: i.addImage.options.y,
			w: i.addImage.options.w,
			h: i.addImage.options.h
		})), i.addShape && r.addShape(i.addShape.shapeName, i.addShape.options || {}), i.addTable && r.addTable(i.addTable.rows, i.addTable.options || {}), i.addText && r.addText(i.addText.text, i.addText.options || {});
	});
}
var kl = 0;
function Al(e, t) {
	e.bkgd && (t.bkgd = e.bkgd), e.objects && Array.isArray(e.objects) && e.objects.length > 0 && e.objects.forEach((e, n) => {
		let r = Object.keys(e)[0], i = t;
		pl[r] && r === "chart" ? jl(i, e[r].type, e[r].data, e[r].opts) : pl[r] && r === "image" ? Ml(i, e[r]) : pl[r] && r === "line" ? Fl(i, dl.LINE, e[r]) : pl[r] && r === "rect" ? Fl(i, dl.RECTANGLE, e[r]) : pl[r] && r === "text" ? Ll(i, [{ text: e[r].text }], e[r].options, !1) : pl[r] && r === "placeholder" && (e[r].options.placeholder = e[r].options.name, delete e[r].options.name, e[r].options._placeholderType = e[r].options.type, delete e[r].options.type, e[r].options._placeholderIdx = 100 + n, Ll(i, [{ text: e[r].text }], e[r].options, !0));
	}), e.slideNumber && typeof e.slideNumber == "object" && (t._slideNumberProps = e.slideNumber);
}
function jl(e, t, n, r) {
	function i(e) {
		e && e.style !== "none" && (e.size !== void 0 && (isNaN(Number(e.size)) || e.size <= 0) && (console.warn("Warning: chart.gridLine.size must be greater than 0."), delete e.size), e.style && ![
			"solid",
			"dash",
			"dot"
		].includes(e.style) && (console.warn("Warning: chart.gridLine.style options: `solid`, `dash`, `dot`."), delete e.style), e.cap && ![
			"flat",
			"square",
			"round"
		].includes(e.cap) && (console.warn("Warning: chart.gridLine.cap options: `flat`, `square`, `round`."), delete e.cap));
	}
	let a = ++kl, o = {
		_type: null,
		text: null,
		options: null,
		chartRid: null
	}, s = null, c = [];
	Array.isArray(t) ? (t.forEach((e) => {
		c = c.concat(e.data);
	}), s = n || r) : (c = n, s = r), c.forEach((e, t) => {
		e._dataIndex = t, e.labels !== void 0 && !Array.isArray(e.labels[0]) && (e.labels = [e.labels]);
	});
	let l = s && typeof s == "object" ? s : {};
	if (l._type = t, l.x = l.x !== void 0 && l.x != null && !isNaN(Number(l.x)) ? l.x : 1, l.y = l.y !== void 0 && l.y != null && !isNaN(Number(l.y)) ? l.y : 1, l.w = l.w || "50%", l.h = l.h || "50%", l.objectName = l.objectName ? X(l.objectName) : `Chart ${e._slideObjects.filter((e) => e._type === J.chart).length}`, ["bar", "col"].includes(l.barDir || "") || (l.barDir = "col"), l._type === q.AREA && ([
		"stacked",
		"standard",
		"percentStacked"
	].includes(l.barGrouping || "") || (l.barGrouping = "standard")), l._type === q.BAR && ([
		"clustered",
		"stacked",
		"percentStacked"
	].includes(l.barGrouping || "") || (l.barGrouping = "clustered")), l._type === q.BAR3D && ([
		"clustered",
		"stacked",
		"standard",
		"percentStacked"
	].includes(l.barGrouping || "") || (l.barGrouping = "standard")), l.barGrouping?.includes("tacked") && (l.barGapWidthPct || (l.barGapWidthPct = 50)), l.dataLabelPosition && ((l._type === q.AREA || l._type === q.BAR3D || l._type === q.DOUGHNUT || l._type === q.RADAR) && delete l.dataLabelPosition, l._type === q.PIE && ([
		"bestFit",
		"ctr",
		"inEnd",
		"outEnd"
	].includes(l.dataLabelPosition) || delete l.dataLabelPosition), l._type !== q.BUBBLE && l._type !== q.BUBBLE3D && l._type !== q.LINE && l._type !== q.SCATTER || [
		"b",
		"ctr",
		"l",
		"r",
		"t"
	].includes(l.dataLabelPosition) || delete l.dataLabelPosition, l._type === q.BAR && (["stacked", "percentStacked"].includes(l.barGrouping || "") || [
		"ctr",
		"inBase",
		"inEnd"
	].includes(l.dataLabelPosition) || delete l.dataLabelPosition, ["clustered"].includes(l.barGrouping || "") || [
		"ctr",
		"inBase",
		"inEnd",
		"outEnd"
	].includes(l.dataLabelPosition) || delete l.dataLabelPosition)), l.dataLabelBkgrdColors = l.dataLabelBkgrdColors || !l.dataLabelBkgrdColors ? l.dataLabelBkgrdColors : !1, [
		"b",
		"l",
		"r",
		"t",
		"tr"
	].includes(l.legendPos || "") || (l.legendPos = "r"), [
		"cone",
		"coneToMax",
		"box",
		"cylinder",
		"pyramid",
		"pyramidToMax"
	].includes(l.bar3DShape || "") || (l.bar3DShape = "box"), [
		"circle",
		"dash",
		"diamond",
		"dot",
		"none",
		"square",
		"triangle"
	].includes(l.lineDataSymbol || "") || (l.lineDataSymbol = "circle"), ["gap", "span"].includes(l.displayBlanksAs || "") || (l.displayBlanksAs = "span"), [
		"standard",
		"marker",
		"filled"
	].includes(l.radarStyle || "") || (l.radarStyle = "standard"), l.lineDataSymbolSize = l.lineDataSymbolSize && !isNaN(l.lineDataSymbolSize) ? l.lineDataSymbolSize : 6, l.lineDataSymbolLineSize = l.lineDataSymbolLineSize && !isNaN(l.lineDataSymbolLineSize) ? Q(l.lineDataSymbolLineSize) : Q(.75), l.layout && [
		"x",
		"y",
		"w",
		"h"
	].forEach((e) => {
		let t = l.layout[e];
		(isNaN(Number(t)) || t < 0 || t > 1) && (console.warn("Warning: chart.layout." + e + " can only be 0-1"), delete l.layout[e]);
	}), l.catGridLine = l.catGridLine || (l._type === q.SCATTER ? {
		color: "D9D9D9",
		size: 1
	} : { style: "none" }), l.valGridLine = l.valGridLine || (l._type === q.SCATTER ? {
		color: "D9D9D9",
		size: 1
	} : {}), l.serGridLine = l.serGridLine || (l._type === q.SCATTER ? {
		color: "D9D9D9",
		size: 1
	} : { style: "none" }), i(l.catGridLine), i(l.valGridLine), i(l.serGridLine), Tl(l.shadow), l.showDataTable = l.showDataTable || !l.showDataTable ? l.showDataTable : !1, l.showDataTableHorzBorder = l.showDataTableHorzBorder || !l.showDataTableHorzBorder ? l.showDataTableHorzBorder : !0, l.showDataTableVertBorder = l.showDataTableVertBorder || !l.showDataTableVertBorder ? l.showDataTableVertBorder : !0, l.showDataTableOutline = l.showDataTableOutline || !l.showDataTableOutline ? l.showDataTableOutline : !0, l.showDataTableKeys = l.showDataTableKeys || !l.showDataTableKeys ? l.showDataTableKeys : !0, l.showLabel = l.showLabel || !l.showLabel ? l.showLabel : !1, l.showLegend = l.showLegend || !l.showLegend ? l.showLegend : !1, l.showPercent = l.showPercent || !l.showPercent ? l.showPercent : !0, l.showTitle = l.showTitle || !l.showTitle ? l.showTitle : !1, l.showValue = l.showValue || !l.showValue ? l.showValue : !1, l.showLeaderLines = l.showLeaderLines || !l.showLeaderLines ? l.showLeaderLines : !1, l.catAxisLineShow = l.catAxisLineShow === void 0 || l.catAxisLineShow, l.valAxisLineShow = l.valAxisLineShow === void 0 || l.valAxisLineShow, l.serAxisLineShow = l.serAxisLineShow === void 0 || l.serAxisLineShow, l.v3DRotX = !isNaN(l.v3DRotX) && l.v3DRotX >= -90 && l.v3DRotX <= 90 ? l.v3DRotX : 30, l.v3DRotY = !isNaN(l.v3DRotY) && l.v3DRotY >= 0 && l.v3DRotY <= 360 ? l.v3DRotY : 30, l.v3DRAngAx = l.v3DRAngAx || !l.v3DRAngAx ? l.v3DRAngAx : !0, l.v3DPerspective = !isNaN(l.v3DPerspective) && l.v3DPerspective >= 0 && l.v3DPerspective <= 240 ? l.v3DPerspective : 30, l.barGapWidthPct = !isNaN(l.barGapWidthPct) && l.barGapWidthPct >= 0 && l.barGapWidthPct <= 1e3 ? l.barGapWidthPct : 150, l.barGapDepthPct = !isNaN(l.barGapDepthPct) && l.barGapDepthPct >= 0 && l.barGapDepthPct <= 1e3 ? l.barGapDepthPct : 150, l.chartColors = Array.isArray(l.chartColors) ? l.chartColors : l._type === q.PIE || l._type === q.DOUGHNUT ? tl : el, l.chartColorsOpacity = l.chartColorsOpacity && !isNaN(l.chartColorsOpacity) ? l.chartColorsOpacity : null, l.border = l.border && typeof l.border == "object" ? l.border : null, l.border && (!l.border.pt || isNaN(l.border.pt)) && (l.border.pt = Ic.pt), l.border && (!l.border.color || typeof l.border.color != "string") && (l.border.color = Ic.color), l.plotArea = l.plotArea || {}, l.plotArea.border = l.plotArea.border && typeof l.plotArea.border == "object" ? l.plotArea.border : null, l.plotArea.border && (!l.plotArea.border.pt || isNaN(l.plotArea.border.pt)) && (l.plotArea.border.pt = Ic.pt), l.plotArea.border && (!l.plotArea.border.color || typeof l.plotArea.border.color != "string") && (l.plotArea.border.color = Ic.color), l.border && (l.plotArea.border = l.border), l.plotArea.fill = l.plotArea.fill || {
		color: null,
		transparency: null
	}, l.fill && (l.plotArea.fill.color = l.fill), l.chartArea = l.chartArea || {}, l.chartArea.border = l.chartArea.border && typeof l.chartArea.border == "object" ? l.chartArea.border : null, l.chartArea.border && (l.chartArea.border = {
		color: l.chartArea.border.color || Ic.color,
		pt: l.chartArea.border.pt || Ic.pt
	}), l.chartArea.roundedCorners = typeof l.chartArea.roundedCorners != "boolean" || l.chartArea.roundedCorners, l.dataBorder = l.dataBorder && typeof l.dataBorder == "object" ? l.dataBorder : null, l.dataBorder && (!l.dataBorder.pt || isNaN(l.dataBorder.pt)) && (l.dataBorder.pt = .75), l.dataBorder && l.dataBorder.color) {
		let e = typeof l.dataBorder.color == "string" && l.dataBorder.color.length === 6 && /^[0-9A-Fa-f]{6}$/.test(l.dataBorder.color), t = Object.values(fl).includes(l.dataBorder.color);
		!e && !t && (l.dataBorder.color = "F9F9F9");
	}
	return !l.dataLabelFormatCode && l._type === q.SCATTER && (l.dataLabelFormatCode = "General"), l.dataLabelFormatCode || l._type !== q.PIE && l._type !== q.DOUGHNUT || (l.dataLabelFormatCode = l.showPercent ? "0%" : "General"), l.dataLabelFormatCode = l.dataLabelFormatCode && typeof l.dataLabelFormatCode == "string" ? l.dataLabelFormatCode : "#,##0", !l.dataLabelFormatScatter && l._type === q.SCATTER && (l.dataLabelFormatScatter = "custom"), l.lineSize = typeof l.lineSize == "number" ? l.lineSize : 2, l.valAxisMajorUnit = typeof l.valAxisMajorUnit == "number" ? l.valAxisMajorUnit : null, l._type === q.AREA || l._type === q.BAR || l._type === q.BAR3D || l._type === q.LINE ? l.catAxisMultiLevelLabels = !!l.catAxisMultiLevelLabels : delete l.catAxisMultiLevelLabels, o._type = "chart", o.options = l, o.chartRid = wl(e), e._relsChart.push({
		rId: wl(e),
		data: c,
		opts: l,
		type: l._type,
		globalId: a,
		fileName: `chart${a}.xml`,
		Target: `/ppt/charts/chart${a}.xml`
	}), e._slideObjects.push(o), o;
}
function Ml(e, t) {
	let n = {
		_type: null,
		text: null,
		options: null,
		image: null,
		imageRid: null,
		hyperlink: null
	}, r = t.x || 0, i = t.y || 0, a = t.w || 0, o = t.h || 0, s = t.sizing || null, c = t.hyperlink || "", l = t.data || "", u = t.path || "", d = wl(e), f = t.objectName ? X(t.objectName) : `Image ${e._slideObjects.filter((e) => e._type === J.image).length}`;
	if (!u && !l) return console.error("ERROR: addImage() requires either 'data' or 'path' parameter!"), null;
	if (u && typeof u != "string") return console.error(`ERROR: addImage() 'path' should be a string, ex: {path:'/img/sample.png'} - you sent ${String(u)}`), null;
	if (l && typeof l != "string") return console.error(`ERROR: addImage() 'data' should be a string, ex: {data:'image/png;base64,NMP[...]'} - you sent ${String(l)}`), null;
	if (l && typeof l == "string" && !l.toLowerCase().includes("base64,")) return console.error("ERROR: Image `data` value lacks a base64 header! Ex: 'image/png;base64,NMP[...]')"), null;
	let p = (u.substring(u.lastIndexOf("/") + 1).split("?")[0].split(".").pop().split("#")[0] || "png").toLowerCase();
	if (l && /image\/(\w+);/.exec(l) && /image\/(\w+);/.exec(l).length > 0 ? p = /image\/(\w+);/.exec(l)[1] : l?.toLowerCase().includes("image/svg+xml") && (p = "svg"), n._type = J.image, n.image = u || "preencoded.png", n.options = {
		x: r || 0,
		y: i || 0,
		w: a || 1,
		h: o || 1,
		altText: t.altText || "",
		rounding: typeof t.rounding == "boolean" && t.rounding,
		sizing: s,
		placeholder: t.placeholder,
		rotate: t.rotate || 0,
		flipV: t.flipV || !1,
		flipH: t.flipH || !1,
		transparency: t.transparency || 0,
		objectName: f,
		shadow: Tl(t.shadow)
	}, p === "svg") e._relsMedia.push({
		path: u || l + "png",
		type: "image/png",
		extn: "png",
		data: l || "",
		rId: d,
		Target: `../media/image-${e._slideNum}-${e._relsMedia.length + 1}.png`,
		isSvgPng: !0,
		svgSize: {
			w: Y(n.options.w, "X", e._presLayout),
			h: Y(n.options.h, "Y", e._presLayout)
		}
	}), n.imageRid = d, e._relsMedia.push({
		path: u || l,
		type: "image/svg+xml",
		extn: p,
		data: l || "",
		rId: d + 1,
		Target: `../media/image-${e._slideNum}-${e._relsMedia.length + 1}.${p}`
	}), n.imageRid = d + 1;
	else {
		let t = e._relsMedia.filter((e) => e.path && e.path === u && e.type === "image/" + p && !e.isDuplicate)[0];
		e._relsMedia.push({
			path: u || "preencoded." + p,
			type: "image/" + p,
			extn: p,
			data: l || "",
			rId: d,
			isDuplicate: !!t?.Target,
			Target: t?.Target ? t.Target : `../media/image-${e._slideNum}-${e._relsMedia.length + 1}.${p}`
		}), n.imageRid = d;
	}
	if (typeof c == "object") {
		if (!c.url && !c.slide) throw Error("ERROR: `hyperlink` option requires either: `url` or `slide`");
		d++, e._rels.push({
			type: J.hyperlink,
			data: c.slide ? "slide" : "dummy",
			rId: d,
			Target: c.url || c.slide.toString()
		}), c._rId = d, n.hyperlink = c;
	}
	e._slideObjects.push(n);
}
function Nl(e, t) {
	let n = t.x || 0, r = t.y || 0, i = t.w || 2, a = t.h || 2, o = t.data || "", s = t.link || "", c = t.path || "", l = t.type || "audio", u = "", d = t.cover || _l, f = t.objectName ? X(t.objectName) : `Media ${e._slideObjects.filter((e) => e._type === J.media).length}`, p = { _type: J.media };
	if (!c && !o && l !== "online") throw Error("addMedia() error: either `data` or `path` are required!");
	if (o && !o.toLowerCase().includes("base64,")) throw Error("addMedia() error: `data` value lacks a base64 header! Ex: 'video/mpeg;base64,NMP[...]')");
	if (!d.toLowerCase().includes("base64,")) throw Error("addMedia() error: `cover` value lacks a base64 header! Ex: 'data:image/png;base64,iV[...]')");
	if (l === "online" && !s) throw Error("addMedia() error: online videos require `link` value");
	if (u = t.extn || (o ? o.split(";")[0].split("/")[1] : c.split(".").pop()) || "mp3", p.mtype = l, p.media = c || "preencoded.mov", p.options = {}, p.options.x = n, p.options.y = r, p.options.w = i, p.options.h = a, p.options.objectName = f, l === "online") {
		let t = wl(e);
		e._relsMedia.push({
			path: c || "preencoded" + u,
			data: "dummy",
			type: "online",
			extn: u,
			rId: t,
			Target: s
		}), p.mediaRid = t, e._relsMedia.push({
			path: "preencoded.png",
			data: d,
			type: "image/png",
			extn: "png",
			rId: wl(e),
			Target: `../media/image-${e._slideNum}-${e._relsMedia.length + 1}.png`
		});
	} else {
		let t = e._relsMedia.filter((e) => e.path && e.path === c && e.type === l + "/" + u && !e.isDuplicate)[0], n = wl(e);
		e._relsMedia.push({
			path: c || "preencoded" + u,
			type: l + "/" + u,
			extn: u,
			data: o || "",
			rId: n,
			isDuplicate: !!t?.Target,
			Target: t?.Target ? t.Target : `../media/media-${e._slideNum}-${e._relsMedia.length + 1}.${u}`
		}), p.mediaRid = n, e._relsMedia.push({
			path: c || "preencoded" + u,
			type: l + "/" + u,
			extn: u,
			data: o || "",
			rId: wl(e),
			isDuplicate: !!t?.Target,
			Target: t?.Target ? t.Target : `../media/media-${e._slideNum}-${e._relsMedia.length + 0}.${u}`
		}), e._relsMedia.push({
			path: "preencoded.png",
			type: "image/png",
			extn: "png",
			data: d,
			rId: wl(e),
			Target: `../media/image-${e._slideNum}-${e._relsMedia.length + 1}.png`
		});
	}
	e._slideObjects.push(p);
}
function Pl(e, t) {
	e._slideObjects.push({
		_type: J.notes,
		text: [{ text: t }]
	});
}
function Fl(e, t, n) {
	let r = typeof n == "object" ? n : {};
	r.line = r.line || { type: "none" };
	let i = {
		_type: J.text,
		shape: t || dl.RECTANGLE,
		options: r,
		text: null
	};
	if (!t) throw Error("Missing/Invalid shape parameter! Example: `addShape(pptxgen.shapes.LINE, {x:1, y:1, w:1, h:1});`");
	let a = {
		type: r.line.type || "solid",
		color: r.line.color || Uc,
		transparency: r.line.transparency || 0,
		width: r.line.width || 1,
		dashType: r.line.dashType || "solid",
		beginArrowType: r.line.beginArrowType || null,
		endArrowType: r.line.endArrowType || null
	};
	if (typeof r.line == "object" && r.line.type !== "none" && (r.line = a), r.x = r.x || (r.x === 0 ? 0 : 1), r.y = r.y || (r.y === 0 ? 0 : 1), r.w = r.w || (r.w === 0 ? 0 : 1), r.h = r.h || (r.h === 0 ? 0 : 1), r.objectName = r.objectName ? X(r.objectName) : `Shape ${e._slideObjects.filter((e) => e._type === J.text).length}`, typeof r.line == "string") {
		let e = a;
		e.color = String(r.line), r.line = e;
	}
	typeof r.lineSize == "number" && (r.line.width = r.lineSize), typeof r.lineDash == "string" && (r.line.dashType = r.lineDash), typeof r.lineHead == "string" && (r.line.beginArrowType = r.lineHead), typeof r.lineTail == "string" && (r.line.endArrowType = r.lineTail), Bl(e, i), e._slideObjects.push(i);
}
function Il(e, t, n, r, i, a, o) {
	let s = [e], c = n && typeof n == "object" ? n : {};
	if (c.objectName = c.objectName ? X(c.objectName) : `Table ${e._slideObjects.filter((e) => e._type === J.table).length}`, t === null || t.length === 0 || !Array.isArray(t)) throw Error("addTable: Array expected! EX: 'slide.addTable( [rows], {options} );' (https://gitbrent.github.io/PptxGenJS/docs/api-tables.html)");
	if (!t[0] || !Array.isArray(t[0])) throw Error("addTable: 'rows' should be an array of cells! EX: 'slide.addTable( [ ['A'], ['B'], {text:'C',options:{align:'center'}} ] );' (https://gitbrent.github.io/PptxGenJS/docs/api-tables.html)");
	let l = [];
	t.forEach((e) => {
		let t = [];
		Array.isArray(e) ? e.forEach((e) => {
			let n = {
				_type: J.tablecell,
				text: "",
				options: typeof e == "object" && e.options ? e.options : {}
			};
			typeof e == "string" || typeof e == "number" ? n.text = e.toString() : e.text && (typeof e.text == "string" || typeof e.text == "number" ? n.text = e.text.toString() : e.text && (n.text = e.text), e.options && typeof e.options == "object" && (n.options = e.options)), n.options.border = n.options.border || c.border || [
				{ type: "none" },
				{ type: "none" },
				{ type: "none" },
				{ type: "none" }
			];
			let r = n.options.border;
			!Array.isArray(r) && typeof r == "object" && (n.options.border = [
				r,
				r,
				r,
				r
			]), n.options.border[0] || (n.options.border[0] = { type: "none" }), n.options.border[1] || (n.options.border[1] = { type: "none" }), n.options.border[2] || (n.options.border[2] = { type: "none" }), n.options.border[3] || (n.options.border[3] = { type: "none" }), [
				0,
				1,
				2,
				3
			].forEach((e) => {
				n.options.border[e] = {
					type: n.options.border[e].type || Pc.type,
					color: n.options.border[e].color || Pc.color,
					pt: typeof n.options.border[e].pt == "number" ? n.options.border[e].pt : Pc.pt
				};
			}), t.push(n);
		}) : (console.log("addTable: tableRows has a bad row. A row should be an array of cells. You provided:"), console.log(e)), l.push(t);
	}), c.x = Y(c.x || (c.x === 0 ? 0 : K / 2), "X", i), c.y = Y(c.y || (c.y === 0 ? 0 : K / 2), "Y", i), c.h && (c.h = Y(c.h, "Y", i)), c.fontSize = c.fontSize || zc, c.margin = c.margin === 0 || c.margin ? c.margin : Fc, typeof c.margin == "number" && (c.margin = [
		Number(c.margin),
		Number(c.margin),
		Number(c.margin),
		Number(c.margin)
	]), JSON.stringify({ arrRows: l }).indexOf("hyperlink") === -1 && (c.color || (c.color = c.color || Rc)), typeof c.border == "string" ? (console.warn("addTable `border` option must be an object. Ex: `{border: {type:'none'}}`"), c.border = null) : Array.isArray(c.border) && [
		0,
		1,
		2,
		3
	].forEach((e) => {
		c.border[e] = c.border[e] ? {
			type: c.border[e].type || Pc.type,
			color: c.border[e].color || Pc.color,
			pt: c.border[e].pt || Pc.pt
		} : { type: "none" };
	}), c.autoPage = typeof c.autoPage == "boolean" && c.autoPage, c.autoPageRepeatHeader = typeof c.autoPageRepeatHeader == "boolean" && c.autoPageRepeatHeader, c.autoPageHeaderRows = c.autoPageHeaderRows !== void 0 && !isNaN(Number(c.autoPageHeaderRows)) ? Number(c.autoPageHeaderRows) : 1, c.autoPageLineWeight = c.autoPageLineWeight !== void 0 && !isNaN(Number(c.autoPageLineWeight)) ? Number(c.autoPageLineWeight) : 0, c.autoPageLineWeight && (c.autoPageLineWeight > 1 ? c.autoPageLineWeight = 1 : c.autoPageLineWeight < -1 && (c.autoPageLineWeight = -1));
	let u = Gc;
	if (r && r._margin !== void 0 && (Array.isArray(r._margin) ? u = r._margin : isNaN(Number(r._margin)) || (u = [
		Number(r._margin),
		Number(r._margin),
		Number(r._margin),
		Number(r._margin)
	])), c.colW) {
		let e = l[0].reduce((e, t) => (t?.options?.colspan && typeof t.options.colspan == "number" ? e += t.options.colspan : e += 1, e), 0);
		typeof c.colW == "string" || typeof c.colW == "number" || c.colW && Array.isArray(c.colW) && c.colW.length === 1 && e > 1 ? (c.w = Math.floor(Number(c.colW) * e), c.colW = null) : c.colW && Array.isArray(c.colW) && c.colW.length !== e && (console.warn("addTable: mismatch: (colW.length != data.length) Therefore, defaulting to evenly distributed col widths."), c.colW = null);
	} else c.w = c.w ? Y(c.w, "X", i) : Math.floor(i._sizeW / K - u[1] - u[3]);
	c.x && c.x < 20 && (c.x = Z(c.x)), c.y && c.y < 20 && (c.y = Z(c.y)), c.w && typeof c.w == "number" && c.w < 20 && (c.w = Z(c.w)), c.h && typeof c.h == "number" && c.h < 20 && (c.h = Z(c.h)), l.forEach((e) => {
		e.forEach((t, n) => {
			typeof t == "number" || typeof t == "string" ? e[n] = {
				_type: J.tablecell,
				text: String(e[n]),
				options: c
			} : typeof t == "object" && (typeof t.text == "number" ? e[n].text = e[n].text.toString() : (t.text === void 0 || t.text === null) && (e[n].text = ""), e[n].options = t.options || {}, e[n]._type = J.tablecell);
		});
	});
	let d = [];
	return c && !c.autoPage ? (Bl(e, l), e._slideObjects.push({
		_type: J.table,
		arrTabRows: l,
		options: Object.assign({}, c)
	})) : (c.autoPageRepeatHeader && (c._arrObjTabHeadRows = l.filter((e, t) => t < c.autoPageHeaderRows)), Dl(l, c, i, r).forEach((t, n) => {
		o(e._slideNum + n) || s.push(a({ masterName: r?._name || null })), n > 0 && (c.y = Z(c.autoPageSlideStartY || c.newSlideStartY || u[0]));
		{
			let r = o(e._slideNum + n);
			c.autoPage = !1, Bl(r, t.rows), r.addTable(t.rows, Object.assign({}, c)), n > 0 && d.push(r);
		}
	})), d;
}
function Ll(e, t, n, r) {
	let i = {
		_type: r ? J.placeholder : J.text,
		shape: n?.shape || dl.RECTANGLE,
		text: !t || t.length === 0 ? [{
			text: "",
			options: null
		}] : t,
		options: n || {}
	};
	function a(t) {
		if (t.placeholder || (t.color = t.color || i.options.color || e.color || Rc), (t.placeholder || r) && (t.bullet = t.bullet || !1), t.placeholder && e._slideLayout && e._slideLayout._slideObjects) {
			let n = e._slideLayout._slideObjects.filter((e) => e._type === "placeholder" && e.options && e.options.placeholder && e.options.placeholder === t.placeholder)[0];
			n?.options && (t = Object.assign(Object.assign({}, t), n.options));
		}
		if (t.objectName = t.objectName ? X(t.objectName) : `Text ${e._slideObjects.filter((e) => e._type === J.text).length}`, t.shape === dl.LINE) {
			let e = {
				type: t.line.type || "solid",
				color: t.line.color || Uc,
				transparency: t.line.transparency || 0,
				width: t.line.width || 1,
				dashType: t.line.dashType || "solid",
				beginArrowType: t.line.beginArrowType || null,
				endArrowType: t.line.endArrowType || null
			};
			if (typeof t.line == "object" && (t.line = e), typeof t.line == "string") {
				let n = e;
				typeof t.line == "string" && (n.color = t.line), t.line = n;
			}
			typeof t.lineSize == "number" && (t.line.width = t.lineSize), typeof t.lineDash == "string" && (t.line.dashType = t.lineDash), typeof t.lineHead == "string" && (t.line.beginArrowType = t.lineHead), typeof t.lineTail == "string" && (t.line.endArrowType = t.lineTail);
		}
		return t.line = t.line || {}, t.lineSpacing = t.lineSpacing && !isNaN(t.lineSpacing) ? t.lineSpacing : null, t.lineSpacingMultiple = t.lineSpacingMultiple && !isNaN(t.lineSpacingMultiple) ? t.lineSpacingMultiple : null, t._bodyProp = t._bodyProp || {}, t._bodyProp.autoFit = t.autoFit || !1, t._bodyProp.anchor = t.placeholder ? null : rl.ctr, t._bodyProp.vert = t.vert || null, t._bodyProp.wrap = typeof t.wrap != "boolean" || t.wrap, (t.inset && !isNaN(Number(t.inset)) || t.inset === 0) && (t._bodyProp.lIns = Z(t.inset), t._bodyProp.rIns = Z(t.inset), t._bodyProp.tIns = Z(t.inset), t._bodyProp.bIns = Z(t.inset)), typeof t.underline == "boolean" && t.underline === !0 && (t.underline = { style: "sng" }), (t.align || "").toLowerCase().indexOf("c") === 0 ? t._bodyProp.align = nl.center : (t.align || "").toLowerCase().indexOf("l") === 0 ? t._bodyProp.align = nl.left : (t.align || "").toLowerCase().indexOf("r") === 0 ? t._bodyProp.align = nl.right : (t.align || "").toLowerCase().indexOf("j") === 0 && (t._bodyProp.align = nl.justify), (t.valign || "").toLowerCase().indexOf("b") === 0 ? t._bodyProp.anchor = rl.b : (t.valign || "").toLowerCase().indexOf("m") === 0 ? t._bodyProp.anchor = rl.ctr : (t.valign || "").toLowerCase().indexOf("t") === 0 && (t._bodyProp.anchor = rl.t), Tl(t.shadow), t;
	}
	i.options = a(i.options), i.text.forEach((e) => e.options = a(e.options || {})), Bl(e, i.text || ""), e._slideObjects.push(i);
}
function Rl(e) {
	(e._slideLayout._slideObjects || []).forEach((t) => {
		t._type === J.placeholder && e._slideObjects.filter((e) => e.options && e.options.placeholder === t.options.placeholder).length === 0 && Ll(e, [{ text: "" }], t.options, !1);
	});
}
function zl(e, t) {
	if (t.bkgd && (t.background || (t.background = {}), typeof t.bkgd == "string" ? t.background.color = t.bkgd : (t.bkgd.data && (t.background.data = t.bkgd.data), t.bkgd.path && (t.background.path = t.bkgd.path), t.bkgd.src && (t.background.path = t.bkgd.src))), t.background?.fill && (t.background.color = t.background.fill), e && (e.path || e.data)) {
		e.path = e.path || "preencoded.png";
		let n = (e.path.split(".").pop() || "png").split("?")[0];
		n === "jpg" && (n = "jpeg"), t._relsMedia = t._relsMedia || [];
		let r = t._relsMedia.length + 1;
		t._relsMedia.push({
			path: e.path,
			type: J.image,
			extn: n,
			data: e.data || null,
			rId: r,
			Target: `../media/${(t._name || "").replace(/\s+/gi, "-")}-image-${t._relsMedia.length + 1}.${n}`
		}), t._bkgdImgRid = r;
	}
}
function Bl(e, t, n) {
	let r = [];
	typeof t != "string" && typeof t != "number" && (Array.isArray(t) ? r = t : typeof t == "object" && (r = [t]), r.forEach((t, r) => {
		if (n && n[r] && n[r].hyperlink && (t.options = Object.assign(Object.assign({}, t.options), n[r])), Array.isArray(t)) {
			let n = [];
			t.forEach((e) => {
				e.options && !e.text.options && n.push(e.options);
			}), Bl(e, t, n);
		} else if (Array.isArray(t.text)) Bl(e, t.text, n && n[r] ? [n[r]] : void 0);
		else if (t && typeof t == "object" && t.options && t.options.hyperlink && !t.options.hyperlink._rId) {
			if (typeof t.options.hyperlink != "object") console.log("ERROR: text `hyperlink` option should be an object. Ex: `hyperlink: {url:'https://github.com'}` ");
			else if (!t.options.hyperlink.url && !t.options.hyperlink.slide) console.log("ERROR: 'hyperlink requires either: `url` or `slide`'");
			else {
				let n = wl(e);
				e._rels.push({
					type: J.hyperlink,
					data: t.options.hyperlink.slide ? "slide" : "dummy",
					rId: n,
					Target: X(t.options.hyperlink.url) || t.options.hyperlink.slide.toString()
				}), t.options.hyperlink._rId = n;
			}
		} else t && typeof t == "object" && t.options && t.options.hyperlink && t.options.hyperlink._rId && e._rels.filter((e) => e.rId === t.options.hyperlink._rId).length === 0 && e._rels.push({
			type: J.hyperlink,
			data: t.options.hyperlink.slide ? "slide" : "dummy",
			rId: t.options.hyperlink._rId,
			Target: X(t.options.hyperlink.url) || t.options.hyperlink.slide.toString()
		});
	}));
}
var Vl = class {
	constructor(e) {
		this.addSlide = e.addSlide, this.getSlide = e.getSlide, this._name = `Slide ${e.slideNumber}`, this._presLayout = e.presLayout, this._rId = e.slideRId, this._rels = [], this._relsChart = [], this._relsMedia = [], this._setSlideNum = e.setSlideNum, this._slideId = e.slideId, this._slideLayout = e.slideLayout || null, this._slideNum = e.slideNumber, this._slideObjects = [], this._slideNumberProps = this._slideLayout?._slideNumberProps ? this._slideLayout._slideNumberProps : null;
	}
	set bkgd(e) {
		this._bkgd = e, this._background && this._background.color || (this._background || (this._background = {}), typeof e == "string" && (this._background.color = e));
	}
	get bkgd() {
		return this._bkgd;
	}
	set background(e) {
		this._background = e, e && zl(e, this);
	}
	get background() {
		return this._background;
	}
	set color(e) {
		this._color = e;
	}
	get color() {
		return this._color;
	}
	set hidden(e) {
		this._hidden = e;
	}
	get hidden() {
		return this._hidden;
	}
	set slideNumber(e) {
		this._slideNumberProps = e, this._setSlideNum(e);
	}
	get slideNumber() {
		return this._slideNumberProps;
	}
	get newAutoPagedSlides() {
		return this._newAutoPagedSlides;
	}
	addChart(e, t, n) {
		let r = n || {};
		return r._type = e, jl(this, e, t, n), this;
	}
	addImage(e) {
		return Ml(this, e), this;
	}
	addMedia(e) {
		return Nl(this, e), this;
	}
	addNotes(e) {
		return Pl(this, e), this;
	}
	addShape(e, t) {
		return Fl(this, e, t), this;
	}
	addTable(e, t) {
		return this._newAutoPagedSlides = Il(this, e, t, this._slideLayout, this._presLayout, this.addSlide, this.getSlide), this;
	}
	addText(e, t) {
		let n = typeof e == "string" || typeof e == "number" ? [{
			text: e,
			options: t
		}] : e;
		return Ll(this, n, t, !1), this;
	}
};
function Hl(e, t) {
	return Dc(this, void 0, void 0, function* () {
		let n = e.data;
		return yield new Promise((r, i) => {
			let a = new Ec.default(), o = (n.length - 1) * 2 + 1, s = n[0]?.labels?.length > 1;
			a.folder("_rels"), a.folder("docProps"), a.folder("xl/_rels"), a.folder("xl/tables"), a.folder("xl/theme"), a.folder("xl/worksheets"), a.folder("xl/worksheets/_rels"), a.file("[Content_Types].xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">  <Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>  <Default Extension=\"xml\" ContentType=\"application/xml\"/>  <Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>  <Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>  <Override PartName=\"/xl/theme/theme1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.theme+xml\"/>  <Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>  <Override PartName=\"/xl/sharedStrings.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml\"/>  <Override PartName=\"/xl/tables/table1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml\"/>  <Override PartName=\"/docProps/core.xml\" ContentType=\"application/vnd.openxmlformats-package.core-properties+xml\"/>  <Override PartName=\"/docProps/app.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.extended-properties+xml\"/></Types>\n"), a.file("_rels/.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties\" Target=\"docProps/core.xml\"/><Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties\" Target=\"docProps/app.xml\"/><Relationship Id=\"rId3\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>\n"), a.file("docProps/app.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Properties xmlns=\"http://schemas.openxmlformats.org/officeDocument/2006/extended-properties\" xmlns:vt=\"http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes\"><Application>Microsoft Macintosh Excel</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><HeadingPairs><vt:vector size=\"2\" baseType=\"variant\"><vt:variant><vt:lpstr>Worksheets</vt:lpstr></vt:variant><vt:variant><vt:i4>1</vt:i4></vt:variant></vt:vector></HeadingPairs><TitlesOfParts><vt:vector size=\"1\" baseType=\"lpstr\"><vt:lpstr>Sheet1</vt:lpstr></vt:vector></TitlesOfParts><Company></Company><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0300</AppVersion></Properties>\n"), a.file("docProps/core.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><cp:coreProperties xmlns:cp=\"http://schemas.openxmlformats.org/package/2006/metadata/core-properties\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\" xmlns:dcterms=\"http://purl.org/dc/terms/\" xmlns:dcmitype=\"http://purl.org/dc/dcmitype/\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"><dc:creator>PptxGenJS</dc:creator><cp:lastModifiedBy>PptxGenJS</cp:lastModifiedBy><dcterms:created xsi:type=\"dcterms:W3CDTF\">" + (/* @__PURE__ */ new Date()).toISOString() + "</dcterms:created><dcterms:modified xsi:type=\"dcterms:W3CDTF\">" + (/* @__PURE__ */ new Date()).toISOString() + "</dcterms:modified></cp:coreProperties>"), a.file("xl/_rels/workbook.xml.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId3\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/><Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme\" Target=\"theme/theme1.xml\"/><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/><Relationship Id=\"rId4\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings\" Target=\"sharedStrings.xml\"/></Relationships>"), a.file("xl/styles.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><numFmts count=\"1\"><numFmt numFmtId=\"0\" formatCode=\"General\"/></numFmts><fonts count=\"4\"><font><sz val=\"9\"/><color indexed=\"8\"/><name val=\"Geneva\"/></font><font><sz val=\"9\"/><color indexed=\"8\"/><name val=\"Geneva\"/></font><font><sz val=\"10\"/><color indexed=\"8\"/><name val=\"Geneva\"/></font><font><sz val=\"18\"/><color indexed=\"8\"/><name val=\"Arial\"/></font></fonts><fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills><borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders><dxfs count=\"0\"/><tableStyles count=\"0\"/><colors><indexedColors><rgbColor rgb=\"ff000000\"/><rgbColor rgb=\"ffffffff\"/><rgbColor rgb=\"ffff0000\"/><rgbColor rgb=\"ff00ff00\"/><rgbColor rgb=\"ff0000ff\"/><rgbColor rgb=\"ffffff00\"/><rgbColor rgb=\"ffff00ff\"/><rgbColor rgb=\"ff00ffff\"/><rgbColor rgb=\"ff000000\"/><rgbColor rgb=\"ffffffff\"/><rgbColor rgb=\"ff878787\"/><rgbColor rgb=\"fff9f9f9\"/></indexedColors></colors></styleSheet>\n"), a.file("xl/theme/theme1.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><a:theme xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" name=\"Office Theme\"><a:themeElements><a:clrScheme name=\"Office\"><a:dk1><a:sysClr val=\"windowText\" lastClr=\"000000\"/></a:dk1><a:lt1><a:sysClr val=\"window\" lastClr=\"FFFFFF\"/></a:lt1><a:dk2><a:srgbClr val=\"44546A\"/></a:dk2><a:lt2><a:srgbClr val=\"E7E6E6\"/></a:lt2><a:accent1><a:srgbClr val=\"4472C4\"/></a:accent1><a:accent2><a:srgbClr val=\"ED7D31\"/></a:accent2><a:accent3><a:srgbClr val=\"A5A5A5\"/></a:accent3><a:accent4><a:srgbClr val=\"FFC000\"/></a:accent4><a:accent5><a:srgbClr val=\"5B9BD5\"/></a:accent5><a:accent6><a:srgbClr val=\"70AD47\"/></a:accent6><a:hlink><a:srgbClr val=\"0563C1\"/></a:hlink><a:folHlink><a:srgbClr val=\"954F72\"/></a:folHlink></a:clrScheme><a:fontScheme name=\"Office\"><a:majorFont><a:latin typeface=\"Calibri Light\" panose=\"020F0302020204030204\"/><a:ea typeface=\"\"/><a:cs typeface=\"\"/><a:font script=\"Jpan\" typeface=\"Yu Gothic Light\"/><a:font script=\"Hang\" typeface=\"맑은 고딕\"/><a:font script=\"Hans\" typeface=\"DengXian Light\"/><a:font script=\"Hant\" typeface=\"新細明體\"/><a:font script=\"Arab\" typeface=\"Times New Roman\"/><a:font script=\"Hebr\" typeface=\"Times New Roman\"/><a:font script=\"Thai\" typeface=\"Tahoma\"/><a:font script=\"Ethi\" typeface=\"Nyala\"/><a:font script=\"Beng\" typeface=\"Vrinda\"/><a:font script=\"Gujr\" typeface=\"Shruti\"/><a:font script=\"Khmr\" typeface=\"MoolBoran\"/><a:font script=\"Knda\" typeface=\"Tunga\"/><a:font script=\"Guru\" typeface=\"Raavi\"/><a:font script=\"Cans\" typeface=\"Euphemia\"/><a:font script=\"Cher\" typeface=\"Plantagenet Cherokee\"/><a:font script=\"Yiii\" typeface=\"Microsoft Yi Baiti\"/><a:font script=\"Tibt\" typeface=\"Microsoft Himalaya\"/><a:font script=\"Thaa\" typeface=\"MV Boli\"/><a:font script=\"Deva\" typeface=\"Mangal\"/><a:font script=\"Telu\" typeface=\"Gautami\"/><a:font script=\"Taml\" typeface=\"Latha\"/><a:font script=\"Syrc\" typeface=\"Estrangelo Edessa\"/><a:font script=\"Orya\" typeface=\"Kalinga\"/><a:font script=\"Mlym\" typeface=\"Kartika\"/><a:font script=\"Laoo\" typeface=\"DokChampa\"/><a:font script=\"Sinh\" typeface=\"Iskoola Pota\"/><a:font script=\"Mong\" typeface=\"Mongolian Baiti\"/><a:font script=\"Viet\" typeface=\"Times New Roman\"/><a:font script=\"Uigh\" typeface=\"Microsoft Uighur\"/><a:font script=\"Geor\" typeface=\"Sylfaen\"/></a:majorFont><a:minorFont><a:latin typeface=\"Calibri\" panose=\"020F0502020204030204\"/><a:ea typeface=\"\"/><a:cs typeface=\"\"/><a:font script=\"Jpan\" typeface=\"Yu Gothic\"/><a:font script=\"Hang\" typeface=\"맑은 고딕\"/><a:font script=\"Hans\" typeface=\"DengXian\"/><a:font script=\"Hant\" typeface=\"新細明體\"/><a:font script=\"Arab\" typeface=\"Arial\"/><a:font script=\"Hebr\" typeface=\"Arial\"/><a:font script=\"Thai\" typeface=\"Tahoma\"/><a:font script=\"Ethi\" typeface=\"Nyala\"/><a:font script=\"Beng\" typeface=\"Vrinda\"/><a:font script=\"Gujr\" typeface=\"Shruti\"/><a:font script=\"Khmr\" typeface=\"DaunPenh\"/><a:font script=\"Knda\" typeface=\"Tunga\"/><a:font script=\"Guru\" typeface=\"Raavi\"/><a:font script=\"Cans\" typeface=\"Euphemia\"/><a:font script=\"Cher\" typeface=\"Plantagenet Cherokee\"/><a:font script=\"Yiii\" typeface=\"Microsoft Yi Baiti\"/><a:font script=\"Tibt\" typeface=\"Microsoft Himalaya\"/><a:font script=\"Thaa\" typeface=\"MV Boli\"/><a:font script=\"Deva\" typeface=\"Mangal\"/><a:font script=\"Telu\" typeface=\"Gautami\"/><a:font script=\"Taml\" typeface=\"Latha\"/><a:font script=\"Syrc\" typeface=\"Estrangelo Edessa\"/><a:font script=\"Orya\" typeface=\"Kalinga\"/><a:font script=\"Mlym\" typeface=\"Kartika\"/><a:font script=\"Laoo\" typeface=\"DokChampa\"/><a:font script=\"Sinh\" typeface=\"Iskoola Pota\"/><a:font script=\"Mong\" typeface=\"Mongolian Baiti\"/><a:font script=\"Viet\" typeface=\"Arial\"/><a:font script=\"Uigh\" typeface=\"Microsoft Uighur\"/><a:font script=\"Geor\" typeface=\"Sylfaen\"/></a:minorFont></a:fontScheme><a:fmtScheme name=\"Office\"><a:fillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:gradFill rotWithShape=\"1\"><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:lumMod val=\"110000\"/><a:satMod val=\"105000\"/><a:tint val=\"67000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:lumMod val=\"105000\"/><a:satMod val=\"103000\"/><a:tint val=\"73000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:lumMod val=\"105000\"/><a:satMod val=\"109000\"/><a:tint val=\"81000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill><a:gradFill rotWithShape=\"1\"><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:satMod val=\"103000\"/><a:lumMod val=\"102000\"/><a:tint val=\"94000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:satMod val=\"110000\"/><a:lumMod val=\"100000\"/><a:shade val=\"100000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:lumMod val=\"99000\"/><a:satMod val=\"120000\"/><a:shade val=\"78000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w=\"6350\" cap=\"flat\" cmpd=\"sng\" algn=\"ctr\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/><a:miter lim=\"800000\"/></a:ln><a:ln w=\"12700\" cap=\"flat\" cmpd=\"sng\" algn=\"ctr\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/><a:miter lim=\"800000\"/></a:ln><a:ln w=\"19050\" cap=\"flat\" cmpd=\"sng\" algn=\"ctr\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/><a:miter lim=\"800000\"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad=\"57150\" dist=\"19050\" dir=\"5400000\" algn=\"ctr\" rotWithShape=\"0\"><a:srgbClr val=\"000000\"><a:alpha val=\"63000\"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:solidFill><a:schemeClr val=\"phClr\"><a:tint val=\"95000\"/><a:satMod val=\"170000\"/></a:schemeClr></a:solidFill><a:gradFill rotWithShape=\"1\"><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"93000\"/><a:satMod val=\"150000\"/><a:shade val=\"98000\"/><a:lumMod val=\"102000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"98000\"/><a:satMod val=\"130000\"/><a:shade val=\"90000\"/><a:lumMod val=\"103000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"63000\"/><a:satMod val=\"120000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/><a:extLst><a:ext uri=\"{05A4C25C-085E-4340-85A3-A5531E510DB2}\"><thm15:themeFamily xmlns:thm15=\"http://schemas.microsoft.com/office/thememl/2012/main\" name=\"Office Theme\" id=\"{62F939B6-93AF-4DB8-9C6B-D6C7DFDC589F}\" vid=\"{4A3C46E8-61CC-4603-A589-7422A47A8E4A}\"/></a:ext></a:extLst></a:theme>"), a.file("xl/workbook.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:mc=\"http://schemas.openxmlformats.org/markup-compatibility/2006\" mc:Ignorable=\"x15\" xmlns:x15=\"http://schemas.microsoft.com/office/spreadsheetml/2010/11/main\"><fileVersion appName=\"xl\" lastEdited=\"7\" lowestEdited=\"6\" rupBuild=\"10507\"/><workbookPr/><bookViews><workbookView xWindow=\"0\" yWindow=\"500\" windowWidth=\"20960\" windowHeight=\"15960\"/></bookViews><sheets><sheet name=\"Sheet1\" sheetId=\"1\" r:id=\"rId1\"/></sheets><calcPr calcId=\"0\" concurrentCalc=\"0\"/></workbook>\n"), a.file("xl/worksheets/_rels/sheet1.xml.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/table\" Target=\"../tables/table1.xml\"/></Relationships>\n");
			{
				let t = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";
				if (e.opts._type === q.BUBBLE || e.opts._type === q.BUBBLE3D) t += `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${o}" uniqueCount="${o}">`;
				else if (e.opts._type === q.SCATTER) t += `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${n.length}" uniqueCount="${n.length}">`;
				else if (s) {
					let e = n.length;
					n[0].labels.forEach((t) => e += t.filter((e) => e && e !== "").length), t += `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${e}" uniqueCount="${e}">`, t += "<si><t/></si>";
				} else {
					let e = n.length + n[0].labels.length * n[0].labels[0].length + n[0].labels.length, r = n.length + n[0].labels.length * n[0].labels[0].length + 1;
					t += `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${e}" uniqueCount="${r}">`, t += "<si><t xml:space=\"preserve\"></t></si>";
				}
				e.opts._type === q.BUBBLE || e.opts._type === q.BUBBLE3D ? n.forEach((e, n) => {
					n === 0 ? t += "<si><t>X-Axis</t></si>" : (t += `<si><t>${X(e.name || `Y-Axis${n}`)}</t></si>`, t += `<si><t>${X(`Size${n}`)}</t></si>`);
				}) : n.forEach((e) => {
					t += `<si><t>${X((e.name || " ").replace("X-Axis", "X-Values"))}</t></si>`;
				}), e.opts._type !== q.BUBBLE && e.opts._type !== q.BUBBLE3D && e.opts._type !== q.SCATTER && n[0].labels.slice().reverse().forEach((e) => {
					e.filter((e) => e && e !== "").forEach((e) => {
						t += `<si><t>${X(e)}</t></si>`;
					});
				}), t += "</sst>\n", a.file("xl/sharedStrings.xml", t);
			}
			{
				let t = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";
				if (e.opts._type === q.BUBBLE || e.opts._type === q.BUBBLE3D) {
					t += `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="Table1" displayName="Table1" ref="A1:${Yl(o)}${o}" totalsRowShown="0">`, t += `<tableColumns count="${o}">`;
					let e = 1;
					n.forEach((n, r) => {
						r === 0 ? t += `<tableColumn id="${r + 1}" name="X-Values"/>` : (t += `<tableColumn id="${r + e}" name="${n.name}"/>`, e++, t += `<tableColumn id="${r + e}" name="Size${r}"/>`);
					});
				} else e.opts._type === q.SCATTER ? (t += `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="Table1" displayName="Table1" ref="A1:${Yl(n.length)}${n[0].values.length + 1}" totalsRowShown="0">`, t += `<tableColumns count="${n.length}">`, n.forEach((e, n) => {
					t += `<tableColumn id="${n + 1}" name="${n === 0 ? "X-Values" : "Y-Value "}${n}"/>`;
				})) : (t += `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="Table1" displayName="Table1" ref="A1:${Yl(n.length + n[0].labels.length)}${n[0].labels[0].length + 1}'" totalsRowShown="0">`, t += `<tableColumns count="${n.length + n[0].labels.length}">`, n[0].labels.forEach((e, n) => {
					t += `<tableColumn id="${n + 1}" name="Column${n + 1}"/>`;
				}), n.forEach((e, r) => {
					t += `<tableColumn id="${r + n[0].labels.length + 1}" name="${X(e.name)}"/>`;
				}));
				t += "</tableColumns>", t += "<tableStyleInfo showFirstColumn=\"0\" showLastColumn=\"0\" showRowStripes=\"1\" showColumnStripes=\"0\"/>", t += "</table>", a.file("xl/tables/table1.xml", t);
			}
			{
				let t = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";
				if (t += "<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:mc=\"http://schemas.openxmlformats.org/markup-compatibility/2006\" mc:Ignorable=\"x14ac\" xmlns:x14ac=\"http://schemas.microsoft.com/office/spreadsheetml/2009/9/ac\">", e.opts._type === q.BUBBLE || e.opts._type === q.BUBBLE3D ? t += `<dimension ref="A1:${Yl(o)}${n[0].values.length + 1}"/>` : e.opts._type === q.SCATTER ? t += `<dimension ref="A1:${Yl(n.length)}${n[0].values.length + 1}"/>` : t += `<dimension ref="A1:${Yl(n.length + 1)}${n[0].values.length + 1}"/>`, t += "<sheetViews><sheetView tabSelected=\"1\" workbookViewId=\"0\"><selection activeCell=\"B1\" sqref=\"B1\"/></sheetView></sheetViews>", t += "<sheetFormatPr baseColWidth=\"10\" defaultRowHeight=\"16\"/>", e.opts._type === q.BUBBLE || e.opts._type === q.BUBBLE3D) {
					t += "<sheetData>", t += `<row r="1" spans="1:${o}">`, t += "<c r=\"A1\" t=\"s\"><v>0</v></c>";
					for (let e = 1; e < o; e++) t += `<c r="${Yl(e + 1)}1" t="s"><v>${e}</v></c>`;
					t += "</row>", n[0].values.forEach((e, r) => {
						t += `<row r="${r + 2}" spans="1:${o}">`, t += `<c r="A${r + 2}"><v>${e}</v></c>`;
						let i = 2;
						for (let e = 1; e < n.length; e++) t += `<c r="${Yl(i)}${r + 2}"><v>${n[e].values[r] || ""}</v></c>`, i++, t += `<c r="${Yl(i)}${r + 2}"><v>${n[e].sizes[r] || ""}</v></c>`, i++;
						t += "</row>";
					});
				} else if (e.opts._type === q.SCATTER) {
					t += "<sheetData>", t += `<row r="1" spans="1:${n.length}">`;
					for (let e = 0; e < n.length; e++) t += `<c r="${Yl(e + 1)}1" t="s"><v>${e}</v></c>`;
					t += "</row>", n[0].values.forEach((e, r) => {
						t += `<row r="${r + 2}" spans="1:${n.length}">`, t += `<c r="A${r + 2}"><v>${e}</v></c>`;
						for (let e = 1; e < n.length; e++) t += `<c r="${Yl(e + 1)}${r + 2}"><v>${n[e].values[r] || n[e].values[r] === 0 ? n[e].values[r] : ""}</v></c>`;
						t += "</row>";
					});
				} else if (t += "<sheetData>", s) {
					t += `<row r="1" spans="1:${n.length + n[0].labels.length}">`;
					for (let e = 0; e < n[0].labels.length; e++) t += `<c r="${Yl(e + 1)}1" t="s"><v>0</v></c>`;
					for (let e = n[0].labels.length - 1; e < n.length + n[0].labels.length - 1; e++) t += `<c r="${Yl(e + n[0].labels.length)}1" t="s"><v>${e}</v></c>`;
					t += "</row>";
					let e = n.length, r = n[0].labels[0].length, i = n[0].labels.length;
					for (let a = 0; a < r; a++) {
						t += `<row r="${a + 2}" spans="1:${e + i}">`;
						let r = e, o = n[0].labels.slice().reverse();
						o.forEach((e, n) => {
							if (e[a]) {
								let e = n === 0 ? 1 : o[n - 1].filter((e) => e && e !== "").length;
								r += e, t += `<c r="${Yl(a + 1 + n)}${a + 2}" t="s"><v>${r}</v></c>`;
							}
						});
						for (let r = 0; r < e; r++) t += `<c r="${Yl(i + r + 1)}${a + 2}"><v>${n[r].values[a] || 0}</v></c>`;
						t += "</row>";
					}
				} else {
					t += `<row r="1" spans="1:${n.length + n[0].labels.length}">`, n[0].labels.forEach((e, n) => {
						t += `<c r="${Yl(n + 1)}1" t="s"><v>0</v></c>`;
					});
					for (let e = 0; e < n.length; e++) t += `<c r="${Yl(e + 1 + n[0].labels.length)}1" t="s"><v>${e + 1}</v></c>`;
					t += "</row>", n[0].labels[0].forEach((e, r) => {
						t += `<row r="${r + 2}" spans="1:${n.length + n[0].labels.length}">`;
						for (let e = n[0].labels.length - 1; e >= 0; e--) t += `<c r="${Yl(n[0].labels.length - e)}${r + 2}" t="s">`, t += `<v>${n.length + r + 1}</v>`, t += "</c>";
						for (let e = 0; e < n.length; e++) t += `<c r="${Yl(n[0].labels.length + e + 1)}${r + 2}"><v>${n[e].values[r] || ""}</v></c>`;
						t += "</row>";
					});
				}
				t += "</sheetData>", t += "<pageMargins left=\"0.7\" right=\"0.7\" top=\"0.75\" bottom=\"0.75\" header=\"0.3\" footer=\"0.3\"/>", t += "</worksheet>\n", a.file("xl/worksheets/sheet1.xml", t);
			}
			a.generateAsync({ type: "base64" }).then((n) => {
				t.file(`ppt/embeddings/Microsoft_Excel_Worksheet${e.globalId}.xlsx`, n, { base64: !0 }), t.file("ppt/charts/_rels/" + e.fileName + ".rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/package" Target="../embeddings/Microsoft_Excel_Worksheet${e.globalId}.xlsx"/></Relationships>`), t.file(`ppt/charts/${e.fileName}`, Ul(e)), r("");
			}).catch((e) => {
				i(e);
			});
		});
	});
}
function Ul(e) {
	let t = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>", n = !1;
	if (t += "<c:chartSpace xmlns:c=\"http://schemas.openxmlformats.org/drawingml/2006/chart\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">", t += "<c:date1904 val=\"0\"/>", t += `<c:roundedCorners val="${e.opts.chartArea.roundedCorners ? "1" : "0"}"/>`, t += "<c:chart>", e.opts.showTitle ? (t += Jl({
		title: e.opts.title || "Chart Title",
		color: e.opts.titleColor,
		fontFace: e.opts.titleFontFace,
		fontSize: e.opts.titleFontSize || Bc,
		titleAlign: e.opts.titleAlign,
		titleBold: e.opts.titleBold,
		titlePos: e.opts.titlePos,
		titleRotate: e.opts.titleRotate
	}, e.opts.x, e.opts.y), t += "<c:autoTitleDeleted val=\"0\"/>") : t += "<c:autoTitleDeleted val=\"1\"/>", e.opts._type === q.BAR3D && (t += `<c:view3D><c:rotX val="${e.opts.v3DRotX}"/><c:rotY val="${e.opts.v3DRotY}"/><c:rAngAx val="${+!!e.opts.v3DRAngAx}"/><c:perspective val="${e.opts.v3DPerspective}"/></c:view3D>`), t += "<c:plotArea>", e.opts.layout ? (t += "<c:layout>", t += " <c:manualLayout>", t += "  <c:layoutTarget val=\"inner\" />", t += "  <c:xMode val=\"edge\" />", t += "  <c:yMode val=\"edge\" />", t += "  <c:x val=\"" + (e.opts.layout.x || 0) + "\" />", t += "  <c:y val=\"" + (e.opts.layout.y || 0) + "\" />", t += "  <c:w val=\"" + (e.opts.layout.w || 1) + "\" />", t += "  <c:h val=\"" + (e.opts.layout.h || 1) + "\" />", t += " </c:manualLayout>", t += "</c:layout>") : t += "<c:layout/>", Array.isArray(e.opts._type) ? e.opts._type.forEach((r) => {
		let i = Object.assign(Object.assign({}, e.opts), r.options), a = i.secondaryValAxis ? Yc : Jc, o = i.secondaryCatAxis ? Zc : Xc;
		n = n || i.secondaryValAxis, t += Wl(r.type, r.data, i, a, o);
	}) : t += Wl(e.opts._type, e.data, e.opts, Jc, Xc), e.opts._type !== q.PIE && e.opts._type !== q.DOUGHNUT) {
		if (e.opts.valAxes && e.opts.valAxes.length > 1 && !n) throw Error("Secondary axis must be used by one of the multiple charts");
		if (e.opts.catAxes) {
			if (!e.opts.valAxes || e.opts.valAxes.length !== e.opts.catAxes.length) throw Error("There must be the same number of value and category axes.");
			t += Gl(Object.assign(Object.assign({}, e.opts), e.opts.catAxes[0]), Xc, Jc);
		} else t += Gl(e.opts, Xc, Jc);
		e.opts.valAxes ? (t += Kl(Object.assign(Object.assign({}, e.opts), e.opts.valAxes[0]), Jc), e.opts.valAxes[1] && (t += Kl(Object.assign(Object.assign({}, e.opts), e.opts.valAxes[1]), Yc))) : (t += Kl(e.opts, Jc), e.opts._type === q.BAR3D && (t += ql(e.opts, Qc, Jc))), e.opts?.catAxes && e.opts?.catAxes[1] && (t += Gl(Object.assign(Object.assign({}, e.opts), e.opts.catAxes[1]), Zc, Yc));
	}
	return e.opts.showDataTable && (t += "<c:dTable>", t += `  <c:showHorzBorder val="${+!!e.opts.showDataTableHorzBorder}"/>`, t += `  <c:showVertBorder val="${+!!e.opts.showDataTableVertBorder}"/>`, t += `  <c:showOutline    val="${+!!e.opts.showDataTableOutline}"/>`, t += `  <c:showKeys       val="${+!!e.opts.showDataTableKeys}"/>`, t += "  <c:spPr>", t += "    <a:noFill/>", t += "    <a:ln w=\"9525\" cap=\"flat\" cmpd=\"sng\" algn=\"ctr\"><a:solidFill><a:schemeClr val=\"tx1\"><a:lumMod val=\"15000\"/><a:lumOff val=\"85000\"/></a:schemeClr></a:solidFill><a:round/></a:ln>", t += "    <a:effectLst/>", t += "  </c:spPr>", t += "  <c:txPr>", t += "   <a:bodyPr rot=\"0\" spcFirstLastPara=\"1\" vertOverflow=\"ellipsis\" vert=\"horz\" wrap=\"square\" anchor=\"ctr\" anchorCtr=\"1\"/>", t += "   <a:lstStyle/>", t += "   <a:p>", t += "     <a:pPr rtl=\"0\">", t += `       <a:defRPr sz="${Math.round((e.opts.dataTableFontSize || zc) * 100)}" b="0" i="0" u="none" strike="noStrike" kern="1200" baseline="0">`, t += "         <a:solidFill><a:schemeClr val=\"tx1\"><a:lumMod val=\"65000\"/><a:lumOff val=\"35000\"/></a:schemeClr></a:solidFill>", t += "         <a:latin typeface=\"+mn-lt\"/>", t += "         <a:ea typeface=\"+mn-ea\"/>", t += "         <a:cs typeface=\"+mn-cs\"/>", t += "       </a:defRPr>", t += "     </a:pPr>", t += "    <a:endParaRPr lang=\"en-US\"/>", t += "   </a:p>", t += " </c:txPr>", t += "</c:dTable>"), t += "  <c:spPr>", t += e.opts.plotArea.fill?.color ? Cl(e.opts.plotArea.fill) : "<a:noFill/>", t += e.opts.plotArea.border ? `<a:ln w="${Q(e.opts.plotArea.border.pt)}" cap="flat">${Cl(e.opts.plotArea.border.color)}</a:ln>` : "<a:ln><a:noFill/></a:ln>", t += "    <a:effectLst/>", t += "  </c:spPr>", t += "</c:plotArea>", e.opts.showLegend && (t += "<c:legend>", t += "<c:legendPos val=\"" + e.opts.legendPos + "\"/>", t += "<c:overlay val=\"0\"/>", (e.opts.legendFontFace || e.opts.legendFontSize || e.opts.legendColor) && (t += "<c:txPr>", t += "  <a:bodyPr/>", t += "  <a:lstStyle/>", t += "  <a:p>", t += "    <a:pPr>", t += e.opts.legendFontSize ? `<a:defRPr sz="${Math.round(Number(e.opts.legendFontSize) * 100)}">` : "<a:defRPr>", e.opts.legendColor && (t += Cl(e.opts.legendColor)), e.opts.legendFontFace && (t += "<a:latin typeface=\"" + e.opts.legendFontFace + "\"/>"), e.opts.legendFontFace && (t += "<a:cs    typeface=\"" + e.opts.legendFontFace + "\"/>"), t += "      </a:defRPr>", t += "    </a:pPr>", t += "    <a:endParaRPr lang=\"en-US\"/>", t += "  </a:p>", t += "</c:txPr>"), t += "</c:legend>"), t += "  <c:plotVisOnly val=\"1\"/>", t += "  <c:dispBlanksAs val=\"" + e.opts.displayBlanksAs + "\"/>", e.opts._type === q.SCATTER && (t += "<c:showDLblsOverMax val=\"1\"/>"), t += "</c:chart>", t += "<c:spPr>", t += e.opts.chartArea.fill?.color ? Cl(e.opts.chartArea.fill) : "<a:noFill/>", t += e.opts.chartArea.border ? `<a:ln w="${Q(e.opts.chartArea.border.pt)}" cap="flat">${Cl(e.opts.chartArea.border.color)}</a:ln>` : "<a:ln><a:noFill/></a:ln>", t += "  <a:effectLst/>", t += "</c:spPr>", t += "<c:externalData r:id=\"rId1\"><c:autoUpdate val=\"0\"/></c:externalData>", t += "</c:chartSpace>", t;
}
function Wl(e, t, n, r, i, a) {
	let o = -1, s = 1, c = null, l = "";
	switch (e) {
		case q.AREA:
		case q.BAR:
		case q.BAR3D:
		case q.LINE:
		case q.RADAR:
			l += `<c:${e}Chart>`, e === q.AREA && n.barGrouping === "stacked" && (l += "<c:grouping val=\"" + n.barGrouping + "\"/>"), (e === q.BAR || e === q.BAR3D) && (l += "<c:barDir val=\"" + n.barDir + "\"/>", l += "<c:grouping val=\"" + (n.barGrouping || "clustered") + "\"/>"), e === q.RADAR && (l += "<c:radarStyle val=\"" + n.radarStyle + "\"/>"), l += "<c:varyColors val=\"0\"/>", t.forEach((r) => {
				o++, l += "<c:ser>", l += `  <c:idx val="${r._dataIndex}"/><c:order val="${r._dataIndex}"/>`, l += "  <c:tx>", l += "    <c:strRef>", l += "      <c:f>Sheet1!$" + Yl(r._dataIndex + r.labels.length + 1) + "$1</c:f>", l += "      <c:strCache><c:ptCount val=\"1\"/><c:pt idx=\"0\"><c:v>" + X(r.name) + "</c:v></c:pt></c:strCache>", l += "    </c:strRef>", l += "  </c:tx>";
				let i = n.chartColors ? n.chartColors[o % n.chartColors.length] : null;
				l += "  <c:spPr>", i === "transparent" ? l += "<a:noFill/>" : n.chartColorsOpacity ? l += "<a:solidFill>" + $(i, `<a:alpha val="${Math.round(n.chartColorsOpacity * 1e3)}"/>`) + "</a:solidFill>" : l += "<a:solidFill>" + $(i) + "</a:solidFill>", e === q.LINE || e === q.RADAR ? n.lineSize === 0 ? l += "<a:ln><a:noFill/></a:ln>" : (l += `<a:ln w="${Q(n.lineSize)}" cap="${Ql(n.lineCap)}"><a:solidFill>${$(i)}</a:solidFill>`, l += "<a:prstDash val=\"" + (n.lineDash || "solid") + "\"/><a:round/></a:ln>") : n.dataBorder && (l += `<a:ln w="${Q(n.dataBorder.pt)}" cap="${Ql(n.lineCap)}"><a:solidFill>${$(n.dataBorder.color)}</a:solidFill><a:prstDash val="solid"/><a:round/></a:ln>`), l += Xl(n.shadow, Wc), l += "  </c:spPr>", l += "  <c:invertIfNegative val=\"0\"/>", e !== q.RADAR && (l += "<c:dLbls>", l += `<c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, n.dataLabelBkgrdColors && (l += `<c:spPr><a:solidFill>${$(i)}</a:solidFill></c:spPr>`), l += "<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>", l += `<a:defRPr b="${+!!n.dataLabelFontBold}" i="${+!!n.dataLabelFontItalic}" strike="noStrike" sz="${Math.round((n.dataLabelFontSize || zc) * 100)}" u="none">`, l += `<a:solidFill>${$(n.dataLabelColor || Rc)}</a:solidFill>`, l += `<a:latin typeface="${n.dataLabelFontFace || "Arial"}"/>`, l += "</a:defRPr></a:pPr></a:p></c:txPr>", n.dataLabelPosition && (l += `<c:dLblPos val="${n.dataLabelPosition}"/>`), l += "<c:showLegendKey val=\"0\"/>", l += `<c:showVal val="${n.showValue ? "1" : "0"}"/>`, l += `<c:showCatName val="0"/><c:showSerName val="${n.showSerName ? "1" : "0"}"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>`, l += `<c:showLeaderLines val="${n.showLeaderLines ? "1" : "0"}"/>`, l += "</c:dLbls>"), (e === q.LINE || e === q.RADAR) && (l += "<c:marker>", l += "  <c:symbol val=\"" + n.lineDataSymbol + "\"/>", n.lineDataSymbolSize && (l += `<c:size val="${n.lineDataSymbolSize}"/>`), l += "  <c:spPr>", l += `    <a:solidFill>${$(n.chartColors[r._dataIndex + 1 > n.chartColors.length ? Math.floor(Math.random() * n.chartColors.length) : r._dataIndex])}</a:solidFill>`, l += `    <a:ln w="${n.lineDataSymbolLineSize}" cap="flat"><a:solidFill>${$(n.lineDataSymbolLineColor || i)}</a:solidFill><a:prstDash val="solid"/><a:round/></a:ln>`, l += "    <a:effectLst/>", l += "  </c:spPr>", l += "</c:marker>"), (e === q.BAR || e === q.BAR3D) && t.length === 1 && (n.chartColors && n.chartColors !== el && n.chartColors.length > 1 || n.invertedColors?.length) && r.values.forEach((t, r) => {
					let i = t < 0 ? n.invertedColors || n.chartColors || el : n.chartColors || [];
					l += "  <c:dPt>", l += `    <c:idx val="${r}"/>`, l += "      <c:invertIfNegative val=\"0\"/>", l += "    <c:bubble3D val=\"0\"/>", l += "    <c:spPr>", n.lineSize === 0 ? l += "<a:ln><a:noFill/></a:ln>" : e === q.BAR ? (l += "<a:solidFill>", l += "  <a:srgbClr val=\"" + i[r % i.length] + "\"/>", l += "</a:solidFill>") : (l += "<a:ln>", l += "  <a:solidFill>", l += "   <a:srgbClr val=\"" + i[r % i.length] + "\"/>", l += "  </a:solidFill>", l += "</a:ln>"), l += Xl(n.shadow, Wc), l += "    </c:spPr>", l += "  </c:dPt>";
				}), l += "<c:cat>", n.catLabelFormatCode ? (l += "  <c:numRef>", l += `    <c:f>Sheet1!$A$2:$A$${r.labels[0].length + 1}</c:f>`, l += "    <c:numCache>", l += "      <c:formatCode>" + (n.catLabelFormatCode || "General") + "</c:formatCode>", l += `      <c:ptCount val="${r.labels[0].length}"/>`, r.labels[0].forEach((e, t) => l += `<c:pt idx="${t}"><c:v>${X(e)}</c:v></c:pt>`), l += "    </c:numCache>", l += "  </c:numRef>") : (l += "  <c:multiLvlStrRef>", l += `    <c:f>Sheet1!$A$2:$${Yl(r.labels.length)}$${r.labels[0].length + 1}</c:f>`, l += "    <c:multiLvlStrCache>", l += `      <c:ptCount val="${r.labels[0].length}"/>`, r.labels.forEach((e) => {
					l += "<c:lvl>", e.forEach((e, t) => l += `<c:pt idx="${t}"><c:v>${X(e)}</c:v></c:pt>`), l += "</c:lvl>";
				}), l += "    </c:multiLvlStrCache>", l += "  </c:multiLvlStrRef>"), l += "</c:cat>", l += "<c:val>", l += "  <c:numRef>", l += `<c:f>Sheet1!$${Yl(r._dataIndex + r.labels.length + 1)}$2:$${Yl(r._dataIndex + r.labels.length + 1)}$${r.labels[0].length + 1}</c:f>`, l += "    <c:numCache>", l += "      <c:formatCode>" + (n.valLabelFormatCode || n.dataTableFormatCode || "General") + "</c:formatCode>", l += `      <c:ptCount val="${r.labels[0].length}"/>`, r.values.forEach((e, t) => l += `<c:pt idx="${t}"><c:v>${e || e === 0 ? e : ""}</c:v></c:pt>`), l += "    </c:numCache>", l += "  </c:numRef>", l += "</c:val>", e === q.LINE && (l += "<c:smooth val=\"" + (n.lineSmooth ? "1" : "0") + "\"/>"), l += "</c:ser>";
			}), l += "  <c:dLbls>", l += `    <c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, l += "    <c:txPr>", l += "      <a:bodyPr/>", l += "      <a:lstStyle/>", l += "      <a:p><a:pPr>", l += `        <a:defRPr b="${+!!n.dataLabelFontBold}" i="${+!!n.dataLabelFontItalic}" strike="noStrike" sz="${Math.round((n.dataLabelFontSize || zc) * 100)}" u="none">`, l += "          <a:solidFill>" + $(n.dataLabelColor || Rc) + "</a:solidFill>", l += "          <a:latin typeface=\"" + (n.dataLabelFontFace || "Arial") + "\"/>", l += "        </a:defRPr>", l += "      </a:pPr></a:p>", l += "    </c:txPr>", n.dataLabelPosition && (l += " <c:dLblPos val=\"" + n.dataLabelPosition + "\"/>"), l += "    <c:showLegendKey val=\"0\"/>", l += "    <c:showVal val=\"" + (n.showValue ? "1" : "0") + "\"/>", l += "    <c:showCatName val=\"0\"/>", l += "    <c:showSerName val=\"" + (n.showSerName ? "1" : "0") + "\"/>", l += "    <c:showPercent val=\"0\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += `    <c:showLeaderLines val="${n.showLeaderLines ? "1" : "0"}"/>`, l += "  </c:dLbls>", e === q.BAR ? (l += `  <c:gapWidth val="${n.barGapWidthPct}"/>`, l += `  <c:overlap val="${(n.barGrouping || "").includes("tacked") ? 100 : n.barOverlapPct ? n.barOverlapPct : 0}"/>`) : e === q.BAR3D ? (l += `  <c:gapWidth val="${n.barGapWidthPct}"/>`, l += `  <c:gapDepth val="${n.barGapDepthPct}"/>`, l += "  <c:shape val=\"" + n.bar3DShape + "\"/>") : e === q.LINE && (l += "  <c:marker val=\"1\"/>"), l += `<c:axId val="${i}"/><c:axId val="${r}"/><c:axId val="${Qc}"/>`, l += `</c:${e}Chart>`;
			break;
		case q.SCATTER:
			l += "<c:" + e + "Chart>", l += "<c:scatterStyle val=\"lineMarker\"/>", l += "<c:varyColors val=\"0\"/>", o = -1, t.filter((e, t) => t > 0).forEach((e, r) => {
				o++, l += "<c:ser>", l += `  <c:idx val="${r}"/>`, l += `  <c:order val="${r}"/>`, l += "  <c:tx>", l += "    <c:strRef>", l += `      <c:f>Sheet1!$${Yl(r + 2)}$1</c:f>`, l += "      <c:strCache><c:ptCount val=\"1\"/><c:pt idx=\"0\"><c:v>" + X(e.name) + "</c:v></c:pt></c:strCache>", l += "    </c:strRef>", l += "  </c:tx>", l += "  <c:spPr>";
				{
					let e = n.chartColors[o % n.chartColors.length];
					e === "transparent" ? l += "<a:noFill/>" : n.chartColorsOpacity ? l += "<a:solidFill>" + $(e, "<a:alpha val=\"" + Math.round(n.chartColorsOpacity * 1e3).toString() + "\"/>") + "</a:solidFill>" : l += "<a:solidFill>" + $(e) + "</a:solidFill>", n.lineSize === 0 ? l += "<a:ln><a:noFill/></a:ln>" : (l += `<a:ln w="${Q(n.lineSize)}" cap="${Ql(n.lineCap)}"><a:solidFill>${$(e)}</a:solidFill>`, l += `<a:prstDash val="${n.lineDash || "solid"}"/><a:round/></a:ln>`), l += Xl(n.shadow, Wc);
				}
				if (l += "  </c:spPr>", l += "<c:marker>", l += "  <c:symbol val=\"" + n.lineDataSymbol + "\"/>", n.lineDataSymbolSize && (l += `<c:size val="${n.lineDataSymbolSize}"/>`), l += "<c:spPr>", l += `<a:solidFill>${$(n.chartColors[r + 1 > n.chartColors.length ? Math.floor(Math.random() * n.chartColors.length) : r])}</a:solidFill>`, l += `<a:ln w="${n.lineDataSymbolLineSize}" cap="flat"><a:solidFill>${$(n.lineDataSymbolLineColor || n.chartColors[o % n.chartColors.length])}</a:solidFill><a:prstDash val="solid"/><a:round/></a:ln>`, l += "<a:effectLst/>", l += "</c:spPr>", l += "</c:marker>", n.showLabel) {
					let t = vl("-xxxx-xxxx-xxxx-xxxxxxxxxxxx");
					e.labels[0] && (n.dataLabelFormatScatter === "custom" || n.dataLabelFormatScatter === "customXY") && (l += "<c:dLbls>", e.labels[0].forEach((r, i) => {
						(n.dataLabelFormatScatter === "custom" || n.dataLabelFormatScatter === "customXY") && (l += "  <c:dLbl>", l += `    <c:idx val="${i}"/>`, l += "    <c:tx>", l += "      <c:rich>", l += "            <a:bodyPr>", l += "                <a:spAutoFit/>", l += "            </a:bodyPr>", l += "            <a:lstStyle/>", l += "            <a:p>", l += "                <a:pPr>", l += "                    <a:defRPr/>", l += "                </a:pPr>", l += "              <a:r>", l += "                    <a:rPr lang=\"" + (n.lang || "en-US") + "\" dirty=\"0\"/>", l += "                    <a:t>" + X(r) + "</a:t>", l += "              </a:r>", n.dataLabelFormatScatter === "customXY" && !/^ *$/.test(r) && (l += "              <a:r>", l += "                  <a:rPr lang=\"" + (n.lang || "en-US") + "\" baseline=\"0\" dirty=\"0\"/>", l += "                  <a:t> (</a:t>", l += "              </a:r>", l += "              <a:fld id=\"{" + vl("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx") + "}\" type=\"XVALUE\">", l += "                  <a:rPr lang=\"" + (n.lang || "en-US") + "\" baseline=\"0\"/>", l += "                  <a:pPr>", l += "                      <a:defRPr/>", l += "                  </a:pPr>", l += "                  <a:t>[" + X(e.name) + "</a:t>", l += "              </a:fld>", l += "              <a:r>", l += "                  <a:rPr lang=\"" + (n.lang || "en-US") + "\" baseline=\"0\" dirty=\"0\"/>", l += "                  <a:t>, </a:t>", l += "              </a:r>", l += "              <a:fld id=\"{" + vl("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx") + "}\" type=\"YVALUE\">", l += "                  <a:rPr lang=\"" + (n.lang || "en-US") + "\" baseline=\"0\"/>", l += "                  <a:pPr>", l += "                      <a:defRPr/>", l += "                  </a:pPr>", l += "                  <a:t>[" + X(e.name) + "]</a:t>", l += "              </a:fld>", l += "              <a:r>", l += "                  <a:rPr lang=\"" + (n.lang || "en-US") + "\" baseline=\"0\" dirty=\"0\"/>", l += "                  <a:t>)</a:t>", l += "              </a:r>", l += "              <a:endParaRPr lang=\"" + (n.lang || "en-US") + "\" dirty=\"0\"/>"), l += "            </a:p>", l += "      </c:rich>", l += "    </c:tx>", l += "    <c:spPr>", l += "        <a:noFill/>", l += "        <a:ln>", l += "            <a:noFill/>", l += "        </a:ln>", l += "        <a:effectLst/>", l += "    </c:spPr>", n.dataLabelPosition && (l += " <c:dLblPos val=\"" + n.dataLabelPosition + "\"/>"), l += "    <c:showLegendKey val=\"0\"/>", l += "    <c:showVal val=\"0\"/>", l += "    <c:showCatName val=\"0\"/>", l += "    <c:showSerName val=\"0\"/>", l += "    <c:showPercent val=\"0\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += "       <c:showLeaderLines val=\"1\"/>", l += "    <c:extLst>", l += "      <c:ext uri=\"{CE6537A1-D6FC-4f65-9D91-7224C49458BB}\" xmlns:c15=\"http://schemas.microsoft.com/office/drawing/2012/chart\"/>", l += "      <c:ext uri=\"{C3380CC4-5D6E-409C-BE32-E72D297353CC}\" xmlns:c16=\"http://schemas.microsoft.com/office/drawing/2014/chart\">", l += `            <c16:uniqueId val="{${"00000000".substring(0, 8 - (i + 1).toString().length).toString()}${i + 1}${t}}"/>`, l += "      </c:ext>", l += "        </c:extLst>", l += "</c:dLbl>");
					}), l += "</c:dLbls>"), n.dataLabelFormatScatter === "XY" && (l += "<c:dLbls>", l += "    <c:spPr>", l += "        <a:noFill/>", l += "        <a:ln>", l += "            <a:noFill/>", l += "        </a:ln>", l += "          <a:effectLst/>", l += "    </c:spPr>", l += "    <c:txPr>", l += "        <a:bodyPr>", l += "            <a:spAutoFit/>", l += "        </a:bodyPr>", l += "        <a:lstStyle/>", l += "        <a:p>", l += "            <a:pPr>", l += "                <a:defRPr/>", l += "            </a:pPr>", l += "            <a:endParaRPr lang=\"en-US\"/>", l += "        </a:p>", l += "    </c:txPr>", n.dataLabelPosition && (l += " <c:dLblPos val=\"" + n.dataLabelPosition + "\"/>"), l += "    <c:showLegendKey val=\"0\"/>", l += ` <c:showVal val="${n.showLabel ? "1" : "0"}"/>`, l += ` <c:showCatName val="${n.showLabel ? "1" : "0"}"/>`, l += ` <c:showSerName val="${n.showSerName ? "1" : "0"}"/>`, l += "    <c:showPercent val=\"0\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += "    <c:extLst>", l += "        <c:ext uri=\"{CE6537A1-D6FC-4f65-9D91-7224C49458BB}\" xmlns:c15=\"http://schemas.microsoft.com/office/drawing/2012/chart\">", l += "            <c15:showLeaderLines val=\"1\"/>", l += "        </c:ext>", l += "    </c:extLst>", l += "</c:dLbls>");
				}
				t.length === 1 && n.chartColors !== el && e.values.forEach((e, t) => {
					let r = e < 0 ? n.invertedColors || n.chartColors || el : n.chartColors || [];
					l += "  <c:dPt>", l += `    <c:idx val="${t}"/>`, l += "      <c:invertIfNegative val=\"0\"/>", l += "    <c:bubble3D val=\"0\"/>", l += "    <c:spPr>", n.lineSize === 0 ? l += "<a:ln><a:noFill/></a:ln>" : (l += "<a:solidFill>", l += " <a:srgbClr val=\"" + r[t % r.length] + "\"/>", l += "</a:solidFill>"), l += Xl(n.shadow, Wc), l += "    </c:spPr>", l += "  </c:dPt>";
				}), l += "<c:xVal>", l += "  <c:numRef>", l += `    <c:f>Sheet1!$A$2:$A$${t[0].values.length + 1}</c:f>`, l += "    <c:numCache>", l += "      <c:formatCode>General</c:formatCode>", l += `      <c:ptCount val="${t[0].values.length}"/>`, t[0].values.forEach((e, t) => {
					l += `<c:pt idx="${t}"><c:v>${e || e === 0 ? e : ""}</c:v></c:pt>`;
				}), l += "    </c:numCache>", l += "  </c:numRef>", l += "</c:xVal>", l += "<c:yVal>", l += "  <c:numRef>", l += `    <c:f>Sheet1!$${Yl(r + 2)}$2:$${Yl(r + 2)}$${t[0].values.length + 1}</c:f>`, l += "    <c:numCache>", l += "      <c:formatCode>General</c:formatCode>", l += `      <c:ptCount val="${t[0].values.length}"/>`, t[0].values.forEach((t, n) => {
					l += `<c:pt idx="${n}"><c:v>${e.values[n] || e.values[n] === 0 ? e.values[n] : ""}</c:v></c:pt>`;
				}), l += "    </c:numCache>", l += "  </c:numRef>", l += "</c:yVal>", l += "<c:smooth val=\"" + (n.lineSmooth ? "1" : "0") + "\"/>", l += "</c:ser>";
			}), l += "  <c:dLbls>", l += `    <c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, l += "    <c:txPr>", l += "      <a:bodyPr/>", l += "      <a:lstStyle/>", l += "      <a:p><a:pPr>", l += `        <a:defRPr b="${n.dataLabelFontBold ? "1" : "0"}" i="${n.dataLabelFontItalic ? "1" : "0"}" strike="noStrike" sz="${Math.round((n.dataLabelFontSize || zc) * 100)}" u="none">`, l += "          <a:solidFill>" + $(n.dataLabelColor || Rc) + "</a:solidFill>", l += "          <a:latin typeface=\"" + (n.dataLabelFontFace || "Arial") + "\"/>", l += "        </a:defRPr>", l += "      </a:pPr></a:p>", l += "    </c:txPr>", n.dataLabelPosition && (l += " <c:dLblPos val=\"" + n.dataLabelPosition + "\"/>"), l += "    <c:showLegendKey val=\"0\"/>", l += "    <c:showVal val=\"" + (n.showValue ? "1" : "0") + "\"/>", l += "    <c:showCatName val=\"0\"/>", l += "    <c:showSerName val=\"" + (n.showSerName ? "1" : "0") + "\"/>", l += "    <c:showPercent val=\"0\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += "  </c:dLbls>", l += `<c:axId val="${i}"/><c:axId val="${r}"/>`, l += "</c:" + e + "Chart>";
			break;
		case q.BUBBLE:
		case q.BUBBLE3D:
			l += "<c:bubbleChart>", l += "<c:varyColors val=\"0\"/>", o = -1, t.filter((e, t) => t > 0).forEach((r, i) => {
				o++, l += "<c:ser>", l += `  <c:idx val="${i}"/>`, l += `  <c:order val="${i}"/>`, l += "  <c:tx>", l += "    <c:strRef>", l += "      <c:f>Sheet1!$" + Yl(s + 1) + "$1</c:f>", l += "      <c:strCache><c:ptCount val=\"1\"/><c:pt idx=\"0\"><c:v>" + X(r.name) + "</c:v></c:pt></c:strCache>", l += "    </c:strRef>", l += "  </c:tx>";
				{
					l += "<c:spPr>";
					let e = n.chartColors[o % n.chartColors.length];
					e === "transparent" ? l += "<a:noFill/>" : n.chartColorsOpacity ? l += `<a:solidFill>${$(e, "<a:alpha val=\"" + Math.round(n.chartColorsOpacity * 1e3).toString() + "\"/>")}</a:solidFill>` : l += "<a:solidFill>" + $(e) + "</a:solidFill>", n.lineSize === 0 ? l += "<a:ln><a:noFill/></a:ln>" : n.dataBorder ? l += `<a:ln w="${Q(n.dataBorder.pt)}" cap="flat"><a:solidFill>${$(n.dataBorder.color)}</a:solidFill><a:prstDash val="solid"/><a:round/></a:ln>` : (l += `<a:ln w="${Q(n.lineSize)}" cap="flat"><a:solidFill>${$(e)}</a:solidFill>`, l += `<a:prstDash val="${n.lineDash || "solid"}"/><a:round/></a:ln>`), l += Xl(n.shadow, Wc), l += "</c:spPr>";
				}
				l += "<c:xVal>", l += "  <c:numRef>", l += `    <c:f>Sheet1!$A$2:$A$${t[0].values.length + 1}</c:f>`, l += "    <c:numCache>", l += "      <c:formatCode>General</c:formatCode>", l += `      <c:ptCount val="${t[0].values.length}"/>`, t[0].values.forEach((e, t) => {
					l += `<c:pt idx="${t}"><c:v>${e || e === 0 ? e : ""}</c:v></c:pt>`;
				}), l += "    </c:numCache>", l += "  </c:numRef>", l += "</c:xVal>", l += "<c:yVal>", l += "  <c:numRef>", l += `<c:f>Sheet1!$${Yl(s + 1)}$2:$${Yl(s + 1)}$${t[0].values.length + 1}</c:f>`, s++, l += "    <c:numCache>", l += "      <c:formatCode>General</c:formatCode>", l += `      <c:ptCount val="${t[0].values.length}"/>`, t[0].values.forEach((e, t) => {
					l += `<c:pt idx="${t}"><c:v>${r.values[t] || r.values[t] === 0 ? r.values[t] : ""}</c:v></c:pt>`;
				}), l += "    </c:numCache>", l += "  </c:numRef>", l += "</c:yVal>", l += "  <c:bubbleSize>", l += "    <c:numRef>", l += `<c:f>Sheet1!$${Yl(s + 1)}$2:$${Yl(s + 1)}$${r.sizes.length + 1}</c:f>`, s++, l += "      <c:numCache>", l += "        <c:formatCode>General</c:formatCode>", l += `           <c:ptCount val="${r.sizes.length}"/>`, r.sizes.forEach((e, t) => {
					l += `<c:pt idx="${t}"><c:v>${e || ""}</c:v></c:pt>`;
				}), l += "      </c:numCache>", l += "    </c:numRef>", l += "  </c:bubbleSize>", l += "  <c:bubble3D val=\"" + (e === q.BUBBLE3D ? "1" : "0") + "\"/>", l += "</c:ser>";
			}), l += "<c:dLbls>", l += `<c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, l += "<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>", l += `<a:defRPr b="${+!!n.dataLabelFontBold}" i="${+!!n.dataLabelFontItalic}" strike="noStrike" sz="${Math.round(Math.round(n.dataLabelFontSize || zc) * 100)}" u="none">`, l += `<a:solidFill>${$(n.dataLabelColor || Rc)}</a:solidFill>`, l += `<a:latin typeface="${n.dataLabelFontFace || "Arial"}"/>`, l += "</a:defRPr></a:pPr></a:p></c:txPr>", n.dataLabelPosition && (l += `<c:dLblPos val="${n.dataLabelPosition}"/>`), l += "<c:showLegendKey val=\"0\"/>", l += `<c:showVal val="${n.showValue ? "1" : "0"}"/>`, l += `<c:showCatName val="0"/><c:showSerName val="${n.showSerName ? "1" : "0"}"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>`, l += "<c:extLst>", l += "  <c:ext uri=\"{CE6537A1-D6FC-4f65-9D91-7224C49458BB}\" xmlns:c15=\"http://schemas.microsoft.com/office/drawing/2012/chart\">", l += "    <c15:showLeaderLines val=\"" + (n.showLeaderLines ? "1" : "0") + "\"/>", l += "  </c:ext>", l += "</c:extLst>", l += "</c:dLbls>", l += `<c:axId val="${i}"/><c:axId val="${r}"/>`, l += "</c:bubbleChart>";
			break;
		case q.DOUGHNUT:
		case q.PIE:
			c = t[0], l += "<c:" + e + "Chart>", l += "  <c:varyColors val=\"1\"/>", l += "<c:ser>", l += "  <c:idx val=\"0\"/>", l += "  <c:order val=\"0\"/>", l += "  <c:tx>", l += "    <c:strRef>", l += "      <c:f>Sheet1!$B$1</c:f>", l += "      <c:strCache>", l += "        <c:ptCount val=\"1\"/>", l += "        <c:pt idx=\"0\"><c:v>" + X(c.name) + "</c:v></c:pt>", l += "      </c:strCache>", l += "    </c:strRef>", l += "  </c:tx>", l += "  <c:spPr>", l += "    <a:solidFill><a:schemeClr val=\"accent1\"/></a:solidFill>", l += "    <a:ln w=\"9525\" cap=\"flat\"><a:solidFill><a:srgbClr val=\"F9F9F9\"/></a:solidFill><a:prstDash val=\"solid\"/><a:round/></a:ln>", n.dataNoEffects ? l += "<a:effectLst/>" : l += Xl(n.shadow, Wc), l += "  </c:spPr>", c.labels[0].forEach((e, t) => {
				l += "<c:dPt>", l += ` <c:idx val="${t}"/>`, l += " <c:bubble3D val=\"0\"/>", l += " <c:spPr>", l += `<a:solidFill>${$(n.chartColors[t + 1 > n.chartColors.length ? Math.floor(Math.random() * n.chartColors.length) : t])}</a:solidFill>`, n.dataBorder && (l += `<a:ln w="${Q(n.dataBorder.pt)}" cap="flat"><a:solidFill>${$(n.dataBorder.color)}</a:solidFill><a:prstDash val="solid"/><a:round/></a:ln>`), l += Xl(n.shadow, Wc), l += "  </c:spPr>", l += "</c:dPt>";
			}), l += "<c:dLbls>", c.labels[0].forEach((t, r) => {
				l += "<c:dLbl>", l += ` <c:idx val="${r}"/>`, l += `  <c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, l += "  <c:spPr/><c:txPr>", l += "   <a:bodyPr/><a:lstStyle/>", l += "   <a:p><a:pPr>", l += `   <a:defRPr sz="${Math.round((n.dataLabelFontSize || zc) * 100)}" b="${+!!n.dataLabelFontBold}" i="${+!!n.dataLabelFontItalic}" u="none" strike="noStrike">`, l += "    <a:solidFill>" + $(n.dataLabelColor || Rc) + "</a:solidFill>", l += `    <a:latin typeface="${n.dataLabelFontFace || "Arial"}"/>`, l += "   </a:defRPr>", l += "      </a:pPr></a:p>", l += "    </c:txPr>", e === q.PIE && n.dataLabelPosition && (l += `<c:dLblPos val="${n.dataLabelPosition}"/>`), l += "    <c:showLegendKey val=\"0\"/>", l += "    <c:showVal val=\"" + (n.showValue ? "1" : "0") + "\"/>", l += "    <c:showCatName val=\"" + (n.showLabel ? "1" : "0") + "\"/>", l += "    <c:showSerName val=\"" + (n.showSerName ? "1" : "0") + "\"/>", l += "    <c:showPercent val=\"" + (n.showPercent ? "1" : "0") + "\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += "  </c:dLbl>";
			}), l += ` <c:numFmt formatCode="${X(n.dataLabelFormatCode) || "General"}" sourceLinked="0"/>`, l += "    <c:txPr>", l += "      <a:bodyPr/>", l += "      <a:lstStyle/>", l += "      <a:p>", l += "        <a:pPr>", l += `          <a:defRPr sz="1800" b="${n.dataLabelFontBold ? "1" : "0"}" i="${n.dataLabelFontItalic ? "1" : "0"}" u="none" strike="noStrike">`, l += "            <a:solidFill><a:srgbClr val=\"000000\"/></a:solidFill><a:latin typeface=\"Arial\"/>", l += "          </a:defRPr>", l += "        </a:pPr>", l += "      </a:p>", l += "    </c:txPr>", l += e === q.PIE ? "<c:dLblPos val=\"ctr\"/>" : "", l += "    <c:showLegendKey val=\"0\"/>", l += "    <c:showVal val=\"0\"/>", l += "    <c:showCatName val=\"1\"/>", l += "    <c:showSerName val=\"0\"/>", l += "    <c:showPercent val=\"1\"/>", l += "    <c:showBubbleSize val=\"0\"/>", l += ` <c:showLeaderLines val="${n.showLeaderLines ? "1" : "0"}"/>`, l += "</c:dLbls>", l += "<c:cat>", l += "  <c:strRef>", l += `    <c:f>Sheet1!$A$2:$A$${c.labels[0].length + 1}</c:f>`, l += "    <c:strCache>", l += `         <c:ptCount val="${c.labels[0].length}"/>`, c.labels[0].forEach((e, t) => {
				l += `<c:pt idx="${t}"><c:v>${X(e)}</c:v></c:pt>`;
			}), l += "    </c:strCache>", l += "  </c:strRef>", l += "</c:cat>", l += "  <c:val>", l += "    <c:numRef>", l += `      <c:f>Sheet1!$B$2:$B$${c.labels[0].length + 1}</c:f>`, l += "      <c:numCache>", l += `           <c:ptCount val="${c.labels[0].length}"/>`, c.values.forEach((e, t) => {
				l += `<c:pt idx="${t}"><c:v>${e || e === 0 ? e : ""}</c:v></c:pt>`;
			}), l += "      </c:numCache>", l += "    </c:numRef>", l += "  </c:val>", l += "  </c:ser>", l += `  <c:firstSliceAng val="${n.firstSliceAng ? Math.round(n.firstSliceAng) : 0}"/>`, e === q.DOUGHNUT && (l += `<c:holeSize val="${typeof n.holeSize == "number" ? n.holeSize : "50"}"/>`), l += "</c:" + e + "Chart>";
			break;
		default: l += "";
	}
	return l;
}
function Gl(e, t, n) {
	let r = "";
	return e._type === q.SCATTER || e._type === q.BUBBLE || e._type === q.BUBBLE3D ? r += "<c:valAx>" : r += "<c:" + (e.catLabelFormatCode ? "dateAx" : "catAx") + ">", r += "  <c:axId val=\"" + t + "\"/>", r += "  <c:scaling>", r += "<c:orientation val=\"" + (e.catAxisOrientation || (e.barDir, "minMax")) + "\"/>", (e.catAxisMaxVal || e.catAxisMaxVal === 0) && (r += `<c:max val="${e.catAxisMaxVal}"/>`), (e.catAxisMinVal || e.catAxisMinVal === 0) && (r += `<c:min val="${e.catAxisMinVal}"/>`), r += "</c:scaling>", r += "  <c:delete val=\"" + (e.catAxisHidden ? "1" : "0") + "\"/>", r += "  <c:axPos val=\"" + (e.barDir === "col" ? "b" : "l") + "\"/>", r += e.catGridLine.style === "none" ? "" : Zl(e.catGridLine), e.showCatAxisTitle && (r += Jl({
		color: e.catAxisTitleColor,
		fontFace: e.catAxisTitleFontFace,
		fontSize: e.catAxisTitleFontSize,
		titleRotate: e.catAxisTitleRotate,
		title: e.catAxisTitle || "Axis Title"
	})), e._type === q.SCATTER || e._type === q.BUBBLE || e._type === q.BUBBLE3D ? r += "  <c:numFmt formatCode=\"" + (e.valAxisLabelFormatCode ? X(e.valAxisLabelFormatCode) : "General") + "\" sourceLinked=\"1\"/>" : r += "  <c:numFmt formatCode=\"" + (X(e.catLabelFormatCode) || "General") + "\" sourceLinked=\"1\"/>", e._type === q.SCATTER ? (r += "  <c:majorTickMark val=\"none\"/>", r += "  <c:minorTickMark val=\"none\"/>", r += "  <c:tickLblPos val=\"nextTo\"/>") : (r += "  <c:majorTickMark val=\"" + (e.catAxisMajorTickMark || "out") + "\"/>", r += "  <c:minorTickMark val=\"" + (e.catAxisMinorTickMark || "none") + "\"/>", r += "  <c:tickLblPos val=\"" + (e.catAxisLabelPos || (e.barDir === "col" ? "low" : "nextTo")) + "\"/>"), r += "  <c:spPr>", r += `    <a:ln w="${e.catAxisLineSize ? Q(e.catAxisLineSize) : Oc}" cap="flat">`, r += e.catAxisLineShow ? "<a:solidFill>" + $(e.catAxisLineColor || Lc.color) + "</a:solidFill>" : "<a:noFill/>", r += "      <a:prstDash val=\"" + (e.catAxisLineStyle || "solid") + "\"/>", r += "      <a:round/>", r += "    </a:ln>", r += "  </c:spPr>", r += "  <c:txPr>", e.catAxisLabelRotate ? r += `<a:bodyPr rot="${yl(e.catAxisLabelRotate)}"/>` : r += "<a:bodyPr/>", r += "    <a:lstStyle/>", r += "    <a:p>", r += "    <a:pPr>", r += `      <a:defRPr sz="${Math.round((e.catAxisLabelFontSize || zc) * 100)}" b="${+!!e.catAxisLabelFontBold}" i="${+!!e.catAxisLabelFontItalic}" u="none" strike="noStrike">`, r += "      <a:solidFill>" + $(e.catAxisLabelColor || Rc) + "</a:solidFill>", r += "      <a:latin typeface=\"" + (e.catAxisLabelFontFace || "Arial") + "\"/>", r += "   </a:defRPr>", r += "  </a:pPr>", r += "  <a:endParaRPr lang=\"" + (e.lang || "en-US") + "\"/>", r += "  </a:p>", r += " </c:txPr>", r += " <c:crossAx val=\"" + n + "\"/>", r += ` <c:${typeof e.valAxisCrossesAt == "number" ? "crossesAt" : "crosses"} val="${e.valAxisCrossesAt || "autoZero"}"/>`, r += " <c:auto val=\"1\"/>", r += " <c:lblAlgn val=\"ctr\"/>", r += ` <c:noMultiLvlLbl val="${+!e.catAxisMultiLevelLabels}"/>`, e.catAxisLabelFrequency && (r += " <c:tickLblSkip val=\"" + e.catAxisLabelFrequency + "\"/>"), (e.catLabelFormatCode || e._type === q.SCATTER || e._type === q.BUBBLE || e._type === q.BUBBLE3D) && (e.catLabelFormatCode && ([
		"catAxisBaseTimeUnit",
		"catAxisMajorTimeUnit",
		"catAxisMinorTimeUnit"
	].forEach((t) => {
		e[t] && (typeof e[t] != "string" || ![
			"days",
			"months",
			"years"
		].includes(e[t].toLowerCase())) && (console.warn(`"${t}" must be one of: 'days','months','years' !`), e[t] = null);
	}), e.catAxisBaseTimeUnit && (r += "<c:baseTimeUnit val=\"" + e.catAxisBaseTimeUnit.toLowerCase() + "\"/>"), e.catAxisMajorTimeUnit && (r += "<c:majorTimeUnit val=\"" + e.catAxisMajorTimeUnit.toLowerCase() + "\"/>"), e.catAxisMinorTimeUnit && (r += "<c:minorTimeUnit val=\"" + e.catAxisMinorTimeUnit.toLowerCase() + "\"/>")), e.catAxisMajorUnit && (r += `<c:majorUnit val="${e.catAxisMajorUnit}"/>`), e.catAxisMinorUnit && (r += `<c:minorUnit val="${e.catAxisMinorUnit}"/>`)), e._type === q.SCATTER || e._type === q.BUBBLE || e._type === q.BUBBLE3D ? r += "</c:valAx>" : r += "</c:" + (e.catLabelFormatCode ? "dateAx" : "catAx") + ">", r;
}
function Kl(e, t) {
	let n = t === Jc ? e.barDir === "col" ? "l" : "b" : e.barDir === "col" ? "t" : "r";
	t === Yc && (n = "r");
	let r = t === Jc ? Xc : Zc, i = "";
	return i += "<c:valAx>", i += "  <c:axId val=\"" + t + "\"/>", i += "  <c:scaling>", e.valAxisLogScaleBase && (i += `<c:logBase val="${e.valAxisLogScaleBase}"/>`), i += "<c:orientation val=\"" + (e.valAxisOrientation || (e.barDir, "minMax")) + "\"/>", (e.valAxisMaxVal || e.valAxisMaxVal === 0) && (i += `<c:max val="${e.valAxisMaxVal}"/>`), (e.valAxisMinVal || e.valAxisMinVal === 0) && (i += `<c:min val="${e.valAxisMinVal}"/>`), i += "  </c:scaling>", i += `  <c:delete val="${+!!e.valAxisHidden}"/>`, i += "  <c:axPos val=\"" + n + "\"/>", e.valGridLine.style !== "none" && (i += Zl(e.valGridLine)), e.showValAxisTitle && (i += Jl({
		color: e.valAxisTitleColor,
		fontFace: e.valAxisTitleFontFace,
		fontSize: e.valAxisTitleFontSize,
		titleRotate: e.valAxisTitleRotate,
		title: e.valAxisTitle || "Axis Title"
	})), i += `<c:numFmt formatCode="${e.valAxisLabelFormatCode ? X(e.valAxisLabelFormatCode) : "General"}" sourceLinked="0"/>`, e._type === q.SCATTER ? (i += "  <c:majorTickMark val=\"none\"/>", i += "  <c:minorTickMark val=\"none\"/>", i += "  <c:tickLblPos val=\"nextTo\"/>") : (i += " <c:majorTickMark val=\"" + (e.valAxisMajorTickMark || "out") + "\"/>", i += " <c:minorTickMark val=\"" + (e.valAxisMinorTickMark || "none") + "\"/>", i += " <c:tickLblPos val=\"" + (e.valAxisLabelPos || (e.barDir === "col" ? "nextTo" : "low")) + "\"/>"), i += " <c:spPr>", i += `   <a:ln w="${e.valAxisLineSize ? Q(e.valAxisLineSize) : Oc}" cap="flat">`, i += e.valAxisLineShow ? "<a:solidFill>" + $(e.valAxisLineColor || Lc.color) + "</a:solidFill>" : "<a:noFill/>", i += "     <a:prstDash val=\"" + (e.valAxisLineStyle || "solid") + "\"/>", i += "     <a:round/>", i += "   </a:ln>", i += " </c:spPr>", i += " <c:txPr>", i += `  <a:bodyPr${e.valAxisLabelRotate ? " rot=\"" + yl(e.valAxisLabelRotate).toString() + "\"" : ""}/>`, i += "  <a:lstStyle/>", i += "  <a:p>", i += "    <a:pPr>", i += `      <a:defRPr sz="${Math.round((e.valAxisLabelFontSize || zc) * 100)}" b="${+!!e.valAxisLabelFontBold}" i="${+!!e.valAxisLabelFontItalic}" u="none" strike="noStrike">`, i += "        <a:solidFill>" + $(e.valAxisLabelColor || Rc) + "</a:solidFill>", i += "        <a:latin typeface=\"" + (e.valAxisLabelFontFace || "Arial") + "\"/>", i += "      </a:defRPr>", i += "    </a:pPr>", i += "  <a:endParaRPr lang=\"" + (e.lang || "en-US") + "\"/>", i += "  </a:p>", i += " </c:txPr>", i += " <c:crossAx val=\"" + r + "\"/>", typeof e.catAxisCrossesAt == "number" ? i += ` <c:crossesAt val="${e.catAxisCrossesAt}"/>` : typeof e.catAxisCrossesAt == "string" ? i += " <c:crosses val=\"" + e.catAxisCrossesAt + "\"/>" : i += " <c:crosses val=\"" + (n === "r" || n === "t" ? "max" : "autoZero") + "\"/>", i += " <c:crossBetween val=\"" + (e._type === q.SCATTER || Array.isArray(e._type) && e._type.filter((e) => e.type === q.AREA).length > 0 ? "midCat" : "between") + "\"/>", e.valAxisMajorUnit && (i += ` <c:majorUnit val="${e.valAxisMajorUnit}"/>`), e.valAxisDisplayUnit && (i += `<c:dispUnits><c:builtInUnit val="${e.valAxisDisplayUnit}"/>${e.valAxisDisplayUnitLabel ? "<c:dispUnitsLbl/>" : ""}</c:dispUnits>`), i += "</c:valAx>", i;
}
function ql(e, t, n) {
	let r = "";
	return r += "<c:serAx>", r += "  <c:axId val=\"" + t + "\"/>", r += "  <c:scaling><c:orientation val=\"" + (e.serAxisOrientation || (e.barDir, "minMax")) + "\"/></c:scaling>", r += "  <c:delete val=\"" + (e.serAxisHidden ? "1" : "0") + "\"/>", r += "  <c:axPos val=\"" + (e.barDir === "col" ? "b" : "l") + "\"/>", r += e.serGridLine.style === "none" ? "" : Zl(e.serGridLine), e.showSerAxisTitle && (r += Jl({
		color: e.serAxisTitleColor,
		fontFace: e.serAxisTitleFontFace,
		fontSize: e.serAxisTitleFontSize,
		titleRotate: e.serAxisTitleRotate,
		title: e.serAxisTitle || "Axis Title"
	})), r += `  <c:numFmt formatCode="${X(e.serLabelFormatCode) || "General"}" sourceLinked="0"/>`, r += "  <c:majorTickMark val=\"out\"/>", r += "  <c:minorTickMark val=\"none\"/>", r += `  <c:tickLblPos val="${e.serAxisLabelPos || e.barDir === "col" ? "low" : "nextTo"}"/>`, r += "  <c:spPr>", r += "    <a:ln w=\"12700\" cap=\"flat\">", r += e.serAxisLineShow ? `<a:solidFill>${$(e.serAxisLineColor || Lc.color)}</a:solidFill>` : "<a:noFill/>", r += "      <a:prstDash val=\"solid\"/>", r += "      <a:round/>", r += "    </a:ln>", r += "  </c:spPr>", r += "  <c:txPr>", r += "    <a:bodyPr/>", r += "    <a:lstStyle/>", r += "    <a:p>", r += "    <a:pPr>", r += `    <a:defRPr sz="${Math.round((e.serAxisLabelFontSize || zc) * 100)}" b="${e.serAxisLabelFontBold ? "1" : "0"}" i="${e.serAxisLabelFontItalic ? "1" : "0"}" u="none" strike="noStrike">`, r += `      <a:solidFill>${$(e.serAxisLabelColor || Rc)}</a:solidFill>`, r += `      <a:latin typeface="${e.serAxisLabelFontFace || "Arial"}"/>`, r += "   </a:defRPr>", r += "  </a:pPr>", r += "  <a:endParaRPr lang=\"" + (e.lang || "en-US") + "\"/>", r += "  </a:p>", r += " </c:txPr>", r += " <c:crossAx val=\"" + n + "\"/>", r += " <c:crosses val=\"autoZero\"/>", e.serAxisLabelFrequency && (r += " <c:tickLblSkip val=\"" + e.serAxisLabelFrequency + "\"/>"), e.serLabelFormatCode && ([
		"serAxisBaseTimeUnit",
		"serAxisMajorTimeUnit",
		"serAxisMinorTimeUnit"
	].forEach((t) => {
		e[t] && (typeof e[t] != "string" || ![
			"days",
			"months",
			"years"
		].includes(t.toLowerCase())) && (console.warn(`"${t}" must be one of: 'days','months','years' !`), e[t] = null);
	}), e.serAxisBaseTimeUnit && (r += ` <c:baseTimeUnit  val="${e.serAxisBaseTimeUnit.toLowerCase()}"/>`), e.serAxisMajorTimeUnit && (r += ` <c:majorTimeUnit val="${e.serAxisMajorTimeUnit.toLowerCase()}"/>`), e.serAxisMinorTimeUnit && (r += ` <c:minorTimeUnit val="${e.serAxisMinorTimeUnit.toLowerCase()}"/>`), e.serAxisMajorUnit && (r += ` <c:majorUnit val="${e.serAxisMajorUnit}"/>`), e.serAxisMinorUnit && (r += ` <c:minorUnit val="${e.serAxisMinorUnit}"/>`)), r += "</c:serAx>", r;
}
function Jl(e, t, n) {
	let r = e.titleAlign === "left" || e.titleAlign === "right" ? `<a:pPr algn="${e.titleAlign.substring(0, 1)}">` : "<a:pPr>", i = e.titleRotate ? `<a:bodyPr rot="${yl(e.titleRotate)}"/>` : "<a:bodyPr/>", a = e.fontSize ? `sz="${Math.round(e.fontSize * 100)}"` : "", o = +!!e.titleBold, s = "<c:layout/>";
	if (e.titlePos && typeof e.titlePos.x == "number" && typeof e.titlePos.y == "number") {
		let r = e.titlePos.x + t, i = e.titlePos.y + n, a = r === 0 ? 0 : r / 5 * r / 10;
		a >= 1 && (a /= 10), a >= .1 && (a /= 10);
		let o = i === 0 ? 0 : i / 5 * i / 10;
		o >= 1 && (o /= 10), o >= .1 && (o /= 10), s = `<c:layout><c:manualLayout><c:xMode val="edge"/><c:yMode val="edge"/><c:x val="${a}"/><c:y val="${o}"/></c:manualLayout></c:layout>`;
	}
	return `<c:title>
      <c:tx>
        <c:rich>
          ${i}
          <a:lstStyle/>
          <a:p>
            ${r}
            <a:defRPr ${a} b="${o}" i="0" u="none" strike="noStrike">
              <a:solidFill>${$(e.color || Rc)}</a:solidFill>
              <a:latin typeface="${e.fontFace || "Arial"}"/>
            </a:defRPr>
          </a:pPr>
          <a:r>
            <a:rPr ${a} b="${o}" i="0" u="none" strike="noStrike">
              <a:solidFill>${$(e.color || Rc)}</a:solidFill>
              <a:latin typeface="${e.fontFace || "Arial"}"/>
            </a:rPr>
            <a:t>${X(e.title) || ""}</a:t>
          </a:r>
        </a:p>
        </c:rich>
      </c:tx>
      ${s}
      <c:overlay val="0"/>
    </c:title>`;
}
function Yl(e) {
	let t = "", n = e - 1;
	return t = n <= 25 ? $c[n] : `${$c[Math.floor(n / $c.length - 1)]}${$c[n % $c.length]}`, t;
}
function Xl(e, t) {
	if (!e) return "<a:effectLst/>";
	if (typeof e != "object") return console.warn("`shadow` options must be an object. Ex: `{shadow: {type:'none'}}`"), "<a:effectLst/>";
	let n = "<a:effectLst>", r = Object.assign(Object.assign({}, t), e), i = r.type || "outer", a = Q(r.blur), o = Q(r.offset), s = Math.round(r.angle * 6e4), c = r.color, l = Math.round(r.opacity * 1e5), u = +!!r.rotateWithShape;
	return n += `<a:${i}Shdw sx="100000" sy="100000" kx="0" ky="0"  algn="bl" blurRad="${a}" rotWithShape="${u}" dist="${o}" dir="${s}">`, n += `<a:srgbClr val="${c}">`, n += `<a:alpha val="${l}"/></a:srgbClr>`, n += `</a:${i}Shdw>`, n += "</a:effectLst>", n;
}
function Zl(e) {
	let t = "<c:majorGridlines>";
	return t += " <c:spPr>", t += `  <a:ln w="${Q(e.size || Lc.size)}" cap="${Ql(e.cap || Lc.cap)}">`, t += "  <a:solidFill><a:srgbClr val=\"" + (e.color || Lc.color) + "\"/></a:solidFill>", t += "   <a:prstDash val=\"" + (e.style || Lc.style) + "\"/><a:round/>", t += "  </a:ln>", t += " </c:spPr>", t += "</c:majorGridlines>", t;
}
function Ql(e) {
	if (!e || e === "flat") return "flat";
	if (e === "square") return "sq";
	if (e === "round") return "rnd";
	throw Error(`Invalid chart line cap: ${e}`);
}
function $l(e) {
	let t = typeof process < "u" && !!process.versions?.node && process.release?.name === "node", n, r, i = t ? () => Dc(this, void 0, void 0, function* () {
		({default: n} = yield Promise.resolve().then(() => /* @__PURE__ */ c(Tc()))), {default: r} = yield Promise.resolve().then(() => /* @__PURE__ */ c(Tc()));
	}) : () => Dc(this, void 0, void 0, function* () {});
	t && i();
	let a = [], o = e._relsMedia.filter((e) => e.type !== "online" && !e.data && (!e.path || e.path && !e.path.includes("preencoded"))), s = [];
	return o.forEach((e) => {
		s.includes(e.path) ? e.isDuplicate = !0 : (e.isDuplicate = !1, s.push(e.path));
	}), o.filter((e) => !e.isDuplicate).forEach((e) => {
		a.push(Dc(this, void 0, void 0, function* () {
			if (r || (yield i()), t && n && e.path.indexOf("http") !== 0) try {
				let t = n.readFileSync(e.path);
				return e.data = Buffer.from(t).toString("base64"), o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), "done";
			} catch (t) {
				throw e.data = gl, o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), Error(`ERROR: Unable to read media: "${e.path}"\n${String(t)}`);
			}
			return t && r && e.path.startsWith("http") ? yield new Promise((t, n) => {
				r.get(e.path, (r) => {
					let i = "";
					r.setEncoding("binary"), r.on("data", (e) => i += e), r.on("end", () => {
						e.data = Buffer.from(i, "binary").toString("base64"), o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), t("done");
					}), r.on("error", () => {
						e.data = gl, o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), n(/* @__PURE__ */ Error(`ERROR! Unable to load image (https.get): ${e.path}`));
					});
				});
			}) : yield new Promise((t, n) => {
				let r = new XMLHttpRequest();
				r.onload = () => {
					let i = new FileReader();
					i.onloadend = () => {
						e.data = i.result, o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), e.isSvgPng ? eu(e).then(() => t("done")).catch(n) : t("done");
					}, i.readAsDataURL(r.response);
				}, r.onerror = () => {
					e.data = gl, o.filter((t) => t.isDuplicate && t.path === e.path).forEach((t) => t.data = e.data), n(/* @__PURE__ */ Error(`ERROR! Unable to load image (xhr.onerror): ${e.path}`));
				}, r.open("GET", e.path), r.responseType = "blob", r.send();
			});
		}));
	}), e._relsMedia.filter((e) => e.isSvgPng && e.data).forEach((e) => {
		Dc(this, void 0, void 0, function* () {
			t && !n && (yield i()), t && n ? (e.data = gl, a.push(Promise.resolve("done"))) : a.push(eu(e));
		});
	}), a;
}
function eu(e) {
	return Dc(this, void 0, void 0, function* () {
		return yield new Promise((t, n) => {
			let r = new Image();
			r.onload = () => {
				r.width + r.height === 0 && r.onerror("h/w=0");
				let n = document.createElement("CANVAS"), i = n.getContext("2d");
				n.width = r.width, n.height = r.height, i.drawImage(r, 0, 0);
				try {
					e.data = n.toDataURL(e.type), t("done");
				} catch (e) {
					r.onerror(e.toString());
				}
				n = null;
			}, r.onerror = () => {
				e.data = gl, n(/* @__PURE__ */ Error(`ERROR! Unable to load image (image.onerror): ${e.path}`));
			}, r.src = typeof e.data == "string" ? e.data : gl;
		});
	});
}
var tu = {
	cover: function(e, t) {
		let n = e.h / e.w, r = t.h / t.w > n, i = r ? t.h / n : t.w, a = r ? t.h : t.w * n, o = Math.round(5e4 * (1 - t.w / i)), s = Math.round(5e4 * (1 - t.h / a));
		return `<a:srcRect l="${o}" r="${o}" t="${s}" b="${s}"/><a:stretch/>`;
	},
	contain: function(e, t) {
		let n = e.h / e.w, r = t.h / t.w > n, i = r ? t.w : t.h / n, a = r ? t.w * n : t.h, o = Math.round(5e4 * (1 - t.w / i)), s = Math.round(5e4 * (1 - t.h / a));
		return `<a:srcRect l="${o}" r="${o}" t="${s}" b="${s}"/><a:stretch/>`;
	},
	crop: function(e, t) {
		let n = t.x, r = e.w - (t.x + t.w), i = t.y, a = e.h - (t.y + t.h);
		return `<a:srcRect l="${Math.round(1e5 * (n / e.w))}" r="${Math.round(1e5 * (r / e.w))}" t="${Math.round(1e5 * (i / e.h))}" b="${Math.round(1e5 * (a / e.h))}"/><a:stretch/>`;
	}
};
function nu(e) {
	let t = e._name ? "<p:cSld name=\"" + e._name + "\">" : "<p:cSld>", n = 1;
	return e._bkgdImgRid ? t += `<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId${e._bkgdImgRid}"><a:lum/></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>` : e.background?.color ? t += `<p:bg><p:bgPr>${Cl(e.background)}</p:bgPr></p:bg>` : !e.bkgd && e._name && e._name === Hc && (t += "<p:bg><p:bgRef idx=\"1001\"><a:schemeClr val=\"bg1\"/></p:bgRef></p:bg>"), t += "<p:spTree>", t += "<p:nvGrpSpPr><p:cNvPr id=\"1\" name=\"\"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>", t += "<p:grpSpPr><a:xfrm><a:off x=\"0\" y=\"0\"/><a:ext cx=\"0\" cy=\"0\"/>", t += "<a:chOff x=\"0\" y=\"0\"/><a:chExt cx=\"0\" cy=\"0\"/></a:xfrm></p:grpSpPr>", e._slideObjects.forEach((r, i) => {
		var a;
		let o = 0, s = 0, c = Y("75%", "X", e._presLayout), l = 0, u, d = "", f = null, p = null, m = 0, h = 0, g = null, _ = null, v = r.options?.sizing, y = r.options?.rounding;
		e._slideLayout !== void 0 && e._slideLayout._slideObjects !== void 0 && r.options && r.options.placeholder && (u = e._slideLayout._slideObjects.filter((e) => e.options.placeholder === r.options.placeholder)[0]), r.options = r.options || {}, r.options.x !== void 0 && (o = Y(r.options.x, "X", e._presLayout)), r.options.y !== void 0 && (s = Y(r.options.y, "Y", e._presLayout)), r.options.w !== void 0 && (c = Y(r.options.w, "X", e._presLayout)), r.options.h !== void 0 && (l = Y(r.options.h, "Y", e._presLayout));
		let b = c, x = l;
		switch (u && ((u.options.x || u.options.x === 0) && (o = Y(u.options.x, "X", e._presLayout)), (u.options.y || u.options.y === 0) && (s = Y(u.options.y, "Y", e._presLayout)), (u.options.w || u.options.w === 0) && (c = Y(u.options.w, "X", e._presLayout)), (u.options.h || u.options.h === 0) && (l = Y(u.options.h, "Y", e._presLayout))), r.options.flipH && (d += " flipH=\"1\""), r.options.flipV && (d += " flipV=\"1\""), r.options.rotate && (d += ` rot="${yl(r.options.rotate)}"`), r._type) {
			case J.table:
				if (f = r.arrTabRows, p = r.options, m = 0, h = 0, f[0].forEach((e) => {
					g = e.options || null, m += g?.colspan ? Number(g.colspan) : 1;
				}), _ = `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${n * e._slideNum + 1}" name="${r.options.objectName}"/>`, _ += "<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp=\"1\"/></p:cNvGraphicFramePr>  <p:nvPr><p:extLst><p:ext uri=\"{D42A27DB-BD31-4B8C-83A1-F6EECF244321}\"><p14:modId xmlns:p14=\"http://schemas.microsoft.com/office/powerpoint/2010/main\" val=\"1579011935\"/></p:ext></p:extLst></p:nvPr></p:nvGraphicFramePr>", _ += `<p:xfrm><a:off x="${o || (o === 0 ? 0 : K)}" y="${s || (s === 0 ? 0 : K)}"/><a:ext cx="${c || (c === 0 ? 0 : K)}" cy="${l || K}"/></p:xfrm>`, _ += "<a:graphic><a:graphicData uri=\"http://schemas.openxmlformats.org/drawingml/2006/table\"><a:tbl><a:tblPr/>", Array.isArray(p.colW)) {
					_ += "<a:tblGrid>";
					for (let e = 0; e < m; e++) {
						let t = Z(p.colW[e]);
						(t == null || isNaN(t)) && (t = (typeof r.options.w == "number" ? r.options.w : 1) / m), _ += `<a:gridCol w="${Math.round(t)}"/>`;
					}
					_ += "</a:tblGrid>";
				} else {
					h = p.colW ? p.colW : K, r.options.w && !p.colW && (h = Math.round((typeof r.options.w == "number" ? r.options.w : 1) / m)), _ += "<a:tblGrid>";
					for (let e = 0; e < m; e++) _ += `<a:gridCol w="${h}"/>`;
					_ += "</a:tblGrid>";
				}
				f.forEach((e) => {
					for (let t = 0; t < e.length;) {
						let n = e[t], r = n.options?.colspan, i = n.options?.rowspan;
						if (r && r > 1) {
							let n = Array(r - 1).fill(void 0).map(() => ({
								_type: J.tablecell,
								options: { rowspan: i },
								_hmerge: !0
							}));
							e.splice(t + 1, 0, ...n), t += r;
						} else t += 1;
					}
				}), f.forEach((e, t) => {
					let n = f[t + 1];
					n && e.forEach((e, t) => {
						let r = e._rowContinue || e.options?.rowspan, i = e.options?.colspan, a = e._hmerge;
						if (r && r > 1) {
							let e = {
								_type: J.tablecell,
								options: { colspan: i },
								_rowContinue: r - 1,
								_vmerge: !0,
								_hmerge: a
							};
							n.splice(t, 0, e);
						}
					});
				}), f.forEach((e, t) => {
					let n = 0;
					Array.isArray(p.rowH) && p.rowH[t] ? n = Z(Number(p.rowH[t])) : p.rowH && !isNaN(Number(p.rowH)) ? n = Z(Number(p.rowH)) : (r.options.cy || r.options.h) && (n = Math.round((r.options.h ? Z(r.options.h) : typeof r.options.cy == "number" ? r.options.cy : 1) / f.length)), _ += `<a:tr h="${n}">`, e.forEach((e) => {
						let t = e, n = {
							rowSpan: t.options?.rowspan > 1 ? t.options.rowspan : void 0,
							gridSpan: t.options?.colspan > 1 ? t.options.colspan : void 0,
							vMerge: t._vmerge ? 1 : void 0,
							hMerge: t._hmerge ? 1 : void 0
						}, r = Object.keys(n).map((e) => [e, n[e]]).filter(([, e]) => !!e).map(([e, t]) => `${String(e)}="${String(t)}"`).join(" ");
						if (r && (r = " " + r), t._hmerge || t._vmerge) {
							_ += `<a:tc${r}><a:tcPr/></a:tc>`;
							return;
						}
						let i = t.options || {};
						t.options = i, [
							"align",
							"bold",
							"border",
							"color",
							"fill",
							"fontFace",
							"fontSize",
							"margin",
							"textDirection",
							"underline",
							"valign"
						].forEach((e) => {
							p[e] && !i[e] && i[e] !== 0 && (i[e] = p[e]);
						});
						let a = i.valign ? ` anchor="${i.valign.replace(/^c$/i, "ctr").replace(/^m$/i, "ctr").replace("center", "ctr").replace("middle", "ctr").replace("top", "t").replace("btm", "b").replace("bottom", "b")}"` : "", o = i.textDirection && i.textDirection !== "horz" ? ` vert="${i.textDirection}"` : "", s = t._optImp?.fill?.color ? t._optImp.fill.color : t._optImp?.fill && typeof t._optImp.fill == "string" ? t._optImp.fill : "";
						s = s || i.fill ? i.fill : "";
						let c = s ? Cl(s) : "", l = i.margin === 0 || i.margin ? i.margin : Fc;
						!Array.isArray(l) && typeof l == "number" && (l = [
							l,
							l,
							l,
							l
						]);
						let u = "";
						u = l[0] >= 1 ? ` marL="${Q(l[3])}" marR="${Q(l[1])}" marT="${Q(l[0])}" marB="${Q(l[2])}"` : ` marL="${Z(l[3])}" marR="${Z(l[1])}" marT="${Z(l[0])}" marB="${Z(l[2])}"`, _ += `<a:tc${r}>${cu(t)}<a:tcPr${u}${a}${o}>`, i.border && Array.isArray(i.border) && [
							{
								idx: 3,
								name: "lnL"
							},
							{
								idx: 1,
								name: "lnR"
							},
							{
								idx: 0,
								name: "lnT"
							},
							{
								idx: 2,
								name: "lnB"
							}
						].forEach((e) => {
							i.border[e.idx].type === "none" ? _ += `<a:${e.name} w="0" cap="flat" cmpd="sng" algn="ctr"><a:noFill/></a:${e.name}>` : (_ += `<a:${e.name} w="${Q(i.border[e.idx].pt)}" cap="flat" cmpd="sng" algn="ctr">`, _ += `<a:solidFill>${$(i.border[e.idx].color)}</a:solidFill>`, _ += `<a:prstDash val="${i.border[e.idx].type === "dash" ? "sysDash" : "solid"}"/><a:round/><a:headEnd type="none" w="med" len="med"/><a:tailEnd type="none" w="med" len="med"/>`, _ += `</a:${e.name}>`);
						}), _ += c, _ += "  </a:tcPr>", _ += " </a:tc>";
					}), _ += "</a:tr>";
				}), _ += "      </a:tbl>", _ += "    </a:graphicData>", _ += "  </a:graphic>", _ += "</p:graphicFrame>", t += _, n++;
				break;
			case J.text:
			case J.placeholder:
				if (!r.options.line && l === 0 && (l = K * .3), r.options._bodyProp || (r.options._bodyProp = {}), r.options.margin && Array.isArray(r.options.margin) ? (r.options._bodyProp.lIns = Q(r.options.margin[0] || 0), r.options._bodyProp.rIns = Q(r.options.margin[1] || 0), r.options._bodyProp.bIns = Q(r.options.margin[2] || 0), r.options._bodyProp.tIns = Q(r.options.margin[3] || 0)) : typeof r.options.margin == "number" && (r.options._bodyProp.lIns = Q(r.options.margin), r.options._bodyProp.rIns = Q(r.options.margin), r.options._bodyProp.bIns = Q(r.options.margin), r.options._bodyProp.tIns = Q(r.options.margin)), t += "<p:sp>", t += `<p:nvSpPr><p:cNvPr id="${i + 2}" name="${r.options.objectName}">`, r.options.hyperlink?.url && (t += `<a:hlinkClick r:id="rId${r.options.hyperlink._rId}" tooltip="${r.options.hyperlink.tooltip ? X(r.options.hyperlink.tooltip) : ""}"/>`), r.options.hyperlink?.slide && (t += `<a:hlinkClick r:id="rId${r.options.hyperlink._rId}" tooltip="${r.options.hyperlink.tooltip ? X(r.options.hyperlink.tooltip) : ""}" action="ppaction://hlinksldjump"/>`), t += "</p:cNvPr>", t += "<p:cNvSpPr" + (r.options?.isTextBox ? " txBox=\"1\"/>" : "/>"), t += `<p:nvPr>${r._type === "placeholder" ? lu(r) : lu(u)}</p:nvPr>`, t += "</p:nvSpPr><p:spPr>", t += `<a:xfrm${d}>`, t += `<a:off x="${o}" y="${s}"/>`, t += `<a:ext cx="${c}" cy="${l}"/></a:xfrm>`, r.shape === "custGeom") t += "<a:custGeom><a:avLst />", t += "<a:gdLst>", t += "</a:gdLst>", t += "<a:ahLst />", t += "<a:cxnLst>", t += "</a:cxnLst>", t += "<a:rect l=\"l\" t=\"t\" r=\"r\" b=\"b\" />", t += "<a:pathLst>", t += `<a:path w="${c}" h="${l}">`, (a = r.options.points) == null || a.forEach((n, r) => {
					if ("curve" in n) switch (n.curve.type) {
						case "arc":
							t += `<a:arcTo hR="${Y(n.curve.hR, "Y", e._presLayout)}" wR="${Y(n.curve.wR, "X", e._presLayout)}" stAng="${yl(n.curve.stAng)}" swAng="${yl(n.curve.swAng)}" />`;
							break;
						case "cubic":
							t += `<a:cubicBezTo>
									<a:pt x="${Y(n.curve.x1, "X", e._presLayout)}" y="${Y(n.curve.y1, "Y", e._presLayout)}" />
									<a:pt x="${Y(n.curve.x2, "X", e._presLayout)}" y="${Y(n.curve.y2, "Y", e._presLayout)}" />
									<a:pt x="${Y(n.x, "X", e._presLayout)}" y="${Y(n.y, "Y", e._presLayout)}" />
									</a:cubicBezTo>`;
							break;
						case "quadratic": t += `<a:quadBezTo>
									<a:pt x="${Y(n.curve.x1, "X", e._presLayout)}" y="${Y(n.curve.y1, "Y", e._presLayout)}" />
									<a:pt x="${Y(n.x, "X", e._presLayout)}" y="${Y(n.y, "Y", e._presLayout)}" />
									</a:quadBezTo>`;
					}
					else "close" in n ? t += "<a:close />" : n.moveTo || r === 0 ? t += `<a:moveTo><a:pt x="${Y(n.x, "X", e._presLayout)}" y="${Y(n.y, "Y", e._presLayout)}" /></a:moveTo>` : t += `<a:lnTo><a:pt x="${Y(n.x, "X", e._presLayout)}" y="${Y(n.y, "Y", e._presLayout)}" /></a:lnTo>`;
				}), t += "</a:path>", t += "</a:pathLst>", t += "</a:custGeom>";
				else {
					if (t += "<a:prstGeom prst=\"" + r.shape + "\"><a:avLst>", r.options.rectRadius) t += `<a:gd name="adj" fmla="val ${Math.round(r.options.rectRadius * K * 1e5 / Math.min(c, l))}"/>`;
					else if (r.options.angleRange) {
						for (let e = 0; e < 2; e++) {
							let n = r.options.angleRange[e];
							t += `<a:gd name="adj${e + 1}" fmla="val ${yl(n)}" />`;
						}
						r.options.arcThicknessRatio && (t += `<a:gd name="adj3" fmla="val ${Math.round(r.options.arcThicknessRatio * 5e4)}" />`);
					}
					t += "</a:avLst></a:prstGeom>";
				}
				t += r.options.fill ? Cl(r.options.fill) : "<a:noFill/>", r.options.line && (t += r.options.line.width ? `<a:ln w="${Q(r.options.line.width)}">` : "<a:ln>", r.options.line.color && (t += Cl(r.options.line)), r.options.line.dashType && (t += `<a:prstDash val="${r.options.line.dashType}"/>`), r.options.line.beginArrowType && (t += `<a:headEnd type="${r.options.line.beginArrowType}"/>`), r.options.line.endArrowType && (t += `<a:tailEnd type="${r.options.line.endArrowType}"/>`), t += "</a:ln>"), r.options.shadow && r.options.shadow.type !== "none" && (r.options.shadow.type = r.options.shadow.type || "outer", r.options.shadow.blur = Q(r.options.shadow.blur || 8), r.options.shadow.offset = Q(r.options.shadow.offset || 4), r.options.shadow.angle = Math.round((r.options.shadow.angle || 270) * 6e4), r.options.shadow.opacity = Math.round((r.options.shadow.opacity || .75) * 1e5), r.options.shadow.color = r.options.shadow.color || Kc.color, t += "<a:effectLst>", t += ` <a:${r.options.shadow.type}Shdw ${r.options.shadow.type === "outer" ? "sx=\"100000\" sy=\"100000\" kx=\"0\" ky=\"0\" algn=\"bl\" rotWithShape=\"0\"" : ""} blurRad="${r.options.shadow.blur}" dist="${r.options.shadow.offset}" dir="${r.options.shadow.angle}">`, t += ` <a:srgbClr val="${r.options.shadow.color}">`, t += ` <a:alpha val="${r.options.shadow.opacity}"/></a:srgbClr>`, t += " </a:outerShdw>", t += "</a:effectLst>"), t += "</p:spPr>", t += cu(r), t += "</p:sp>";
				break;
			case J.image:
				if (t += "<p:pic>", t += "  <p:nvPicPr>", t += `<p:cNvPr id="${i + 2}" name="${r.options.objectName}" descr="${X(r.options.altText || r.image)}">`, r.hyperlink?.url && (t += `<a:hlinkClick r:id="rId${r.hyperlink._rId}" tooltip="${r.hyperlink.tooltip ? X(r.hyperlink.tooltip) : ""}"/>`), r.hyperlink?.slide && (t += `<a:hlinkClick r:id="rId${r.hyperlink._rId}" tooltip="${r.hyperlink.tooltip ? X(r.hyperlink.tooltip) : ""}" action="ppaction://hlinksldjump"/>`), t += "    </p:cNvPr>", t += "    <p:cNvPicPr><a:picLocks noChangeAspect=\"1\"/></p:cNvPicPr>", t += "    <p:nvPr>" + lu(u) + "</p:nvPr>", t += "  </p:nvPicPr>", t += "<p:blipFill>", (e._relsMedia || []).filter((e) => e.rId === r.imageRid)[0] && (e._relsMedia || []).filter((e) => e.rId === r.imageRid)[0].extn === "svg" ? (t += `<a:blip r:embed="rId${r.imageRid - 1}">`, t += r.options.transparency ? ` <a:alphaModFix amt="${Math.round((100 - r.options.transparency) * 1e3)}"/>` : "", t += " <a:extLst>", t += "  <a:ext uri=\"{96DAC541-7B7A-43D3-8B79-37D633B846F1}\">", t += `   <asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="rId${r.imageRid}"/>`, t += "  </a:ext>", t += " </a:extLst>", t += "</a:blip>") : (t += `<a:blip r:embed="rId${r.imageRid}">`, t += r.options.transparency ? `<a:alphaModFix amt="${Math.round((100 - r.options.transparency) * 1e3)}"/>` : "", t += "</a:blip>"), v?.type) {
					let n = v.w ? Y(v.w, "X", e._presLayout) : c, r = v.h ? Y(v.h, "Y", e._presLayout) : l, i = Y(v.x || 0, "X", e._presLayout), a = Y(v.y || 0, "Y", e._presLayout);
					t += tu[v.type]({
						w: b,
						h: x
					}, {
						w: n,
						h: r,
						x: i,
						y: a
					}), b = n, x = r;
				} else t += "  <a:stretch><a:fillRect/></a:stretch>";
				t += "</p:blipFill>", t += "<p:spPr>", t += " <a:xfrm" + d + ">", t += `  <a:off x="${o}" y="${s}"/>`, t += `  <a:ext cx="${b}" cy="${x}"/>`, t += " </a:xfrm>", t += ` <a:prstGeom prst="${y ? "ellipse" : "rect"}"><a:avLst/></a:prstGeom>`, r.options.shadow && r.options.shadow.type !== "none" && (r.options.shadow.type = r.options.shadow.type || "outer", r.options.shadow.blur = Q(r.options.shadow.blur || 8), r.options.shadow.offset = Q(r.options.shadow.offset || 4), r.options.shadow.angle = Math.round((r.options.shadow.angle || 270) * 6e4), r.options.shadow.opacity = Math.round((r.options.shadow.opacity || .75) * 1e5), r.options.shadow.color = r.options.shadow.color || Kc.color, t += "<a:effectLst>", t += `<a:${r.options.shadow.type}Shdw ${r.options.shadow.type === "outer" ? "sx=\"100000\" sy=\"100000\" kx=\"0\" ky=\"0\" algn=\"bl\" rotWithShape=\"0\"" : ""} blurRad="${r.options.shadow.blur}" dist="${r.options.shadow.offset}" dir="${r.options.shadow.angle}">`, t += `<a:srgbClr val="${r.options.shadow.color}">`, t += `<a:alpha val="${r.options.shadow.opacity}"/></a:srgbClr>`, t += `</a:${r.options.shadow.type}Shdw>`, t += "</a:effectLst>"), t += "</p:spPr>", t += "</p:pic>";
				break;
			case J.media:
				r.mtype === "online" ? (t += "<p:pic>", t += " <p:nvPicPr>", t += `<p:cNvPr id="${r.mediaRid + 2}" name="${r.options.objectName}"/>`, t += " <p:cNvPicPr/>", t += " <p:nvPr>", t += `  <a:videoFile r:link="rId${r.mediaRid}"/>`, t += " </p:nvPr>", t += " </p:nvPicPr>", t += ` <p:blipFill><a:blip r:embed="rId${r.mediaRid + 1}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>`, t += " <p:spPr>", t += `  <a:xfrm${d}><a:off x="${o}" y="${s}"/><a:ext cx="${c}" cy="${l}"/></a:xfrm>`, t += "  <a:prstGeom prst=\"rect\"><a:avLst/></a:prstGeom>", t += " </p:spPr>", t += "</p:pic>") : (t += "<p:pic>", t += " <p:nvPicPr>", t += `<p:cNvPr id="${r.mediaRid + 2}" name="${r.options.objectName}"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr>`, t += " <p:cNvPicPr><a:picLocks noChangeAspect=\"1\"/></p:cNvPicPr>", t += " <p:nvPr>", t += `  <a:videoFile r:link="rId${r.mediaRid}"/>`, t += "  <p:extLst>", t += "   <p:ext uri=\"{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}\">", t += `    <p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="rId${r.mediaRid + 1}"/>`, t += "   </p:ext>", t += "  </p:extLst>", t += " </p:nvPr>", t += " </p:nvPicPr>", t += ` <p:blipFill><a:blip r:embed="rId${r.mediaRid + 2}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>`, t += " <p:spPr>", t += `  <a:xfrm${d}><a:off x="${o}" y="${s}"/><a:ext cx="${c}" cy="${l}"/></a:xfrm>`, t += "  <a:prstGeom prst=\"rect\"><a:avLst/></a:prstGeom>", t += " </p:spPr>", t += "</p:pic>");
				break;
			case J.chart:
				t += "<p:graphicFrame>", t += " <p:nvGraphicFramePr>", t += `   <p:cNvPr id="${i + 2}" name="${r.options.objectName}" descr="${X(r.options.altText || "")}"/>`, t += "   <p:cNvGraphicFramePr/>", t += `   <p:nvPr>${lu(u)}</p:nvPr>`, t += " </p:nvGraphicFramePr>", t += ` <p:xfrm><a:off x="${o}" y="${s}"/><a:ext cx="${c}" cy="${l}"/></p:xfrm>`, t += " <a:graphic xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\">", t += "  <a:graphicData uri=\"http://schemas.openxmlformats.org/drawingml/2006/chart\">", t += `   <c:chart r:id="rId${r.chartRid}" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"/>`, t += "  </a:graphicData>", t += " </a:graphic>", t += "</p:graphicFrame>";
				break;
			default: t += "";
		}
	}), e._slideNumberProps && (e._slideNumberProps.align || (e._slideNumberProps.align = "left"), t += "<p:sp>", t += " <p:nvSpPr>", t += "  <p:cNvPr id=\"25\" name=\"Slide Number Placeholder 0\"/><p:cNvSpPr><a:spLocks noGrp=\"1\"/></p:cNvSpPr>", t += "  <p:nvPr><p:ph type=\"sldNum\" sz=\"quarter\" idx=\"4294967295\"/></p:nvPr>", t += " </p:nvSpPr>", t += " <p:spPr>", t += `<a:xfrm><a:off x="${Y(e._slideNumberProps.x, "X", e._presLayout)}" y="${Y(e._slideNumberProps.y, "Y", e._presLayout)}"/><a:ext cx="${e._slideNumberProps.w ? Y(e._slideNumberProps.w, "X", e._presLayout) : "800000"}" cy="${e._slideNumberProps.h ? Y(e._slideNumberProps.h, "Y", e._presLayout) : "300000"}"/></a:xfrm> <a:prstGeom prst="rect"><a:avLst/></a:prstGeom> <a:extLst><a:ext uri="{C572A759-6A51-4108-AA02-DFA0A04FC94B}"><ma14:wrappingTextBoxFlag val="0" xmlns:ma14="http://schemas.microsoft.com/office/mac/drawingml/2011/main"/></a:ext></a:extLst></p:spPr>`, t += "<p:txBody>", t += "<a:bodyPr", e._slideNumberProps.margin && Array.isArray(e._slideNumberProps.margin) ? (t += ` lIns="${Q(e._slideNumberProps.margin[3] || 0)}"`, t += ` tIns="${Q(e._slideNumberProps.margin[0] || 0)}"`, t += ` rIns="${Q(e._slideNumberProps.margin[1] || 0)}"`, t += ` bIns="${Q(e._slideNumberProps.margin[2] || 0)}"`) : typeof e._slideNumberProps.margin == "number" && (t += ` lIns="${Q(e._slideNumberProps.margin || 0)}"`, t += ` tIns="${Q(e._slideNumberProps.margin || 0)}"`, t += ` rIns="${Q(e._slideNumberProps.margin || 0)}"`, t += ` bIns="${Q(e._slideNumberProps.margin || 0)}"`), e._slideNumberProps.valign && (t += ` anchor="${e._slideNumberProps.valign.replace("top", "t").replace("middle", "ctr").replace("bottom", "b")}"`), t += "/>", t += "  <a:lstStyle><a:lvl1pPr>", (e._slideNumberProps.fontFace || e._slideNumberProps.fontSize || e._slideNumberProps.color) && (t += `<a:defRPr sz="${Math.round((e._slideNumberProps.fontSize || 12) * 100)}">`, e._slideNumberProps.color && (t += Cl(e._slideNumberProps.color)), e._slideNumberProps.fontFace && (t += `<a:latin typeface="${e._slideNumberProps.fontFace}"/><a:ea typeface="${e._slideNumberProps.fontFace}"/><a:cs typeface="${e._slideNumberProps.fontFace}"/>`), t += "</a:defRPr>"), t += "</a:lvl1pPr></a:lstStyle>", t += "<a:p>", e._slideNumberProps.align.startsWith("l") ? t += "<a:pPr algn=\"l\"/>" : e._slideNumberProps.align.startsWith("c") ? t += "<a:pPr algn=\"ctr\"/>" : e._slideNumberProps.align.startsWith("r") ? t += "<a:pPr algn=\"r\"/>" : t += "<a:pPr algn=\"l\"/>", t += `<a:fld id="${il}" type="slidenum"><a:rPr b="${+!!e._slideNumberProps.bold}" lang="en-US"/>`, t += `<a:t>${e._slideNum}</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>`, t += "</p:txBody></p:sp>"), t += "</p:spTree>", t += "</p:cSld>", t;
}
function ru(e, t) {
	let n = 0, r = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\r\n<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">";
	return e._rels.forEach((e) => {
		n = Math.max(n, e.rId), e.type.toLowerCase().includes("hyperlink") ? e.data === "slide" ? r += `<Relationship Id="rId${e.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slide${e.Target}.xml"/>` : r += `<Relationship Id="rId${e.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${e.Target}" TargetMode="External"/>` : e.type.toLowerCase().includes("notesSlide") && (r += `<Relationship Id="rId${e.rId}" Target="${e.Target}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide"/>`);
	}), (e._relsChart || []).forEach((e) => {
		n = Math.max(n, e.rId), r += `<Relationship Id="rId${e.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="${e.Target}"/>`;
	}), (e._relsMedia || []).forEach((e) => {
		let t = e.rId.toString();
		n = Math.max(n, e.rId), e.type.toLowerCase().includes("image") ? r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/image\" Target=\"" + e.Target + "\"/>" : e.type.toLowerCase().includes("audio") ? r.includes(" Target=\"" + e.Target + "\"") ? r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.microsoft.com/office/2007/relationships/media\" Target=\"" + e.Target + "\"/>" : r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/audio\" Target=\"" + e.Target + "\"/>" : e.type.toLowerCase().includes("video") ? r.includes(" Target=\"" + e.Target + "\"") ? r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.microsoft.com/office/2007/relationships/media\" Target=\"" + e.Target + "\"/>" : r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/video\" Target=\"" + e.Target + "\"/>" : e.type.toLowerCase().includes("online") && (r.includes(" Target=\"" + e.Target + "\"") ? r += "<Relationship Id=\"rId" + t + "\" Type=\"http://schemas.microsoft.com/office/2007/relationships/image\" Target=\"" + e.Target + "\"/>" : r += "<Relationship Id=\"rId" + t + "\" Target=\"" + e.Target + "\" TargetMode=\"External\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/video\"/>");
	}), t.forEach((e, t) => {
		r += `<Relationship Id="rId${n + t + 1}" Type="${e.type}" Target="${e.target}"/>`;
	}), r += "</Relationships>", r;
}
function iu(e, t) {
	let n = "", r = "", i = "", a = "", o = t ? "a:lvl1pPr" : "a:pPr", s = Q(Nc), c = `<${o}${e.options.rtlMode ? " rtl=\"1\" " : ""}`;
	if (e.options.align) switch (e.options.align) {
		case "left":
			c += " algn=\"l\"";
			break;
		case "right":
			c += " algn=\"r\"";
			break;
		case "center":
			c += " algn=\"ctr\"";
			break;
		case "justify":
			c += " algn=\"just\"";
			break;
		default: c += "";
	}
	if (e.options.lineSpacing ? r = `<a:lnSpc><a:spcPts val="${Math.round(e.options.lineSpacing * 100)}"/></a:lnSpc>` : e.options.lineSpacingMultiple && (r = `<a:lnSpc><a:spcPct val="${Math.round(e.options.lineSpacingMultiple * 1e5)}"/></a:lnSpc>`), e.options.indentLevel && !isNaN(Number(e.options.indentLevel)) && e.options.indentLevel > 0 && (c += ` lvl="${e.options.indentLevel}"`), e.options.paraSpaceBefore && !isNaN(Number(e.options.paraSpaceBefore)) && e.options.paraSpaceBefore > 0 && (i += `<a:spcBef><a:spcPts val="${Math.round(e.options.paraSpaceBefore * 100)}"/></a:spcBef>`), e.options.paraSpaceAfter && !isNaN(Number(e.options.paraSpaceAfter)) && e.options.paraSpaceAfter > 0 && (i += `<a:spcAft><a:spcPts val="${Math.round(e.options.paraSpaceAfter * 100)}"/></a:spcAft>`), typeof e.options.bullet == "object") {
		if (e?.options?.bullet?.indent && (s = Q(e.options.bullet.indent)), e.options.bullet.type) e.options.bullet.type.toString().toLowerCase() === "number" && (c += ` marL="${e.options.indentLevel && e.options.indentLevel > 0 ? s + s * e.options.indentLevel : s}" indent="-${s}"`, n = `<a:buSzPct val="100000"/><a:buFont typeface="+mj-lt"/><a:buAutoNum type="${e.options.bullet.style || "arabicPeriod"}" startAt="${e.options.bullet.numberStartAt || e.options.bullet.startAt || "1"}"/>`);
		else if (e.options.bullet.characterCode) {
			let t = `&#x${e.options.bullet.characterCode};`;
			/^[0-9A-Fa-f]{4}$/.test(e.options.bullet.characterCode) || (console.warn("Warning: `bullet.characterCode should be a 4-digit unicode charatcer (ex: 22AB)`!"), t = hl.DEFAULT), c += ` marL="${e.options.indentLevel && e.options.indentLevel > 0 ? s + s * e.options.indentLevel : s}" indent="-${s}"`, n = "<a:buSzPct val=\"100000\"/><a:buChar char=\"" + t + "\"/>";
		} else if (e.options.bullet.code) {
			let t = `&#x${e.options.bullet.code};`;
			/^[0-9A-Fa-f]{4}$/.test(e.options.bullet.code) || (console.warn("Warning: `bullet.code should be a 4-digit hex code (ex: 22AB)`!"), t = hl.DEFAULT), c += ` marL="${e.options.indentLevel && e.options.indentLevel > 0 ? s + s * e.options.indentLevel : s}" indent="-${s}"`, n = "<a:buSzPct val=\"100000\"/><a:buChar char=\"" + t + "\"/>";
		} else c += ` marL="${e.options.indentLevel && e.options.indentLevel > 0 ? s + s * e.options.indentLevel : s}" indent="-${s}"`, n = `<a:buSzPct val="100000"/><a:buChar char="${hl.DEFAULT}"/>`;
	} else e.options.bullet ? (c += ` marL="${e.options.indentLevel && e.options.indentLevel > 0 ? s + s * e.options.indentLevel : s}" indent="-${s}"`, n = `<a:buSzPct val="100000"/><a:buChar char="${hl.DEFAULT}"/>`) : e.options.bullet || (c += " indent=\"0\" marL=\"0\"", n = "<a:buNone/>");
	return e.options.tabStops && Array.isArray(e.options.tabStops) && (a = `<a:tabLst>${e.options.tabStops.map((e) => `<a:tab pos="${Z(e.position || 1)}" algn="${e.alignment || "l"}"/>`).join("")}</a:tabLst>`), c += ">" + r + i + n + a, t && (c += au(e.options, !0)), c += "</" + o + ">", c;
}
function au(e, t) {
	let n = "", r = t ? "a:defRPr" : "a:rPr";
	if (n += "<" + r + " lang=\"" + (e.lang ? e.lang : "en-US") + "\"" + (e.lang ? " altLang=\"en-US\"" : ""), n += e.fontSize ? ` sz="${Math.round(e.fontSize * 100)}"` : "", n += e?.bold ? ` b="${e.bold ? "1" : "0"}"` : "", n += e?.italic ? ` i="${e.italic ? "1" : "0"}"` : "", n += e?.strike ? ` strike="${typeof e.strike == "string" ? e.strike : "sngStrike"}"` : "", typeof e.underline == "object" && e.underline?.style ? n += ` u="${e.underline.style}"` : typeof e.underline == "string" ? n += ` u="${String(e.underline)}"` : e.hyperlink && (n += " u=\"sng\""), e.baseline ? n += ` baseline="${Math.round(e.baseline * 50)}"` : e.subscript ? n += " baseline=\"-40000\"" : e.superscript && (n += " baseline=\"30000\""), n += e.charSpacing ? ` spc="${Math.round(e.charSpacing * 100)}" kern="0"` : "", n += " dirty=\"0\">", (e.color || e.fontFace || e.outline || typeof e.underline == "object" && e.underline.color) && (e.outline && typeof e.outline == "object" && (n += `<a:ln w="${Q(e.outline.size || .75)}">${Cl(e.outline.color || "FFFFFF")}</a:ln>`), e.color && (n += Cl({
		color: e.color,
		transparency: e.transparency
	})), e.highlight && (n += `<a:highlight>${$(e.highlight)}</a:highlight>`), typeof e.underline == "object" && e.underline.color && (n += `<a:uFill>${Cl(e.underline.color)}</a:uFill>`), e.glow && (n += `<a:effectLst>${Sl(e.glow, qc)}</a:effectLst>`), e.fontFace && (n += `<a:latin typeface="${e.fontFace}" pitchFamily="34" charset="0"/><a:ea typeface="${e.fontFace}" pitchFamily="34" charset="-122"/><a:cs typeface="${e.fontFace}" pitchFamily="34" charset="-120"/>`)), e.hyperlink) {
		if (typeof e.hyperlink != "object") throw Error("ERROR: text `hyperlink` option should be an object. Ex: `hyperlink:{url:'https://github.com'}` ");
		if (!e.hyperlink.url && !e.hyperlink.slide) throw Error("ERROR: 'hyperlink requires either `url` or `slide`'");
		e.hyperlink.url ? n += `<a:hlinkClick r:id="rId${e.hyperlink._rId}" invalidUrl="" action="" tgtFrame="" tooltip="${e.hyperlink.tooltip ? X(e.hyperlink.tooltip) : ""}" history="1" highlightClick="0" endSnd="0"${e.color ? ">" : "/>"}` : e.hyperlink.slide && (n += `<a:hlinkClick r:id="rId${e.hyperlink._rId}" action="ppaction://hlinksldjump" tooltip="${e.hyperlink.tooltip ? X(e.hyperlink.tooltip) : ""}"${e.color ? ">" : "/>"}`), e.color && (n += " <a:extLst>", n += "  <a:ext uri=\"{A12FA001-AC4F-418D-AE19-62706E023703}\">", n += "   <ahyp:hlinkClr xmlns:ahyp=\"http://schemas.microsoft.com/office/drawing/2018/hyperlinkcolor\" val=\"tx\"/>", n += "  </a:ext>", n += " </a:extLst>", n += "</a:hlinkClick>");
	}
	return n += `</${r}>`, n;
}
function ou(e) {
	return e.text ? `<a:r>${au(e.options, !1)}<a:t>${X(e.text)}</a:t></a:r>` : "";
}
function su(e) {
	let t = "<a:bodyPr";
	return e && e._type === J.text && e.options._bodyProp ? (t += e.options._bodyProp.wrap ? " wrap=\"square\"" : " wrap=\"none\"", (e.options._bodyProp.lIns || e.options._bodyProp.lIns === 0) && (t += ` lIns="${e.options._bodyProp.lIns}"`), (e.options._bodyProp.tIns || e.options._bodyProp.tIns === 0) && (t += ` tIns="${e.options._bodyProp.tIns}"`), (e.options._bodyProp.rIns || e.options._bodyProp.rIns === 0) && (t += ` rIns="${e.options._bodyProp.rIns}"`), (e.options._bodyProp.bIns || e.options._bodyProp.bIns === 0) && (t += ` bIns="${e.options._bodyProp.bIns}"`), t += " rtlCol=\"0\"", e.options._bodyProp.anchor && (t += " anchor=\"" + e.options._bodyProp.anchor + "\""), e.options._bodyProp.vert && (t += " vert=\"" + e.options._bodyProp.vert + "\""), t += ">", e.options.fit && (e.options.fit === "none" ? t += "" : e.options.fit === "shrink" ? t += "<a:normAutofit/>" : e.options.fit === "resize" && (t += "<a:spAutoFit/>")), e.options.shrinkText && (t += "<a:normAutofit/>"), t += e.options._bodyProp.autoFit ? "<a:spAutoFit/>" : "", t += "</a:bodyPr>") : (t += " wrap=\"square\" rtlCol=\"0\">", t += "</a:bodyPr>"), e._type === J.tablecell ? "<a:bodyPr/>" : t;
}
function cu(e) {
	let t = e.options || {}, n = [], r = [];
	if (t && e._type !== J.tablecell && (e.text === void 0 || e.text === null)) return "";
	let i = e._type === J.tablecell ? "<a:txBody>" : "<p:txBody>";
	i += su(e), t.h === 0 && t.line && t.align ? i += "<a:lstStyle><a:lvl1pPr algn=\"l\"/></a:lstStyle>" : e._type === "placeholder" ? i += `<a:lstStyle>${iu(e, !0)}</a:lstStyle>` : i += "<a:lstStyle/>", typeof e.text == "string" || typeof e.text == "number" ? n.push({
		text: e.text.toString(),
		options: t || {}
	}) : e.text && !Array.isArray(e.text) && typeof e.text == "object" && Object.keys(e.text).includes("text") ? n.push({
		text: e.text || "",
		options: e.options || {}
	}) : Array.isArray(e.text) && (n = e.text.map((e) => ({
		text: e.text,
		options: e.options
	}))), n.forEach((e, n) => {
		e.text || (e.text = ""), e.options = e.options || t || {}, n === 0 && e.options && !e.options.bullet && t.bullet && (e.options.bullet = t.bullet), (typeof e.text == "string" || typeof e.text == "number") && (e.text = e.text.toString().replace(/\r*\n/g, kc)), e.text.includes(kc) && e.text.match(/\n$/g) === null ? e.text.split(kc).forEach((t) => {
			e.options.breakLine = !0, r.push({
				text: t,
				options: e.options
			});
		}) : r.push(e);
	});
	let a = [], o = [];
	return r.forEach((e, n) => {
		o.length > 0 && (e.options.align || t.align) ? e.options.align !== r[n - 1].options.align && (a.push(o), o = []) : o.length > 0 && e.options.bullet && o.length > 0 && (a.push(o), o = [], e.options.breakLine = !1), o.push(e), o.length > 0 && e.options.breakLine && n + 1 < r.length && (a.push(o), o = []), n + 1 === r.length && a.push(o);
	}), a.forEach((n) => {
		let r = !1;
		i += "<a:p>";
		let a = `<a:pPr ${n[0].options?.rtlMode ? " rtl=\"1\" " : ""}`;
		n.forEach((e, n) => {
			e.options._lineIdx = n, n > 0 && e.options.softBreakBefore && (i += "<a:br/>"), e.options.align = e.options.align || t.align, e.options.lineSpacing = e.options.lineSpacing || t.lineSpacing, e.options.lineSpacingMultiple = e.options.lineSpacingMultiple || t.lineSpacingMultiple, e.options.indentLevel = e.options.indentLevel || t.indentLevel, e.options.paraSpaceBefore = e.options.paraSpaceBefore || t.paraSpaceBefore, e.options.paraSpaceAfter = e.options.paraSpaceAfter || t.paraSpaceAfter, a = iu(e, !1), i += a.replace("<a:pPr></a:pPr>", ""), Object.entries(t).filter(([t]) => !(e.options.hyperlink && t === "color")).forEach(([t, n]) => {
				t !== "bullet" && !e.options[t] && (e.options[t] = n);
			}), i += ou(e), (!e.text && t.fontSize || e.options.fontSize) && (r = !0, t.fontSize = t.fontSize || e.options.fontSize);
		}), e._type === J.tablecell && (t.fontSize || t.fontFace) ? t.fontFace ? (i += `<a:endParaRPr lang="${t.lang || "en-US"}"` + (t.fontSize ? ` sz="${Math.round(t.fontSize * 100)}"` : "") + " dirty=\"0\">", i += `<a:latin typeface="${t.fontFace}" charset="0"/>`, i += `<a:ea typeface="${t.fontFace}" charset="0"/>`, i += `<a:cs typeface="${t.fontFace}" charset="0"/>`, i += "</a:endParaRPr>") : i += `<a:endParaRPr lang="${t.lang || "en-US"}"` + (t.fontSize ? ` sz="${Math.round(t.fontSize * 100)}"` : "") + " dirty=\"0\"/>" : i += r ? `<a:endParaRPr lang="${t.lang || "en-US"}"` + (t.fontSize ? ` sz="${Math.round(t.fontSize * 100)}"` : "") + " dirty=\"0\"/>" : `<a:endParaRPr lang="${t.lang || "en-US"}" dirty="0"/>`, i += "</a:p>";
	}), i.indexOf("<a:p>") === -1 && (i += "<a:p><a:endParaRPr/></a:p>"), i += e._type === J.tablecell ? "</a:txBody>" : "</p:txBody>", i;
}
function lu(e) {
	if (!e) return "";
	let t = e.options?._placeholderIdx ? e.options._placeholderIdx : "", n = e.options?._placeholderType ? e.options._placeholderType : "", r = n && ml[n] ? ml[n].toString() : "";
	return `<p:ph
		${t ? " idx=\"" + t.toString() + "\"" : ""}
		${r && ml[r] ? ` type="${r}"` : ""}
		${e.text && e.text.length > 0 ? " hasCustomPrompt=\"1\"" : ""}
		/>`;
}
function uu(e, t, n) {
	let r = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\r\n";
	return r += "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">", r += "<Default Extension=\"xml\" ContentType=\"application/xml\"/>", r += "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>", r += "<Default Extension=\"jpeg\" ContentType=\"image/jpeg\"/>", r += "<Default Extension=\"jpg\" ContentType=\"image/jpg\"/>", r += "<Default Extension=\"svg\" ContentType=\"image/svg+xml\"/>", r += "<Default Extension=\"png\" ContentType=\"image/png\"/>", r += "<Default Extension=\"gif\" ContentType=\"image/gif\"/>", r += "<Default Extension=\"m4v\" ContentType=\"video/mp4\"/>", r += "<Default Extension=\"mp4\" ContentType=\"video/mp4\"/>", e.forEach((e) => {
		(e._relsMedia || []).forEach((e) => {
			e.type !== "image" && e.type !== "online" && e.type !== "chart" && e.extn !== "m4v" && !r.includes(e.type) && (r += "<Default Extension=\"" + e.extn + "\" ContentType=\"" + e.type + "\"/>");
		});
	}), r += "<Default Extension=\"vml\" ContentType=\"application/vnd.openxmlformats-officedocument.vmlDrawing\"/>", r += "<Default Extension=\"xlsx\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\"/>", r += "<Override PartName=\"/ppt/presentation.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml\"/>", r += "<Override PartName=\"/ppt/notesMasters/notesMaster1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml\"/>", e.forEach((e, t) => {
		r += `<Override PartName="/ppt/slideMasters/slideMaster${t + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>`, r += `<Override PartName="/ppt/slides/slide${t + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`, e._relsChart.forEach((e) => {
			r += `<Override PartName="${e.Target}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`;
		});
	}), r += "<Override PartName=\"/ppt/presProps.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.presProps+xml\"/>", r += "<Override PartName=\"/ppt/viewProps.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml\"/>", r += "<Override PartName=\"/ppt/theme/theme1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.theme+xml\"/>", r += "<Override PartName=\"/ppt/tableStyles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml\"/>", t.forEach((e, t) => {
		r += `<Override PartName="/ppt/slideLayouts/slideLayout${t + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>`, (e._relsChart || []).forEach((e) => {
			r += " <Override PartName=\"" + e.Target + "\" ContentType=\"application/vnd.openxmlformats-officedocument.drawingml.chart+xml\"/>";
		});
	}), e.forEach((e, t) => {
		r += `<Override PartName="/ppt/notesSlides/notesSlide${t + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`;
	}), n._relsChart.forEach((e) => {
		r += " <Override PartName=\"" + e.Target + "\" ContentType=\"application/vnd.openxmlformats-officedocument.drawingml.chart+xml\"/>";
	}), n._relsMedia.forEach((e) => {
		e.type !== "image" && e.type !== "online" && e.type !== "chart" && e.extn !== "m4v" && !r.includes(e.type) && (r += " <Default Extension=\"" + e.extn + "\" ContentType=\"" + e.type + "\"/>");
	}), r += " <Override PartName=\"/docProps/core.xml\" ContentType=\"application/vnd.openxmlformats-package.core-properties+xml\"/>", r += " <Override PartName=\"/docProps/app.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.extended-properties+xml\"/>", r += "</Types>", r;
}
function du() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
		<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
		<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
		<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
		</Relationships>`;
}
function fu(e, t) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
	<TotalTime>0</TotalTime>
	<Words>0</Words>
	<Application>Microsoft Office PowerPoint</Application>
	<PresentationFormat>On-screen Show (16:9)</PresentationFormat>
	<Paragraphs>0</Paragraphs>
	<Slides>${e.length}</Slides>
	<Notes>${e.length}</Notes>
	<HiddenSlides>0</HiddenSlides>
	<MMClips>0</MMClips>
	<ScaleCrop>false</ScaleCrop>
	<HeadingPairs>
		<vt:vector size="6" baseType="variant">
			<vt:variant><vt:lpstr>Fonts Used</vt:lpstr></vt:variant>
			<vt:variant><vt:i4>2</vt:i4></vt:variant>
			<vt:variant><vt:lpstr>Theme</vt:lpstr></vt:variant>
			<vt:variant><vt:i4>1</vt:i4></vt:variant>
			<vt:variant><vt:lpstr>Slide Titles</vt:lpstr></vt:variant>
			<vt:variant><vt:i4>${e.length}</vt:i4></vt:variant>
		</vt:vector>
	</HeadingPairs>
	<TitlesOfParts>
		<vt:vector size="${e.length + 1 + 2}" baseType="lpstr">
			<vt:lpstr>Arial</vt:lpstr>
			<vt:lpstr>Calibri</vt:lpstr>
			<vt:lpstr>Office Theme</vt:lpstr>
			${e.map((e, t) => `<vt:lpstr>Slide ${t + 1}</vt:lpstr>`).join("")}
		</vt:vector>
	</TitlesOfParts>
	<Company>${t}</Company>
	<LinksUpToDate>false</LinksUpToDate>
	<SharedDoc>false</SharedDoc>
	<HyperlinksChanged>false</HyperlinksChanged>
	<AppVersion>16.0000</AppVersion>
	</Properties>`;
}
function pu(e, t, n, r) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
	<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
		<dc:title>${X(e)}</dc:title>
		<dc:subject>${X(t)}</dc:subject>
		<dc:creator>${X(n)}</dc:creator>
		<cp:lastModifiedBy>${X(n)}</cp:lastModifiedBy>
		<cp:revision>${r}</cp:revision>
		<dcterms:created xsi:type="dcterms:W3CDTF">${(/* @__PURE__ */ new Date()).toISOString().replace(/\.\d\d\dZ/, "Z")}</dcterms:created>
		<dcterms:modified xsi:type="dcterms:W3CDTF">${(/* @__PURE__ */ new Date()).toISOString().replace(/\.\d\d\dZ/, "Z")}</dcterms:modified>
	</cp:coreProperties>`;
}
function mu(e) {
	let t = 1, n = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\r\n";
	n += "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">", n += "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster\" Target=\"slideMasters/slideMaster1.xml\"/>";
	for (let r = 1; r <= e.length; r++) n += `<Relationship Id="rId${++t}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${r}.xml"/>`;
	return t++, n += `<Relationship Id="rId${t + 0}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="notesMasters/notesMaster1.xml"/><Relationship Id="rId${t + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/><Relationship Id="rId${t + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/><Relationship Id="rId${t + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId${t + 4}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/></Relationships>`, n;
}
function hu(e) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"${e?.hidden ? " show=\"0\"" : ""}>${nu(e)}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}
function gu(e) {
	let t = "";
	return e._slideObjects.forEach((e) => {
		e._type === J.notes && (t += e?.text && e.text[0] ? e.text[0].text : "");
	}), t.replace(/\r*\n/g, kc);
}
function _u() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:notesMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Header Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="hdr" sz="quarter"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2971800" cy="458788"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle><a:lvl1pPr algn="l"><a:defRPr sz="1200"/></a:lvl1pPr></a:lstStyle><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Date Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="dt" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="3884613" y="0"/><a:ext cx="2971800" cy="458788"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle><a:lvl1pPr algn="r"><a:defRPr sz="1200"/></a:lvl1pPr></a:lstStyle><a:p><a:fld id="{5282F153-3F37-0F45-9E97-73ACFA13230C}" type="datetimeFigureOut"><a:rPr lang="en-US"/><a:t>7/23/19</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="4" name="Slide Image Placeholder 3"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="1143000"/><a:ext cx="5486400" cy="3086100"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="5" name="Notes Placeholder 4"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="3"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle/><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US"/><a:t>Click to edit Master text styles</a:t></a:r></a:p><a:p><a:pPr lvl="1"/><a:r><a:rPr lang="en-US"/><a:t>Second level</a:t></a:r></a:p><a:p><a:pPr lvl="2"/><a:r><a:rPr lang="en-US"/><a:t>Third level</a:t></a:r></a:p><a:p><a:pPr lvl="3"/><a:r><a:rPr lang="en-US"/><a:t>Fourth level</a:t></a:r></a:p><a:p><a:pPr lvl="4"/><a:r><a:rPr lang="en-US"/><a:t>Fifth level</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="6" name="Footer Placeholder 5"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="ftr" sz="quarter" idx="4"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="8685213"/><a:ext cx="2971800" cy="458787"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0" anchor="b"/><a:lstStyle><a:lvl1pPr algn="l"><a:defRPr sz="1200"/></a:lvl1pPr></a:lstStyle><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="7" name="Slide Number Placeholder 6"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldNum" sz="quarter" idx="5"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="3884613" y="8685213"/><a:ext cx="2971800" cy="458787"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0" anchor="b"/><a:lstStyle><a:lvl1pPr algn="r"><a:defRPr sz="1200"/></a:lvl1pPr></a:lstStyle><a:p><a:fld id="{CE5E9CC1-C706-0F49-92D6-E571CC5EEA8F}" type="slidenum"><a:rPr lang="en-US"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp></p:spTree><p:extLst><p:ext uri="{BB962C8B-B14F-4D97-AF65-F5344CB8AC3E}"><p14:creationId xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" val="1024086991"/></p:ext></p:extLst></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:notesStyle><a:lvl1pPr marL="0" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr><a:lvl2pPr marL="457200" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl2pPr><a:lvl3pPr marL="914400" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl3pPr><a:lvl4pPr marL="1371600" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl4pPr><a:lvl5pPr marL="1828800" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl5pPr><a:lvl6pPr marL="2286000" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl6pPr><a:lvl7pPr marL="2743200" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl7pPr><a:lvl8pPr marL="3200400" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl8pPr><a:lvl9pPr marL="3657600" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl9pPr></p:notesStyle></p:notesMaster>`;
}
function vu(e) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${X(gu(e))}</a:t></a:r><a:endParaRPr lang="en-US" dirty="0"/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="4" name="Slide Number Placeholder 3"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldNum" sz="quarter" idx="10"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:fld id="${il}" type="slidenum"><a:rPr lang="en-US"/><a:t>${e._slideNum}</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp></p:spTree><p:extLst><p:ext uri="{BB962C8B-B14F-4D97-AF65-F5344CB8AC3E}"><p14:creationId xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" val="1024086991"/></p:ext></p:extLst></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
}
function yu(e) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
		<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" preserve="1">
		${nu(e)}
		<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
}
function bu(e, t) {
	let n = t.map((t, n) => `<p:sldLayoutId id="${Ac + n}" r:id="rId${e._rels.length + n + 1}"/>`), r = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\r\n";
	return r += "<p:sldMaster xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:p=\"http://schemas.openxmlformats.org/presentationml/2006/main\">", r += nu(e), r += "<p:clrMap bg1=\"lt1\" tx1=\"dk1\" bg2=\"lt2\" tx2=\"dk2\" accent1=\"accent1\" accent2=\"accent2\" accent3=\"accent3\" accent4=\"accent4\" accent5=\"accent5\" accent6=\"accent6\" hlink=\"hlink\" folHlink=\"folHlink\"/>", r += "<p:sldLayoutIdLst>" + n.join("") + "</p:sldLayoutIdLst>", r += "<p:hf sldNum=\"0\" hdr=\"0\" ftr=\"0\" dt=\"0\"/>", r += "<p:txStyles> <p:titleStyle>  <a:lvl1pPr algn=\"ctr\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"0\"/></a:spcBef><a:buNone/><a:defRPr sz=\"4400\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mj-lt\"/><a:ea typeface=\"+mj-ea\"/><a:cs typeface=\"+mj-cs\"/></a:defRPr></a:lvl1pPr> </p:titleStyle> <p:bodyStyle>  <a:lvl1pPr marL=\"342900\" indent=\"-342900\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"3200\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl1pPr>  <a:lvl2pPr marL=\"742950\" indent=\"-285750\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"–\"/><a:defRPr sz=\"2800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl2pPr>  <a:lvl3pPr marL=\"1143000\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"2400\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl3pPr>  <a:lvl4pPr marL=\"1600200\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"–\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl4pPr>  <a:lvl5pPr marL=\"2057400\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"»\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl5pPr>  <a:lvl6pPr marL=\"2514600\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl6pPr>  <a:lvl7pPr marL=\"2971800\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl7pPr>  <a:lvl8pPr marL=\"3429000\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl8pPr>  <a:lvl9pPr marL=\"3886200\" indent=\"-228600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:spcBef><a:spcPct val=\"20000\"/></a:spcBef><a:buFont typeface=\"Arial\" pitchFamily=\"34\" charset=\"0\"/><a:buChar char=\"•\"/><a:defRPr sz=\"2000\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl9pPr> </p:bodyStyle> <p:otherStyle>  <a:defPPr><a:defRPr lang=\"en-US\"/></a:defPPr>  <a:lvl1pPr marL=\"0\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl1pPr>  <a:lvl2pPr marL=\"457200\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl2pPr>  <a:lvl3pPr marL=\"914400\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl3pPr>  <a:lvl4pPr marL=\"1371600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl4pPr>  <a:lvl5pPr marL=\"1828800\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl5pPr>  <a:lvl6pPr marL=\"2286000\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl6pPr>  <a:lvl7pPr marL=\"2743200\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl7pPr>  <a:lvl8pPr marL=\"3200400\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl8pPr>  <a:lvl9pPr marL=\"3657600\" algn=\"l\" defTabSz=\"914400\" rtl=\"0\" eaLnBrk=\"1\" latinLnBrk=\"0\" hangingPunct=\"1\"><a:defRPr sz=\"1800\" kern=\"1200\"><a:solidFill><a:schemeClr val=\"tx1\"/></a:solidFill><a:latin typeface=\"+mn-lt\"/><a:ea typeface=\"+mn-ea\"/><a:cs typeface=\"+mn-cs\"/></a:defRPr></a:lvl9pPr> </p:otherStyle></p:txStyles>", r += "</p:sldMaster>", r;
}
function xu(e, t) {
	return ru(t[e - 1], [{
		target: "../slideMasters/slideMaster1.xml",
		type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster"
	}]);
}
function Su(e, t, n) {
	return ru(e[n - 1], [{
		target: `../slideLayouts/slideLayout${Eu(e, t, n)}.xml`,
		type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout"
	}, {
		target: `../notesSlides/notesSlide${n}.xml`,
		type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide"
	}]);
}
function Cu(e) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
		<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
			<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="../notesMasters/notesMaster1.xml"/>
			<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide${e}.xml"/>
		</Relationships>`;
}
function wu(e, t) {
	let n = t.map((e, t) => ({
		target: `../slideLayouts/slideLayout${t + 1}.xml`,
		type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout"
	}));
	return n.push({
		target: "../theme/theme1.xml",
		type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme"
	}), ru(e, n);
}
function Tu() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
		<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
		</Relationships>`;
}
function Eu(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r]._name === e[n - 1]._slideLayout._name) return r + 1;
	return 1;
}
function Du(e) {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme"><a:themeElements><a:clrScheme name="Office"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="44546A"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4><a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Office"><a:majorFont>${e.theme?.headFontFace ? `<a:latin typeface="${e.theme?.headFontFace}"/>` : "<a:latin typeface=\"Calibri Light\" panose=\"020F0302020204030204\"/>"}<a:ea typeface=""/><a:cs typeface=""/><a:font script="Jpan" typeface="游ゴシック Light"/><a:font script="Hang" typeface="맑은 고딕"/><a:font script="Hans" typeface="等线 Light"/><a:font script="Hant" typeface="新細明體"/><a:font script="Arab" typeface="Times New Roman"/><a:font script="Hebr" typeface="Times New Roman"/><a:font script="Thai" typeface="Angsana New"/><a:font script="Ethi" typeface="Nyala"/><a:font script="Beng" typeface="Vrinda"/><a:font script="Gujr" typeface="Shruti"/><a:font script="Khmr" typeface="MoolBoran"/><a:font script="Knda" typeface="Tunga"/><a:font script="Guru" typeface="Raavi"/><a:font script="Cans" typeface="Euphemia"/><a:font script="Cher" typeface="Plantagenet Cherokee"/><a:font script="Yiii" typeface="Microsoft Yi Baiti"/><a:font script="Tibt" typeface="Microsoft Himalaya"/><a:font script="Thaa" typeface="MV Boli"/><a:font script="Deva" typeface="Mangal"/><a:font script="Telu" typeface="Gautami"/><a:font script="Taml" typeface="Latha"/><a:font script="Syrc" typeface="Estrangelo Edessa"/><a:font script="Orya" typeface="Kalinga"/><a:font script="Mlym" typeface="Kartika"/><a:font script="Laoo" typeface="DokChampa"/><a:font script="Sinh" typeface="Iskoola Pota"/><a:font script="Mong" typeface="Mongolian Baiti"/><a:font script="Viet" typeface="Times New Roman"/><a:font script="Uigh" typeface="Microsoft Uighur"/><a:font script="Geor" typeface="Sylfaen"/><a:font script="Armn" typeface="Arial"/><a:font script="Bugi" typeface="Leelawadee UI"/><a:font script="Bopo" typeface="Microsoft JhengHei"/><a:font script="Java" typeface="Javanese Text"/><a:font script="Lisu" typeface="Segoe UI"/><a:font script="Mymr" typeface="Myanmar Text"/><a:font script="Nkoo" typeface="Ebrima"/><a:font script="Olck" typeface="Nirmala UI"/><a:font script="Osma" typeface="Ebrima"/><a:font script="Phag" typeface="Phagspa"/><a:font script="Syrn" typeface="Estrangelo Edessa"/><a:font script="Syrj" typeface="Estrangelo Edessa"/><a:font script="Syre" typeface="Estrangelo Edessa"/><a:font script="Sora" typeface="Nirmala UI"/><a:font script="Tale" typeface="Microsoft Tai Le"/><a:font script="Talu" typeface="Microsoft New Tai Lue"/><a:font script="Tfng" typeface="Ebrima"/></a:majorFont><a:minorFont>${e.theme?.bodyFontFace ? `<a:latin typeface="${e.theme?.bodyFontFace}"/>` : "<a:latin typeface=\"Calibri\" panose=\"020F0502020204030204\"/>"}<a:ea typeface=""/><a:cs typeface=""/><a:font script="Jpan" typeface="游ゴシック"/><a:font script="Hang" typeface="맑은 고딕"/><a:font script="Hans" typeface="等线"/><a:font script="Hant" typeface="新細明體"/><a:font script="Arab" typeface="Arial"/><a:font script="Hebr" typeface="Arial"/><a:font script="Thai" typeface="Cordia New"/><a:font script="Ethi" typeface="Nyala"/><a:font script="Beng" typeface="Vrinda"/><a:font script="Gujr" typeface="Shruti"/><a:font script="Khmr" typeface="DaunPenh"/><a:font script="Knda" typeface="Tunga"/><a:font script="Guru" typeface="Raavi"/><a:font script="Cans" typeface="Euphemia"/><a:font script="Cher" typeface="Plantagenet Cherokee"/><a:font script="Yiii" typeface="Microsoft Yi Baiti"/><a:font script="Tibt" typeface="Microsoft Himalaya"/><a:font script="Thaa" typeface="MV Boli"/><a:font script="Deva" typeface="Mangal"/><a:font script="Telu" typeface="Gautami"/><a:font script="Taml" typeface="Latha"/><a:font script="Syrc" typeface="Estrangelo Edessa"/><a:font script="Orya" typeface="Kalinga"/><a:font script="Mlym" typeface="Kartika"/><a:font script="Laoo" typeface="DokChampa"/><a:font script="Sinh" typeface="Iskoola Pota"/><a:font script="Mong" typeface="Mongolian Baiti"/><a:font script="Viet" typeface="Arial"/><a:font script="Uigh" typeface="Microsoft Uighur"/><a:font script="Geor" typeface="Sylfaen"/><a:font script="Armn" typeface="Arial"/><a:font script="Bugi" typeface="Leelawadee UI"/><a:font script="Bopo" typeface="Microsoft JhengHei"/><a:font script="Java" typeface="Javanese Text"/><a:font script="Lisu" typeface="Segoe UI"/><a:font script="Mymr" typeface="Myanmar Text"/><a:font script="Nkoo" typeface="Ebrima"/><a:font script="Olck" typeface="Nirmala UI"/><a:font script="Osma" typeface="Ebrima"/><a:font script="Phag" typeface="Phagspa"/><a:font script="Syrn" typeface="Estrangelo Edessa"/><a:font script="Syrj" typeface="Estrangelo Edessa"/><a:font script="Syre" typeface="Estrangelo Edessa"/><a:font script="Sora" typeface="Nirmala UI"/><a:font script="Tale" typeface="Microsoft Tai Le"/><a:font script="Talu" typeface="Microsoft New Tai Lue"/><a:font script="Tfng" typeface="Ebrima"/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:lumMod val="110000"/><a:satMod val="105000"/><a:tint val="67000"/></a:schemeClr></a:gs><a:gs pos="50000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="103000"/><a:tint val="73000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="105000"/><a:satMod val="109000"/><a:tint val="81000"/></a:schemeClr></a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:satMod val="103000"/><a:lumMod val="102000"/><a:tint val="94000"/></a:schemeClr></a:gs><a:gs pos="50000"><a:schemeClr val="phClr"><a:satMod val="110000"/><a:lumMod val="100000"/><a:shade val="100000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:lumMod val="99000"/><a:satMod val="120000"/><a:shade val="78000"/></a:schemeClr></a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/><a:miter lim="800000"/></a:ln><a:ln w="12700" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/><a:miter lim="800000"/></a:ln><a:ln w="19050" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/><a:miter lim="800000"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad="57150" dist="19050" dir="5400000" algn="ctr" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="63000"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"><a:tint val="95000"/><a:satMod val="170000"/></a:schemeClr></a:solidFill><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"><a:tint val="93000"/><a:satMod val="150000"/><a:shade val="98000"/><a:lumMod val="102000"/></a:schemeClr></a:gs><a:gs pos="50000"><a:schemeClr val="phClr"><a:tint val="98000"/><a:satMod val="130000"/><a:shade val="90000"/><a:lumMod val="103000"/></a:schemeClr></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"><a:shade val="63000"/><a:satMod val="120000"/></a:schemeClr></a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/><a:extLst><a:ext uri="{05A4C25C-085E-4340-85A3-A5531E510DB2}"><thm15:themeFamily xmlns:thm15="http://schemas.microsoft.com/office/thememl/2012/main" name="Office Theme" id="{62F939B6-93AF-4DB8-9C6B-D6C7DFDC589F}" vid="{4A3C46E8-61CC-4603-A589-7422A47A8E4A}"/></a:ext></a:extLst></a:theme>`;
}
function Ou(e) {
	let t = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" ${e.rtlMode ? "rtl=\"1\"" : ""} saveSubsetFonts="1" autoCompressPictures="0">`;
	t += "<p:sldMasterIdLst><p:sldMasterId id=\"2147483648\" r:id=\"rId1\"/></p:sldMasterIdLst>", t += "<p:sldIdLst>", e.slides.forEach((e) => t += `<p:sldId id="${e._slideId}" r:id="rId${e._rId}"/>`), t += "</p:sldIdLst>", t += `<p:notesMasterIdLst><p:notesMasterId r:id="rId${e.slides.length + 2}"/></p:notesMasterIdLst>`, t += `<p:sldSz cx="${e.presLayout.width}" cy="${e.presLayout.height}"/>`, t += `<p:notesSz cx="${e.presLayout.height}" cy="${e.presLayout.width}"/>`, t += "<p:defaultTextStyle>";
	for (let e = 1; e < 10; e++) t += `<a:lvl${e}pPr marL="${(e - 1) * 457200}" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1800" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${e}pPr>`;
	return t += "</p:defaultTextStyle>", e.sections && e.sections.length > 0 && (t += "<p:extLst><p:ext uri=\"{521415D9-36F7-43E2-AB2F-B90AF26B5E84}\">", t += "<p14:sectionLst xmlns:p14=\"http://schemas.microsoft.com/office/powerpoint/2010/main\">", e.sections.forEach((e) => {
		t += `<p14:section name="${X(e.title)}" id="{${vl("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx")}}"><p14:sldIdLst>`, e._slides.forEach((e) => t += `<p14:sldId id="${e._slideId}"/>`), t += "</p14:sldIdLst></p14:section>";
	}), t += "</p14:sectionLst></p:ext>", t += "<p:ext uri=\"{EFAFB233-063F-42B5-8137-9DF3F51BA10A}\"><p15:sldGuideLst xmlns:p15=\"http://schemas.microsoft.com/office/powerpoint/2012/main\"/></p:ext>", t += "</p:extLst>"), t += "</p:presentation>", t;
}
function ku() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:presentationPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>`;
}
function Au() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`;
}
function ju() {
	return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${kc}<p:viewPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:normalViewPr horzBarState="maximized"><p:restoredLeft sz="15611"/><p:restoredTop sz="94610"/></p:normalViewPr><p:slideViewPr><p:cSldViewPr snapToGrid="0" snapToObjects="1"><p:cViewPr varScale="1"><p:scale><a:sx n="136" d="100"/><a:sy n="136" d="100"/></p:scale><p:origin x="216" y="312"/></p:cViewPr><p:guideLst/></p:cSldViewPr></p:slideViewPr><p:notesTextViewPr><p:cViewPr><p:scale><a:sx n="1" d="1"/><a:sy n="1" d="1"/></p:scale><p:origin x="0" y="0"/></p:cViewPr></p:notesTextViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`;
}
var Mu = "4.0.1", Nu = class {
	set layout(e) {
		let t = this.LAYOUTS[e];
		if (t) this._layout = e, this._presLayout = t;
		else throw Error("UNKNOWN-LAYOUT");
	}
	get layout() {
		return this._layout;
	}
	get version() {
		return this._version;
	}
	set author(e) {
		this._author = e;
	}
	get author() {
		return this._author;
	}
	set company(e) {
		this._company = e;
	}
	get company() {
		return this._company;
	}
	set revision(e) {
		this._revision = e;
	}
	get revision() {
		return this._revision;
	}
	set subject(e) {
		this._subject = e;
	}
	get subject() {
		return this._subject;
	}
	set theme(e) {
		this._theme = e;
	}
	get theme() {
		return this._theme;
	}
	set title(e) {
		this._title = e;
	}
	get title() {
		return this._title;
	}
	set rtlMode(e) {
		this._rtlMode = e;
	}
	get rtlMode() {
		return this._rtlMode;
	}
	get masterSlide() {
		return this._masterSlide;
	}
	get slides() {
		return this._slides;
	}
	get sections() {
		return this._sections;
	}
	get slideLayouts() {
		return this._slideLayouts;
	}
	get AlignH() {
		return this._alignH;
	}
	get AlignV() {
		return this._alignV;
	}
	get ChartType() {
		return this._chartType;
	}
	get OutputType() {
		return this._outputType;
	}
	get presLayout() {
		return this._presLayout;
	}
	get SchemeColor() {
		return this._schemeColor;
	}
	get ShapeType() {
		return this._shapeType;
	}
	get charts() {
		return this._charts;
	}
	get colors() {
		return this._colors;
	}
	get shapes() {
		return this._shapes;
	}
	constructor() {
		this._version = Mu, this._alignH = ll, this._alignV = ul, this._chartType = ol, this._outputType = al, this._schemeColor = cl, this._shapeType = sl, this._charts = q, this._colors = fl, this._shapes = dl, this.addNewSlide = (e) => (e.sectionTitle = this.sections.length > 0 && this.sections[this.sections.length - 1]._slides.filter((e) => e._slideNum === this.slides[this.slides.length - 1]._slideNum).length > 0 ? this.sections[this.sections.length - 1].title : null, this.addSlide(e)), this.getSlide = (e) => this.slides.filter((t) => t._slideNum === e)[0], this.setSlideNumber = (e) => {
			this.masterSlide._slideNumberProps = e, this.slideLayouts.filter((e) => e._name === Hc)[0]._slideNumberProps = e;
		}, this.createChartMediaRels = (e, t, n) => {
			e._relsChart.forEach((e) => n.push(Hl(e, t))), e._relsMedia.forEach((e) => {
				if (e.type !== "online" && e.type !== "hyperlink") {
					let n = e.data && typeof e.data == "string" ? e.data : "";
					!n.includes(",") && !n.includes(";") ? n = "image/png;base64," + n : n.includes(",") ? n.includes(";") || (n = "image/png;" + n) : n = "image/png;base64," + n, t.file(e.Target.replace("..", "ppt"), n.split(",").pop(), { base64: !0 });
				}
			});
		}, this.writeFileToBrowser = (e, t) => Dc(this, void 0, void 0, function* () {
			let n = document.createElement("a");
			if (n.setAttribute("style", "display:none;"), n.dataset.interception = "off", document.body.appendChild(n), window.URL.createObjectURL) {
				let r = window.URL.createObjectURL(new Blob([t], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }));
				return n.href = r, n.download = e, n.click(), setTimeout(() => {
					window.URL.revokeObjectURL(r), document.body.removeChild(n);
				}, 100), yield Promise.resolve(e);
			}
		}), this.exportPresentation = (e) => Dc(this, void 0, void 0, function* () {
			let t = [], n = [], r = new Ec.default();
			return this.slides.forEach((e) => {
				n = n.concat($l(e));
			}), this.slideLayouts.forEach((e) => {
				n = n.concat($l(e));
			}), n = n.concat($l(this.masterSlide)), yield Promise.all(n).then(() => Dc(this, void 0, void 0, function* () {
				return this.slides.forEach((e) => {
					e._slideLayout && Rl(e);
				}), r.folder("_rels"), r.folder("docProps"), r.folder("ppt").folder("_rels"), r.folder("ppt/charts").folder("_rels"), r.folder("ppt/embeddings"), r.folder("ppt/media"), r.folder("ppt/slideLayouts").folder("_rels"), r.folder("ppt/slideMasters").folder("_rels"), r.folder("ppt/slides").folder("_rels"), r.folder("ppt/theme"), r.folder("ppt/notesMasters").folder("_rels"), r.folder("ppt/notesSlides").folder("_rels"), r.file("[Content_Types].xml", uu(this.slides, this.slideLayouts, this.masterSlide)), r.file("_rels/.rels", du()), r.file("docProps/app.xml", fu(this.slides, this.company)), r.file("docProps/core.xml", pu(this.title, this.subject, this.author, this.revision)), r.file("ppt/_rels/presentation.xml.rels", mu(this.slides)), r.file("ppt/theme/theme1.xml", Du(this)), r.file("ppt/presentation.xml", Ou(this)), r.file("ppt/presProps.xml", ku()), r.file("ppt/tableStyles.xml", Au()), r.file("ppt/viewProps.xml", ju()), this.slideLayouts.forEach((e, t) => {
					r.file(`ppt/slideLayouts/slideLayout${t + 1}.xml`, yu(e)), r.file(`ppt/slideLayouts/_rels/slideLayout${t + 1}.xml.rels`, xu(t + 1, this.slideLayouts));
				}), this.slides.forEach((e, t) => {
					r.file(`ppt/slides/slide${t + 1}.xml`, hu(e)), r.file(`ppt/slides/_rels/slide${t + 1}.xml.rels`, Su(this.slides, this.slideLayouts, t + 1)), r.file(`ppt/notesSlides/notesSlide${t + 1}.xml`, vu(e)), r.file(`ppt/notesSlides/_rels/notesSlide${t + 1}.xml.rels`, Cu(t + 1));
				}), r.file("ppt/slideMasters/slideMaster1.xml", bu(this.masterSlide, this.slideLayouts)), r.file("ppt/slideMasters/_rels/slideMaster1.xml.rels", wu(this.masterSlide, this.slideLayouts)), r.file("ppt/notesMasters/notesMaster1.xml", _u()), r.file("ppt/notesMasters/_rels/notesMaster1.xml.rels", Tu()), this.slideLayouts.forEach((e) => {
					this.createChartMediaRels(e, r, t);
				}), this.slides.forEach((e) => {
					this.createChartMediaRels(e, r, t);
				}), this.createChartMediaRels(this.masterSlide, r, t), yield Promise.all(t).then(() => Dc(this, void 0, void 0, function* () {
					return e.outputType === "STREAM" ? yield r.generateAsync({
						type: "nodebuffer",
						compression: e.compression ? "DEFLATE" : "STORE"
					}) : e.outputType ? yield r.generateAsync({ type: e.outputType }) : yield r.generateAsync({
						type: "blob",
						compression: e.compression ? "DEFLATE" : "STORE"
					});
				}));
			}));
		});
		let e = {
			name: "screen4x3",
			width: 9144e3,
			height: 6858e3
		}, t = {
			name: "screen16x9",
			width: 9144e3,
			height: 5143500
		}, n = {
			name: "screen16x10",
			width: 9144e3,
			height: 5715e3
		}, r = {
			name: "custom",
			width: 12192e3,
			height: 6858e3
		};
		this.LAYOUTS = {
			LAYOUT_4x3: e,
			LAYOUT_16x9: t,
			LAYOUT_16x10: n,
			LAYOUT_WIDE: r
		}, this._author = "PptxGenJS", this._company = "PptxGenJS", this._revision = "1", this._subject = "PptxGenJS Presentation", this._title = "PptxGenJS Presentation", this._presLayout = {
			name: this.LAYOUTS[Vc].name,
			_sizeW: this.LAYOUTS[Vc].width,
			_sizeH: this.LAYOUTS[Vc].height,
			width: this.LAYOUTS[Vc].width,
			height: this.LAYOUTS[Vc].height
		}, this._rtlMode = !1, this._slideLayouts = [{
			_margin: Gc,
			_name: Hc,
			_presLayout: this._presLayout,
			_rels: [],
			_relsChart: [],
			_relsMedia: [],
			_slide: null,
			_slideNum: 1e3,
			_slideNumberProps: null,
			_slideObjects: []
		}], this._slides = [], this._sections = [], this._masterSlide = {
			addChart: null,
			addImage: null,
			addMedia: null,
			addNotes: null,
			addShape: null,
			addTable: null,
			addText: null,
			_name: null,
			_presLayout: this._presLayout,
			_rId: null,
			_rels: [],
			_relsChart: [],
			_relsMedia: [],
			_slideId: null,
			_slideLayout: null,
			_slideNum: null,
			_slideNumberProps: null,
			_slideObjects: []
		};
	}
	stream(e) {
		return Dc(this, void 0, void 0, function* () {
			return yield this.exportPresentation({
				compression: e?.compression,
				outputType: "STREAM"
			});
		});
	}
	write(e) {
		return Dc(this, void 0, void 0, function* () {
			let t = typeof e == "object" && e?.outputType ? e.outputType : e || null, n = typeof e == "object" && e?.compression ? e.compression : !1;
			return yield this.exportPresentation({
				compression: n,
				outputType: t
			});
		});
	}
	writeFile(e) {
		return Dc(this, void 0, void 0, function* () {
			let t = typeof process < "u" && !!process.versions?.node && process.release?.name === "node";
			typeof e == "string" && (console.warn("[WARNING] writeFile(string) is deprecated - pass { fileName } instead."), e = { fileName: e });
			let { fileName: n = "Presentation.pptx", compression: r = !1 } = e, i = n.toLowerCase().endsWith(".pptx") ? n : `${n}.pptx`, a = t ? "nodebuffer" : null, o = yield this.exportPresentation({
				compression: r,
				outputType: a
			});
			if (t) {
				let { promises: e } = yield Promise.resolve().then(() => /* @__PURE__ */ c(Tc())), { writeFile: t } = e;
				return yield t(i, o), i;
			}
			return yield this.writeFileToBrowser(i, o), i;
		});
	}
	addSection(e) {
		e ? e.title || console.warn("addSection requires a title") : console.warn("addSection requires an argument");
		let t = {
			_type: "user",
			_slides: [],
			title: e.title
		};
		e.order ? this.sections.splice(e.order, 0, t) : this._sections.push(t);
	}
	addSlide(e) {
		let t = typeof e == "string" ? e : e?.masterName ? e.masterName : "", n = {
			_name: this.LAYOUTS[Vc].name,
			_presLayout: this.presLayout,
			_rels: [],
			_relsChart: [],
			_relsMedia: [],
			_slideNum: this.slides.length + 1
		};
		if (t) {
			let e = this.slideLayouts.filter((e) => e._name === t)[0];
			e && (n = e);
		}
		let r = new Vl({
			addSlide: this.addNewSlide,
			getSlide: this.getSlide,
			presLayout: this.presLayout,
			setSlideNum: this.setSlideNumber,
			slideId: this.slides.length + 256,
			slideRId: this.slides.length + 2,
			slideNumber: this.slides.length + 1,
			slideLayout: n
		});
		if (this._slides.push(r), e?.sectionTitle) {
			let t = this.sections.filter((t) => t.title === e.sectionTitle)[0];
			t ? t._slides.push(r) : console.warn(`addSlide: unable to find section with title: "${e.sectionTitle}"`);
		} else if (this.sections && this.sections.length > 0 && !e?.sectionTitle) {
			let e = this._sections[this.sections.length - 1];
			e._type === "default" ? e._slides.push(r) : this._sections.push({
				title: `Default-${this.sections.filter((e) => e._type === "default").length + 1}`,
				_type: "default",
				_slides: [r]
			});
		}
		return r;
	}
	defineLayout(e) {
		e ? e.name ? e.width ? e.height ? typeof e.height == "number" ? typeof e.width != "number" && console.warn("defineLayout `width` should be a number (inches)") : console.warn("defineLayout `height` should be a number (inches)") : console.warn("defineLayout requires `height`") : console.warn("defineLayout requires `width`") : console.warn("defineLayout requires `name`") : console.warn("defineLayout requires `{name, width, height}`"), this.LAYOUTS[e.name] = {
			name: e.name,
			_sizeW: Math.round(Number(e.width) * K),
			_sizeH: Math.round(Number(e.height) * K),
			width: Math.round(Number(e.width) * K),
			height: Math.round(Number(e.height) * K)
		};
	}
	defineSlideMaster(e) {
		let t = JSON.parse(JSON.stringify(e));
		if (!t.title) throw Error("defineSlideMaster() object argument requires a `title` value. (https://gitbrent.github.io/PptxGenJS/docs/masters.html)");
		let n = {
			_margin: t.margin || Gc,
			_name: t.title,
			_presLayout: this.presLayout,
			_rels: [],
			_relsChart: [],
			_relsMedia: [],
			_slide: null,
			_slideNum: 1e3 + this.slideLayouts.length + 1,
			_slideNumberProps: t.slideNumber || null,
			_slideObjects: [],
			background: t.background || null,
			bkgd: t.bkgd || null
		};
		Al(t, n), this.slideLayouts.push(n), (t.background || t.bkgd) && zl(t.background, n), n._slideNumberProps && !this.masterSlide._slideNumberProps && (this.masterSlide._slideNumberProps = n._slideNumberProps);
	}
	tableToSlides(e, t = {}) {
		Ol(this, e, t, t?.masterSlideName ? this.slideLayouts.filter((e) => e._name === t.masterSlideName)[0] : null);
	}
}, Pu = "_".repeat(60), Fu = {
	style: _n.SINGLE,
	size: 6,
	color: "444444"
}, Iu = {
	top: Fu,
	bottom: Fu,
	left: Fu,
	right: Fu
}, Lu = (e) => String(e ?? ""), Ru = (e, t = {}) => new _i({
	children: [new nr({
		text: Lu(e),
		...t.run
	})],
	spacing: { after: 120 },
	...t.p
});
function zu(e) {
	return Array.from({ length: Math.max(1, Math.min(20, e || 1)) }, () => new _i({
		children: [new nr(" ")],
		spacing: { before: 280 },
		border: { bottom: {
			style: _n.SINGLE,
			size: 6,
			color: "555555",
			space: 1
		} }
	}));
}
function Bu(e, t = 1800) {
	return new na({
		width: {
			size: 100,
			type: Mi.PERCENTAGE
		},
		rows: [new sa({
			height: {
				value: t,
				rule: ra.ATLEAST
			},
			children: [new Wi({
				borders: Iu,
				children: [Ru(e, { run: { bold: !0 } })]
			})]
		})]
	});
}
function Vu(e, t) {
	let n = new sa({
		tableHeader: !0,
		children: e.map((e) => new Wi({
			borders: Iu,
			children: [Ru(e, { run: { bold: !0 } })]
		}))
	}), r = Array.from({ length: Math.max(1, Math.min(20, t || 1)) }, () => new sa({
		height: {
			value: 600,
			rule: ra.ATLEAST
		},
		children: e.map(() => new Wi({
			borders: Iu,
			children: [new _i("")]
		}))
	}));
	return new na({
		width: {
			size: 100,
			type: Mi.PERCENTAGE
		},
		rows: [n, ...r]
	});
}
function Hu(e) {
	switch (e.k) {
		case "h": return [new _i({
			text: Lu(e.text),
			heading: Wr.HEADING_2,
			spacing: {
				before: 240,
				after: 120
			}
		})];
		case "p": return [Ru(e.text, { run: {
			bold: !!e.strong,
			italics: e.cls === "note"
		} })];
		case "list":
		case "reveal": return [...e.summary ? [Ru(e.summary, { run: { bold: !0 } })] : [], ...e.items.map((t, n) => Ru(`${e.ordered ? `${n + 1}.` : "•"} ${t}`, { p: { indent: { left: 360 } } }))];
		case "frames": return e.items.map((e) => Ru(e, { p: {
			border: {
				top: Fu,
				bottom: Fu,
				left: Fu,
				right: Fu
			},
			spacing: { after: 160 }
		} }));
		case "checklist": return e.items.map((e) => Ru(`☐ ${e}`));
		case "words": return [Ru(e.items.join("   ·   "), { run: { bold: !0 } })];
		case "lines": return [...e.label ? [Ru(e.label, { run: { bold: !0 } })] : [], ...zu(e.n)];
		case "box": return [Bu(e.label), Ru("")];
		case "table": return [Vu(e.columns, e.rows), Ru("")];
		case "slide": return [new _i({
			text: Lu(e.title),
			heading: Wr.HEADING_2,
			pageBreakBefore: !e.first
		}), ...e.blocks.flatMap(Hu)];
		case "cards": return e.cards.flatMap((e) => [new _i({
			text: Lu(e.title),
			heading: Wr.HEADING_3,
			spacing: {
				before: 240,
				after: 80
			}
		}), ...e.rows.flatMap(Hu)]);
		default: return [];
	}
}
var Uu = "17324D", Wu = "0B6E6A", Gu = (e, t = {}) => new nr({
	text: Lu(e),
	size: 18,
	color: "555555",
	...t
});
function Ku(e) {
	let t = { bottom: {
		style: _n.SINGLE,
		size: 18,
		color: Wu,
		space: 8
	} };
	return [
		new _i({ spacing: { before: 2400 } }),
		new _i({
			children: [new nr({
				text: Lu(e.eyebrow).toUpperCase(),
				bold: !0,
				size: 22,
				color: Wu,
				characterSpacing: 40
			})],
			spacing: { after: 160 }
		}),
		new _i({
			children: [new nr({
				text: Lu(e.title),
				bold: !0,
				size: 68,
				color: Uu
			})],
			spacing: {
				after: 160,
				line: 240
			}
		}),
		...e.subtitle ? [new _i({
			children: [new nr({
				text: Lu(e.subtitle),
				size: 30,
				color: "3A4A58"
			})],
			border: t,
			spacing: { after: 320 }
		})] : [],
		...(e.facts || []).map((e) => new _i({
			children: [new nr({
				text: `${Lu(e.label)}  `,
				bold: !0,
				size: 22,
				color: Wu
			}), new nr({
				text: Lu(e.value),
				size: 22
			})],
			spacing: { after: 80 }
		})),
		...e.note ? [new _i({
			children: [Gu(e.note, { italics: !0 })],
			spacing: { before: 480 }
		})] : []
	];
}
var qu = (e) => new Cs({ children: [new _i({
	alignment: mn.CENTER,
	border: { top: {
		style: _n.SINGLE,
		size: 4,
		color: "BBBBBB",
		space: 6
	} },
	children: [
		Gu(`${e}  |  `),
		new nr({
			children: [er.CURRENT],
			size: 18,
			color: "555555"
		}),
		Gu(" / "),
		new nr({
			children: [er.TOTAL_PAGES],
			size: 18,
			color: "555555"
		})
	]
})] }), Ju = (e, t) => new Ss({ children: [new _i({
	alignment: mn.RIGHT,
	children: [new nr({
		text: Lu(e),
		bold: !0,
		size: 18,
		color: t || Wu
	})]
})] });
async function Yu({ title: e, sections: t, cover: n, footer: r }) {
	let i = [{
		part: "",
		children: []
	}];
	for (let e of t) {
		e.part && i.push({
			part: e.part,
			children: []
		});
		let t = i[i.length - 1].children;
		e.heading && t.push(new _i({
			text: Lu(e.heading),
			heading: Wr.HEADING_1,
			pageBreakBefore: !!(e.pageBreakBefore && !e.part && t.length),
			keepNext: !0
		}));
		for (let n of e.meta || []) t.push(Ru(n, { run: {
			color: Wu,
			bold: !0,
			size: 20
		} }));
		for (let n of e.blocks || []) t.push(...Hu(n));
	}
	let a = r || Lu(e), o = i.filter((e) => e.children.length).map((t, r) => ({
		properties: r === 0 && !n ? {} : { type: "nextPage" },
		headers: { default: Ju(t.part || e, t.part ? "B42318" : void 0) },
		footers: { default: qu(a) },
		children: t.children
	})), s = (e, t, n, r) => ({
		run: {
			font: "Arial",
			bold: !0,
			size: e,
			color: t
		},
		paragraph: {
			spacing: {
				before: n,
				after: r
			},
			keepNext: !0
		}
	}), c = new xs({
		creator: "The Language Page",
		title: Lu(e),
		styles: {
			default: { document: {
				run: {
					font: "Arial",
					size: 24
				},
				paragraph: { spacing: { line: 300 } }
			} },
			paragraphStyles: [
				{
					id: "Heading1",
					name: "Heading 1",
					basedOn: "Normal",
					next: "Normal",
					quickFormat: !0,
					...s(40, Uu, 0, 200)
				},
				{
					id: "Heading2",
					name: "Heading 2",
					basedOn: "Normal",
					next: "Normal",
					quickFormat: !0,
					...s(28, Wu, 280, 120)
				},
				{
					id: "Heading3",
					name: "Heading 3",
					basedOn: "Normal",
					next: "Normal",
					quickFormat: !0,
					...s(24, Uu, 200, 80)
				}
			]
		},
		sections: [...n ? [{
			properties: {},
			children: Ku(n)
		}] : [], ...o]
	});
	return Hs.toBlob(c);
}
function Xu(e) {
	let t = [];
	for (let n of e || []) n.k === "h" || n.k === "p" ? t.push({
		text: Lu(n.text),
		bold: n.k === "h"
	}) : n.k === "lines" ? t.push(...n.label ? [{
		text: Lu(n.label),
		bold: !0
	}] : [], ...Array.from({ length: Math.min(3, n.n || 1) }, () => ({ text: Pu.slice(0, 40) }))) : n.k === "box" ? t.push({
		text: `${Lu(n.label)}: [ ]`,
		bold: !0
	}) : n.k === "words" ? t.push({
		text: n.items.join("  ·  "),
		bold: !0
	}) : n.k === "checklist" ? t.push(...n.items.map((e) => ({ text: `☐ ${e}` }))) : Array.isArray(n.items) && t.push(...n.items.map((e) => ({
		text: Lu(e),
		bullet: !0
	})));
	return t;
}
async function Zu({ title: e, slides: t }) {
	let n = new Nu();
	n.layout = "LAYOUT_WIDE", n.title = Lu(e), n.company = "The Language Page";
	for (let e of t) {
		let t = n.addSlide();
		t.background = { color: "FFFFFF" }, t.addText(Lu(e.title), {
			x: .5,
			y: .3,
			w: 12.3,
			h: .9,
			fontFace: "Arial",
			fontSize: 30,
			bold: !0,
			color: "17324D"
		});
		let r = Xu(e.blocks);
		r.length && t.addText(r.map((e) => ({
			text: e.text,
			options: {
				bullet: !!e.bullet,
				bold: !!e.bold,
				breakLine: !0
			}
		})), {
			x: .6,
			y: 1.4,
			w: 12.1,
			h: 5.6,
			fontFace: "Arial",
			fontSize: r.length > 8 ? 18 : 24,
			color: "24323F",
			valign: "top",
			align: "left",
			fit: "shrink"
		}), e.notes && t.addNotes(Lu(e.notes));
	}
	return n.write({ outputType: "blob" });
}
export { Yu as makeDocx, Zu as makePptx };
