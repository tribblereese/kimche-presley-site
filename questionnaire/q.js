(function () {
  "use strict";
  var KEY = "kp-questionnaire-v1";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WHO = ["Dr. Presley", "Dr. Kimche", "Both together"];
  var SECS = {
    A: "A. Quick site feedback", B: "B. Bios", C: "C. Services",
    D: "D. Patient questions the site doesn't answer yet", E: "E. What makes the practice different", F: "F. Sign-off"
  };
  // opt: string, or [text, [[key, label], ...]] when picking it reveals text fields
  var Q = [
    S(1, "A", "What was your first impression when the homepage loaded?", ["Love it", "Like it, with a few tweaks", "It's okay, needs some work", "Not what we pictured"]),
    S(2, "A", "Does the site feel like Kimche & Presley?", ["Yes, spot on", "Mostly, small changes", "The look or colors need changes", "It doesn't feel like us"]),
    S(3, "A", "Are the bios and credentials for Dr. Presley and Dr. Kimche accurate?", ["All accurate", "Small wording fixes needed", "Something is missing or wrong", "Haven't read them yet"]),
    S(4, "A", "Are the services listed the right ones, in the right order?", ["Yes", "Right services, different order", "A service is missing", "Lists something we don't offer"]),
    S(5, "A", "Is there anything patients ask about all the time that the site doesn't answer?", ["No, it's covered", "Yes, cost and payment options", "Yes, treatment time or recovery", "Yes, something else"]),
    S(6, "A", "How easy is it to find how to book or call the office?", ["Very easy", "Easy enough", "Took some looking", "Couldn't find it"]),
    S(7, "A", "How does it look on your phone?", ["Looks great", "A few minor issues", "Something looked broken or hard to read", "Haven't checked on a phone yet"]),
    S(8, "A", "If you could change one thing before launch, what would it be?", ["Photos or video", "Wording", "Colors or design", "Nothing, it's ready"]),
    { n: 9, sec: "B", type: "q9", q: "Current years in practice" },
    S(10, "B", "Anything missing from your education, training, or memberships?", ["Nothing", ["Yes", [["detail", "Yes"]]]]),
    S(11, "B", "Sports dentistry background (Dr. Kimche): is everything listed right (Tulane basketball scholarship, 1996 Olympic Games Medical Team, team dentist for Georgia Tech Women's Basketball, Life University, and local high schools)?", ["Yes", ["Add or fix", [["detail", "Add or fix"]]]]),
    S(12, "B", "Dr. Kimche's bio mentions her two daughters. Keep their first names?", ["Keep first names", "Say \"her two daughters\" only", "Remove the line"]),
    { n: 13, sec: "B", type: "perdoc", q: "An \"outside the office\" line, if you want one (hobbies, family, community):" },
    { n: 14, sec: "B", type: "perdoc", q: "A short philosophy line in your own words, if you want one:" },
    M(15, "C", "Which services do you most want new patients to ask about? (pick up to 3)", ["Porcelain veneers", "Teeth whitening", "Bonding", "Cosmetic crowns", "Teeth contouring", "Facial aesthetics (BOTOX and fillers)", "Implant restorations", "Sports dentistry and mouthguards", "Invisalign", "General and family dentistry", ["Other", [["detail", "Other"]]]]),
    S(16, "C", "The homepage lists services in this order: Cosmetic dentistry, Sports dentistry, Implant restorations, Facial aesthetics. Keep this order?", ["Keep it", ["Change it to", [["detail", "Change it to"]]]]),
    S(17, "C", "Is every service on the site one you offer?", ["Yes", ["Remove", [["remove", "Remove"]]], ["Add", [["add", "Add"]]]]),
    S(18, "D", "Cost: how should the site talk about it?", ["Invite patients to call for a quote", "Say \"cost depends on your plan\"", "Don't mention cost", ["Other", [["detail", "Other"]]]]),
    S(19, "D", "Payment options. The New Patients page lists checks, cash, all credit cards, a flexible payment plan, and CareCredit. Correct?", ["Yes", ["Fix", [["detail", "Fix"]]]]),
    S(20, "D", "CareCredit terms to publish:", ["None needed", ["These", [["detail", "These"]]]]),
    T(21, "D", "How do you describe timing for cosmetic work (how long treatment takes)?"),
    T(22, "D", "How do you describe timing for implant restorations, and how you coordinate with the implant specialist?"),
    T(23, "D", "Other questions patients ask all the time:"),
    M(24, "E", "Why do patients choose Kimche & Presley? (pick up to 3)", ["Time to explain options", "Comfortable, relaxed visits", "Cosmetic and sports expertise", "Two experienced dentists", "Long relationships with patients", "Friendly team", "Technology", ["Other", [["detail", "Other"]]]]),
    T(25, "E", "In one sentence:"),
    S(26, "F", "Dr. Presley's bio is approved as written (with any notes above).", ["Approved", "Approved with notes", "Needs changes"]),
    S(27, "F", "Dr. Kimche's bio is approved as written (with any notes above).", ["Approved", "Approved with notes", "Needs changes"]),
    S(28, "F", "The three Google review quotes on the homepage (Eugene D., Rick A., Precious M.) can stay.", ["Keep all three", "Swap one or more", "Remove"]),
    S(29, "F", "Today's photos and video can be used on the website, Google Business Profile, and social media.", ["Yes", "Yes, after we review them", "Website only"])
  ];
  function norm(o, i) { var t = typeof o === "string" ? o : o[0]; return { l: String.fromCharCode(65 + i), t: t, blanks: typeof o === "string" ? [] : o[1] }; }
  function S(n, sec, q, opts) { return { n: n, sec: sec, type: "single", q: q, opts: opts.map(norm) }; }
  function M(n, sec, q, opts) { return { n: n, sec: sec, type: "multi", max: 3, q: q, opts: opts.map(norm) }; }
  function T(n, sec, q) { return { n: n, sec: sec, type: "text", q: q }; }
  var Q9K = [norm("Yes", 0), norm(["Change to", [["kimche_change", "Change to"]]], 1)];

  var st = load();
  var root = document.getElementById("app");
  var lastStep = null;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === "object" && s.answers) return s; } catch (e) {}
    return { who: null, step: "start", ret: false, answers: {}, submitted: false };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function ans(n) { return st.answers["q" + n] || (st.answers["q" + n] = { sel: [], d: {}, text: "", pd: {}, note: "" }); }
  function docs() { return st.who === "Dr. Presley" ? ["presley"] : st.who === "Dr. Kimche" ? ["kimche"] : ["presley", "kimche"]; }
  var DN = { presley: "Dr. Presley", kimche: "Dr. Kimche" };

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === false || v == null) continue;
      if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }

  // ---------- answer text ----------
  function optText(o, d) {
    var s = o.l + ") " + o.t;
    o.blanks.forEach(function (b) { if (d[b[0]]) s += " | " + b[1] + ": " + d[b[0]]; });
    return s;
  }
  function ansText(q) {
    var a = st.answers["q" + q.n]; if (!a) return "";
    if (q.type === "single") return a.sel.length ? optText(q.opts[a.sel[0]], a.d) : "";
    if (q.type === "multi") return a.sel.map(function (i) { return optText(q.opts[i], a.d); }).join("; ");
    if (q.type === "text") return (a.text || "").trim();
    if (q.type === "perdoc") return docs().filter(function (k) { return (a.pd[k] || "").trim(); }).map(function (k) { return DN[k] + ": " + a.pd[k].trim(); }).join("\n");
    if (q.type === "q9") {
      var parts = [];
      if (docs().indexOf("presley") > -1 && (a.pd.presley || "").trim()) parts.push("Dr. Presley: " + a.pd.presley.trim());
      if (docs().indexOf("kimche") > -1 && a.sel.length) parts.push("Dr. Kimche (listed: over 35 in Atlanta): " + optText(Q9K[a.sel[0]], a.d));
      return parts.join("\n");
    }
    return "";
  }
  function fieldMap() {
    var f = { who: st.who || "", summary: "", notes: "" };
    var notes = [];
    Q.forEach(function (q) {
      var a = st.answers["q" + q.n] || { sel: [], d: {}, text: "", pd: {}, note: "" };
      var k = "q" + q.n;
      f[k] = ansText(q);
      if (q.type === "single" || q.type === "multi") {
        q.opts.forEach(function (o) { o.blanks.forEach(function (b) { f[k + "_" + b[0]] = a.sel.some(function (i) { return q.opts[i] === o; }) ? (a.d[b[0]] || "") : ""; }); });
      }
      if (q.type === "perdoc") { f[k + "_presley"] = docs().indexOf("presley") > -1 ? (a.pd.presley || "") : ""; f[k + "_kimche"] = docs().indexOf("kimche") > -1 ? (a.pd.kimche || "") : ""; }
      if (q.type === "q9") {
        f.q9_presley = docs().indexOf("presley") > -1 ? (a.pd.presley || "") : "";
        f.q9_kimche = docs().indexOf("kimche") > -1 && a.sel.length ? optText(Q9K[a.sel[0]], {}) : "";
        f.q9_kimche_change = docs().indexOf("kimche") > -1 && a.sel[0] === 1 ? (a.d.kimche_change || "") : "";
      }
      if ((a.note || "").trim()) notes.push("Q" + q.n + ": " + a.note.trim());
    });
    f.notes = notes.join("\n");
    f.summary = summary();
    return f;
  }
  function summary() {
    var out = ["KIMCHE & PRESLEY QUESTIONNAIRE (Fri Dec 18, 2026)", "Answered by: " + (st.who || "not chosen"), ""];
    var cur = "";
    Q.forEach(function (q) {
      if (q.sec !== cur) { cur = q.sec; out.push(SECS[cur].toUpperCase()); }
      var t = ansText(q);
      out.push(q.n + ". " + q.q);
      out.push("   Answer: " + (t ? t.replace(/\n/g, "\n   ") : "(skipped)"));
      var a = st.answers["q" + q.n];
      if (a && (a.note || "").trim()) out.push("   Note: " + a.note.trim().replace(/\n/g, "\n   "));
    });
    return out.join("\n");
  }

  // ---------- navigation ----------
  function go(step, opts) {
    st.step = step; save(); render(opts);
    if (!(opts && (opts.quiet || opts.keep))) window.scrollTo(0, 0);
  }
  function next(i) {
    if (st.ret) { st.ret = false; return go("review"); }
    go(i + 1 < Q.length ? i + 1 : "review");
  }
  function back(i) {
    if (st.ret) { st.ret = false; return go("review"); }
    go(i > 0 ? i - 1 : "start");
  }

  // ---------- pieces ----------
  function topbar(i) {
    var q = Q[i];
    return h("div", null,
      h("div", { class: "topbar" },
        h("button", { class: "back", type: "button", onclick: function () { back(i); } }, "\u2190 Back"),
        h("span", { class: "count", "aria-live": "polite" }, "Question " + q.n + " of " + Q.length)),
      h("div", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(Q.length), "aria-valuenow": String(i), "aria-label": "Progress" },
        h("i", { style: "width:" + Math.round(((i) / Q.length) * 100) + "%" })),
      h("span", { class: "eyebrow" }, SECS[q.sec]));
  }
  function field(label, val, onin, multi, id) {
    var el = multi ? h("textarea", { id: id, rows: "4" }) : h("input", { id: id, type: "text", autocomplete: "off" });
    el.value = val || "";
    el.addEventListener("input", function () { onin(el.value); save(); });
    return h("div", { class: "field" }, h("label", { for: id }, label), el);
  }
  function noteBlock(q) {
    var a = ans(q.n);
    var box = h("div", { class: "noteline" });
    function open() {
      box.textContent = "";
      var ta = field("Your note (optional)", a.note, function (v) { a.note = v; }, true, "note" + q.n);
      box.appendChild(ta);
      ta.querySelector("textarea").focus();
    }
    if ((a.note || "").trim()) {
      box.appendChild(field("Your note (optional)", a.note, function (v) { a.note = v; }, true, "note" + q.n));
    } else {
      box.appendChild(h("button", { class: "linkbtn", type: "button", onclick: open }, "Add a note"));
    }
    return box;
  }
  function actions(i, label, noSkip) {
    return h("div", { class: "actions" },
      h("button", { class: "btn grow", type: "button", id: "nextbtn", onclick: function () { next(i); } }, label || "Next"),
      noSkip ? null : h("button", { class: "btn ghost", type: "button", onclick: function () { next(i); } }, "Skip"));
  }
  function blanksFor(q, a, o, rerenderless) {
    var box = h("div", { class: "sub" });
    o.blanks.forEach(function (b, j) { box.appendChild(field(b[1], a.d[b[0]], function (v) { a.d[b[0]] = v; }, false, "d" + q.n + "_" + b[0])); });
    return box;
  }

  // ---------- screens ----------
  function startScreen() {
    var any = Object.keys(st.answers).some(function (k) { var a = st.answers[k]; return a.sel.length || a.text || (a.pd && (a.pd.presley || a.pd.kimche)) || a.note; });
    var opts = h("div", { class: "opts", role: "group", "aria-label": "Who is answering" });
    WHO.forEach(function (w) {
      opts.appendChild(h("button", { class: "opt", type: "button", "aria-pressed": String(st.who === w), onclick: function () { st.who = w; save(); if (st.ret) { st.ret = false; go("review"); } else go(0); } }, w));
    });
    return h("div", { class: "card screen" },
      h("span", { class: "eyebrow" }, "Website preview"),
      h("h1", { tabindex: "-1", id: "focus" }, "A few quick questions"),
      h("p", { class: "lead" }, "About 10 minutes. Tap your answers. You can add a note on any question."),
      h("p", { class: "who-label", id: "wl" }, "Who is answering?"),
      opts,
      any ? h("p", { class: "foot" }, "Your earlier answers are saved on this device. ",
        h("button", { class: "linkbtn", type: "button", onclick: function () { if (confirm("Clear all saved answers and start over?")) { st = { who: null, step: "start", ret: false, answers: {}, submitted: false }; save(); render(); } } }, "Start over")) : null);
  }
  function questionScreen(i, quiet) {
    var q = Q[i], a = ans(q.n);
    var card = h("div", { class: "card" + (quiet ? "" : " screen") });
    card.appendChild(topbar(i));
    card.appendChild(h("h2", { tabindex: "-1", id: "focus" }, q.q));
    if (q.type === "single") {
      var opts = h("div", { class: "opts", role: "group", "aria-label": "Answer options" });
      var chosen = a.sel[0];
      q.opts.forEach(function (o, k) {
        opts.appendChild(h("button", { class: "opt", type: "button", "data-l": o.l, "aria-pressed": String(chosen === k), onclick: function () {
          a.sel = [k]; save();
          if (o.blanks.length) { go(i, { quiet: true, focusField: true }); }
          else setTimeout(function () { next(i); }, reduce ? 80 : 260);
        } }, h("span", { class: "ltr", "aria-hidden": "true" }, o.l), h("span", null, o.t)));
      });
      card.appendChild(opts);
      if (chosen != null && q.opts[chosen].blanks.length) { card.appendChild(blanksFor(q, a, q.opts[chosen])); card.appendChild(actions(i, "Next", true)); }
      else card.appendChild(h("div", { class: "actions" }, h("button", { class: "btn ghost", type: "button", onclick: function () { next(i); } }, "Skip")));
    } else if (q.type === "multi") {
      card.appendChild(h("p", { class: "hint", "aria-live": "polite" }, "Pick up to " + q.max + ". " + a.sel.length + " picked."));
      var mo = h("div", { class: "opts two", role: "group", "aria-label": "Answer options" });
      q.opts.forEach(function (o, k) {
        var on = a.sel.indexOf(k) > -1, full = a.sel.length >= q.max && !on;
        mo.appendChild(h("button", { class: "opt", type: "button", "data-l": o.l, "aria-pressed": String(on), "aria-disabled": full ? "true" : false, onclick: function () {
          var p = a.sel.indexOf(k);
          if (p > -1) a.sel.splice(p, 1); else if (a.sel.length < q.max) a.sel.push(k); else return;
          save(); go(i, { quiet: true, keep: "[data-l=" + o.l + "]" });
        } }, h("span", { class: "ltr", "aria-hidden": "true" }, o.l), h("span", null, o.t)));
      });
      card.appendChild(mo);
      a.sel.forEach(function (k) { if (q.opts[k].blanks.length) card.appendChild(blanksFor(q, a, q.opts[k])); });
      card.appendChild(actions(i, a.sel.length ? "Next" : "Skip", true));
    } else if (q.type === "text") {
      card.appendChild(field("Your answer", a.text, function (v) { a.text = v; }, true, "t" + q.n));
      card.appendChild(actions(i, "Next"));
    } else if (q.type === "perdoc") {
      docs().forEach(function (k) { card.appendChild(field(DN[k], a.pd[k], function (v) { a.pd[k] = v; }, true, "pd" + q.n + k)); });
      card.appendChild(actions(i, "Next"));
    } else if (q.type === "q9") {
      if (docs().indexOf("presley") > -1) card.appendChild(field("Dr. Presley", a.pd.presley, function (v) { a.pd.presley = v; }, false, "pd9presley"));
      if (docs().indexOf("kimche") > -1) {
        card.appendChild(h("p", { class: "who-label", style: "margin-top:18px" }, "Dr. Kimche: over 35 in Atlanta, as listed. Keep?"));
        var ko = h("div", { class: "opts two", role: "group", "aria-label": "Dr. Kimche years in practice" });
        Q9K.forEach(function (o, k) {
          ko.appendChild(h("button", { class: "opt", type: "button", "aria-pressed": String(a.sel[0] === k), onclick: function () { a.sel = [k]; save(); go(i, { quiet: true, keep: "[data-k='" + k + "']" }); }, "data-k": String(k) },
            h("span", { class: "ltr", "aria-hidden": "true" }, o.l), h("span", null, o.t)));
        });
        card.appendChild(ko);
        if (a.sel[0] === 1) card.appendChild(blanksFor(q, a, Q9K[1]));
      }
      card.appendChild(actions(i, "Next"));
    }
    card.appendChild(noteBlock(q));
    return card;
  }
  function reviewScreen() {
    var card = h("div", { class: "card screen" });
    card.appendChild(h("div", { class: "topbar" },
      h("button", { class: "back", type: "button", onclick: function () { go(Q.length - 1); } }, "\u2190 Back")));
    card.appendChild(h("div", { class: "bar", "aria-hidden": "true" }, h("i", { style: "width:100%" })));
    card.appendChild(h("h2", { tabindex: "-1", id: "focus" }, "Review your answers"));
    card.appendChild(h("p", { class: "lead" }, "Tap any answer to change it. When it looks right, press Submit."));
    card.appendChild(h("button", { class: "rev", type: "button", onclick: function () { st.ret = true; go("start"); } },
      h("div", { class: "rq" }, "Who is answering"), h("div", { class: "ra" }, st.who || "Not chosen"), h("span", { class: "ed", "aria-hidden": "true" }, "Edit")));
    var cur = "";
    Q.forEach(function (q, i) {
      if (q.sec !== cur) { cur = q.sec; card.appendChild(h("div", { class: "rev-sec" }, SECS[cur])); }
      var t = ansText(q), a = st.answers["q" + q.n], note = a && (a.note || "").trim();
      card.appendChild(h("button", { class: "rev", type: "button", onclick: function () { st.ret = true; go(i); } },
        h("div", { class: "rq" }, q.n + ". " + q.q),
        h("div", { class: "ra" + (t ? "" : " skip") }, t || "Skipped"),
        note ? h("div", { class: "rn" }, "Note: " + note) : null,
        h("span", { class: "ed", "aria-hidden": "true" }, "Edit")));
    });
    var err = h("div", { id: "err", "aria-live": "polite" });
    var btn = h("button", { class: "btn grow", type: "button", id: "submit" }, "Submit");
    btn.addEventListener("click", function () { submit(btn, err); });
    card.appendChild(err);
    card.appendChild(h("div", { class: "actions" }, btn));
    return card;
  }
  function doneScreen() {
    return h("div", { class: "card screen" },
      h("div", { class: "check", "aria-hidden": "true" }, svgCheck()),
      h("h1", { tabindex: "-1", id: "focus" }, "Thank you"),
      h("p", { class: "lead" }, "Your answers are in. If anything else comes to mind, just reply to Tribble's email."),
      h("button", { class: "linkbtn", type: "button", onclick: function () { st.submitted = false; st.ret = true; go("review"); } }, "Edit and send again"));
  }
  function svgCheck() {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg");
    s.setAttribute("width", "32"); s.setAttribute("height", "32"); s.setAttribute("viewBox", "0 0 24 24");
    var p = document.createElementNS(ns, "path"); p.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5"); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "2.4"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    s.appendChild(p); return s;
  }

  // ---------- submit ----------
  function submit(btn, err) {
    err.textContent = ""; err.className = "";
    btn.disabled = true; btn.textContent = "Sending...";
    var f = fieldMap(), body = new URLSearchParams();
    body.append("form-name", "kp-questionnaire"); body.append("bot-field", "");
    Object.keys(f).forEach(function (k) { body.append(k, f[k]); });
    fetch("/kimche-presley-site/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() })
      .then(function (r) { if (!r.ok) throw new Error("status " + r.status); st.submitted = true; st.ret = false; go("done"); })
      .catch(function () {
        btn.disabled = false; btn.textContent = "Submit";
        err.className = "err";
        err.textContent = "";
        err.appendChild(document.createTextNode("That didn't go through. Your answers are saved on this device, so you can try again in a moment. "));
        err.appendChild(h("button", { class: "linkbtn", type: "button", onclick: function () {
          var t = summary();
          if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { err.textContent = "Copied. You can paste your answers into a reply to Tribble."; });
        } }, "Copy my answers"));
      });
  }

  // ---------- render ----------
  function render(o) {
    o = o || {};
    var step = st.step, node;
    if (st.submitted && step !== "review") step = st.step = "done";
    if (step === "start") node = startScreen();
    else if (step === "review") node = reviewScreen();
    else if (step === "done") node = doneScreen();
    else node = questionScreen(Math.min(+step || 0, Q.length - 1), o.quiet);
    root.textContent = ""; root.appendChild(node);
    var tgt = null;
    if (o.keep) tgt = root.querySelector(o.keep);
    else if (o.focusField) tgt = root.querySelector(".sub input, .sub textarea");
    if (!tgt) tgt = document.getElementById("focus");
    if (tgt) { try { tgt.focus({ preventScroll: !!o.keep }); } catch (e) { tgt.focus(); } }
    document.title = "Questionnaire | Kimche & Presley";
  }

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    var t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    var b = root.querySelector('.opt[data-l="' + e.key.toUpperCase() + '"]');
    if (b) { e.preventDefault(); b.click(); }
  });
  render();
})();
