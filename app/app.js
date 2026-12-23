/* Ask a Grand — prototype app. Plain JS, hash routing, state in localStorage.
   Money model: every payment goes through Ask a Grand; a 10% fee comes out of the Grand's rate.
   Trust model: both sides verify ID + selfie and sign the pledge; Grands also get a background check. */
(function () {
  "use strict";

  const KEY = "granted.v2";
  const FEE = 0.10;              // Ask a Grand's fee, taken from the Grand's rate on paid sessions. One place to change it.
  // SSA annual earnings test, under full retirement age all year. Add each new year when SSA announces it (October).
  const SS_LIMITS = { 2026: 24480, 2027: 25560 };
  const SS_YEAR = SS_LIMITS[new Date().getFullYear()] ? new Date().getFullYear() : Math.max(...Object.keys(SS_LIMITS).map(Number));
  const AUTO_ACCEPT_MS = 5000;   // demo: sample Grands say yes after 5 seconds
  const RELEASE_MS = 10000;      // demo stand-in for the 24-hour window before payment is released to the Grand
  const BG_CHECK_MS = 10000;
  const RESOLVE_MS = 15000;      // demo stand-in for a person at Ask a Grand resolving a reported problem     // demo stand-in for the 2-3 days a background check takes

  /* ---------- Icons (line icons, no people) ---------- */
  const I = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>',
    heartFull: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 18 9 6l5 12M5.8 14h6.4"/><path d="M15 18l3-7.5 3 7.5M16 16h4"/></svg>',
    idcard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M14 10h4M14 13h3"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 9V3h10v6M7 17H4v-8h16v8h-3"/><path d="M7 14h10v7H7z"/></svg>'
  };

  /* ---------- State ---------- */
  function fresh() {
    return {
      v: 2, user: null, settings: { text: "normal", contrast: "normal" },
      myGrand: null, draft: null, famDraft: null, bookings: [], threads: [], favorites: [],
      extraReviews: {}, reports: [], keepsakes: [], invites: []
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
  if (S.v !== 2) S = fresh();
  if (!S.invites) S.invites = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Couldn't save on this device. Storage is full or blocked."); } }

  /* ---------- Helpers ---------- */
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const svc = (id) => SERVICES.find((s) => s.id === id) || { id, name: id, short: id };
  const mode = (id) => MODES.find((m) => m.id === id) || { id, name: id, sub: "" };
  const period = (id) => TIMES.find((t) => t.id === id) || { id, name: id, slots: [] };
  const cents = (n) => Math.round(n * 100) / 100;
  const usd = (n) => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
  const priceFor = (rate, mins) => cents((rate * mins) / 60);
  const netOf = (gross) => cents(gross * (1 - FEE));
  const FEE_PCT = Math.round(FEE * 100) + "%";
  const isGrand = () => S.user && S.user.role === "grand";
  const todayIso = () => isoDay(new Date());

  function allGrands() {
    const list = SAMPLE_GRANDS.map((g) => ({ ...g, sample: true, pledged: true, verified: true }));
    if (S.myGrand) list.unshift({ ...S.myGrand, mine: true });
    return list;
  }
  const grandById = (id) => allGrands().find((g) => g.id === id);
  const minRate = (g) => { const paid = g.services.map((s) => s.rate).filter((r) => r > 0); return paid.length ? Math.min(...paid) : 0; };
  const ageLabel = (g) => (!g.age ? "" : g.ageShow === "decade" ? `In ${g.age >= 100 ? "their 100s" : "their " + Math.floor(g.age / 10) * 10 + "s"}` : String(g.age));

  function photoHtml(g, alt) {
    if (g && g.photo) return `<img src="${esc(g.photo)}"${g.pos ? ` style="object-position:${esc(g.pos)}"` : ""} alt="${esc(alt != null ? alt : "Photo of " + g.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'monogram',textContent:'${esc((g.name || "?")[0])}'}))">`;
    return `<div class="monogram" aria-hidden="true">${esc(((g && g.name) || "?")[0])}</div>`;
  }
  function reviewsFor(g) { return [...(S.extraReviews[g.id] || []), ...(g.reviews || [])]; }
  function avgStars(g) { const r = reviewsFor(g); if (!r.length) return null; return (r.reduce((a, b) => a + b.stars, 0) / r.length).toFixed(1); }

  function fmtDate(iso, opts) { return new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts || { weekday: "long", month: "long", day: "numeric" }); }
  function nowTime() { return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
  function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
  function nextDays(n) {
    const out = []; const d = new Date(); d.setHours(12, 0, 0, 0);
    for (let i = 1; i <= n; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push(x); }
    return out;
  }
  function isoDay(d) { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); }
  const tz = (() => { try { return new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }).split(" ").pop(); } catch (e) { return ""; } })();
  const personKey = (fw) => (fw && fw.name ? fw.name.trim().toLowerCase() : "me");
  const hadSessionWith = (grandId, who) => S.bookings.some((b) => b.dir === "out" && b.grandId === grandId && b.status === "done" && personKey(b.forWhom) === (who || "me"));
  const listed = () => SERVICES.filter((x) => !x.hidden);
  const isExpertSvc = (id) => !!svc(id).expert;
  const bizSvcs = (g) => (g.services || []).filter((s) => isExpertSvc(s.id));
  const famSvcs = (g) => (g.services || []).filter((s) => !isExpertSvc(s.id));
  const isExpert = (g) => bizSvcs(g).length > 0;
  const isBiz = () => !!(S.user && S.user.business);
  const lowest = (arr) => { const p = arr.map((s) => s.rate).filter((r) => r > 0); return p.length ? Math.min(...p) : 0; };
  const TZ_NAMES = { ET: "Eastern", CT: "Central", MT: "Mountain", PT: "Pacific" };
  const tzName = (g) => TZ_NAMES[g.tz] || g.tz || "local";
  function sessionStart(b) {
    const m = /(\d+):(\d+) (am|pm)/.exec(b.slot || ""); const d = new Date(b.date + "T00:00:00");
    if (m) d.setHours((Number(m[1]) % 12) + (m[3] === "pm" ? 12 : 0), Number(m[2]));
    return d;
  }
  const TZ_OFF = { ET: -5, CT: -6, MT: -7, PT: -8 };
  function localSlot(t, g) {
    const off = TZ_OFF[g.tz]; if (off == null) return "";
    const mine = -new Date().getTimezoneOffset() / 60 - (isDst() ? 1 : 0);
    const diff = mine - off; if (!diff) return "";
    const m = /(\d+):(\d+) (am|pm)/.exec(t); if (!m) return "";
    let h = (Number(m[1]) % 12) + (m[3] === "pm" ? 12 : 0) + diff; h = (h + 24) % 24;
    return `${h % 12 || 12}:${m[2]} ${h < 12 ? "am" : "pm"} your time`;
  }
  function isDst() { const y = new Date().getFullYear(); return new Date().getTimezoneOffset() < Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset()); }
  const hoursUntil = (b) => (sessionStart(b) - Date.now()) / 36e5;

  let toastTimer;
  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
  }
  function modal(html) {
    closeModal();
    const back = document.createElement("div");
    back.className = "modal-back"; back.id = "modal";
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    back.addEventListener("click", (e) => { if (e.target === back) closeModal(); });
    document.body.appendChild(back);
    const first = back.querySelector("button, input, textarea, select, a"); if (first) first.focus();
  }
  function closeModal() { const m = $("#modal"); if (m) m.remove(); }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  function applySettings() {
    document.documentElement.dataset.text = S.settings.text;
    document.documentElement.dataset.contrast = S.settings.contrast;
  }

  /* ---------- Shell ---------- */
  function unreadCount() { return S.threads.reduce((a, t) => a + (t.unread ? 1 : 0), 0); }
  function pendingCount() {
    if (isGrand()) return S.bookings.filter((b) => b.dir === "in" && b.status === "requested").length;
    return S.bookings.filter((b) => b.dir === "out" && b.status === "granted" && !b.seen).length;
  }
  function navItems() {
    if (!S.user) return [];
    if (isGrand()) return [
      { href: "#/week", label: "My week", icon: I.home },
      { href: "#/bookings", label: "Requests", icon: I.cal, count: pendingCount() },
      { href: "#/messages", label: "Messages", icon: I.chat, count: unreadCount() },
      { href: "#/me", label: "Profile", icon: I.user }
    ];
    return [
      { href: "#/explore", label: "Find", icon: I.search },
      { href: "#/bookings", label: "Bookings", icon: I.cal, count: pendingCount() },
      { href: "#/messages", label: "Messages", icon: I.chat, count: unreadCount() },
      { href: "#/me", label: "Me", icon: I.user }
    ];
  }
  function renderShell(route) {
    const items = navItems();
    const cur = (href) => { const h = href.slice(1); return route === h || route.startsWith(h + "/") ? ' aria-current="page"' : ""; };
    $("#topnav").innerHTML = items.map((n) => `<a href="${n.href}"${cur(n.href)}>${n.label}${n.count ? ` (${n.count})` : ""}</a>`).join("");
    const tb = $("#tabbar");
    tb.hidden = !items.length;
    tb.innerHTML = items.map((n) => `<a href="${n.href}"${cur(n.href)}>${n.icon}<span>${n.label}</span>${n.count ? `<span class="badge-count" aria-label="${n.count} new">${n.count}</span>` : ""}</a>`).join("");
    $(".wordmark").setAttribute("href", S.user ? (isGrand() ? "#/week" : "#/explore") : "#/");
  }

  /* ---------- Router ---------- */
  const routes = [
    [/^\/?$/, pWelcome],
    [/^\/join\/family$/, pJoinFamily],
    [/^\/join\/business$/, pJoinBusiness],
    [/^\/business$/, pBizEntry],
    [/^\/order\/([\w-]+)$/, pOrder],
    [/^\/join\/grand\/(\d)$/, pJoinGrand],
    [/^\/explore$/, pExplore],
    [/^\/grand\/([\w-]+)$/, pGrand],
    [/^\/book\/([\w-]+)$/, pBook],
    [/^\/sent\/([\w-]+)$/, pSent],
    [/^\/bookings$/, pBookings],
    [/^\/messages$/, pMessages],
    [/^\/messages\/([\w-]+)$/, pThread],
    [/^\/week$/, pWeek],
    [/^\/me$/, pMe],
    [/^\/settings$/, pSettings],
    [/^\/safety$/, pSafety],
    [/^\/pledge$/, pPledge],
    [/^\/flyer$/, pFlyer],
    [/^\/keepsakes$/, pKeepsakes],
    [/^\/keepsakes\/book$/, pKeepsakeBook],
    [/^\/invite$/, pInvite],
    [/^\/demo$/, pDemo]
  ];
  let currentRoute = "";
  let filters = { q: "", cat: "all", video: false, inperson: false, free: false, side: S.user && S.user.business ? "business" : "family" };
  let bTab = "upcoming";

  function parseHash() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = raw.split("?");
    return { path, params: new URLSearchParams(qs || "") };
  }
  function render(keepScroll) {
    applySettings();
    processAutoAccept();
    const { path, params } = parseHash();
    const open = ["/", "", "/join/family", "/join/family?", "/join/business", "/business", "/safety", "/pledge", "/explore", "/invite", "/demo"].includes(path) || path.startsWith("/join/grand") || path.startsWith("/grand/");
    if (!S.user && !open) { location.hash = (path.startsWith("/order/") || filters.side === "business" ? "#/join/business?next=" : "#/join/family?next=") + encodeURIComponent(path + (params.toString() ? "?" + params.toString() : "")); return; }
    if (S.user && !isGrand() && !S.user.verified && (path.startsWith("/book/") || path.startsWith("/order/") || path.startsWith("/messages"))) { if (isBiz()) { location.hash = "#/join/business?next=" + encodeURIComponent(path + (params.toString() ? "?" + params.toString() : "")); return; } const d = famDraft(); d.name = d.name || S.user.name; d.town = d.town || S.user.town; location.hash = "#/join/family?next=" + encodeURIComponent(path); return; }
    if (S.user && (path === "/" || path === "")) { location.hash = isGrand() ? "#/week" : "#/explore"; return; }
    if (path === "/bookings" && path !== currentRoute) {
      const pend = S.bookings.some((b) => b.dir === (isGrand() ? "in" : "out") && b.status === "requested");
      bTab = isGrand() && pend ? "requests" : "upcoming";
    }
    let html = `<div class="empty"><h1>Page not found</h1><p><a href="#/">Go to the start</a></p></div>`;
    for (const [re, fn] of routes) { const m = path.match(re); if (m) { html = fn(m[1], params); break; } }
    const main = $("#main");
    main.innerHTML = html;
    renderShell(path);
    const changed = path !== currentRoute;
    currentRoute = path;
    if (changed && !keepScroll) {
      window.scrollTo(0, 0);
      const h = main.querySelector("h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    afterRender(path);
  }
  window.addEventListener("hashchange", () => render());

  /* ---------- Demo engine ---------- */
  function processAutoAccept() {
    let changed = false;
    S.bookings.forEach((b) => {
      if (b.dir === "out" && b.status === "consent" && !b.demoNo && Date.now() - b.created > 3500) {
        b.status = "requested"; b.consentAt = Date.now(); b.created = Date.now(); b.forWhom.verified = true; changed = true;
        setTimeout(() => toast(`${b.forWhom.name} said yes and verified. Your request has gone to ${grandById(b.grandId).name}.`), 0);
      }
      if (b.dir === "out" && b.status === "requested" && Date.now() - b.created > AUTO_ACCEPT_MS) {
        const g = grandById(b.grandId);
        if (g && g.sample) {
          b.status = "granted"; b.justGranted = true; changed = true;
          const t = threadFor(g.id, g.name);
          t.messages.push({ from: "them", text: b.kind === "package" ? `Yes, I'd be glad to. I'll have it ready by ${fmtDate(b.date)}, and I'll write here if I have questions.` : `Yes, I'd love to. See you ${fmtDate(b.date, { weekday: "long" })} at ${b.slot}. ${b.mode === "video" ? "We'll meet on the video call inside Ask a Grand." : b.mode === "phone" ? "Ask a Grand will connect our call at that time." : b.mode === "familyHome" ? "Send me the address here when you're ready." : "Let's agree on the spot here."}`, at: nowTime() });
          t.unread = true;
        }
      }
    });
    S.bookings.forEach((b) => {
      if (b.status === "done" && b.price > 0 && !b.released && !b.disputed && b.paidAt && Date.now() - b.paidAt > RELEASE_MS) { b.released = true; changed = true; }
    });
    S.bookings.forEach((b) => {
      if (b.disputed && b.disputedAt && Date.now() - b.disputedAt > RESOLVE_MS) { b.disputed = false; b.resolved = true; b.released = true; changed = true; }
    });
    const mg = S.myGrand;
    if (mg && mg.v && mg.v.background === "pending" && Date.now() - (mg.bgStarted || 0) > BG_CHECK_MS) {
      mg.v.background = true; mg.verified = true; changed = true;
      if (!S.bookings.some((b) => b.dir === "in")) seedIncoming(mg);
      setTimeout(() => toast("Your background check cleared. Families can book you now."), 0);
    }
    if (changed) save();
  }
  setInterval(() => {
    const sig = () => S.bookings.map((b) => b.status + (b.released ? "r" : "")).join() + (S.myGrand && S.myGrand.verified);
    const before = sig();
    processAutoAccept();
    if (sig() !== before) {
      const g = S.bookings.find((b) => b.justGranted);
      if (g) toast(`${grandById(g.grandId).name} said yes to your request.`);
      // Only redraw screens that show bookings; never wipe a form someone is filling in.
      const live = /^\/(bookings|sent\/|week|me$|messages)/.test(parseHash().path);
      if (live && !document.querySelector("input:focus, textarea:focus, form .error-text:not(:empty)")) render(true); else renderShell(parseHash().path);
    }
  }, 1500);

  function threadFor(withId, withName) {
    let t = S.threads.find((x) => x.withId === withId);
    if (!t) {
      t = { id: uid(), withId, withName, messages: [], unread: false };
      const g = grandById(withId);
      if (g && g.sample) t.messages.push({ from: "system", text: `${g.name} is a sample Grand. In this demo, replies are automatic.` });
      t.messages.push({ from: "system", text: "All payments go through Ask a Grand. Never pay, or accept payment, any other way. Ask a Grand will never ask you for a gift card, a code or your bank details." });
      S.threads.unshift(t);
    }
    return t;
  }

  /* ---------- Shared bits ---------- */
  function verifyBlock(v, who) {
    // v = { id: bool, selfie: bool, background?: bool }
    const rows = [
      ["id", I.idcard, "Photo of your ID", "A driver's license, state ID or passport."],
      ["selfie", I.camera, "A quick selfie", "We match it to your ID photo so nobody can pretend to be you."]
    ];
    if (who === "grand") rows.push(["background", I.shield, "Background check", "A criminal-record and sex-offender registry check, renewed every year and free to you. It needs your Social Security number, typed once into the screening partner's secure form in this app. Never by phone, text or chat."]);
    return `
      <div class="verify-list">${rows.map(([k, icon, t, sub]) => `
        <div class="verify-row" data-done="${!!v[k]}">
          <span class="verify-icon">${icon}</span>
          <span class="verify-text"><strong>${t}</strong><span class="sub">${sub}</span></span>
          ${v[k] === "pending" ? `<span class="verify-done pending">In progress</span>` : v[k] ? `<span class="verify-done">${I.check} Done</span>` : `<button type="button" class="btn btn-ghost" data-act="verify" data-who="${who}" data-k="${k}">${k === "background" ? "I agree" : "Start"}</button>`}
        </div>`).join("")}
      </div>
      <p class="small muted">In the real app, a verification partner checks your ID against a live selfie, and Ask a Grand keeps only the result, not the photos. <strong>In this demo, nothing is uploaded</strong>: tapping Start just marks it done.</p>`;
  }
  function pledgeList(side) {
    const items = [...PLEDGE.both, ...(side === "grand" ? PLEDGE.grand : PLEDGE.family)];
    return `<ol class="pledge-list">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
  }
  function trustBadges(g) {
    if (g.verified) return `<button class="trust-line" data-act="whyVerified" data-id="${esc(g.id)}">${I.shield}<span class="trust-text"><span>ID verified, background checked and signed the pledge</span><span class="trust-more">What this means</span></span></button>`;
    return `<span class="trust-line pending">${I.shield}<span>ID verified. Background check in progress, usually 2 to 3 days.</span></span>`;
  }

  /* =====================================================================
     PAGES
     ===================================================================== */

  function pWelcome() {
    const sc = window.SCENE_PHOTOS || {};
    const g1 = sc.reading ? { name: "", photo: sc.reading.photo } : SAMPLE_GRANDS[0];
    const g2 = sc.cooking ? { name: "", photo: sc.cooking.photo } : SAMPLE_GRANDS[2];
    return `
    <section class="welcome">
      <div>
        <p class="hand-note">hi there, welcome in!</p>
        <h1>Book a Grand.</h1>
        <p class="lede">Storytellers, cooks, tutors, menders and good listeners, all 65 and older. Everyone on Ask a Grand verifies who they are, and every payment goes through the app.</p>
        <div class="role-buttons">
          <a class="role-btn primary" href="#/explore"><span><strong>I'm looking for a Grand</strong><span class="sub">For my family or me</span></span><span class="arrow">${I.arrow}</span></a>
          <a class="role-btn" href="#/join/grand/1"><span><strong>I'm 65 or older and have time to share</strong><span class="sub">Set up in about 10 minutes, one question at a time</span></span><span class="arrow">${I.arrow}</span></a>
          <a class="role-btn biz" href="#/business"><span><strong>I run a small business</strong><span class="sub">Hire 30+ years of experience: bookkeeping, hiring, operations</span></span><span class="arrow">${I.arrow}</span></a>
        </div>
        <p class="small muted" style="margin-top:18px">Free to join. <a href="#/safety">How we keep everyone safe</a>. Know someone who'd be a great Grand? <a href="#/invite">Invite them</a>.</p>
      </div>
      <div class="welcome-photos" aria-hidden="true">
        <figure>${photoHtml(g1, "")}</figure>
        <figure>${photoHtml(g2, "")}</figure>
      </div>
    </section>`;
  }

  /* ---------- Family join: about you, verify, pledge ---------- */
  function famDraft() {
    if (!S.famDraft) S.famDraft = { name: "", town: "", for: [], v: { id: false, selfie: false } };
    return S.famDraft;
  }
  function pJoinFamily(_, params) {
    const d = famDraft();
    const next = params.get("next");
    return `
    <div class="onboard">
      <a class="back-link" href="${next && next.startsWith("/book/") ? "#/grand/" + esc(next.split("/").pop()) : "#/explore"}">${I.back} Back</a>
      <h1>Before you book, a little about you.</h1>
      <p class="lede">Grands are trusting you too, so every family verifies who they are. It takes about three minutes, once.</p>
      <form id="familyForm" novalidate>
        <div class="field"><label for="fname">Your first name</label><input class="input" id="fname" autocomplete="given-name" value="${esc(d.name)}"></div>
        <div class="field"><label for="ftown">Your town or zip code</label><input class="input" id="ftown" autocomplete="address-level2" value="${esc(d.town)}"></div>
        <div class="field"><span class="label" id="forLbl">Who is it for?</span>
          <div class="choice-grid" role="group" aria-labelledby="forLbl">
            ${[["kids", "My kids", "Stories, homework, crafts"], ["parent", "My parent", "Company and conversation"], ["me", "Me", "Recipes, mentoring, advice"]].map(([v, t, s]) => `<button type="button" class="choice" data-act="toggleFor" data-v="${v}" aria-pressed="${d.for.includes(v)}"><span class="tick">${I.check}</span><span><strong>${t}</strong><span class="sub">${s}</span></span></button>`).join("")}
          </div>
        </div>
        <section class="panel" style="margin-bottom:22px">
          <h2>Verify it's you</h2>
          ${verifyBlock(d.v, "family")}
        </section>
        <section class="panel sage" style="margin-bottom:22px">
          <h2>The Ask a Grand pledge</h2>
          <p>Every family and every Grand signs the same promises. Grands see that you've signed.</p>
          ${pledgeList("family")}
          <label class="choice" style="margin-top:8px"><input type="checkbox" id="fpledge" style="width:26px;height:26px;accent-color:var(--bottle)"><span><strong>I sign the Ask a Grand pledge</strong></span></label>
        </section>
        <p class="error-text" id="ferr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">${next && next.startsWith("/book/") ? "Continue to booking" : "Done. Show me Grands"}</button>
        <button type="button" class="link-btn" data-act="verifyLater" style="display:block;margin:10px auto 0">Verify later. I'll just look around for now.</button>
        <p class="small muted" style="text-align:center;margin-top:4px">Your answers are saved on this device. You'll need to verify before you book or message.</p>
      </form>
    </div>`;
  }

  /* ---------- Grand join (8 steps) ---------- */
  const G_STEPS = 8;
  function draft() {
    if (!S.draft) S.draft = S.myGrand ? JSON.parse(JSON.stringify(S.myGrand)) : { name: "", lastInitial: "", town: "", birthYear: "", ageShow: "decade", services: [], modes: ["video"], days: [], times: [], payoutOk: false, tagline: "", about: "", photo: null, v: { id: false, selfie: false, background: false }, trusted: { name: "", phone: "" } };
    if (!S.draft.v) S.draft.v = { id: false, selfie: false, background: false };
    return S.draft;
  }
  let editMode = false;
  function stepShell(n, title, lede, body, nextLabel) {
    if (editMode) nextLabel = "Save changes";
    return `
    <div class="onboard">
      ${editMode ? `<a class="back-link" href="#/me">${I.back} Back to my profile</a>` : `<button type="button" class="back-link link-plain" data-act="gback" data-step="${n}">${I.back} Back</button>
      <div class="progress" aria-hidden="true">${Array.from({ length: G_STEPS }, (_, i) => `<span class="${i < n ? "on" : ""}"></span>`).join("")}</div>
      <p class="step-count">Step ${n} of ${G_STEPS}</p>`}
      <h1>${title}</h1>
      ${lede ? `<p class="lede">${lede}</p>` : ""}
      <form id="grandStep" data-step="${n}" novalidate>
        ${body}
        <p class="error-text" id="gerr" role="alert"></p>
        <div class="btn-row"><button class="btn btn-primary btn-block" type="submit">${nextLabel || "Next"}</button></div>
      </form>
      <p class="small muted" style="margin-top:16px">Your answers save as you go. You can stop and come back.</p>
    </div>`;
  }
  function pJoinGrand(n, params) {
    n = Number(n);
    editMode = !!(params && params.get("edit") && S.myGrand);
    if (editMode && !S.draft) S.draft = JSON.parse(JSON.stringify(S.myGrand));
    const d = draft();
    if (n === 1) return stepShell(1, "Hello. What should families call you?", "Most people use their first name and last initial. If you're helping someone else, please let them type and tap. Only the Grand can verify and publish their profile.", `
      <div class="field"><label for="gname">First name</label><input class="input" id="gname" autocomplete="given-name" value="${esc(d.name)}"></div>
      <div class="field"><label for="ginit">Last initial</label><input class="input" id="ginit" maxlength="1" style="max-width:120px" value="${esc(d.lastInitial)}"></div>
      <div class="field"><label for="gtown">Town and state</label><span class="hint">For example: Columbus, OH</span><input class="input" id="gtown" autocomplete="address-level2" value="${esc(d.town)}"></div>`);
    if (n === 2) {
      const y = new Date().getFullYear();
      return stepShell(2, "What year were you born?", "Ask a Grand is for people 65 and older. You choose how your age shows on your profile.", `
      <div class="field"><label for="gyear">Year of birth</label><span class="hint">Type 4 numbers, like 1952</span><input class="input" id="gyear" inputmode="numeric" maxlength="4" style="max-width:200px" value="${esc(d.birthYear)}" placeholder="${y - 70}"></div>
      <div class="field"><span class="label" id="agL">On my profile, show</span>
        <div class="choice-grid" role="radiogroup" aria-labelledby="agL">
          ${[["exact", "My age", "For example: 72"], ["decade", "Just the decade", "For example: In their 70s"]].map(([v, t, s]) => `<button type="button" role="radio" class="choice" data-act="ageShow" data-v="${v}" aria-checked="${d.ageShow === v}"><span class="tick">${I.check}</span><span><strong>${t}</strong><span class="sub">${s}</span></span></button>`).join("")}
        </div></div>`);
    }
    if (n === 3) return stepShell(3, "What would you like to share?", `Pick as many as you like and set your own price per hour. Put 0 to volunteer. For reference, workers 65 and older earned a median of $22 an hour in 2022 (Pew Research Center, 2023).`, `
      <h2 style="font-size:1.2rem;margin-top:8px">Share what you know</h2>
      <div class="svc-pick">${listed().filter((x) => !x.handy && !x.expert).map((s) => svcRow(s, d)).join("")}</div>
      <h2 style="font-size:1.2rem;margin-top:28px">Your work experience, for small businesses</h2>
      <p class="small muted" style="margin:-4px 0 10px">Small businesses pay for real know-how. Each shows what freelancers in that field usually charge. You'll add your work history and fixed-price projects on your profile.</p>
      <div class="svc-pick">${listed().filter((x) => x.expert).map((s) => svcRow(s, d)).join("")}</div>
      <h2 style="font-size:1.2rem;margin-top:28px">Handy help, within reason</h2>
      <p class="small muted" style="margin:-4px 0 10px">${HANDY_LIMITS.slice(0, 3).join(" ")} Jobs at a family's home always start with a free video hello.</p>
      <div class="svc-pick">${listed().filter((x) => x.handy).map((s) => svcRow(s, d)).join("")}</div>
      <div hidden>${SERVICES.filter(() => false).map((s) => {
        const on = d.services.find((x) => x.id === s.id);
        return `<div class="svc-row" data-on="${!!on}">
          <button type="button" class="choice" data-act="toggleSvc" data-id="${s.id}" aria-pressed="${!!on}"><span class="tick">${I.check}</span><span><strong>${s.name}</strong><span class="sub">${s.blurb}</span></span></button>
          ${on ? `<div class="svc-rate"><label for="rate-${s.id}">Price per hour $</label><input class="input" id="rate-${s.id}" data-rate="${s.id}" inputmode="numeric" value="${on.rate}"><span class="small muted" id="net-${s.id}">${on.rate > 0 ? `You receive ${usd(netOf(on.rate))} an hour` : "Free (volunteer)"}</span></div>` : ""}
        </div>`;
      }).join("")}</div>
      <p class="small muted" style="margin-top:12px">Ask a Grand keeps ${FEE_PCT} of paid sessions. It pays for ID checks, background checks and holding payments safely until after each session. Volunteer sessions have no fee.</p>`);
    if (n === 4) return stepShell(4, "How and when do you like to meet?", "Every first session is on video or somewhere public. Home visits are only ever at the family's home, after you've met.", `
      <div class="field"><span class="label" id="mLbl">Ways to meet</span>
        <div class="choice-grid" role="group" aria-labelledby="mLbl">${MODES.map((m) => `<button type="button" class="choice" data-act="toggleArr" data-key="modes" data-v="${m.id}" aria-pressed="${d.modes.includes(m.id)}"><span class="tick">${I.check}</span><span><strong>${m.name}</strong><span class="sub">${m.sub}</span></span></button>`).join("")}</div></div>
      <div class="field"><span class="label" id="dLbl">Days you're free</span>
        <div class="chips" role="group" aria-labelledby="dLbl">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x, i) => `<button type="button" class="chip" data-act="toggleArr" data-key="days" data-v="${i}" aria-pressed="${d.days.includes(i)}">${x}</button>`).join("")}</div></div>
      <div class="field"><span class="label" id="tLbl">Times of day</span>
        <div class="chips" role="group" aria-labelledby="tLbl">${TIMES.map((t) => `<button type="button" class="chip" data-act="toggleArr" data-key="times" data-v="${t.id}" aria-pressed="${d.times.includes(t.id)}">${t.name} (${t.slots[0]} to ${t.slots[t.slots.length - 1]})</button>`).join("")}</div></div>`);
    if (n === 5) {
      const allFree = d.services.length && d.services.every((s) => !(s.rate > 0));
      const ex = d.services.find((s) => s.rate > 0);
      return stepShell(5, "How you get paid", allFree ? "You're volunteering everything, so there's nothing to set up. Thank you." : "Families pay through Ask a Grand. We hold the payment until the session is done, then send it to your bank.", `
      ${allFree ? "" : `<div class="panel" style="margin-bottom:18px">
        <dl class="kv">
          <dt>A 1-hour session at</dt><dd>${usd(ex.rate)}</dd>
          <dt>Ask a Grand's ${FEE_PCT}</dt><dd>${usd(cents(ex.rate - netOf(ex.rate)))}</dd>
          <dt>You receive</dt><dd>${usd(netOf(ex.rate))}, paid to your bank within 2 business days after the family's 24-hour check</dd>
        </dl>
        <p style="margin:14px 0 0">${d.bank ? `<span class="verify-done">${I.check} Bank connected (demo)</span>` : `<button type="button" class="btn btn-ghost" data-act="connectBank">Connect your bank (demo)</button>`}</p>
        <p class="small muted" style="margin:12px 0 0">In the real app you connect your bank through our payment partner. You can also do this later. You never give your bank details to a family, and nobody at Ask a Grand will ever ask for them by phone.</p>
      </div>`}
      <div class="panel gold">
        <h3>Three rules that keep your money safe</h3>
        <ul class="safety-list">
          <li><strong>Only get paid through Ask a Grand.</strong> If someone offers cash, Venmo, Zelle or a check instead, say no and tell us.</li>
          <li><strong>Never send money to anyone.</strong> Not a refund, not a deposit, not a "fee to get paid". Ask a Grand never asks you to pay.</li>
          <li><strong>Never share a code or sign anything.</strong> No family will ever need a code from your phone, your bank details, or your signature.</li>
        </ul>
        <label class="choice" style="margin-top:6px"><input type="checkbox" id="gpayok" style="width:26px;height:26px;accent-color:var(--bottle)" ${d.payoutOk ? "checked" : ""}><span><strong>I understand</strong></span></label>
      </div>`);
    }
    if (n === 6) return stepShell(6, "Tell families a little about you.", "Write it the way you'd say it at the kitchen table. Tap a starter if you're not sure how to begin.", `
      <div class="field"><label for="gtag">One line about you</label><span class="hint">For example: "Retired nurse. I make a very good chicken soup."</span><input class="input" id="gtag" maxlength="90" value="${esc(d.tagline)}"></div>
      <div class="field"><label for="gabout">More about you</label>
        <div class="prompt-chips">${["I worked for many years as ", "My grandchildren call me ", "The thing I'm proudest of is ", "I'd love to teach someone "].map((p) => `<button type="button" data-act="starter" data-v="${esc(p)}">${esc(p.trim())}…</button>`).join("")}</div>
        <textarea class="input" id="gabout" maxlength="900">${esc(d.about)}</textarea></div>
      <div class="field"><span class="label">A photo of you (optional)</span>
        <div class="photo-drop">
          ${d.photo ? `<img src="${esc(d.photo)}" alt="Your photo">` : `<p class="muted" style="margin:0">A clear, smiling photo in good light helps families feel they know you.</p>`}
          <label class="btn btn-ghost" for="gphoto" style="cursor:pointer">${d.photo ? "Choose a different photo" : "Choose a photo"}</label>
          <input type="file" id="gphoto" accept="image/*" class="sr-only">
          ${d.photo ? `<button type="button" class="link-btn" data-act="removePhoto">Remove photo</button>` : ""}
        </div></div>`);
    if (n === 7) return stepShell(7, "Verify it's you.", "Every Grand and every family does this. It's how families know you're you, and how you know they are.", `
      ${verifyBlock(d.v, "grand")}`);
    if (n === 8) {
      const preview = { ...d, id: "preview", age: ageFrom(d.birthYear), verified: false };
      return stepShell(8, "Last step: someone who looks out for you, and the pledge.", "Add a family member or friend. They'll get a text copy of every session you say yes to, so someone always knows where you'll be. You can skip this.", `
      <div class="two-col">
        <div class="field"><label for="tname">Their name</label><input class="input" id="tname" value="${esc(d.trusted.name)}"></div>
        <div class="field"><label for="tphone">Their phone number</label><span class="hint">Any format is fine</span><input class="input" id="tphone" inputmode="tel" autocomplete="tel" value="${esc(d.trusted.phone)}"></div>
      </div>
      <section class="panel sage" style="margin:6px 0 22px">
        <h2>The Ask a Grand pledge</h2>
        <p>Every Grand and every family signs these promises.</p>
        ${pledgeList("grand")}
        <label class="choice"><input type="checkbox" id="gpledge" style="width:26px;height:26px;accent-color:var(--bottle)"><span><strong>I sign the Ask a Grand pledge</strong></span></label>
      </section>
      <h2>Here's how families will see you</h2>
      <div style="max-width:340px;margin-bottom:10px">${grandCard(preview, true)}</div>`, "Publish my profile");
    }
    return "";
  }
  function svcRow(s, d) {
    const on = d.services.find((x) => x.id === s.id);
    return `<div class="svc-row" data-on="${!!on}">
      <button type="button" class="choice" data-act="toggleSvc" data-id="${s.id}" aria-pressed="${!!on}"><span class="tick">${I.check}</span><span><strong>${s.name}</strong><span class="sub">${s.blurb}${s.range ? ` Usually $${s.range[0]} to $${s.range[1]} an hour.` : ""}${s.licensed ? " Needs an active license or IRS preparer number." : ""}</span></span></button>
      ${on ? `<div class="svc-rate"><label for="rate-${s.id}">Price per hour $</label><input class="input" id="rate-${s.id}" data-rate="${s.id}" inputmode="numeric" value="${on.rate}"><span class="small muted" id="net-${s.id}">${on.rate > 0 ? `You receive ${usd(netOf(on.rate))} an hour` : "Free (volunteer)"}</span></div>` : ""}
    </div>`;
  }
  const ageFrom = (y) => { y = Number(y); return y ? new Date().getFullYear() - y : ""; };

  /* ---------- Grand card ---------- */
  function grandCard(g, static_) {
    const bizView = filters.side === "business" && isExpert(g) && !g.mine;
    const shown = g.mine || static_ ? g.services : bizView ? bizSvcs(g) : famSvcs(g);
    const rate = lowest(shown);
    const pkgFrom = bizView && g.packages && g.packages.length ? Math.min(...g.packages.map((p) => p.price)) : 0;
    const tag = g.sample ? `<span class="sample-tag">Sample profile</span>` : g.mine ? `<span class="sample-tag">You</span>` : "";
    const inner = `
      <div class="gc-photo">${photoHtml(g, "")}${tag}</div>
      <div class="gc-body">
        <div class="gc-name">${esc(g.name)}${g.lastInitial ? " " + esc(g.lastInitial) + "." : ""}</div>
        <div class="gc-meta">${g.age ? esc(ageLabel(g)) + " · " : ""}${esc(g.town || "")}</div>
        ${bizView && g.work && g.work[0] ? `<p class="gc-work">${esc(g.work[0].role)}, ${esc(g.work[0].years)}</p>` : ""}
        <p class="gc-tagline">${esc(bizView && g.bizTagline ? g.bizTagline : g.tagline || "")}</p>
        <div class="chips" style="gap:6px">${shown.slice(0, 3).map((s) => `<span class="tag">${esc(svc(s.id).short)}</span>`).join("")}</div>
        <div class="gc-foot">
          <span class="rate">${rate ? `From $${rate}<span class="per"> /hr</span>` : "Volunteers free"}${pkgFrom ? `<span class="per" style="display:block">Projects from $${pkgFrom}</span>` : ""}</span>
          ${g.verified ? `<span class="verified">${I.shield} Verified</span>` : ""}
        </div>
      </div>`;
    return static_ ? `<div class="grand-card">${inner}</div>` : `<a class="grand-card" href="#/grand/${esc(g.id)}" aria-label="${esc(g.name)}, ${esc(ageLabel(g))}, ${esc(g.town)}. ${esc(g.tagline)}">${inner}</a>`;
  }

  /* ---------- Explore ---------- */
  function filteredGrands() {
    const q = filters.q.trim().toLowerCase();
    return allGrands().filter((g) => {
      if (g.mine) return false;
      if (filters.side === "business" ? !isExpert(g) : !famSvcs(g).length) return false;
      if (filters.cat === "handy-any") { if (!g.services.some((s) => svc(s.id).handy)) return false; }
      else if (filters.cat !== "all" && !g.services.some((s) => s.id === filters.cat)) return false;
      if (filters.video && !g.modes.includes("video")) return false;
      if (filters.inperson && !g.modes.some((m) => m === "public" || m === "familyHome")) return false;
      if (filters.free && !g.services.some((s) => !(s.rate > 0))) return false;
      if (q) {
        const hay = [g.name, g.town, g.tagline, g.bizTagline || "", g.about, ...(g.work || []).map((w) => w.role), ...g.services.map((s) => svc(s.id).name)].join(" ").toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }
  function pExplore() {
    const name = S.user && !isGrand() && S.user.name;
    const biz = filters.side === "business";
    const list = filteredGrands();
    return `
      <div class="explore-head">
        <div>
          <p class="hand-note">${biz ? "decades of know-how, by the hour" : "who's free this week?"}</p>
          <h1>${name ? `${greeting()}, ${esc(name)}.` : biz ? "Hire experience." : "Find a Grand."}</h1>
          <p class="lede" style="margin:0">${biz ? "A CPA, a print-shop owner, a plant supervisor, a head concierge. Book an hour, or order a fixed-price project with a clear result." : "Who would you like to spend an hour with? Video Grands can meet you anywhere."}</p>
        </div>
        <div class="seg side-seg" role="group" aria-label="Help for">
          <button data-act="side" data-v="family" aria-pressed="${!biz}">For me and my family</button>
          <button data-act="side" data-v="business" aria-pressed="${biz}">For my business</button>
        </div>
        <div class="search"><label for="q" class="sr-only">Search Grands</label>${I.search}<input class="input" id="q" type="search" placeholder="${biz ? "Try 'payroll', 'pricing' or 'layout'" : "Try 'stories', 'Spanish' or 'pie'"}" value="${esc(filters.q)}"></div>
        <div class="chips scroll" role="group" aria-label="What kind of help">
          <button class="chip" data-act="cat" data-v="all" aria-pressed="${filters.cat === "all"}">Everything</button>
          ${biz ? "" : `<button class="chip" data-act="cat" data-v="handy-any" aria-pressed="${filters.cat === "handy-any"}">Handy help</button>`}
          ${(biz ? listed().filter((s) => s.expert) : listed().filter((s) => !s.expert)).map((s) => `<button class="chip" data-act="cat" data-v="${s.id}" aria-pressed="${filters.cat === s.id}">${s.short}</button>`).join("")}
        </div>
        <div class="filters" role="group" aria-label="Filters">
          <button class="chip" data-act="flt" data-v="video" aria-pressed="${filters.video}">Video</button>
          <button class="chip" data-act="flt" data-v="inperson" aria-pressed="${filters.inperson}">In person</button>
          ${biz ? "" : `<button class="chip" data-act="flt" data-v="free" aria-pressed="${filters.free}">Free sessions</button>`}
        </div>
      </div>
      ${!biz && filters.cat === "all" && !filters.q && !filters.video && !filters.inperson && !filters.free ? grandOfWeek() : ""}
      <p class="result-count" aria-live="polite">${list.length} ${biz ? (list.length === 1 ? "expert" : "experts") : list.length === 1 ? "Grand" : "Grands"}${filters.cat === "handy-any" ? " for handy help" : filters.cat !== "all" ? " for " + esc(svc(filters.cat).name.toLowerCase()) : ""}. These are sample profiles for the demo.</p>
      ${list.length ? `<div class="grand-grid">${list.map((g) => grandCard(g)).join("")}</div>` : `<div class="empty"><h2>No Grands match that yet.</h2><p>Try a different word, or clear the filters.</p><button class="btn btn-ghost" data-act="clearFilters">Clear filters</button></div>`}
      ${biz ? `<section class="panel gold" style="margin-top:28px"><h2>How Ask a Grand for business works</h2><ul class="safety-list"><li>Every expert verifies their ID and their work history. Licenses are checked before they show.</li><li>Pay by the hour, or order a project with a fixed price and a clear result.</li><li>You pay through Ask a Grand when the work is done. It's held 24 hours so you can raise a problem.</li><li>Want free advice instead? <a href="https://www.score.org" target="_blank" rel="noopener">SCORE</a> has volunteer mentors. Grands do the work with you.</li></ul><details class="limits-fold" style="margin-top:6px"><summary>What experts don't do here</summary><ul class="safety-list">${EXPERT_RULES.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details></section>` : ""}
      ${photoCredits()}`;
  }
  function weekNumber(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
  function grandOfWeek() {
    const pool = SAMPLE_GRANDS.filter((g) => g.photo && g.quote);
    if (!pool.length) return "";
    const g = pool[weekNumber(new Date()) % pool.length];
    return `<section class="gotw" aria-labelledby="gotwH">
      <div class="gotw-photo">${photoHtml(g, "")}${g.sample ? '<span class="sample-tag">Sample profile</span>' : ""}</div>
      <div class="gotw-body">
        <p class="hand-note">Grand of the week</p>
        <h2 id="gotwH">${esc(g.name)}, ${esc(ageLabel(g))}</h2>
        <p class="muted" style="margin:0 0 8px">${esc(g.town)} · ${(g.services || []).slice(0, 2).map((s) => esc(svc(s.id).short)).join(" and ")}</p>
        <p class="quote">“${esc(g.quote)}”</p>
        <a class="btn btn-primary" href="#/grand/${esc(g.id)}">Meet ${esc(g.name)}</a>
      </div>
    </section>`;
  }
  function photoCredits() {
    const c = SAMPLE_GRANDS.filter((g) => g.credit);
    if (!c.length) return "";
    return `<p class="footer-note">Sample profiles are fictional. Photos are placeholders from Unsplash: ${c.map((g) => `${esc(g.name)} by <a href="${esc(g.credit.url)}" target="_blank" rel="noopener">${esc(g.credit.by)}</a>`).join(", ")}.</p>`;
  }

  /* ---------- Grand profile ---------- */
  function pGrand(id) {
    const g = grandById(id);
    if (!g) return `<div class="empty"><h1>We couldn't find that Grand.</h1><p><a href="#/explore">Back to all Grands</a></p></div>`;
    const fav = S.favorites.includes(g.id);
    const reviews = reviewsFor(g);
    const canBook = !g.mine && !isGrand();
    const bizView = isExpert(g) && (isBiz() || filters.side === "business");
    const bookPath = "/book/" + g.id + (bizView ? "?svc=" + bizSvcs(g)[0].id : "");
    const bookHref = S.user ? "#" + bookPath : (bizView ? "#/join/business?next=" : "#/join/family?next=") + encodeURIComponent(bookPath);
    const days = (cls) => `<div class="panel ${cls}" style="margin-top:14px"><h3>When ${esc(g.name)} is free</h3><div class="days">${["S", "M", "T", "W", "T", "F", "S"].map((x, i) => `<div class="day ${g.days.includes(i) ? "on" : ""}" aria-label="${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i]}: ${g.days.includes(i) ? "free" : "not free"}">${x}</div>`).join("")}</div><p class="small muted" style="margin:10px 0 0">${g.times.map((t) => period(t).name + "s").join(" and ")}</p></div>`;
    return `
    <a class="back-link" href="#/explore">${I.back} All Grands</a>
    <article class="profile">
      <div class="profile-aside">
        <div class="profile-photo">${photoHtml(g)}${g.sample ? '<span class="sample-tag">Sample profile</span>' : ""}</div>
        ${g.credit ? `<p class="credit">Placeholder photo: <a href="${esc(g.credit.url)}" target="_blank" rel="noopener">${esc(g.credit.by)} on Unsplash</a></p>` : ""}
        ${days("only-desk")}
      </div>
      <div>
        <h1>${esc(g.name)}${g.lastInitial ? " " + esc(g.lastInitial) + "." : ""}</h1>
        <p class="muted" style="font-size:1.05rem">${esc(ageLabel(g))} · ${esc(g.town)}${g.sessions ? ` · ${g.sessions} sessions${g.sample ? " (sample)" : ""}` : ""}</p>
        <div class="chips" style="gap:8px">${trustBadges(g)}</div>
        ${g.quote ? `<p class="hand-note" style="margin-top:14px">a note from ${esc(g.name)}</p><p class="quote" style="margin-top:0">“${esc(g.quote)}”</p>` : ""}
        <p>${esc(g.about)}</p>
        ${bizView ? expertBlock(g, bizView) : ""}
        ${famSvcs(g).length ? `<section class="panel" style="margin-top:20px">
          <h2>${bizView ? "For families" : `What ${esc(g.name)} offers`}</h2>
          <ul class="svc-list">${famSvcs(g).map((s) => `<li><span><strong>${esc(svc(s.id).name)}</strong><br><span class="small muted">${esc(svc(s.id).blurb)}</span></span><span class="rate" style="white-space:nowrap;text-align:right">${s.rate > 0 ? "$" + s.rate + '<span class="per"> /hr</span><br><span class="per">30 min: ' + usd(priceFor(s.rate, 30)) + "</span>" : "Free"}</span></li>`).join("")}</ul>
        </section>` : ""}
        ${isExpert(g) && !bizView ? expertBlock(g, bizView) : ""}
        ${g.services.some((s) => svc(s.id).handy) ? limitsPanel() : ""}
        <section class="panel sage">
          <h3>Meeting and paying</h3>
          <dl class="kv">
            <dt>Meets by</dt><dd>${g.modes.map((m) => mode(m).name).join(", ")}</dd>
            <dt>Paying</dt><dd>${minRate(g) ? "Through Ask a Grand, after the session or project" : "Volunteers, no payment"}</dd>
            <dt>Time zone</dt><dd>${esc(tzName(g))}</dd>
          </dl>
        </section>
        ${days("only-mob")}
        ${canBook ? `<div class="btn-row sticky-cta">
          <a class="btn btn-primary" style="flex:1" href="${bookHref}">${bizView ? "Book an hour" : `Request<span class="hide-mob">&nbsp;a session</span>`}</a>
          <a class="btn btn-ghost" href="${S.user ? "#/messages/new?to=" + esc(g.id) : "#/join/family?next=" + encodeURIComponent("/grand/" + g.id)}">Message</a>
          <button class="btn btn-ghost" data-act="fav" data-id="${esc(g.id)}" aria-pressed="${fav}" aria-label="${fav ? "Remove from saved" : "Save " + esc(g.name)}" style="padding:0 18px;color:${fav ? "var(--danger)" : "inherit"}"><span style="width:24px;height:24px;display:inline-block">${fav ? I.heartFull : I.heart}</span></button>
        </div>` : g.mine ? `<div class="btn-row"><a class="btn btn-primary" href="#/me">Change my profile</a><a class="btn btn-ghost" href="#/flyer">${I.print} Print my flyer</a></div>` : ""}
        <section class="section">
          <div class="section-head"><h2>Thank-you notes</h2>${reviews.length ? `<span class="stars" aria-label="Average ${avgStars(g)} out of 5">${I.star}<span class="avg">${avgStars(g)}</span><span class="muted small" style="margin-left:4px">from ${reviews.length} ${reviews.length === 1 ? "note" : "notes"}</span></span>` : ""}</div>
          ${reviews.length ? `<div class="notes">${reviews.map((r) => `<figure class="note-card">${r.photo ? `<img src="${esc(r.photo)}" alt="Photo from the session, shared by ${esc(r.by.split(",")[0])}">` : ""}<div class="stars" role="img" aria-label="${r.stars} out of 5">${I.star.repeat(r.stars)}</div><blockquote>${esc(r.text)}</blockquote><figcaption><span class="hand-note green">from ${esc(r.by.split(",")[0])}</span>${g.sample && !r.mine ? `<span class="small muted"> sample note</span>` : ""}</figcaption></figure>`).join("")}</div>` : `<p class="muted">No notes yet.</p>`}
        </section>
        <button class="link-btn" data-act="report" data-id="${esc(g.id)}" style="color:var(--muted)">Report a concern about ${esc(g.name)}</button>
      </div>
    </article>`;
  }

  function expertBlock(g, bizView) {
    const reviews = reviewsFor(g).filter((r) => r.skill);
    const bySkill = bizSvcs(g).map((s) => { const rs = reviews.filter((r) => r.skill === s.id); return rs.length ? { s, n: rs.length, avg: (rs.reduce((a, r) => a + r.stars, 0) / rs.length).toFixed(1) } : null; }).filter(Boolean);
    const orderHref = (p) => { const path = "/order/" + g.id + "?p=" + p.id; return S.user ? "#" + path : "#/join/business?next=" + encodeURIComponent(path); };
    return `
      <section class="panel expert" style="margin-top:20px">
        <p class="hand-note green" style="margin:0">for businesses</p>
        <h2>${esc(g.bizTagline || "Experience")}</h2>
        <h3>Work history</h3>
        <ol class="work-list">${(g.work || []).map((w) => `<li><strong>${esc(w.role)}</strong><span>${esc(w.where)}</span><span class="muted">${esc(w.years)}</span></li>`).join("")}</ol>
        ${g.licenses && g.licenses.length ? `<h3>Licenses</h3><ul class="license-list">${g.licenses.map((l) => `<li>${I.shield}<span><strong>${esc(l.name)}</strong><span class="muted"> · ${esc(l.status)}${l.checking ? ", being checked" : ", checked by Ask a Grand"}${g.sample ? " (sample)" : ""}</span></span></li>`).join("")}</ul>` : ""}
        <h3>By the hour</h3>
        <ul class="svc-list">${bizSvcs(g).map((s) => `<li><span><strong>${esc(svc(s.id).name)}</strong><br><span class="small muted">${esc(svc(s.id).blurb)}</span></span><span class="rate" style="white-space:nowrap;text-align:right">$${s.rate}<span class="per"> /hr</span></span></li>`).join("")}</ul>
        ${bySkill.length ? `<p class="small" style="margin:10px 0 0"><strong>Rated by businesses:</strong> ${bySkill.map((x) => `${esc(svc(x.s.id).short)} ${x.avg} ★ (${x.n})`).join(" · ")}</p>` : ""}
      </section>
      ${g.packages && g.packages.length ? `<section class="section" style="margin-top:8px">
        <h2>Fixed-price projects</h2>
        <p class="muted" style="margin-top:-6px">One price, a clear result, paid when you accept the work.</p>
        <div class="pkg-grid">${g.packages.map((p) => `<article class="pkg">
          <span class="tag">${esc(svc(p.svc).short)}</span>
          <h3>${esc(p.title)}</h3>
          <p class="pkg-price">${usd(p.price)} <span class="per">· ready in ${p.days} days</span></p>
          <ul>${p.includes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          ${g.mine || isGrand() ? "" : `<a class="btn btn-primary btn-block" href="${orderHref(p)}">Order this project</a>`}
        </article>`).join("")}</div>
      </section>` : ""}`;
  }

  /* ---------- Small-business sign-up ---------- */
  function pBizEntry() { filters.side = "business"; filters.cat = "all"; setTimeout(() => location.replace("#/explore"), 0); return pExplore(); }
  function pJoinBusiness(_, params) {
    const d = famDraft(); d.biz = d.biz || { name: "", kind: "", size: "" };
    return `
    <div class="onboard">
      <a class="back-link" href="#/explore">${I.back} Back</a>
      <p class="hand-note">nice to meet you</p>
      <h1>Tell us about your business.</h1>
      <p class="lede">Grands are trusting you too, so every business owner verifies who they are. It takes about three minutes, once.</p>
      <form id="businessForm" novalidate>
        <div class="field"><label for="bzname">Business name</label><input class="input" id="bzname" autocomplete="organization" value="${esc(d.biz.name)}"></div>
        <div class="field"><label for="bzme">Your first name</label><input class="input" id="bzme" autocomplete="given-name" value="${esc(d.name)}"></div>
        <div class="field"><label for="bztown">Town or zip code</label><input class="input" id="bztown" autocomplete="address-level2" value="${esc(d.town)}"></div>
        <div class="field"><span class="label" id="bzkL">What kind of business?</span>
          <div class="chips" role="radiogroup" aria-labelledby="bzkL">${["Shop or retail", "Food or café", "Services", "Trades or workshop", "Online", "Something else"].map((k) => `<button type="button" role="radio" class="chip" data-act="bizPick" data-k="kind" data-v="${k}" aria-pressed="${d.biz.kind === k}" aria-checked="${d.biz.kind === k}">${k}</button>`).join("")}</div></div>
        <div class="field"><span class="label" id="bzsL">How many people work there?</span>
          <div class="chips" role="radiogroup" aria-labelledby="bzsL">${["Just me", "2 to 10", "11 to 50", "More than 50"].map((k) => `<button type="button" role="radio" class="chip" data-act="bizPick" data-k="size" data-v="${k}" aria-pressed="${d.biz.size === k}" aria-checked="${d.biz.size === k}">${k}</button>`).join("")}</div></div>
        <section class="panel" style="margin-bottom:22px"><h2>Verify it's you</h2>${verifyBlock(d.v, "family")}</section>
        <section class="panel sage" style="margin-bottom:22px">
          <h2>The Ask a Grand pledge</h2>
          ${pledgeList("family")}
          <label class="choice" style="margin-top:8px"><input type="checkbox" id="bzpledge" style="width:26px;height:26px;accent-color:var(--bottle)"><span><strong>I sign the Ask a Grand pledge</strong></span></label>
        </section>
        <p class="error-text" id="bzerr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">${params.get("next") ? "Continue" : "Done. Show me experts"}</button>
      </form>
    </div>`;
  }

  /* ---------- Order a fixed-price project ---------- */
  let orderDraft = { key: "", brief: "", link: "" };
  document.addEventListener("input", (e) => { if (e.target.id === "obrief") orderDraft.brief = e.target.value; if (e.target.id === "olink") orderDraft.link = e.target.value; });
  function pOrder(gid, params) {
    const g = grandById(gid); const p = g && (g.packages || []).find((x) => x.id === params.get("p"));
    if (!g || !p) return `<div class="empty"><h1>We couldn't find that project.</h1><p><a href="#/explore">Back to experts</a></p></div>`;
    const card = S.user.card; const due = new Date(Date.now() + p.days * 86400000);
    if (orderDraft.key !== gid + "/" + p.id) orderDraft = { key: gid + "/" + p.id, brief: "", link: "" };
    return `
    <a class="back-link" href="#/grand/${esc(g.id)}">${I.back} ${esc(g.name)}'s profile</a>
    <h1>${esc(p.title)}</h1>
    <div class="booking-layout">
      <form id="orderForm" data-gid="${esc(g.id)}" data-p="${esc(p.id)}" novalidate>
        <section class="panel sage" style="margin-bottom:22px"><h2 style="font-size:1.25rem">What you get</h2><ul class="safety-list">${p.includes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
        <div class="field"><label for="obrief">Tell ${esc(g.name)} about your business and what you need</label><span class="hint">What you sell, how long you've been open, and what's not working. A few sentences is plenty.</span>
          <textarea class="input" id="obrief" maxlength="1200" rows="5" style="min-height:130px">${esc(orderDraft.brief)}</textarea></div>
        <div class="field"><label for="olink">A link to share (optional)</label><span class="hint">Your website, or a shared folder with the files ${esc(g.name)} will need. Never send passwords.</span><input class="input" id="olink" inputmode="url" placeholder="https://" value="${esc(orderDraft.link)}"></div>
        <div class="field"><span class="label">Payment</span>
          ${card ? `<div class="pay-card">${I.lock}<span><strong>${esc(card.label)}</strong><span class="sub">Nothing is charged until you accept the work.</span></span><button type="button" class="link-btn" data-act="removeCard">Change</button></div>`
                 : `<button type="button" class="btn btn-ghost btn-block" data-act="addCard">${I.lock} Add a card (demo, no real charge)</button>`}</div>
        <p class="error-text" id="oerr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">Send order to ${esc(g.name)} · ${usd(p.price)}</button>
      </form>
      <aside class="booking-summary panel">
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px"><div style="width:64px;height:64px;border-radius:50%;overflow:hidden;flex:none">${photoHtml(g, "")}</div><div><strong style="font-size:1.1rem">${esc(g.name)}</strong><br><span class="small muted">${esc((g.work && g.work[0] && g.work[0].role) || g.town)}</span></div></div>
        <dl class="kv"><dt>Price</dt><dd>${usd(p.price)}, fixed</dd><dt>Ready by</dt><dd>${fmtDate(isoDay(due))}</dd><dt>Starts</dt><dd>When ${esc(g.name)} says yes</dd></dl>
        <p class="small muted" style="margin:14px 0 0">You pay through Ask a Grand when you accept the finished work. It's held 24 hours in case something's wrong. Cancel free before ${esc(g.name)} starts.</p>
      </aside>
    </div>`;
  }

  function limitsPanel() {
    return `<section class="panel gold limits"><h3>Handy help, within reason</h3><p class="small" style="margin:0 0 8px">Grands help with small jobs. To keep everyone safe, these are never part of a booking:</p><ul class="safety-list">${HANDY_LIMITS.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`;
  }

  /* ---------- Book ---------- */
  let notePhoto = null;
  document.addEventListener("change", (e) => {
    if (e.target.id !== "rphoto" || !e.target.files || !e.target.files[0]) return;
    const f = e.target.files[0]; const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => {
      const max = 900, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      notePhoto = c.toDataURL("image/jpeg", 0.72);
      const pv = document.getElementById("rpreview");
      if (pv) pv.innerHTML = `<img src="${notePhoto}" alt="Your chosen photo"><button type="button" class="link-btn" data-act="clearNotePhoto">Remove photo</button>`;
    };
    img.onerror = () => { URL.revokeObjectURL(url); const er = document.getElementById("rerr"); if (er) er.textContent = "That photo couldn't be opened. Try a different one."; };
    img.src = url;
  });
  let bookState = {};
  function pBook(id, params) {
    const g = grandById(id);
    if (!g) return `<div class="empty"><h1>We couldn't find that Grand.</h1></div>`;
    const slots = g.times.flatMap((t) => period(t).slots);
    const firstDay = nextDays(14).find((d) => g.days.includes(d.getDay()));
    const bookList = isBiz() && isExpert(g) ? bizSvcs(g) : famSvcs(g).length ? famSvcs(g) : g.services;
    if (!bookState.grandId || bookState.grandId !== id) bookState = { grandId: id, service: params.get("svc") || bookList[0].id, mins: 60, mode: null, date: firstDay ? isoDay(firstDay) : null, slot: slots[0] || null, note: "", agree: false, who: (S.user.for || []).length === 1 && S.user.for[0] === "parent" ? "other" : "me" };
    const b = bookState;
    const met = hadSessionWith(g.id, b.who === "other" ? personKey({ name: b.ofn }) : "me");
    const hello = b.service === "hello";
    const s = hello ? { id: "hello", rate: 0 } : (g.services.find((x) => x.id === b.service) || g.services[0]);
    const atHome = !!svc(s.id).atHome;
    const modeOpts = hello ? ["video"] : atHome ? ["familyHome"] : g.modes;
    if (!b.mode || !modeOpts.includes(b.mode) || (b.mode === "familyHome" && !met)) b.mode = modeOpts.find((m) => m !== "familyHome" || met) || modeOpts[0];
    if (hello) b.mins = 15; else if (b.mins === 15) b.mins = 60;
    if (!hello && !svc(s.id).handy && b.mins > 60) b.mins = 60;
    if (!hello && svc(s.id).handy && b.mins < 60) b.mins = 60;
    const price = priceFor(s.rate || 0, b.mins);
    const card = S.user.card;
    const kids = (S.user.for || []).includes("kids");
    const needHello = atHome && !met;
    return `
    <a class="back-link" href="#/grand/${esc(g.id)}">${I.back} ${esc(g.name)}'s profile</a>
    <h1>Request a session with ${esc(g.name)}</h1>
    <div class="booking-layout">
      <form id="bookForm" novalidate>
        ${isExpertSvc(b.service) ? "" : `<div class="field"><span class="label" id="bwL">Who is this for?</span>
          <div class="chips" role="radiogroup" aria-labelledby="bwL">
            <button type="button" role="radio" class="chip" data-act="bset" data-k="who" data-v="me" aria-pressed="${b.who !== "other"}" aria-checked="${b.who !== "other"}">Me, or my kids with me</button>
            <button type="button" role="radio" class="chip" data-act="bset" data-k="who" data-v="other" aria-pressed="${b.who === "other"}" aria-checked="${b.who === "other"}">Someone else, like a parent</button>
          </div></div>`}
        ${b.who === "other" ? `<div class="panel sage" style="margin-bottom:22px">
          <p style="margin-top:0">We'll send them a short text that names you: "${esc(S.user.name)} asked if you'd like ${esc(svc(s.id).name.toLowerCase())} with ${esc(g.name)}. Reply YES or NO." There are no links and nothing to pay. <strong>Nothing is booked unless they say yes.</strong></p>
          <p>Then they verify their ID and sign the pledge inside the Ask a Grand app, with you beside them if they like. No smartphone? They can verify in person at a partner library (pilot). ${esc(g.name)} will talk with them, not about them.</p>
          <div class="two-col">
            <div class="field"><label for="ofn">Their first name</label><input class="input" id="ofn" value="${esc(b.ofn || "")}"></div>
            <div class="field"><label for="orel">They are my</label><input class="input" id="orel" placeholder="Dad, mom, aunt, neighbor" value="${esc(b.orel || "")}"></div>
          </div>
          <div class="field" style="margin-bottom:0"><label for="ophone">Their phone number</label><input class="input" id="ophone" inputmode="tel" value="${esc(b.ophone || "")}"></div>
        </div>` : ""}
        <div class="field"><span class="label" id="bsL">What would you like?</span>
          <div class="chips" role="radiogroup" aria-labelledby="bsL">${bookList.map((x) => `<button type="button" role="radio" class="chip" data-act="bset" data-k="service" data-v="${x.id}" aria-pressed="${b.service === x.id}" aria-checked="${b.service === x.id}">${esc(svc(x.id).name)} <span class="chip-sub">${x.rate > 0 ? "$" + x.rate + "/hr" : "free"}</span></button>`).join("")}
          ${hello ? `<button type="button" role="radio" class="chip" aria-pressed="true" aria-checked="true">Video hello <span class="chip-sub">15 min, free</span></button>` : ""}</div>
          ${atHome && !hello ? `<span class="hint" style="margin-top:8px">This happens at ${b.who === "other" ? "their" : "your"} home.</span>` : ""}</div>
        ${needHello ? `<div class="panel blush" style="margin-bottom:22px"><p style="margin:0 0 12px"><strong>First, a free 15-minute video hello.</strong> Because this happens at ${b.who === "other" ? "their" : "your"} home, ${b.who === "other" ? "they meet" : "you meet"} ${esc(g.name)} on video first. After that, you can book the job.</p><button type="button" class="btn btn-primary" data-act="bookHello">Book a free video hello</button></div>` : ""}
        ${s.id === "pets" || s.id === "housesit" ? `<p class="hint" style="margin:-8px 0 18px">Away for a few days? Book one visit per day. Hand over keys at the video hello or leave them in a lockbox. Never mail keys.</p>` : ""}
        ${svc(s.id).handy ? `<details class="limits-fold"><summary>What Grands won't do on a handy job</summary><ul class="safety-list">${HANDY_LIMITS.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>` : ""}
        <div class="field-row">
          ${hello ? "" : `<div class="field"><span class="label" id="bdurL">How long?</span>
            <div class="chips" role="radiogroup" aria-labelledby="bdurL">${(svc(s.id).handy ? [60, 120, 180] : DURATIONS).map((m) => `<button type="button" role="radio" class="chip" data-act="bset" data-k="mins" data-v="${m}" aria-pressed="${b.mins === m}" aria-checked="${b.mins === m}">${m === 60 ? "1 hour" : m > 60 ? m / 60 + " hours" : m + " min"}${s.rate > 0 ? ` <span class="chip-sub">${usd(priceFor(s.rate, m))}</span>` : ""}</button>`).join("")}</div></div>`}
          <div class="field"><span class="label" id="bmL">How will you meet?</span>
            <div class="chips" role="radiogroup" aria-labelledby="bmL">${modeOpts.map((m) => { const locked = m === "familyHome" && !met; return `<button type="button" role="radio" class="chip" data-act="bset" data-k="mode" data-v="${m}" aria-pressed="${b.mode === m}" aria-checked="${b.mode === m}" ${locked ? "disabled" : ""}>${mode(m).name}</button>`; }).join("")}</div>
            <span class="hint" style="margin-top:8px">${modeOpts.includes("familyHome") && !met ? "Home visits open after a first session or video hello. " : ""}${esc(mode(b.mode).sub)}</span></div>
        </div>
        <div class="field"><span class="label" id="bdL">Pick a day</span>
          <div class="chips scroll" role="radiogroup" aria-labelledby="bdL">${nextDays(21).filter((d) => g.days.includes(d.getDay())).slice(0, 8).map((d) => { const iso = isoDay(d); return `<button type="button" role="radio" class="date-btn" data-act="bset" data-k="date" data-v="${iso}" aria-pressed="${b.date === iso}" aria-checked="${b.date === iso}" aria-label="${fmtDate(iso)}"><span class="dow">${d.toLocaleDateString("en-US", { weekday: "short" })}</span><span class="dnum">${d.getDate()}</span><span class="dow">${d.toLocaleDateString("en-US", { month: "short" })}</span></button>`; }).join("")}</div>
          <span class="hint" style="margin-top:8px">Only the days ${esc(g.name)} is free are shown.</span></div>
        <div class="field"><span class="label" id="btL">Pick a time</span><span class="hint">${esc(g.name)}'s time zone (${esc(tzName(g))})${slots.some((t) => localSlot(t, g)) ? ", with your time in brackets" : ""}.</span>
          <div class="chips" role="radiogroup" aria-labelledby="btL">${slots.map((t) => `<button type="button" role="radio" class="chip" data-act="bset" data-k="slot" data-v="${t}" aria-pressed="${b.slot === t}" aria-checked="${b.slot === t}">${t}${localSlot(t, g) ? ` <span class="slot-local">(${localSlot(t, g)})</span>` : ""}</button>`).join("")}</div></div>
        <div class="field"><label for="bnote">${isExpertSvc(b.service) ? `Tell ${esc(g.name)} about your business` : `Say hello to ${esc(g.name)}`}</label><span class="hint">${isExpertSvc(b.service) ? "What you sell, and what you'd like to get done in this hour." : b.who === "other" ? "Write it as if they'll read it, because they will. What do they enjoy?" : "Who is it for, and what are you hoping for? A sentence or two is plenty."}</span>
          <textarea class="input" id="bnote" maxlength="600" rows="3" style="min-height:96px">${esc(b.note)}</textarea></div>
        ${s.rate > 0 ? `<div class="field"><span class="label">Payment</span>
          ${card ? `<div class="pay-card">${I.lock}<span><strong>${esc(card.label)}</strong><span class="sub">Nothing is charged until after the session.</span></span><button type="button" class="link-btn" data-act="removeCard">Change</button></div>`
                 : `<button type="button" class="btn btn-ghost btn-block" data-act="addCard">${I.lock} Add a card (demo, no real charge)</button><span class="hint" style="margin-top:8px">In the real app this opens our payment partner's secure form. Ask a Grand never sees your card number.</span>`}
        </div>` : ""}
        <p class="error-text" id="berr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">Send request to ${esc(g.name)}</button>
      </form>
      <aside class="booking-summary panel">
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px"><div style="width:64px;height:64px;border-radius:50%;overflow:hidden;flex:none">${photoHtml(g, "")}</div><div><strong style="font-size:1.1rem">${esc(g.name)}</strong><br><span class="small muted">${esc(g.town)}</span></div></div>
        <dl class="kv">
          <dt>For</dt><dd>${esc(hello ? "Video hello" : svc(s.id).name)}</dd>
          <dt>How</dt><dd>${mode(b.mode).name}</dd>
          <dt>When</dt><dd>${b.date ? fmtDate(b.date) : "Pick a day"}${b.slot ? ", " + b.slot : ""}</dd>
          <dt>Length</dt><dd>${b.mins === 60 ? "1 hour" : b.mins > 60 ? b.mins / 60 + " hours" : b.mins + " minutes"}</dd>
          <dt>Time zone</dt><dd>${esc(tzName(g))}</dd>
          <dt>Total</dt><dd>${s.rate > 0 ? usd(price) : "Free"}</dd>
        </dl>
        <p class="small muted" style="margin:14px 0 0">${s.rate > 0 ? `Charged through Ask a Grand only after the session happens. Cancel free up to 24 hours before.` : `${esc(g.name)} volunteers this one.`}</p>
      </aside>
    </div>`;
  }

  function pSent(bid) {
    const b = S.bookings.find((x) => x.id === bid);
    if (!b) return `<div class="empty"><h1>Request not found.</h1><p><a href="#/bookings">See your bookings</a></p></div>`;
    const g = grandById(b.grandId);
    const granted = b.status === "granted";
    return `
    <div class="onboard" style="text-align:center;padding-top:20px">
      ${granted ? `<div class="stamp big ${b.justGranted ? "animate" : ""}" aria-hidden="true">Grand!</div>` : `<div style="width:120px;height:120px;border-radius:50%;overflow:hidden;margin:0 auto 18px">${photoHtml(g, "")}</div>`}
      <h1>${granted ? `${esc(g.name)} said yes.` : b.status === "consent" ? `We're asking ${esc(b.forWhom.name)} first.` : `Your request is with ${esc(g.name)}.`}</h1>
      <p class="lede" style="margin:0 auto 18px">${granted ? b.kind === "package" ? `${esc(b.pkg.title)}, ready by ${fmtDate(b.date)}. ${esc(g.name)} will message you to start.` : `${esc(svc(b.service).name)}, ${fmtDate(b.date)} at ${b.slot}, by ${mode(b.mode).name.toLowerCase()}.` : b.status === "consent" ? `We've texted ${esc(b.forWhom.name)} to ask if they'd like ${esc(svc(b.service).name.toLowerCase())} with ${esc(g.name)}. If they say yes, the request goes to ${esc(g.name)}. (In this demo, they say yes in a few seconds.)` : `Grands have two days to answer, and we'll tell you as soon as ${esc(g.name)} does. (In this demo, ${esc(g.name)} answers in a few seconds.)`}</p>
      <div class="btn-row" style="justify-content:center">
        <a class="btn btn-primary" href="#/bookings">See my bookings</a>
        <a class="btn btn-ghost" href="#/messages/new?to=${esc(g.id)}">Message ${esc(g.name)}</a>
      </div>
    </div>`;
  }

  /* ---------- Bookings ---------- */
  const isPast = (b) => b.date <= todayIso();
  function pBookings() {
    const grand = isGrand();
    const mine = S.bookings.filter((b) => (grand ? b.dir === "in" : b.dir === "out"));
    const tabs = grand ? [["requests", "New"], ["upcoming", "Coming up"], ["past", "Done"]] : [["upcoming", "Coming up"], ["requests", "Waiting"], ["past", "Done"]];
    const inTab = (k) => (b) => k === "requests" ? (b.status === "requested" || b.status === "consent") : k === "upcoming" ? b.status === "granted" : ["done", "declined", "cancelled"].includes(b.status);
    if (!tabs.some((t) => t[0] === bTab)) bTab = tabs[0][0];
    const sel = mine.filter(inTab(bTab)).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    const emptyMsg = grand
      ? { requests: "No new requests right now.", upcoming: "Nothing booked yet. When you say yes to a request, it shows up here.", past: "Sessions you've finished show up here." }[bTab]
      : { upcoming: "Nothing booked yet.", requests: "No requests waiting for an answer.", past: "Finished sessions show up here, with a place to say thank you." }[bTab];
    return `
      <h1>${grand ? "Requests and sessions" : "Your bookings"}</h1>
      <div class="seg" role="group" aria-label="Show">${tabs.map(([k, l]) => `<button data-act="btab" data-v="${k}" aria-pressed="${bTab === k}">${l} (${mine.filter(inTab(k)).length})</button>`).join("")}</div>
      ${sel.length ? sel.map((b) => bookingCard(b, grand)).join("") : `<div class="empty"><p style="margin:0 0 14px">${emptyMsg}</p>${!grand && bTab === "upcoming" ? `<a class="btn btn-primary" href="#/explore">Find a Grand</a>` : ""}</div>`}`;
  }
  function bookingCard(b, grand) {
    const g = grandById(b.grandId) || { name: "Grand" };
    const who = grand ? b.family : g.name;
    const s = svc(b.service);
    const statusLabel = { declinedByThem: (b.forWhom ? b.forWhom.name : "They") + " said no, thank you", consent: "Waiting for " + (b.forWhom ? b.forWhom.name : "their") + "'s OK", requested: grand ? "Needs your answer" : "Waiting for " + g.name, granted: "Confirmed", done: "Done", declined: "Not this time", cancelled: "Cancelled" }[b.status];
    const doneBtn = (label) => isPast(b)
      ? `<button class="btn btn-primary" data-act="done" data-id="${b.id}">${label}</button>`
      : `<button class="link-btn" data-act="done" data-id="${b.id}" data-demo="1">${b.kind === "package" ? "Demo: skip ahead to delivery" : "Demo: skip ahead to after the session"}</button>`;
    let actions = "";
    if (grand && b.status === "requested") actions = `<button class="btn btn-primary" data-act="accept" data-id="${b.id}">Say yes</button><button class="btn btn-ghost" data-act="decline" data-id="${b.id}">Not this time</button><button class="link-btn" data-act="problem" data-id="${b.id}">Report this family</button>`;
    else if (b.status === "granted") actions = `${b.mode === "video" ? `<button class="btn btn-ghost" data-act="joinVideo" data-id="${b.id}">Join video call</button>` : b.mode === "phone" ? `<button class="btn btn-ghost" data-act="joinVideo" data-id="${b.id}" data-v="phone">Start phone call</button>` : ""}<a class="btn btn-ghost" href="#/messages/new?to=${grand ? "fam-" + esc(b.familyId) : esc(g.id)}">Message</a>${doneBtn(b.kind === "package" ? (grand ? "Deliver the work" : "Accept the finished work") : grand ? "Mark as done" : "Confirm the session happened")}<button class="link-btn" data-act="cancel" data-id="${b.id}">Cancel</button><button class="link-btn" data-act="problem" data-id="${b.id}">Report a problem</button>`;
    else if (b.status === "done") {
      if (!grand) actions = `${b.price > 0 ? `<span class="tag">${b.disputed ? "Payment paused. A person from Ask a Grand will contact you both within one business day (pilot)" : b.resolved ? `Reviewed by Ask a Grand (demo) and paid to ${esc(g.name)}` : b.released ? `Paid ${usd(b.price)} through Ask a Grand` : `Charged ${usd(b.price)}. Released to ${esc(g.name)} after 24 hours unless you report a problem`}</span>` : ""}${!b.reviewed ? `<button class="btn btn-ghost" data-act="review" data-id="${b.id}">Write a thank-you note</button>` : `<span class="tag gold">Thank-you note sent</span>`}${b.service === "recipes" || b.service === "stories" ? `<button class="btn btn-ghost" data-act="keepsake" data-id="${b.id}">Save a keepsake</button>` : ""}<button class="link-btn" data-act="problem" data-id="${b.id}">Report a problem</button>`;
      else actions = `<button class="link-btn" data-act="problem" data-id="${b.id}">Report a problem</button>` + (b.price > 0 ? `<span class="tag">${b.disputed ? "Payment paused: the family reported a problem. We'll contact you." : !b.released ? `You'll receive ${usd(b.net)} after the family's 24-hour check` : S.myGrand && S.myGrand.bank ? `You earned ${usd(b.net)}. Sent to your bank.` : `You earned ${usd(b.net)}. Connect your bank to receive it.`}</span>` : `<span class="tag">Volunteered. Thank you.</span>`);
    } else if ((b.status === "requested" || b.status === "consent") && !grand) actions = `${b.status === "consent" ? `<button class="link-btn" data-act="demoNo" data-id="${b.id}">Demo: pretend ${esc(b.forWhom.name)} said no</button>` : ""}<button class="link-btn" data-act="cancel" data-id="${b.id}">Cancel request</button>`;
    return `
    <article class="booking-card">
      <div class="thumb">${grand ? `<div class="monogram">${esc(who.replace(/^The /, "")[0])}</div>` : photoHtml(g, "")}</div>
      <div>
        ${b.status === "granted" ? `<span class="stamp inline ${b.justGranted ? "animate" : ""}" role="img" aria-label="Confirmed">Grand!</span>` : `<span class="status ${b.status}">${statusLabel}</span>`}
        <h3 style="margin-top:6px">${esc(b.kind === "package" ? "Project: " + b.pkg.title : b.service === "hello" ? "Video hello" : s.name)} with ${esc(who)}</h3>
        ${b.forWhom ? `<p class="small" style="margin:0 0 4px"><strong>For ${esc(b.forWhom.name)}${b.forWhom.rel ? " (" + esc(b.forWhom.rel) + ")" : ""}</strong>${b.demoNo ? ", who said no, thank you" : b.consentAt ? ", who said yes and verified" : ", waiting for their OK"}</p>` : ""}
        <p class="muted" style="margin:0">${b.kind === "package" ? `Ready by ${fmtDate(b.date)} · fixed price` : `${fmtDate(b.date)}, ${esc(b.slot)} · ${b.mins} min · ${mode(b.mode).name}`}${b.price > 0 ? (grand ? ` · You receive ${usd(b.net)}` : " · " + usd(b.price)) : " · Free"}</p>
        ${grand ? `<p class="small" style="margin:8px 0 0"><span class="verified">${I.shield} ID-verified family, signed the pledge</span></p>` : ""}
        ${b.note ? `<p style="margin:10px 0 0;font-style:italic">"${esc(b.note)}"</p>` : ""}
        ${grand && b.status === "requested" && S.myGrand && S.myGrand.trusted && S.myGrand.trusted.name ? `<p class="small muted" style="margin-top:8px">If you say yes, ${esc(S.myGrand.trusted.name)} gets a copy of the details (by text, in the pilot).</p>` : ""}
      </div>
      <div class="actions">${actions}</div>
    </article>`;
  }

  /* ---------- Messages ---------- */
  function pMessages() {
    const list = S.threads;
    return `
      <h1>Messages</h1>
      ${list.length ? `<ul class="threads">${list.map((t) => {
        const g = grandById(t.withId);
        const last = [...t.messages].reverse().find((m) => m.from !== "system");
        return `<li><a class="thread-link" href="#/messages/${t.id}"><div class="thumb">${g ? photoHtml(g, "") : `<div class="monogram">${esc(t.withName.replace(/^The /, "")[0])}</div>`}</div><div><strong>${esc(t.withName)}</strong><div class="preview">${last ? esc((last.from === "me" ? "You: " : "") + last.text) : "Say hello"}</div></div>${t.unread ? '<span class="unread-dot" aria-label="Unread"></span>' : "<span></span>"}</a></li>`;
      }).join("")}</ul>` : `<div class="empty"><p>No messages yet.</p>${isGrand() ? "<p class='muted'>When a family writes to you, it shows up here.</p>" : `<a class="btn btn-primary" href="#/explore">Find a Grand to talk to</a>`}</div>`}`;
  }
  function pThread(id, params) {
    if (id === "new") {
      const to = params.get("to");
      if (to && to.startsWith("fam-")) {
        const b = S.bookings.find((x) => "fam-" + x.familyId === to);
        if (b) { const t = threadFor(to, b.family); save(); location.replace("#/messages/" + t.id); return ""; }
      }
      const g = grandById(to);
      if (g) { const t = threadFor(g.id, g.name); save(); location.replace("#/messages/" + t.id); return ""; }
      return `<div class="empty"><h1>Conversation not found.</h1></div>`;
    }
    const t = S.threads.find((x) => x.id === id);
    if (!t) return `<div class="empty"><h1>Conversation not found.</h1><p><a href="#/messages">All messages</a></p></div>`;
    if (t.unread) { t.unread = false; save(); }
    const g = grandById(t.withId);
    const lastThem = [...t.messages].reverse().find((m) => m.from === "them");
    const flagged = lastThem && SCAM_PATTERN.test(lastThem.text);
    return `
    <a class="back-link" href="#/messages">${I.back} Messages</a>
    <div class="chat">
      <div style="display:flex;gap:14px;align-items:center;padding-bottom:12px;border-bottom:1px solid var(--line)">
        <div style="width:56px;height:56px;border-radius:50%;overflow:hidden;flex:none">${g ? photoHtml(g, "") : `<div class="monogram" style="font-size:1.4rem">${esc(t.withName.replace(/^The /, "")[0])}</div>`}</div>
        <div style="flex:1"><h1 style="font-size:1.5rem;margin:0">${esc(t.withName)}</h1>${g ? `<a class="small" href="#/grand/${esc(g.id)}">See profile</a>` : `<span class="small verified">${I.shield} Verified family</span>`}</div>
        ${g && !isGrand() ? `<a class="btn btn-primary" href="#/book/${esc(g.id)}">Request</a>` : ""}
      </div>
      <div class="chat-log" id="chatLog" aria-live="polite">
        ${t.messages.map((m) => `<div class="bubble ${m.from}">${esc(m.text)}${m.at ? `<time>${esc(m.at)}</time>` : ""}</div>`).join("")}
        ${t.typing ? `<div class="typing">${esc(t.withName)} is writing…</div>` : ""}
      </div>
      ${flagged ? scamBox() : ""}
      <div id="scamLive"></div>
      <p class="small" style="margin:0 0 4px"><button class="link-btn" data-act="reportChat" style="padding:8px 0;color:var(--muted)">Report this conversation</button></p>
      <form class="composer" id="composer" data-thread="${t.id}">
        <label for="msg" class="sr-only">Write a message</label>
        <input class="input" id="msg" autocomplete="off" placeholder="Write a message">
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
    </div>`;
  }
  function scamBox(mine) {
    return `<div class="scam-warning" role="alert">${mine ? "What you're writing" : "This message"} mentions something that breaks the Ask a Grand pledge: payments outside the app, money requests, codes, or signing things. On Ask a Grand, all payments go through the app and nobody ever needs your bank details or a code. <button class="link-btn" style="color:inherit" data-act="reportChat">Report it</button></div>`;
  }

  /* ---------- Grand: my week ---------- */
  function pWeek() {
    const g = S.myGrand;
    if (!g) return `<div class="empty"><h1>Your profile isn't finished.</h1><a class="btn btn-primary" href="#/join/grand/1">Finish my profile</a></div>`;
    const inB = S.bookings.filter((b) => b.dir === "in");
    const reqs = inB.filter((b) => b.status === "requested");
    const upcoming = inB.filter((b) => b.status === "granted").sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    const done = inB.filter((b) => b.status === "done");
    const yr = String(new Date().getFullYear());
    const earned = cents(done.filter((b) => b.released && b.date.startsWith(yr)).reduce((a, b) => a + (b.net || 0), 0));
    const pendingPay = cents(done.filter((b) => !b.released && !b.disputed).reduce((a, b) => a + (b.net || 0), 0));
    const pausedPay = cents(done.filter((b) => b.disputed).reduce((a, b) => a + (b.net || 0), 0));
    const families = new Set(done.map((b) => b.family)).size;
    const status = !g.verified ? "Your profile is ready. It goes live when your background check clears." : g.paused ? "You're taking a break. Families can't send new requests." : "Your profile is live. Families near you can find you.";
    return `
      <h1>${greeting()}, ${esc(g.name)}.</h1>
      <p class="lede">${status}</p>
      ${g.v && g.v.background === "pending" ? `<p class="week-note">Your background check is in progress. It usually takes 2 to 3 days. (In this demo, about 10 seconds.)</p>` : ""}
      ${reqs.length ? `<a class="week-call" href="#/bookings">
          <span><strong>${reqs.length === 1 ? "A family is" : reqs.length + " families are"} waiting for your answer</strong><span class="sub">${esc(reqs.map((r) => r.family).join(" and "))}</span></span>
          <span class="week-call-go">Answer ${I.arrow}</span>
        </a>` : ""}
      <section class="week-next" aria-labelledby="nextH">
        <h2 id="nextH">Coming up</h2>
        ${upcoming.length ? `<ul class="agenda">${upcoming.slice(0, 3).map((b) => `<li><span class="agenda-when"><strong>${fmtDate(b.date, { weekday: "short", month: "short", day: "numeric" })}</strong><span>${esc(b.slot)}</span></span><span class="agenda-what">${esc(b.service === "hello" ? "Video hello" : svc(b.service).name)} with ${esc(b.family)}<span class="sub">${mode(b.mode).name}${b.price > 0 ? " · you receive " + usd(b.net) : " · volunteer"}</span></span></li>`).join("")}</ul>`
          : `<p class="muted">Nothing booked yet. When you say yes to a request, it shows up here.</p>`}
      </section>
      <dl class="week-facts">
        <div><dt>Families you've helped</dt><dd>${families}</dd></div>
        <div><dt>Sessions finished</dt><dd>${done.length}</dd></div>
        <div><dt>Earned this year, after Ask a Grand's ${FEE_PCT}</dt><dd>${usd(earned)}${pendingPay ? `<span class="sub">plus ${usd(pendingPay)} on its way</span>` : ""}${pausedPay ? `<span class="sub">${usd(pausedPay)} paused while we look into a report</span>` : ""}</dd></div>
      </dl>
      ${!g.bank && g.services.some((s) => s.rate > 0) ? `<p><button class="btn btn-gold" data-act="connectBank">Connect your bank (demo)</button></p>` : ""}
      <p class="small muted" style="max-width:40em">If you haven't reached full retirement age, Social Security holds back $1 for every $2 you earn above $${SS_LIMITS[SS_YEAR].toLocaleString()} in ${SS_YEAR}. <a href="https://www.ssa.gov/benefits/retirement/planner/whileworking.html" target="_blank" rel="noopener">Read SSA's rules</a>.</p>
      <section class="section">
        <h2>Help families find you</h2>
        <div class="btn-row">
          ${g.verified ? `<a class="btn btn-primary" href="#/flyer">${I.print} Print a flyer for your church or library</a>` : ""}
          <a class="btn btn-ghost" href="#/grand/${esc(g.id)}">See my profile</a>
          <button class="btn btn-ghost" data-act="pause">${g.paused ? "Start taking requests again" : "Take a break"}</button>
        </div>
      </section>
      ${g.trusted && g.trusted.name ? `<p class="muted">${esc(g.trusted.name)} gets a copy of each session you say yes to (by text, in the pilot).</p>` : `<p class="muted">Tip: <a href="#/join/grand/8?edit=1" data-act="startEdit">add someone who looks out for you</a>, and they'll get a copy of each booking.</p>`}`;
  }

  /* ---------- Me & settings ---------- */
  function pMe() {
    const u = S.user;
    const saved = S.favorites.map(grandById).filter(Boolean);
    return `
      <h1>${isGrand() ? "Your profile" : "Hi, " + esc(u.name) + "."}</h1>
      ${!isGrand() && u.business ? `<p class="muted" style="margin-top:-8px">${esc(u.business.name)} · ${esc(u.business.kind)} · ${esc(u.business.size)}</p>` : ""}
      ${isGrand() && S.myGrand ? `<div style="max-width:340px;margin-bottom:20px">${grandCard({ ...S.myGrand, mine: true })}</div>
      ${myExpertPanel()}
      <section class="section" style="margin-top:0"><h2>Change one thing</h2><ul class="edit-list">${[[1, "Name and town"], [2, "How my age shows"], [3, "What I offer and my prices"], [4, "How and when I meet"], [5, "Getting paid"], [6, "About me and my photo"], [8, "My trusted contact"]].map(([n, l]) => `<li><a href="#/join/grand/${n}?edit=1" data-act="startEdit">${l}</a></li>`).join("")}</ul></section>` : (u.verified ? `<p class="muted"><span class="verified">${I.shield} ID verified, signed the pledge</span></p>` : `<p><a class="btn btn-primary" href="#/join/family">Verify and sign the pledge</a></p>`)}
      ${!isGrand() ? `<section class="section"><h2>Saved Grands</h2>${saved.length ? `<div class="grand-grid">${saved.map((g) => grandCard(g)).join("")}</div>` : `<p class="muted">Tap the heart on a Grand's profile to save them here.</p>`}</section>` : ""}
      <section class="section">
        <h2>Know someone who'd be a wonderful Grand?</h2>
        <p class="muted">A parent, a grandparent, a neighbor who makes the best pie.</p>
        ${S.invites.length ? `<p class="small muted">Invited so far: ${S.invites.map((x) => esc(x.name)).join(", ")}.</p>` : ""}
        <a class="btn btn-ghost" href="#/invite">Invite someone to be a Grand</a>
      </section>
      <section class="section">
        <h2>Keepsakes</h2>
        <p class="muted">Recipes and stories you saved after a session.</p>
        <a class="btn btn-ghost" href="#/keepsakes">Open keepsakes (${S.keepsakes.length})</a>
      </section>
      <section class="section">
        <h2>Settings and help</h2>
        <div class="btn-row">
          <a class="btn btn-ghost" href="#/settings">${I.text} Text size and display</a>
          <a class="btn btn-ghost" href="#/safety">${I.shield} Safety center</a>
          <a class="btn btn-ghost" href="#/pledge">${I.check} The pledge</a>
        </div>
      </section>
      <section class="section">
        <h2>Demo controls</h2>
        <p class="muted">This is a prototype. Data stays in this browser only.</p>
        <div class="btn-row">
          <a class="btn btn-ghost" href="#/demo">Tour with sample activity</a>
          <button class="btn btn-ghost" data-act="switchRole">See the app as ${isGrand() ? "a family" : "a Grand"}</button>
          <button class="btn btn-danger" data-act="reset">Start over</button>
        </div>
      </section>`;
  }
  function myExpertPanel() {
    const g = S.myGrand; if (!g) return "";
    const work = g.work || [], lic = g.licenses || [], pk = g.packages || [];
    return `<section class="panel expert" style="margin-bottom:24px">
      <p class="hand-note green" style="margin:0">for businesses</p>
      <h2>Your experience</h2>
      <p class="muted">Small businesses hire Grands for what they did for a living. Your work history and projects show on your profile ${isExpert(g) ? "" : "once you add a business service"}.</p>
      <h3>Work history</h3>
      ${work.length ? `<ol class="work-list">${work.map((w) => `<li><strong>${esc(w.role)}</strong><span>${esc(w.where)}</span><span class="muted">${esc(w.years)}</span></li>`).join("")}</ol>` : `<p class="small muted">Nothing yet.</p>`}
      <button class="btn btn-ghost" data-act="addWork">Add a job</button>
      <h3 style="margin-top:22px">Licenses</h3>
      ${lic.length ? `<ul class="license-list">${lic.map((l) => `<li>${I.shield}<span><strong>${esc(l.name)}</strong><span class="muted"> · ${l.checking ? "being checked" : "checked"}</span></span></li>`).join("")}</ul>` : `<p class="small muted">Only needed for work like taxes or accounting.</p>`}
      <button class="btn btn-ghost" data-act="addLicense">Add a license</button>
      <h3 style="margin-top:22px">Fixed-price projects</h3>
      ${pk.length ? `<ul class="svc-list">${pk.map((p) => `<li><span><strong>${esc(p.title)}</strong><br><span class="small muted">${esc(svc(p.svc).short)} · ready in ${p.days} days</span></span><span class="rate">${usd(p.price)}<br><button class="link-btn" data-act="delPkg" data-id="${esc(p.id)}">Remove</button></span></li>`).join("")}</ul>` : `<p class="small muted">A project has one price and a clear result, like "Catch up one quarter of books, $450".</p>`}
      <button class="btn btn-ghost" data-act="addPkg">Add a project</button>
    </section>`;
  }
  function pSettings() {
    return `
      <a class="back-link" href="#/me">${I.back} Back</a>
      <h1>Text size and display</h1>
      <p class="lede">Make Ask a Grand comfortable to read. This changes every page.</p>
      <div class="field"><span class="label" id="tsL">Text size</span>
        <div class="choice-grid" role="radiogroup" aria-labelledby="tsL">
          ${[["normal", "Regular", 19], ["large", "Large", 22], ["xl", "Extra large", 25]].map(([v, l, px]) => `<button type="button" role="radio" class="choice" data-act="textSize" data-v="${v}" aria-checked="${S.settings.text === v}"><span class="tick">${I.check}</span><span><strong style="font-size:${px}px">${l}</strong></span></button>`).join("")}
        </div></div>
      <div class="field"><span class="label" id="ctL">Contrast</span>
        <div class="choice-grid" role="radiogroup" aria-labelledby="ctL">
          ${[["normal", "Soft colors"], ["high", "Extra contrast"]].map(([v, l]) => `<button type="button" role="radio" class="choice" data-act="contrast" data-v="${v}" aria-checked="${S.settings.contrast === v}"><span class="tick">${I.check}</span><span><strong>${l}</strong></span></button>`).join("")}
        </div></div>
      <p class="muted">Tip: the <strong>Aa</strong> button at the top of every page changes the text size too.</p>`;
  }

  /* ---------- Safety & pledge ---------- */
  function pSafety() {
    const sec = (title, items) => `<section class="doc-sec"><h2>${title}</h2><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></section>`;
    return `
      <a class="back-link" href="${S.user ? "#/me" : "#/"}">${I.back} Back</a>
      <article class="doc">
        <h1>Safety center</h1>
        <p class="lede">Ask a Grand brings together older adults and families who don't know each other yet. This is exactly how we protect both. Items marked (pilot) describe how the real service will work and aren't running in this prototype.</p>
        ${sec("Everyone verifies who they are", [
          "Every Grand and every family photographs a government ID and takes a live selfie, and a verification partner checks that they match. (pilot)",
          "We keep the result, not the photos.",
          "Grands also pass a background check, covering criminal records and the national sex-offender registry, renewed every year and free to them. (pilot)",
          "A check is a strong sign, not a guarantee. That's why first sessions are on video or in public."])}
        ${sec("Everyone signs the pledge", ['Kindness, a first hello on video or in public, and no money outside the app. Families and Grands make the same five promises, and each can see the other has. <a href="#/pledge">Read the pledge</a>.'])}
        ${sec("Money only moves through Ask a Grand", [
          "Families pay in the app. The payment is held for 24 hours after the session, then sent to the Grand. Reporting a problem pauses it.",
          "Nobody should ever ask for cash, Venmo, Zelle, gift cards, a loan, a code, bank details or a signature. Chat warns you when those words appear.",
          `Ask a Grand keeps ${FEE_PCT} of paid sessions. It pays for the ID checks, background checks and payment protection.`])}
        ${sec("Family sessions", [
          "Parents do the booking and messaging, and stay close by when their kids join in.",
          "Video calls happen inside Ask a Grand, so nobody swaps links or phone numbers. (pilot)"])}
        ${sec("Grands are protected too", [
          "Home visits only ever happen at the family's home, and only after a free video hello.",
          "Handy help has firm limits: no ladders, nothing over about 20 pounds, no electrical, gas or roof work.",
          "A trusted contact can get a copy of every booking. (pilot)",
          "Grands can say no to any request, without a reason."])}
        ${sec("Who runs Ask a Grand", ["Ask a Grand is an early prototype from a small independent team. Before the pilot opens, this page will list our names, our town and a phone line answered by a person.", "<strong>Ask a Grand will never ask for money, a code or your bank details, and never asks for your ID by phone, text or chat.</strong> ID checks happen only inside the Ask a Grand app. If someone says they're from Ask a Grand and asks for any of these, hang up."])}
        <section class="doc-sec doc-alert">
          <h2>Something feels wrong?</h2>
          <p>Stop the conversation. You don't owe anyone an explanation. Then tell us: every profile, booking and message has a Report button. If someone is in danger, call 911.</p>
          <p>To report fraud aimed at people 60 and older, call the National Elder Fraud Hotline at <a href="tel:18333728311">1-833-372-8311</a>.</p>
        </section>
      </article>`;
  }

  function pPledge() {
    return `
      <a class="back-link" href="${S.user ? "#/me" : "#/safety"}">${I.back} Back</a>
      <h1>The Ask a Grand pledge</h1>
      <p class="lede">Five little promises that families and Grands both make before their first booking.</p>
      <section class="panel sage"><ol class="pledge-list">${PLEDGE.both.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></section>`;
  }

  /* ---------- Invite someone to be a Grand ---------- */
  const SITE_URL = "askagrand.example";
  let inviteState = { name: "", rel: "", skills: [], made: null };
  function inviteText(iv) {
    const skills = iv.skills.map((x) => svc(x).name.toLowerCase());
    const list = skills.length > 1 ? skills.slice(0, -1).join(", ") + " and " + skills[skills.length - 1] : skills[0] || "the things you're good at";
    const from = S.user && S.user.name ? S.user.name : "Me";
    return `${iv.name}, there's a new thing called Ask a Grand, a way for people 65 and older to share what they're good at, like ${list}, with families nearby. I thought of you right away. You set your own hours and your own price, everyone who books you has verified their ID, and you're paid through the app. It's here: ${SITE_URL}. I'd love to sit with you while you set it up. Only you can publish your profile, and you can take a break any time. Love, ${from}`;
  }
  function pInvite() {
    const iv = inviteState;
    return `
      <a class="back-link" href="${S.user ? "#/me" : "#/"}">${I.back} Back</a>
      <h1>Invite someone to be a Grand</h1>
      <p class="lede">Know someone 65 or older who's good at something and would enjoy feeling useful? Send them a note. They finish their profile and verify on their own device. Nobody can sign someone else up.</p>
      ${iv.made ? `
        <section class="panel sage">
          <h2>Here's your note to ${esc(iv.made.name)}</h2>
          <p id="inviteText" style="font-size:1.05rem">${esc(inviteText(iv.made))}</p>
          <div class="btn-row"><button class="btn btn-primary" data-act="copyInvite">Copy the note</button><button class="btn btn-ghost" data-act="newInvite">Invite someone else</button></div>
          <p class="small muted" style="margin:14px 0 0">Better still, read it to them over coffee, then sit with them while they set it up. It takes about 10 minutes.</p>
        </section>` : `
      <form id="inviteForm" novalidate>
        <div class="two-col">
          <div class="field"><label for="ivn">Their first name</label><input class="input" id="ivn" value="${esc(iv.name)}"></div>
          <div class="field"><label for="ivr">They are my</label><input class="input" id="ivr" placeholder="Mom, grandpa, neighbor" value="${esc(iv.rel)}"></div>
        </div>
        <div class="field"><span class="label" id="ivsL">What are they good at?</span>
          <div class="chips" role="group" aria-labelledby="ivsL">${listed().map((x) => `<button type="button" class="chip" data-act="ivSkill" data-v="${x.id}" aria-pressed="${iv.skills.includes(x.id)}">${x.short}</button>`).join("")}</div></div>
        <p class="error-text" id="iverr" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">Write my note</button>
      </form>`}`;
  }

  /* ---------- Flyer ---------- */
  function pFlyer() {
    const g = S.myGrand;
    if (!g) return `<div class="empty"><h1>Make a profile first.</h1><a class="btn btn-primary" href="#/join/grand/1">Start</a></div>`;
    if (!g.verified) return `<div class="empty"><h1>Your flyer is ready once your check clears.</h1><p>Families can only book you after your background check, so we hold the flyer until then.</p><a class="btn btn-primary" href="#/week">Back to my week</a></div>`;
    return `
      <div class="no-print"><a class="back-link" href="#/week">${I.back} Back</a>
      <h1>Your flyer</h1>
      <p class="lede">Print it for your church, library, senior center or a neighbor's fridge. One page; black and white is fine.</p>
      <div class="btn-row" style="margin-bottom:24px"><button class="btn btn-primary" data-act="print">${I.print} Print flyer</button>${g.photo ? `<button class="btn btn-ghost" data-act="flyerPhoto">${g.flyerNoPhoto ? "Show my photo" : "Print without my photo"}</button>` : ""}</div></div>
      <div class="flyer">
        <div class="flyer-top"><span class="wordmark">Ask a Grand<span class="dot">.</span></span><span>ID verified</span></div>
        <div class="flyer-main">
          ${g.photo && !g.flyerNoPhoto ? `<img src="${esc(g.photo)}" alt="" class="flyer-photo">` : ""}
          <div>
            <p class="flyer-kicker">Your neighborhood Grand</p>
            <h2 class="flyer-name">${esc(g.name)} ${esc(g.lastInitial || "")}${g.lastInitial ? "." : ""}</h2>
            <p class="flyer-tag">${esc(g.tagline)}</p>
          </div>
        </div>
        <ul class="flyer-svcs">${g.services.map((s) => `<li><span>${esc(svc(s.id).name)}</span><strong>${s.rate > 0 ? "$" + s.rate + "/hr" : "Free"}</strong></li>`).join("")}</ul>
        <p class="flyer-how">Book ${esc(g.name)} at <strong>askagrand.example</strong> (search "${esc(g.name)}, ${esc((g.town || "").split(",")[0])}"). Every Grand and every family verifies their ID. You pay securely in the app, after the session.</p>
        <div class="flyer-tabs">${Array.from({ length: 6 }, () => `<div>${esc(g.name)} on Ask a Grand<br><strong>askagrand.example</strong></div>`).join("")}</div>
      </div>`;
  }

  function pKeepsakes() {
    return `
      <a class="back-link" href="#/me">${I.back} Back</a>
      <h1>Keepsakes</h1>
      <p class="lede">The recipe nobody wrote down. The story you want to keep. Save them here after a session.</p>
      ${S.keepsakes.length ? `<div class="btn-row" style="margin:0 0 22px"><a class="btn btn-primary" href="#/keepsakes/book">${I.print} Make a keepsake book</a></div>` : ""}
      ${S.keepsakes.length ? S.keepsakes.map((k) => `<article class="panel" style="margin-bottom:16px"><span class="tag gold">${esc(k.kind)}</span><h2 style="margin-top:10px">${esc(k.title)}</h2><p class="small muted">From ${esc(k.from)} · ${esc(k.when)}</p><p style="white-space:pre-wrap">${esc(k.body)}</p></article>`).join("") : `<div class="empty"><p>No keepsakes yet. After a recipe or story session, tap <strong>Save a keepsake</strong> on the booking.</p></div>`}`;
  }

  function pKeepsakeBook() {
    const ks = S.keepsakes;
    if (!ks.length) return `<a class="back-link" href="#/keepsakes">${I.back} Keepsakes</a><div class="empty"><h1>Nothing to print yet.</h1><p>Save a recipe or a story after a session, and it'll show up here.</p></div>`;
    const who = S.user && S.user.name ? S.user.name + "'s" : "Our family's";
    const froms = [...new Set(ks.map((k) => k.from))];
    return `
      <div class="no-print"><a class="back-link" href="#/keepsakes">${I.back} Keepsakes</a>
      <p class="lede">Your keepsakes as a little book. Print it and keep it in the kitchen drawer.</p>
      <div class="btn-row" style="margin:0 0 24px"><button class="btn btn-primary" data-act="print">${I.print} Print the book</button></div></div>
      <div class="kbook">
        <section class="kpage kcover">
          <p class="hand-note">kept with love</p>
          <h1>${esc(who)} keepsake book</h1>
          <p class="muted">${ks.length} ${ks.length === 1 ? "keepsake" : "keepsakes"} from ${froms.map(esc).join(", ").replace(/, ([^,]*)$/, " and $1")}</p>
          <ol class="kcontents">${ks.map((k) => `<li>${esc(k.title)} <span class="muted">· ${esc(k.kind.toLowerCase())}</span></li>`).join("")}</ol>
        </section>
        ${ks.map((k) => `<section class="kpage"><span class="tag gold">${esc(k.kind)}</span><h2>${esc(k.title)}</h2><p class="hand-note green">from ${esc(k.from)}, ${esc(k.when)}</p><p class="kbody">${esc(k.body)}</p></section>`).join("")}
      </div>`;
  }

  /* =====================================================================
     EVENTS
     ===================================================================== */
  function afterRender(path) {
    if ($("#chatLog")) window.scrollTo(0, document.body.scrollHeight);
    const q = $("#q");
    if (q) q.addEventListener("input", (e) => { filters.q = e.target.value; const pos = e.target.selectionStart; render(true); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); });
    const msg = $("#msg");
    if (msg) msg.addEventListener("input", () => { $("#scamLive").innerHTML = SCAM_PATTERN.test(msg.value) ? scamBox(true) : ""; });
    const photo = $("#gphoto"); if (photo) photo.addEventListener("change", onPhoto);
    const bnote = $("#bnote"); if (bnote) bnote.addEventListener("input", () => { bookState.note = bnote.value; });
    const bagree = $("#bagree"); if (bagree) bagree.addEventListener("change", () => { bookState.agree = bagree.checked; });
    $$("[data-rate]").forEach((el) => el.addEventListener("input", () => {
      const r = Math.max(0, parseInt(el.value.replace(/[^0-9]/g, ""), 10) || 0);
      const out = $("#net-" + el.dataset.rate); if (out) out.textContent = r > 0 ? `You receive ${usd(netOf(r))} an hour` : "Free (volunteer)";
    }));
    ["fname", "ftown"].forEach((id) => { const el = $("#" + id); if (el) el.addEventListener("input", () => { famDraft()[id === "fname" ? "name" : "town"] = el.value; save(); }); });
    if (S.bookings.some((b) => b.justGranted) && (path === "/bookings" || path.startsWith("/sent"))) {
      setTimeout(() => { S.bookings.forEach((b) => { if (b.justGranted) { b.justGranted = false; b.seen = true; } }); save(); renderShell(path); }, 900);
    }
  }

  function onPhoto(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast("Please choose a photo file."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); const size = 480; const s = Math.min(img.width, img.height);
        c.width = size; c.height = size;
        c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        collectGrandStep(6); draft().photo = c.toDataURL("image/jpeg", 0.82); save(); render(true); toast("Photo added.");
      };
      img.onerror = () => toast("That photo couldn't be opened. Try another one.");
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  }

  function collectGrandStep(n) {
    const d = draft(); if (!$("#grandStep")) return;
    const val = (id) => { const el = $("#" + id); return el ? el.value.trim() : ""; };
    if (n === 1) { d.name = val("gname"); d.lastInitial = val("ginit").toUpperCase(); d.town = val("gtown"); }
    if (n === 2) d.birthYear = val("gyear");
    if (n === 3) $$("[data-rate]").forEach((el) => { const s = d.services.find((x) => x.id === el.dataset.rate); if (s) s.rate = Math.max(0, Math.min(500, parseInt(el.value.replace(/[^0-9]/g, ""), 10) || 0)); });
    if (n === 5 && $("#gpayok")) d.payoutOk = $("#gpayok").checked;
    if (n === 6) { d.tagline = val("gtag"); d.about = val("gabout"); }
    if (n === 8) d.trusted = { name: val("tname"), phone: val("tphone") };
    save();
  }
  function validateGrandStep(n) {
    const d = draft();
    if (n === 1) { if (!d.name) return "Please type your first name."; if (!d.town) return "Please type your town, so families nearby can find you."; }
    if (n === 2) {
      const y = Number(d.birthYear); const now = new Date().getFullYear();
      if (!/^\d{4}$/.test(d.birthYear) || y < 1900 || y > now) return "Please type the year with 4 numbers, like 1952.";
      if (now - y < 65) return "Ask a Grand is for people 65 and older, for now. You're welcome to join as a family and book a Grand.";
    }
    if (n === 3 && !d.services.length) return "Pick at least one thing you'd like to share.";
    if (n === 4) { if (!d.modes.some((m) => m === "video" || m === "public" || m === "phone")) return "Pick video, phone or a public place, so families can have a safe first session with you."; if (d.services.some((s) => svc(s.id).atHome) && !d.modes.includes("familyHome")) return "Some of your services happen at a family's home. Please also tick 'At the family's home'."; if (!d.days.length) return "Pick at least one day you're free."; if (!d.times.length) return "Pick at least one time of day."; }
    if (n === 5) { const paid = d.services.some((s) => s.rate > 0); if (paid && !d.payoutOk) return "Please tick 'I understand' to continue."; }
    if (n === 6) { if (!d.tagline) return "Please write one line about you. A short one is fine."; if (d.about.length < 20) return "Please write a sentence or two about you."; }
    if (n === 7) { if (!d.v.id) return "Please add a photo of your ID."; if (!d.v.selfie) return "Please take the selfie."; if (!d.v.background) return "Please agree to the background check."; }
    if (n === 8 && !editMode && !$("#gpledge").checked) return "Please tick the box to sign the pledge.";
    return "";
  }

  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.id === "familyForm") {
      e.preventDefault();
      const d = famDraft();
      d.name = $("#fname").value.trim(); d.town = $("#ftown").value.trim();
      const err = !d.name ? "Please type your first name." : !d.town ? "Please type your town or zip code." : !d.v.id ? "Please add a photo of your ID." : !d.v.selfie ? "Please take the selfie." : !$("#fpledge").checked ? "Please tick the box to sign the pledge." : "";
      if (err) { $("#ferr").textContent = err; save(); return; }
      S.user = { role: "family", name: d.name, town: d.town, for: d.for, id: "me-family", verified: true, pledged: true, card: (S.user && S.user.card) || null };
      S.famDraft = null; save();
      const next = parseHash().params.get("next");
      toast(`Welcome, ${d.name}. You're verified.`);
      location.hash = next ? "#" + next : "#/explore";
    }
    if (f.id === "grandStep") {
      e.preventDefault();
      const n = Number(f.dataset.step);
      collectGrandStep(n);
      const err = validateGrandStep(n);
      if (err) { $("#gerr").textContent = err; return; }
      if (editMode && S.myGrand) {
        const keep = { id: S.myGrand.id, verified: S.myGrand.verified, reviews: S.myGrand.reviews, sessions: S.myGrand.sessions, paused: S.myGrand.paused, bank: draft().bank || S.myGrand.bank, v: S.myGrand.v, bgStarted: S.myGrand.bgStarted };
        S.myGrand = { ...draft(), ...keep, age: ageFrom(draft().birthYear) }; S.draft = null; S.user.name = S.myGrand.name; save();
        toast("Saved. Families see your changes right away."); location.hash = "#/me"; return;
      }
      if (n < G_STEPS) { location.hash = "#/join/grand/" + (n + 1); return; }
      publishGrand();
    }
    if (f.id === "bookForm") {
      e.preventDefault();
      const b = bookState; const g = grandById(b.grandId);
      b.note = $("#bnote").value.trim(); b.agree = $("#bagree") ? $("#bagree").checked : true;
      const s = b.service === "hello" ? { id: "hello", rate: 0 } : g.services.find((x) => x.id === b.service);
      ["ofn", "orel", "ophone"].forEach((k) => { if ($("#" + k)) b[k] = $("#" + k).value.trim(); });
      const otherErr = b.who === "other" ? (!b.ofn ? "Please add their first name." : !b.ophone || b.ophone.replace(/\D/g, "").length < 7 ? "Please add their phone number, so we can ask if they'd like this." : "") : "";
      const err = otherErr ? otherErr : !b.date ? "Please pick a day." : !b.slot ? "Please pick a time." : (svc(s.id).atHome && !hadSessionWith(g.id, b.who === "other" ? personKey({ name: b.ofn }) : "me")) ? "This one happens at your home, so please book the free video hello first." : (s.rate > 0 && !S.user.card) ? "Please add a card. Nothing is charged until after the session." : !b.agree ? "Please tick the box about grown-ups." : (b.mode === "familyHome" && !hadSessionWith(g.id, b.who === "other" ? personKey({ name: b.ofn }) : "me")) ? "Your first session needs to be on video or somewhere public." : "";
      if (err) { $("#berr").textContent = err; return; }
      const price = priceFor(s.rate || 0, b.mins);
      const forWhom = b.who === "other" ? { name: b.ofn, rel: b.orel || "", phone: b.ophone } : null;
      const booking = { id: uid(), dir: "out", grandId: g.id, family: S.user.name, service: b.service, mins: b.mins, mode: b.mode, date: b.date, slot: b.slot, note: b.note, price, net: netOf(price), status: forWhom ? "consent" : "requested", forWhom, created: Date.now() };
      S.bookings.push(booking);
      const t = threadFor(g.id, g.name);
      t.messages.push({ from: "system", text: `You requested ${b.service === "hello" ? "a video hello" : svc(b.service).name.toLowerCase()} on ${fmtDate(b.date)}, ${b.slot} (${tzName(g)} time).` });
      if (b.note) t.messages.push({ from: "me", text: b.note, at: nowTime() });
      save(); bookState = {};
      location.hash = "#/sent/" + booking.id;
    }
    if (f.id === "businessForm") {
      e.preventDefault();
      const d = famDraft(); d.biz = d.biz || {};
      d.biz.name = $("#bzname").value.trim(); d.name = $("#bzme").value.trim(); d.town = $("#bztown").value.trim();
      const err = !d.biz.name ? "Please type your business name." : !d.name ? "Please type your first name." : !d.town ? "Please type your town or zip code." : !d.biz.kind ? "Please pick the kind of business." : !d.biz.size ? "Please pick how many people work there." : !d.v.id ? "Please add a photo of your ID." : !d.v.selfie ? "Please take the selfie." : !$("#bzpledge").checked ? "Please tick the box to sign the pledge." : "";
      if (err) { $("#bzerr").textContent = err; save(); return; }
      S.user = { role: "family", name: d.name, town: d.town, for: ["business"], business: { name: d.biz.name, kind: d.biz.kind, size: d.biz.size }, id: "me-family", verified: true, pledged: true, card: (S.user && S.user.card) || null };
      S.famDraft = null; filters.side = "business"; save();
      const next = parseHash().params.get("next");
      toast(`Welcome, ${d.name}. ${d.biz.name} is verified.`);
      location.hash = next ? "#" + next : "#/explore";
    }
    if (f.id === "orderForm") {
      e.preventDefault();
      const g = grandById(f.dataset.gid); const p = g.packages.find((x) => x.id === f.dataset.p);
      const brief = $("#obrief").value.trim(); const link = $("#olink").value.trim();
      const err = brief.length < 20 ? "Please tell " + g.name + " a little more, a few sentences." : (link && !/^https?:\/\//i.test(link)) ? "Links start with https://" : !S.user.card ? "Please add a card. Nothing is charged until you accept the work." : "";
      if (err) { $("#oerr").textContent = err; return; }
      const due = isoDay(new Date(Date.now() + p.days * 86400000));
      const booking = { id: uid(), dir: "out", kind: "package", pkg: { id: p.id, title: p.title, days: p.days }, grandId: g.id, family: S.user.business ? S.user.business.name : S.user.name, service: p.svc, mins: 0, mode: "video", date: due, slot: "end of day", note: brief, link, price: p.price, net: netOf(p.price), status: "requested", forWhom: null, created: Date.now() };
      S.bookings.push(booking);
      const t = threadFor(g.id, g.name);
      t.messages.push({ from: "system", text: `You ordered "${p.title}" for ${usd(p.price)}, ready by ${fmtDate(due)}.` });
      t.messages.push({ from: "me", text: brief + (link ? "\n" + link : ""), at: nowTime() });
      orderDraft = { key: "", brief: "", link: "" };
      save(); location.hash = "#/sent/" + booking.id;
    }
    if (f.id === "inviteForm") {
      e.preventDefault();
      inviteState.name = $("#ivn").value.trim(); inviteState.rel = $("#ivr").value.trim();
      if (!inviteState.name) { $("#iverr").textContent = "Please add their first name."; return; }
      if (!inviteState.skills.length) { $("#iverr").textContent = "Pick at least one thing they're good at."; return; }
      inviteState.made = { name: inviteState.name, rel: inviteState.rel, skills: inviteState.skills.slice() };
      S.invites.push({ ...inviteState.made, at: Date.now() }); save(); render(true);
    }
    if (f.id === "composer") {
      e.preventDefault();
      const input = $("#msg"); const text = input.value.trim(); if (!text) return;
      const t = S.threads.find((x) => x.id === f.dataset.thread);
      t.messages.push({ from: "me", text, at: nowTime() });
      input.value = ""; save(); render(true);
      autoReply(t, text);
      if ($("#msg")) $("#msg").focus();
    }
  });

  function autoReply(t, text) {
    const g = grandById(t.withId);
    const fam = t.withId.startsWith("fam-");
    if (!(g && g.sample) && !fam) return;
    const mine = t.messages.filter((m) => m.from === "me").length;
    let reply;
    if (SCAM_PATTERN.test(text)) reply = "Let's keep everything inside Ask a Grand, payments included. That's the pledge, and it keeps us both safe.";
    else if (fam) reply = mine <= 1 ? "Thank you so much for writing back! We're really looking forward to it." : "Sounds perfect. See you then!";
    else reply = mine <= 1 ? `Hello${S.user && S.user.name ? " " + S.user.name : ""}! Thank you for writing. ${g.reply}` : "Wonderful. Send me a request for the day that suits you, and I'll say yes if I'm free.";
    setTimeout(() => { t.typing = true; if (parseHash().path === "/messages/" + t.id) render(true); }, 600);
    setTimeout(() => {
      t.typing = false;
      t.messages.push({ from: "them", text: reply, at: nowTime() });
      if (parseHash().path !== "/messages/" + t.id) t.unread = true;
      save();
      if (parseHash().path === "/messages/" + t.id) render(true); else renderShell(parseHash().path);
    }, 2400);
  }

  /* ---------- Demo tour: open the app mid-story, no sign-up forms ---------- */
  function pDemo() {
    const opt = (v, t, sub, cls) => `<button type="button" class="role-btn ${cls}" data-act="demoAs" data-v="${v}"><span><strong>${t}</strong><span class="sub">${sub}</span></span><span class="arrow">${I.arrow}</span></button>`;
    return `<div class="onboard">
      <h1>See Ask a Grand as someone who uses it.</h1>
      <p class="lede">Pick a side. The app opens with sample bookings and messages already in it, so you can skip sign-up.</p>
      <div class="role-buttons">
        ${opt("family", "Someone booking a Grand", "One session booked, one finished, a recipe saved", "primary")}
        ${opt("business", "A bakery owner", "A bookkeeping project under way with a retired CPA", "biz")}
        ${opt("grand", "A Grand, age 70", "Two new requests, one session coming up, money earned", "")}
      </div>
      <p class="small muted" style="margin-top:18px">Everyone here is a made-up sample, and nothing is charged or sent.${S.user ? " This replaces what's saved in this browser now." : ""}</p>
    </div>`;
  }
  function seedDemo(as) {
    const settings = S.settings; S = fresh(); S.settings = settings;
    const back = (n) => isoDay(new Date(Date.now() - n * 86400000));
    const next = (g) => isoDay(nextDays(14).find((d) => g.days.includes(d.getDay())) || nextDays(2)[1]);
    const card = { label: "Test card ending 4242 (demo)" };
    const old = Date.now() - 9 * 86400000;
    const add = (b) => { const x = { id: uid(), dir: "out", mins: 60, mode: "video", forWhom: null, note: "", created: old, seen: true, ...b }; x.net = netOf(x.price); S.bookings.push(x); return x; };
    if (as === "grand") {
      const g = { id: "me-demo", name: "Ruth", lastInitial: "L", town: "Dayton, OH", birthYear: String(new Date().getFullYear() - 70), age: 70, ageShow: "exact", tz: "ET",
        services: [{ id: "service", rate: 45 }, { id: "mending", rate: 20 }, { id: "crafts", rate: 15 }], modes: ["video", "public"], days: [1, 3, 5, 6], times: ["morning", "afternoon"], payoutOk: true, bank: true,
        tagline: "Thirty years behind a fabric counter. I can fix that zipper.", about: "I ran the fabric department at a family store until it closed. I still can't throw away a good button. Bring me the thing in the back of your closet and I'll show you how to save it.",
        photo: null, v: { id: true, selfie: true, background: true }, verified: true, pledged: true, trusted: { name: "Ellen", phone: "" }, reviews: [], sessions: 2, paused: false,
        work: [{ role: "Fabric department manager", where: "A family department store, Dayton, OH", years: "1985 to 2015" }], licenses: [], packages: [] };
      S.myGrand = g; S.user = { role: "grand", name: g.name, town: g.town, id: g.id };
      add({ dir: "in", grandId: g.id, family: "Joan B.", familyId: "bell", service: "crafts", date: back(8), slot: "1:00 pm", price: 15, status: "done", paidAt: old, released: true });
      add({ dir: "in", grandId: g.id, family: "Tomas R.", familyId: "tomas", service: "mending", date: back(3), slot: "9:00 am", price: 20, status: "done", paidAt: old, released: true });
      add({ dir: "in", grandId: g.id, family: "Joan B.", familyId: "bell", service: "crafts", date: next(g), slot: "1:00 pm", price: 15, status: "granted", note: "Same time as last week? I finished the first square and I'm quite proud of it." });
      seedIncoming(g);
    } else if (as === "business") {
      S.user = { role: "family", name: "Tess", town: "Durham, NC", for: ["business"], business: { name: "Marigold Bakery", kind: "Food or café", size: "2 to 10" }, id: "me-family", verified: true, pledged: true, card };
      const g = grandById("grace"); const p = g.packages[0];
      add({ kind: "package", pkg: { id: p.id, title: p.title, days: p.days }, grandId: g.id, family: "Marigold Bakery", service: p.svc, mins: 0, date: isoDay(new Date(Date.now() + 4 * 86400000)), slot: "end of day", note: "Our books stop in September. Bank and card statements are ready.", price: p.price, status: "granted" });
      const t = threadFor(g.id, g.name);
      t.messages.push({ from: "me", text: "Our books stop in September. Bank and card statements are ready.", at: "9:10 am" }, { from: "them", text: "Thank you, Tess. September and October are matched. I found two charges for the same flour delivery, so please ask your supplier about a refund.", at: "4:35 pm" });
      t.unread = true; S.favorites = ["gene"];
    } else {
      S.user = { role: "family", name: "Maya", town: "Columbus, OH", for: ["me"], id: "me-family", verified: true, pledged: true, card };
      const h = grandById("harriet");
      add({ grandId: "mae", family: "Maya", service: "recipes", date: back(6), slot: "10:30 am", price: 15, status: "done", paidAt: old, released: true });
      add({ grandId: "harriet", family: "Maya", service: "mending", date: next(h), slot: period(h.times[0]).slots[0], price: 18, status: "granted", note: "The lining is coming out of my grandmother's coat. I'd like to learn to fix it myself." });
      const t = threadFor("harriet", "Harriet");
      t.messages.push({ from: "me", text: "The lining is coming out of my grandmother's coat. I'd like to learn to fix it myself.", at: "8:15 am" }, { from: "them", text: "Good, then we'll keep her stitches wherever we can. Have a needle, matching thread and a warm lamp ready.", at: "8:40 am" });
      t.unread = true; S.favorites = ["frank"];
      S.keepsakes.push({ kind: "Recipe", title: "Mae's peach cobbler", from: "Mae", when: fmtDate(back(6), { month: "long", day: "numeric", year: "numeric" }), body: "Six ripe peaches, sliced thick. Sugar until it tastes right, then a little less.\nOne cup flour, one cup sugar, one cup milk, one stick of butter melted in the pan first.\nPour the batter over the butter. Peaches on top. Don't stir, whatever you do.\nBake at 350 until the edges are brown and the kitchen smells like Sunday." });
    }
    filters = { ...filters, q: "", cat: "all", video: false, inperson: false, free: false, side: as === "business" ? "business" : "family" };
    save(); const to = as === "grand" ? "#/week" : "#/bookings";
    if (location.hash === to) render(); else location.hash = to;
  }

  function publishGrand() {
    const d = draft();
    const bgDone = d.v.background === true;
    const g = { ...d, id: S.myGrand ? S.myGrand.id : "me-" + uid(), age: ageFrom(d.birthYear), verified: bgDone, pledged: true, tz: d.tz || tz, bgStarted: d.bgStarted || Date.now(),
      volunteer: d.services.every((s) => !(s.rate > 0)), reviews: S.myGrand ? S.myGrand.reviews || [] : [], sessions: 0, paused: S.myGrand ? S.myGrand.paused : false };
    const first = !S.myGrand;
    S.myGrand = g; S.draft = null;
    S.user = { role: "grand", name: g.name, town: g.town, id: g.id };
    if (first && bgDone && !S.bookings.some((b) => b.dir === "in")) seedIncoming(g);
    save();
    location.hash = "#/week";
    setTimeout(() => {
      modal(`<div style="text-align:center"><div class="stamp big animate" aria-hidden="true">Grand!</div><h2>${first ? "You're listed, " + esc(g.name) + "." : "Profile updated."}</h2><p class="muted">${first ? "Your background check is running. Once it clears (about 10 seconds in this demo), families can book you, and two sample requests will arrive so you can see how it works." : "Families will see your changes right away."}</p><button class="btn btn-primary btn-block" data-act="closeModal">${first ? "Go to my week" : "Done"}</button></div>`);
    }, 50);
  }
  function seedIncoming(g) {
    const days = nextDays(10).filter((d) => g.days.includes(d.getDay()));
    const pick = (i) => days[i] || nextDays(10)[i + 2];
    SAMPLE_FAMILIES.slice(0, 2).forEach((f, i) => {
      const safe = g.services.filter((x) => !svc(x.id).atHome);
      const s = (safe.length ? safe : g.services)[i % (safe.length || g.services.length)];
      const price = priceFor(s.rate || 0, 60);
      const m = g.modes.find((x) => x !== "familyHome") || "video";
      S.bookings.push({ id: uid(), dir: "in", grandId: g.id, family: f.name, familyId: f.id, service: s.id, mins: 60, mode: m, date: isoDay(pick(i)), slot: period(g.times[0]).slots[0], note: f.note, price, net: netOf(price), status: "requested", created: Date.now() });
      const t = threadFor("fam-" + f.id, f.name);
      t.messages.push({ from: "them", text: f.note, at: nowTime() }); t.unread = true;
    });
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act; const v = el.dataset.v; const id = el.dataset.id;
    const curStep = () => Number(($("#grandStep") || { dataset: {} }).dataset.step || 0);
    switch (act) {
      case "toggleFor": { const d = famDraft(); const i = d.for.indexOf(v); if (i >= 0) d.for.splice(i, 1); else d.for.push(v); save(); el.setAttribute("aria-pressed", i < 0); break; }
      case "startEdit": S.draft = null; save(); break;
      case "verifyLater": {
        const d = famDraft(); d.name = ($("#fname") || {}).value || d.name; d.town = ($("#ftown") || {}).value || d.town;
        if (!d.name) { $("#ferr").textContent = "Please type your first name, so Grands know who's looking."; return; }
        S.user = { role: "family", name: d.name, town: d.town, for: d.for, id: "me-family", verified: false, pledged: false, card: null };
        save(); toast("Saved. Verify whenever you're ready, before you book."); location.hash = "#/explore"; break;
      }
      case "verify": {
        const who = el.dataset.who; const k = el.dataset.k;
        if (who === "family") { const d = famDraft(); d.name = ($("#fname") || {}).value || d.name; d.town = ($("#ftown") || {}).value || d.town; if ($("#bzname")) { d.biz = d.biz || {}; d.biz.name = $("#bzname").value; d.name = $("#bzme").value || d.name; d.town = $("#bztown").value || d.town; } d.v[k] = true; }
        else { const d = draft(); d.v[k] = k === "background" ? "pending" : true; if (k === "background") d.bgStarted = Date.now(); }
        save(); render(true);
        toast({ id: "ID photo added (demo).", selfie: "Selfie matched (demo).", background: "Background check started (demo)." }[k]);
        break;
      }
      case "gback": {
        const n = Number(el.dataset.step); collectGrandStep(n);
        location.hash = n === 1 ? "#/" : "#/join/grand/" + (n - 1); break;
      }
      case "ageShow": draft().ageShow = v; save(); $$('[data-act="ageShow"]').forEach((b) => b.setAttribute("aria-checked", b === el)); collectGrandStep(2); break;
      case "toggleSvc": {
        collectGrandStep(3);
        const arr = draft().services; const i = arr.findIndex((s) => s.id === id);
        if (i >= 0) arr.splice(i, 1); else arr.push({ id, rate: svc(id).suggested });
        save(); render(true); const btn = $(`[data-act="toggleSvc"][data-id="${id}"]`); if (btn) btn.focus(); break;
      }
      case "toggleArr": {
        collectGrandStep(curStep());
        const key = el.dataset.key; const val = key === "days" ? Number(v) : v;
        const arr = draft()[key]; const i = arr.indexOf(val);
        if (i >= 0) arr.splice(i, 1); else arr.push(val);
        save(); el.setAttribute("aria-pressed", i < 0); break;
      }
      case "starter": { const ta = $("#gabout"); ta.value = (ta.value ? ta.value.replace(/\s*$/, " ") : "") + v; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); break; }
      case "removePhoto": collectGrandStep(6); draft().photo = null; save(); render(true); break;
      case "cat": filters.cat = v; render(true); break;
      case "flt": filters[v] = !filters[v]; render(true); break;
      case "clearFilters": filters = { q: "", cat: "all", video: false, inperson: false, free: false }; render(true); break;
      case "fav": {
        const i = S.favorites.indexOf(id);
        if (i >= 0) S.favorites.splice(i, 1); else S.favorites.push(id);
        save(); render(true); toast(i >= 0 ? "Removed from saved." : "Saved. Find them under Me."); break;
      }
      case "whyVerified": {
        const g = grandById(id);
        modal(`<h2>What "verified" means</h2><ul class="safety-list"><li><strong>ID verified:</strong> ${esc(g.name)} photographed a government ID and took a live selfie, and our verification partner confirmed they match.</li><li><strong>Background checked:</strong> a check of criminal records and the national sex-offender registry, renewed every year.</li><li>We keep the results, not the documents. Nobody at Ask a Grand can see ${esc(g.name)}'s ID.</li><li>A check is a good sign, not a guarantee. That's why the first session is always on video or in public.</li></ul><p class="small muted">${g.sample ? "This is a sample profile, so these checks are illustrative." : ""}</p><button class="btn btn-primary btn-block" data-act="closeModal">Got it</button>`);
        break;
      }
      case "showPledge": modal(`<h2>The Ask a Grand pledge</h2>${pledgeList("both")}<p class="small muted">Families and Grands each add four promises of their own. <a href="#/pledge" data-act="closeModal">Read them all</a>.</p><button class="btn btn-primary btn-block" data-act="closeModal">Close</button>`); break;
      case "bset": {
        ["ofn", "orel", "ophone"].forEach((k) => { if ($("#" + k)) bookState[k] = $("#" + k).value.trim(); });
        if ($("#bnote")) bookState.note = $("#bnote").value;
        if ($("#bagree")) bookState.agree = $("#bagree").checked;
        bookState[el.dataset.k] = el.dataset.k === "mins" ? Number(v) : v; render(true);
        const again = $(`[data-act="bset"][data-k="${el.dataset.k}"][data-v="${v}"]`); if (again) again.focus(); break;
      }
      case "bookHello": {
        if ($("#bnote")) bookState.note = $("#bnote").value;
        bookState.service = "hello"; bookState.mode = "video"; bookState.mins = 15; render(true);
        toast("Booking a free 15-minute video hello."); break;
      }
      case "joinVideo": modal(`<h2>${v === "phone" ? "Phone call" : "Video call"}</h2><p>In the pilot, ${v === "phone" ? "Ask a Grand connects the call at the booked time, so neither of you sees the other's number" : "the call opens right here inside Ask a Grand, so nobody shares links or phone numbers"}. It isn't connected in this demo.</p><button class="btn btn-primary btn-block" data-act="closeModal">Got it</button>`); break;
      case "connectBank": {
        if (S.myGrand && isGrand() && !$("#grandStep")) { S.myGrand.bank = true; } else { collectGrandStep(curStep()); draft().bank = true; }
        save(); render(true); toast("Bank connected (demo). Nobody else ever sees these details."); break;
      }
      case "addCard": {
        if ($("#bnote")) bookState.note = $("#bnote").value; if ($("#bagree")) bookState.agree = $("#bagree").checked;
        S.user.card = { label: "Test card ending 4242 (demo)" }; save(); render(true); toast("Card added. Nothing is charged until after the session."); break;
      }
      case "removeCard": S.user.card = null; save(); render(true); break;
      case "btab": bTab = v; render(true); break;
      case "side": filters.side = v; filters.cat = "all"; filters.free = false; render(true); break;
      case "bizPick": { const d = famDraft(); d.biz = d.biz || {}; d.biz.name = ($("#bzname") || {}).value || d.biz.name; d.name = ($("#bzme") || {}).value || d.name; d.town = ($("#bztown") || {}).value || d.town; d.biz[el.dataset.k] = v; save(); render(true); break; }
      case "addWork": modal(`<h2>Add a job</h2><div class="field"><label for="ww">What you did</label><input class="input" id="ww" placeholder="Office manager, owner, head chef"></div><div class="field"><label for="wh">Where</label><input class="input" id="wh" placeholder="A dental office in Tampa"></div><div class="field"><label for="wy">Years</label><input class="input" id="wy" placeholder="1990 to 2018"></div><p class="error-text" id="werr" role="alert"></p><div class="btn-row"><button class="btn btn-primary" data-act="saveWork">Add to my profile</button><button class="link-btn" data-act="closeModal">Not now</button></div>`); break;
      case "saveWork": { const r = $("#ww").value.trim(), w = $("#wh").value.trim(), y = $("#wy").value.trim(); if (!r || !y) { $("#werr").textContent = "Please add what you did and the years."; return; } (S.myGrand.work = S.myGrand.work || []).push({ role: r, where: w, years: y }); save(); closeModal(); render(true); toast("Added to your work history."); break; }
      case "addLicense": modal(`<h2>Add a license</h2><p class="muted">For work that needs one, like a CPA license or a tax preparer number. We check it with the state or the IRS before it shows.</p><div class="field"><label for="ln">License</label><input class="input" id="ln" placeholder="CPA license, Florida"></div><div class="field"><label for="lnum">License number</label><input class="input" id="lnum"><span class="hint">Only Ask a Grand sees the number.</span></div><p class="error-text" id="lerr" role="alert"></p><div class="btn-row"><button class="btn btn-primary" data-act="saveLicense">Send it to be checked</button><button class="link-btn" data-act="closeModal">Not now</button></div>`); break;
      case "saveLicense": { const n = $("#ln").value.trim(); if (!n || !$("#lnum").value.trim()) { $("#lerr").textContent = "Please add the license and its number."; return; } const lic = { name: n, status: "Active", checking: true }; (S.myGrand.licenses = S.myGrand.licenses || []).push(lic); save(); closeModal(); render(true); toast("Sent. We'll check it (in this demo, about 10 seconds)."); setTimeout(() => { lic.checking = false; save(); render(true); }, BG_CHECK_MS); break; }
      case "addPkg": { const mine = bizSvcs(S.myGrand); if (!mine.length) { modal(`<h2>First, add a business service</h2><p class="muted">Projects belong to one of your services for businesses, like bookkeeping or operations.</p><div class="btn-row"><a class="btn btn-primary" href="#/join/grand/3?edit=1" data-act="startEdit">Add one</a><button class="link-btn" data-act="closeModal">Not now</button></div>`); break; }
        modal(`<h2>Add a fixed-price project</h2><p class="muted">One price, one clear result. For example: "Catch up one quarter of books, $450".</p><div class="field"><label for="pt">What the business gets</label><input class="input" id="pt" placeholder="A cash-flow check-up"></div><div class="field"><span class="label" id="psL">Which service</span><div class="chips" role="radiogroup" aria-labelledby="psL">${mine.map((s, i) => `<button type="button" role="radio" class="chip" data-act="pkgSvc" data-v="${s.id}" aria-pressed="${i === 0}" aria-checked="${i === 0}">${esc(svc(s.id).short)}</button>`).join("")}</div></div><div class="two-col"><div class="field"><label for="pp">Price $</label><input class="input" id="pp" inputmode="numeric"></div><div class="field"><label for="pd">Ready in (days)</label><input class="input" id="pd" inputmode="numeric" value="7"></div></div><div class="field"><label for="pi">What's included</label><span class="hint">One per line.</span><textarea class="input" id="pi" rows="4"></textarea></div><p class="error-text" id="perr" role="alert"></p><div class="btn-row"><button class="btn btn-primary" data-act="savePkg">Add project</button><button class="link-btn" data-act="closeModal">Not now</button></div>`); break; }
      case "pkgSvc": $$('[data-act="pkgSvc"]').forEach((x) => { x.setAttribute("aria-pressed", x === el); x.setAttribute("aria-checked", x === el); }); break;
      case "savePkg": { const t = $("#pt").value.trim(), pr = Number($("#pp").value), dy = Number($("#pd").value), inc = $("#pi").value.split("\n").map((x) => x.trim()).filter(Boolean); const sv = ($('[data-act="pkgSvc"][aria-pressed="true"]') || {}).dataset;
        if (!t) { $("#perr").textContent = "Please say what the business gets."; return; } if (!(pr > 0)) { $("#perr").textContent = "Please add a price."; return; } if (!(dy > 0)) { $("#perr").textContent = "Please say how many days it takes."; return; } if (!inc.length) { $("#perr").textContent = "Please list at least one thing that's included."; return; }
        (S.myGrand.packages = S.myGrand.packages || []).push({ id: uid(), svc: sv.v, title: t, price: pr, days: dy, includes: inc }); save(); closeModal(); render(true); toast("Project added. Businesses can order it now."); break; }
      case "delPkg": S.myGrand.packages = (S.myGrand.packages || []).filter((p) => p.id !== id); save(); render(true); break;
      case "accept": {
        const b = S.bookings.find((x) => x.id === id); b.status = "granted"; b.justGranted = true;
        const t = threadFor("fam-" + b.familyId, b.family);
        t.messages.push({ from: "system", text: `You said yes: ${fmtDate(b.date)}, ${b.slot}.` });
        save(); bTab = "upcoming"; render(true);
        const tc = S.myGrand && S.myGrand.trusted && S.myGrand.trusted.name;
        toast(tc ? `Confirmed. ${S.myGrand.trusted.name} will get a copy.` : "Confirmed. The family has been told."); break;
      }
      case "decline": modal(`<h2>Say no kindly</h2><p class="muted">The family will see a polite note. You don't have to give a reason.</p><div class="choice-grid" style="grid-template-columns:1fr">${["I'm not free then", "It's not a good fit for me", "No reason"].map((r) => `<button class="choice" data-act="confirmDecline" data-id="${id}" data-v="${esc(r)}"><span class="tick">${I.check}</span><strong>${r}</strong></button>`).join("")}</div><button class="link-btn" data-act="closeModal">Keep the request</button>`); break;
      case "confirmDecline": { const b = S.bookings.find((x) => x.id === id); b.status = "declined"; b.reason = v; save(); closeModal(); render(true); toast("Done. The family will get a kind note."); break; }
      case "done": {
        const b = S.bookings.find((x) => x.id === id);
        b.status = "done"; b.paidAt = Date.now(); save(); bTab = "past"; render(true);
        const g = grandById(b.grandId);
        toast(isGrand() ? (b.price > 0 ? `Done. Your ${usd(b.net)} is released after the family's 24-hour check.` : "Marked as done. Thank you.") : (b.price > 0 ? `Charged ${usd(b.price)}. It goes to ${g.name} after 24 hours unless you report a problem.` : "Marked as done. How did it go?"));
        break;
      }
      case "cancel": modal(`<h2>Cancel this ${isGrand() ? "session" : "booking"}?</h2><p class="muted">We'll let ${isGrand() ? "the family" : "your Grand"} know. Cancelling more than 24 hours ahead is free. Within 24 hours, half the price goes to the Grand for the time they set aside.</p><div class="btn-row"><button class="btn btn-danger" data-act="confirmCancel" data-id="${id}">Yes, cancel it</button><button class="btn btn-ghost" data-act="closeModal">Keep it</button></div>`); break;
      case "confirmCancel": {
        const b = S.bookings.find((x) => x.id === id); const was = b.status; b.status = "cancelled";
        const late = !isGrand() && was === "granted" && b.price > 0 && hoursUntil(b) < 24;
        if (late) { b.cancelFee = cents(b.price / 2); }
        save(); closeModal(); render(true);
        toast(late ? `Cancelled. Because it was within 24 hours, ${usd(b.cancelFee)} goes to your Grand for the time they set aside.` : "Cancelled. Nothing was charged."); break;
      }
      case "problem": modal(`<h2>Report a problem with this session</h2><p class="muted">We'll look into it within one business day in the pilot. If something unsafe happened, call 911 first.</p><div class="choice-grid" style="grid-template-columns:1fr">${["The session didn't happen", "Something made me uncomfortable", "I was asked for money or personal details", "Something else"].map((r) => `<button class="choice" data-act="sendReport" data-id="${id}" data-v="${esc(r)}"><span class="tick">${I.check}</span><strong>${r}</strong></button>`).join("")}</div><button class="link-btn" data-act="closeModal">Cancel</button>`); break;
      case "review": {
        const b = S.bookings.find((x) => x.id === id); const g = grandById(b.grandId);
        modal(`<h2>Thank ${esc(g.name)}</h2><form id="reviewForm"><div class="field"><span class="label" id="rsL">How was it?</span><div class="chips" role="radiogroup" aria-labelledby="rsL">${[5, 4, 3, 2, 1].map((n) => `<button type="button" class="chip" data-act="rstar" data-v="${n}" aria-pressed="${n === 5}" aria-label="${n} out of 5"><span class="stars" style="color:inherit">${I.star.repeat(n)}</span></button>`).join("")}</div></div><div class="field"><label for="rtext">Your note</label><span class="hint">${esc(g.name)} and other families will see it.</span><textarea class="input" id="rtext" maxlength="400"></textarea></div><div class="field"><span class="label">Add a photo from the day (optional)</span><span class="hint">Only if everyone in it is happy to be shared.</span><label class="btn btn-ghost" for="rphoto" style="cursor:pointer">Choose a photo</label><input type="file" id="rphoto" accept="image/*" class="sr-only"><div id="rpreview" class="note-photo-preview"></div></div><p class="error-text" id="rerr" role="alert"></p><div class="btn-row"><button class="btn btn-primary" type="button" data-act="sendReview" data-id="${id}">Send thank-you note</button><button type="button" class="link-btn" data-act="closeModal">Not now</button></div></form>`);
        break;
      }
      case "clearNotePhoto": notePhoto = null; $("#rpreview").innerHTML = ""; break;
      case "rstar": $$('[data-act="rstar"]').forEach((b) => b.setAttribute("aria-pressed", b === el)); break;
      case "sendReview": {
        const b = S.bookings.find((x) => x.id === id); const text = $("#rtext").value.trim();
        if (text.length < 5) { $("#rerr").textContent = "Please write a few words."; return; }
        const stars = Number(($('[data-act="rstar"][aria-pressed="true"]') || { dataset: { v: 5 } }).dataset.v);
        (S.extraReviews[b.grandId] = S.extraReviews[b.grandId] || []).unshift({ by: S.user.name + (S.user.business ? ", " + S.user.business.name : ", just now"), stars, text, mine: true, photo: notePhoto || null, skill: isExpertSvc(b.service) ? b.service : null });
        notePhoto = null;
        b.reviewed = true; save(); closeModal(); render(true); toast("Thank-you note sent."); break;
      }
      case "keepsake": {
        const b = S.bookings.find((x) => x.id === id); const g = grandById(b.grandId);
        const kind = b.service === "recipes" ? "Recipe" : "Story";
        modal(`<h2>Save a ${kind.toLowerCase()}</h2><p class="muted">Write it down while it's fresh. It stays with you.</p><div class="field"><label for="kt">Title</label><input class="input" id="kt" placeholder="${kind === "Recipe" ? esc(g.name) + "'s cornbread" : "The time the cow got into the church"}"></div><div class="field"><label for="kb">${kind === "Recipe" ? "What goes in, and how" : "The story"}</label><textarea class="input" id="kb"></textarea></div><p class="error-text" id="kerr" role="alert"></p><div class="btn-row"><button class="btn btn-primary" data-act="saveKeepsake" data-id="${id}" data-v="${kind}">Save keepsake</button><button class="link-btn" data-act="closeModal">Not now</button></div>`);
        break;
      }
      case "saveKeepsake": {
        const b = S.bookings.find((x) => x.id === id); const g = grandById(b.grandId);
        const title = $("#kt").value.trim(), body = $("#kb").value.trim();
        if (!title || !body) { $("#kerr").textContent = "Please add a title and a few lines."; return; }
        S.keepsakes.unshift({ kind: v, title, body, from: g.name, when: fmtDate(b.date, { month: "long", day: "numeric", year: "numeric" }) });
        save(); closeModal(); toast("Saved to your keepsakes."); break;
      }
      case "report": {
        const g = grandById(id);
        modal(`<h2>Report a concern</h2><p class="muted">${esc(g.name)} won't see who sent it. In the pilot, a person reads every report within one business day.</p><div class="choice-grid" style="grid-template-columns:1fr">${["Asked for money, a payment outside the app, a gift card or a code", "Made me uncomfortable", "Profile seems fake", "Something else"].map((r) => `<button class="choice" data-act="sendReport" data-id="${id}" data-v="${esc(r)}"><span class="tick">${I.check}</span><strong>${r}</strong></button>`).join("")}</div><p class="small muted">If anyone is in danger, call 911.</p><button class="link-btn" data-act="closeModal">Cancel</button>`);
        break;
      }
      case "reportChat": {
        const t = S.threads.find((x) => location.hash.includes(x.id));
        S.reports.push({ thread: t && t.id, reason: "Pledge-breaking words in chat", at: Date.now() }); save();
        toast("Reported. Thank you. Don't send anything while we look into it."); break;
      }
      case "sendReport": {
        S.reports.push({ ref: id, reason: v, at: Date.now() });
        const b = S.bookings.find((x) => x.id === id);
        if (b && b.status === "done" && !b.released) { b.disputed = true; b.disputedAt = Date.now(); }
        save(); closeModal(); render(true);
        toast(b && b.disputed ? "Report sent. We've paused the payment while we look into it." : "Report sent. Thank you for looking out for everyone."); break;
      }
      case "closeModal": closeModal(); break;
      case "ivSkill": {
        if ($("#ivn")) inviteState.name = $("#ivn").value; if ($("#ivr")) inviteState.rel = $("#ivr").value;
        const i = inviteState.skills.indexOf(v); if (i >= 0) inviteState.skills.splice(i, 1); else inviteState.skills.push(v);
        el.setAttribute("aria-pressed", i < 0); break;
      }
      case "copyInvite": {
        const t = $("#inviteText").textContent;
        const done = () => toast("Copied. Paste it into a text or an email.");
        const fallback = () => { const rg = document.createRange(); rg.selectNodeContents($("#inviteText")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); toast("Selected. Copy it with your device's Copy."); };
        try { navigator.clipboard.writeText(t).then(done, fallback); } catch (x) { fallback(); }
        break;
      }
      case "demoNo": { const b = S.bookings.find((x) => x.id === id); b.demoNo = true; b.status = "declined"; b.reason = "They said no"; save(); render(true); toast(`${b.forWhom.name} said no, and that's their call. Nothing was booked or charged.`); break; }
      case "newInvite": inviteState = { name: "", rel: "", skills: [], made: null }; render(true); break;
      case "textSize": S.settings.text = v; save(); render(true); break;
      case "contrast": S.settings.contrast = v; save(); render(true); break;
      case "cycleText": {
        const order = ["normal", "large", "xl"]; S.settings.text = order[(order.indexOf(S.settings.text) + 1) % 3]; save(); applySettings();
        toast("Text size: " + { normal: "Regular", large: "Large", xl: "Extra large" }[S.settings.text]); break;
      }
      case "pause": S.myGrand.paused = !S.myGrand.paused; save(); render(true); toast(S.myGrand.paused ? "You're on a break. Rest well." : "Welcome back. You're taking requests."); break;
      case "print": window.print(); break;
      case "flyerPhoto": S.myGrand.flyerNoPhoto = !S.myGrand.flyerNoPhoto; save(); render(true); toast(S.myGrand.flyerNoPhoto ? "Your flyer won't show your photo." : "Your photo is back on the flyer."); break;
      case "demoAs": seedDemo(v); break;
      case "switchRole": {
        if (isGrand()) { S.user = { role: "family", name: S.user.name, town: S.user.town, id: "me-family", verified: false, pledged: false, card: null }; save(); location.hash = "#/explore"; toast("Now seeing Ask a Grand as a family. You'll verify before booking."); }
        else if (S.myGrand) { S.user = { role: "grand", name: S.myGrand.name, town: S.myGrand.town, id: S.myGrand.id }; save(); location.hash = "#/week"; toast("Now seeing Ask a Grand as a Grand."); }
        else { location.hash = "#/join/grand/1"; toast("Make a Grand profile to see that side."); }
        break;
      }
      case "reset": modal(`<h2>Start over?</h2><p class="muted">This clears everything saved in this browser: your profile, bookings and messages.</p><div class="btn-row"><button class="btn btn-danger" data-act="confirmReset">Yes, start over</button><button class="btn btn-ghost" data-act="closeModal">Keep my things</button></div>`); break;
      case "confirmReset": { const keep = S.settings; S = fresh(); S.settings = keep; inviteState = { name: "", rel: "", skills: [], made: null }; bookState = {}; save(); closeModal(); filters = { q: "", cat: "all", video: false, inperson: false, free: false }; location.hash = "#/"; render(); break; }
    }
  });

  /* ---------- Boot ---------- */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => render()); else render();
  window.__granted = { get state() { return S; }, render, FEE, reset() { S = fresh(); save(); inviteState = { name: "", rel: "", skills: [], made: null }; filters = { q: "", cat: "all", video: false, inperson: false, free: false, side: "family" }; bookState = {}; bTab = "upcoming"; currentRoute = ""; closeModal(); } };
})();
