/*
  A small runtime for the pub's pages.
  Each page has a <template id="page-template"> with {{holes}}, <sc-for> and
  <sc-if>, plus a `Component` class whose renderVals() feeds the template.
  setState() re-renders, and morphdom patches the page so transitions still play.
*/
(function () {
  "use strict";

  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function esc(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function lookup(path, scope) {
    if (path === "true") return true;
    if (path === "false") return false;
    if (path === "null") return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split(".");
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) {
      var v = lookup(p, scope);
      return v == null ? "" : String(v);
    });
  }

  function Renderer() {
    this.handlers = {};
    this.refs = {};
    this.n = 0;
  }

  Renderer.prototype.id = function () {
    this.n += 1;
    return "h" + this.n;
  };

  Renderer.prototype.children = function (node, scope) {
    var out = "";
    for (var c = node.firstChild; c; c = c.nextSibling) out += this.node(c, scope);
    return out;
  };

  Renderer.prototype.node = function (node, scope) {
    if (node.nodeType === 3) return esc(interp(node.nodeValue, scope));
    if (node.nodeType !== 1) return "";
    var tag = node.localName;

    if (tag === "sc-for") {
      var listAttr = node.getAttribute("list") || "";
      var m = listAttr.match(WHOLE);
      var list = m ? lookup(m[1], scope) : null;
      var as = node.getAttribute("as") || "item";
      var out = "";
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var s = Object.create(scope);
          s[as] = list[i];
          s.$index = i;
          out += this.children(node, s);
        }
      }
      return out;
    }

    if (tag === "sc-if") {
      var va = (node.getAttribute("value") || "").match(WHOLE);
      return va && lookup(va[1], scope) ? this.children(node, scope) : "";
    }

    var attrs = "";
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a];
      var name = at.name;
      var val = at.value;
      if (name.indexOf("hint-") === 0) continue;
      var whole = val.match(WHOLE);
      if (/^on[a-z]+$/i.test(name) && whole) {
        var fn = lookup(whole[1], scope);
        if (typeof fn === "function") {
          var hid = this.id();
          this.handlers[hid] = fn;
          attrs += " data-on-" + name.slice(2).toLowerCase() + '="' + hid + '"';
        }
        continue;
      }
      if (name === "ref" && whole) {
        var rf = lookup(whole[1], scope);
        if (typeof rf === "function") {
          var rid = this.id();
          this.refs[rid] = rf;
          attrs += ' data-ref="' + rid + '"';
        }
        continue;
      }
      if (whole) {
        var raw = lookup(whole[1], scope);
        if (raw === false || raw == null) {
          if (name.indexOf("aria-") === 0) attrs += " " + name + '="false"';
          continue;
        }
        val = raw === true ? (name.indexOf("aria-") === 0 ? "true" : "") : String(raw);
      } else {
        val = interp(val, scope);
      }
      attrs += " " + name + '="' + esc(val) + '"';
    }

    var open = "<" + tag + attrs + ">";
    if (VOID[tag] && node.namespaceURI === "http://www.w3.org/1999/xhtml") return open;
    var inner = tag === "template" ? this.children(node.content, scope) : this.children(node, scope);
    return open + inner + "</" + tag + ">";
  };

  function DCLogic(props) {
    this.props = props || {};
    this.state = this.state || {};
  }
  DCLogic.prototype.setState = function (patch) {
    var next = typeof patch === "function" ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, next);
    if (this.__mount) this.__mount.render();
  };
  DCLogic.prototype.forceUpdate = function () {
    if (this.__mount) this.__mount.render();
  };
  window.DCLogic = DCLogic;

  function mount(Component) {
    var tpl = document.getElementById("page-template");
    var root = document.getElementById("page");
    var comp = new Component({});
    var current = new Renderer();

    var api = {
      render: function () {
        var r = new Renderer();
        var vals = (comp.renderVals && comp.renderVals()) || {};
        var html = r.children(tpl.content, vals);
        window.morphdom(root, '<div id="page">' + html + "</div>", {
          onBeforeElUpdated: function (from, to) {
            if (from.isEqualNode(to)) return false;
            return true;
          }
        });
        current = r;
        Object.keys(r.refs).forEach(function (id) {
          r.refs[id](root.querySelector('[data-ref="' + id + '"]'));
        });
      }
    };
    comp.__mount = api;

    root.addEventListener("click", function (e) {
      var el = e.target.closest("[data-on-click]");
      if (!el || !root.contains(el)) return;
      var fn = current.handlers[el.getAttribute("data-on-click")];
      if (fn) fn(e);
    });

    api.render();
    if (comp.componentDidMount) comp.componentDidMount();
  }

  window.addEventListener("DOMContentLoaded", function () {
    if (typeof window.Component === "function") mount(window.Component);
  });
})();
