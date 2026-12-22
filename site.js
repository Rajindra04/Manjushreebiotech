/* Manjushree Biotech — shared script.
   Loads data.json, builds nav/footer, renders the current page from data,
   and provides the in-place admin editor (login -> edit -> save to GitHub via Worker). */
const ADMIN_API_BASE = "https://manjushree-biotech-admin.rajindra04.workers.dev";
const SESSION_KEY = "mb_admin_session", DRAFT_KEY = "mb_draft", IMG_KEY = "mb_images";
const PAGE = document.body.dataset.page;
const STATUS = { available: "Available now", planned: "Planned" };
const SUBS = [
  { h: "iso-consultation.html", t: "ISO consultation", s: "ISO 15189:2022 · biosafety · waste", p: "iso" },
  { h: "molecular-research-consultation.html", t: "Molecular research consultation", s: "Study design · molecular methods", p: "research" },
  { h: "genomics-diagnostic-consultation.html", t: "Molecular & genomics diagnostic consultation", s: "Test development · NGS · lab set-up", p: "genomics" },
];
const NAV = [
  { id: "home", l: "Home", h: "index.html" },
  { id: "consultation", l: "Consultation", h: "consultation.html", intro: { t: "Consultation", p: "Practical guidance for laboratories and researchers: quality systems, molecular research and diagnostics.", a: "All consultation" }, groups: [{ items: SUBS }] },
  { id: "services", l: "Services", h: "services.html", intro: { t: "Services", p: "Consultation, calibration and software, supporting laboratories and polyclinics from set-up to routine operation.", a: "All services" }, groups: [
    { t: "Consultation", items: SUBS },
    { t: "Laboratory support", items: [
      { h: "services.html#calibration", t: "Laboratory equipment & pipette calibration", s: "Calibration · equipment support", p: "calibration" },
      { h: "services.html#lims", t: "LIMS software installation", s: "Laboratories & polyclinics", p: "lims" } ] } ] },
  { id: "trading", l: "Trading", h: "trading.html" },
  { id: "research", l: "Research & Development", h: "research.html" },
  { id: "about", l: "About", h: "about.html" },
];
const NAV_ACTIVE = { iso: "consultation", molecular: "consultation", genomics: "consultation" };

let motionStarted = false;
let D = null, SERVER = null, IMAGES = JSON.parse(sessionStorage.getItem(IMG_KEY) || "{}"), EDIT = false;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const txt = s => esc(s).replace(/\n/g, "<br>");
const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
function set(o, p, v) { const k = p.split("."); let c = o; for (let i = 0; i < k.length - 1; i++) c = c[k[i]] ??= {}; c[k[k.length - 1]] = v; }
const E = (path, tag = "span", cls = "", ml = false) => `<${tag} class="${cls}" data-edit="${path}"${ml ? " data-ml" : ""}>${txt(get(D, path))}</${tag}>`;
const pill = (path, st) => st ? `<span class="pill" data-status="${st}" data-path="${path}">${STATUS[st] || st}</span>` : "";
const tools = (...b) => `<div class="tools edit-only">${b.join("")}</div>`;
const addBtn = (path, label = "+ Add item") => `<button class="tool" data-add="${path}">${label}</button>`;
const delBtn = (path, i) => `<button class="tool danger" data-del="${path}" data-i="${i}">Remove</button>`;

const srcOf = p => IMAGES[p] || p;
const mediaHTML = m => !m || !m.src ? "" : m.type === "video" ? `<video src="${esc(srcOf(m.src))}"${m.poster ? ` poster="${esc(m.poster)}"` : ""} autoplay muted loop playsinline preload="metadata"></video>` : `<img src="${esc(srcOf(m.src))}" alt="${esc(m.alt || "")}" loading="lazy">`;
const mediaTools = (path, has) => tools(`<button class="tool" data-media="${path}">${has ? "Replace photo" : "Use my photo"}</button><button class="tool" data-video="${path}">${has ? "Change video" : "Use a video"}</button>${has ? `<button class="tool danger" data-media-clear="${path}">Back to illustration</button>` : ""}`);
/* ---------- load ---------- */
async function load() {
  try { SERVER = await (await fetch("data.json?v=" + Date.now(), { cache: "no-store" })).json(); }
  catch (e) { document.body.innerHTML = "<p style='padding:2rem'>Could not load site data.</p>"; return; }
  const draft = sessionStorage.getItem(DRAFT_KEY);
  D = draft ? JSON.parse(draft) : JSON.parse(JSON.stringify(SERVER));
  render();
  setupAdmin();
}

/* ---------- chrome ---------- */
const chev = '<svg class="nav__chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function nav() {
  const active = NAV_ACTIVE[PAGE] || PAGE;
  const links = NAV.map(x => {
    const on = x.id === active;
    if (!x.groups) return `<a class="nav__link${on ? " is-active" : ""}" href="${x.h}">${x.l}</a>`;
    let n = 0; const list = x.groups.map(g => (g.t ? `<p class="mega__gh">${g.t}</p>` : "") + g.items.map(a => `<a href="${a.h}" data-preview="${a.p}"><span class="n">${String(++n).padStart(2, "0")}</span><span><strong>${esc(a.t)}</strong><small>${esc(a.s)}</small></span><span class="go" aria-hidden="true">→</span></a>`).join("")).join("");
    return `<div class="nav__item has-menu${on ? " is-current" : ""}"><button class="nav__trigger" type="button" aria-expanded="false">${x.l}${chev}</button><div class="mega"><div class="mega__inner"><div class="mega__intro"><div><h3>${x.intro.t}</h3><p>${x.intro.p}</p></div><a class="mega__all" href="${x.h}">${x.intro.a} <span aria-hidden="true">→</span></a></div><div class="mega__list">${list}</div><div class="mega__preview" aria-hidden="true"><div class="illus"></div></div></div></div></div>`;
  }).join("");
  const logo = `<img class="brand__seal" src="${esc(D.brand.logoUrl || "assets/seal-256.png")}" alt="" width="56" height="56"><span class="brand__word"><b>Manjushree</b><small>Biotech</small></span>`;
  $("#nav").innerHTML = `<div class="nav__inner"><a class="brand" href="index.html" aria-label="${esc(D.brand.name)} home">${logo}<button class="tool edit-only" data-logo style="position:absolute;bottom:-16px;left:0">Logo</button></a>
  <button class="nav__toggle" id="navToggle" aria-label="Menu" aria-expanded="false"><span></span></button>
  <nav class="nav__links" id="navLinks" aria-label="Primary">${links}<a class="btn btn--solid nav__cta" href="contact.html">Talk to us</a><button class="admin-trigger" id="admin-login">Admin</button><button class="admin-trigger is-logout hidden" id="admin-logout">Log out</button></nav></div>`;
  menus(); ramp();
}

/* ---------- mega-menu behaviour (hover intent, live preview, scrim, keyboard) ---------- */
let openItem = null, openT = null, closeT = null, menuBound = false;
const desktop = () => matchMedia("(min-width: 981px)").matches;
function setPreview(item, name) {
  const pv = $(".mega__preview .illus", item); if (!pv || !name || (pv.dataset.il === name && pv.firstChild)) return;
  pv.dataset.il = name; pv.innerHTML = window.ILLUS[name] || ""; pv.classList.remove("is-swap"); void pv.offsetWidth; pv.classList.add("is-swap");
}
function openMenu(item) {
  if (openItem === item) return; if (openItem) closeMenu(openItem, true);
  openItem = item; item.classList.add("is-open"); $(".nav__trigger", item).setAttribute("aria-expanded", "true");
  if (desktop()) { document.body.classList.add("menu-open"); const f = $(".mega__list a", item); $$(".mega__list a", item).forEach((a, i) => a.classList.toggle("is-active", i === 0)); setPreview(item, f?.dataset.preview); }
}
function closeMenu(item, keep) {
  item.classList.remove("is-open"); $(".nav__trigger", item).setAttribute("aria-expanded", "false");
  if (openItem === item) openItem = null; if (!keep && !openItem) document.body.classList.remove("menu-open");
}
function menus() {
  openItem = null; document.body.classList.remove("menu-open");
  $$(".nav__item.has-menu").forEach(item => {
    $(".nav__trigger", item).onclick = e => { e.preventDefault(); openItem === item ? closeMenu(item) : openMenu(item); };
    item.onmouseenter = () => { if (!desktop()) return; clearTimeout(closeT); clearTimeout(openT); openT = setTimeout(() => openMenu(item), openItem ? 0 : 110); };
    item.onmouseleave = () => { if (!desktop()) return; clearTimeout(openT); closeT = setTimeout(() => closeMenu(item), 180); };
    item.addEventListener("focusout", e => { if (desktop() && !item.contains(e.relatedTarget)) closeMenu(item); });
    $$(".mega__list a[data-preview]", item).forEach(a => { const on = () => { $$(".mega__list a", item).forEach(x => x.classList.toggle("is-active", x === a)); setPreview(item, a.dataset.preview); }; a.onmouseenter = on; a.onfocus = on; });
  });
  const tg = $("#navToggle"), ln = $("#navLinks");
  tg.onclick = () => { const o = ln.classList.toggle("open"); tg.setAttribute("aria-expanded", o); if (!o && openItem) closeMenu(openItem); };
  $$("a", ln).forEach(a => a.addEventListener("click", () => { ln.classList.remove("open"); tg.setAttribute("aria-expanded", "false"); if (openItem) closeMenu(openItem); }));
  if (menuBound) return; menuBound = true;
  const scrim = document.createElement("div"); scrim.className = "scrim"; document.body.appendChild(scrim); scrim.onclick = () => openItem && closeMenu(openItem);
  document.addEventListener("click", e => { if (openItem && !openItem.contains(e.target)) closeMenu(openItem); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && openItem) { const t = $(".nav__trigger", openItem); closeMenu(openItem); t.focus(); } });
}
/* header turns from frosted glass to solid teal as the hero scrolls away */
let rampBound = false;
function ramp() {
  const el = $("#nav"), RAMP = 260;
  const update = () => {
    const hero = $(".hero"), end = Math.max(RAMP, (hero ? hero.offsetHeight : 0) - el.offsetHeight), start = end - RAMP;
    const t = Math.min(1, Math.max(0, (scrollY - start) / (end - start))), p = t * t * (3 - 2 * t);
    el.style.setProperty("--p", p.toFixed(3)); el.classList.toggle("nav--solid", p > .5);
  };
  update(); if (rampBound) return; rampBound = true;
  addEventListener("scroll", () => requestAnimationFrame(update), { passive: true }); addEventListener("resize", update);
}
function footer() {
  const c = D.contact;
  $("#footer").innerHTML = `<div class="wrap"><div class="footer__grid"><div><img class="brand__seal" src="assets/seal-256.png" alt="Manjushree Biotech seal" width="64" height="64"><p style="max-width:32ch">${txt(D.brand.footer)}</p></div>
  <div><h4>Services</h4><a href="consultation.html">Consultation</a><a href="services.html#calibration">Equipment &amp; pipette calibration</a><a href="services.html#lims">LIMS installation</a><a href="trading.html">Trading</a></div>
  <div><h4>Company</h4><a href="index.html">Home</a><a href="research.html">Research &amp; Development</a><a href="about.html">About</a><a href="contact.html">Contact</a></div>
  <div><h4>Contact</h4><a href="mailto:${esc(c.email)}">${esc(c.email)}</a><span>${esc(c.location)}</span></div></div>
  <div class="footer__bottom"><span>&copy; ${new Date().getFullYear()} ${esc(D.brand.name)}. All rights reserved.</span><span>manjushreebiotech.com.np</span></div></div>`;
}

/* ---------- page renderer ---------- */
function render() {
  const P = D.pages[PAGE], b = `pages.${PAGE}`;
  document.title = `${P.title} | ${D.brand.name}`;
  $('meta[name=description]')?.setAttribute("content", P.desc || "");
  nav(); footer();
  const h = P.hero, acts = (h.actions || []).map(a => `<a class="btn ${a.style === "ghost" ? "btn--ghost" : "btn--solid"}" href="${esc(a.href)}">${esc(a.label)}</a>`).join("");
  const chips = h.chips ? `<div class="chips">${h.chips.map((c, i) => `<span class="chip" data-status="${c.status}" data-path="${b}.hero.chips.${i}.status"><span data-edit="${b}.hero.chips.${i}.label">${esc(c.label)}</span></span>`).join("")}</div><p class="muted edit-only" style="font-size:.8rem;margin-top:.6rem">Tip: click a dot to switch Available / Planned.</p>` : "";
  const fl = ["dna", "flask", "shield"].map((n, i) => `<span class="float-ic f${i + 1}" aria-hidden="true">${window.ICON(n, 22)}</span>`).join("");
  const il = (h.media?.src || h.illus) ? `<div class="hero__art"><div class="illus">${h.media?.src ? mediaHTML(h.media) : window.ILLUS[h.illus] || ""}</div>${h.media?.src || h.illus === "lotus" ? "" : fl}${mediaTools(b + ".hero.media", !!h.media?.src)}</div>` : "";
  $("#main").innerHTML = `<section class="hero"><div class="wrap"><div class="${il ? "hero__grid" : ""}"><div>${E(b + ".hero.label", "span", "eyebrow")}${E(b + ".hero.title", "h1")}${E(b + ".hero.subtitle", "p", "lede", true)}<div class="actions">${acts}</div>${chips}</div>${il}</div></div></section>` +
    P.sections.map((s, i) => sec(s, `${b}.sections.${i}`)).join("");
  if (EDIT) document.body.classList.add("edit-mode");
  bindAdmin();
  if (!motionStarted) { motionStarted = true; if (!EDIT) window.Motion?.init(); }
  if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView(), 50);
}
function head(s, p) {
  if (!s.heading && !s.label) return "";
  return `<div class="section__head">${E(p + ".label", "span", "eyebrow")}<div>${E(p + ".heading", "h2")}${s.intro != null ? E(p + ".intro", "p", "lede", true) : ""}</div></div>`;
}
function sec(s, p) {
  const id = s.id ? ` id="${s.id}"` : "", alt = s.alt ? " section--alt" : "";
  const wrap = inner => `<section class="section${alt}"${id}><div class="wrap">${inner}</div></section>`;
  switch (s.type) {
    case "cards": return wrap(head(s, p) + `<div class="grid">${s.items.map((it, i) => {
      const ip = `${p}.items.${i}`, body = `${it.media?.src ? `<div class="illus">${mediaHTML(it.media)}</div>` : it.illus ? `<div class="illus">${window.ILLUS[it.illus] || ""}</div>` : ""}${it.illus || it.media ? mediaTools(ip + ".media", !!it.media?.src) : ""}${it.tag ? `<div class="n">${esc(it.tag)}</div>` : `<div class="n">${String(i + 1).padStart(2, "0")}</div>`}${pill(ip + ".status", it.status)}${E(ip + ".title", "h3")}${E(ip + ".desc", "p", "", true)}${it.href ? `<span class="go">${esc(it.cta || "Learn more")} →</span>` : ""}${tools(delBtn(p + ".items", i))}`;
      return it.href ? `<a class="card" href="${esc(it.href)}">${body}</a>` : `<div class="card">${body}</div>`;
    }).join("")}</div>${tools(addBtn(p + ".items"))}`);
    case "packages": return wrap(head(s, p) + s.items.map((k, i) => {
      const kp = `${p}.items.${i}`;
      return `<div class="pkg">${pill(kp + ".status", k.status)}${k.ref ? E(kp + ".ref", "div", "pkg__ref") : ""}${E(kp + ".title", "h3")}${k.intro != null ? E(kp + ".intro", "p", "muted", true) : ""}<div class="pkg__groups">${k.groups.map((g, j) => `<div>${E(`${kp}.groups.${j}.label`, "h4")}<ul>${g.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${tools(`<button class="tool" data-list="${kp}.groups.${j}.items">Edit list</button>`)}</div>`).join("")}</div>${tools(delBtn(p + ".items", i))}</div>`;
    }).join(""));
    case "split": return wrap(`<div class="split"><div>${E(p + ".label", "span", "eyebrow")}${E(p + ".heading", "h2")}<div class="prose">${E(p + ".text", "p", "", true)}</div></div><div class="panel"><h3>${E(p + ".sideHeading", "span")}</h3><ul class="checks">${s.checks.map(c => `<li>${esc(c)}</li>`).join("")}</ul>${tools(`<button class="tool" data-list="${p}.checks">Edit list</button>`)}</div></div>`);
    case "steps": return wrap(head(s, p) + `<div class="steps">${s.items.map((it, i) => `<div class="step">${E(`${p}.items.${i}.title`, "h3")}${E(`${p}.items.${i}.desc`, "p", "", true)}</div>`).join("")}</div>`);
    case "cta": return wrap(`<div class="cta"><div>${E(p + ".heading", "h2")}${E(p + ".text", "p", "", true)}</div><a class="btn btn--saffron" href="${esc(s.href)}">${esc(s.button)}</a></div>`);
    case "contact": {
      const c = D.contact;
      return wrap(`<div class="contact"><div><h2>${E("contact.heading", "span")}</h2><dl><dt>Email</dt><dd><a href="mailto:${esc(c.email)}">${E("contact.email")}</a></dd><dt>Location</dt><dd>${E("contact.location")}</dd><dt>Phone</dt><dd>${E("contact.phone")}</dd><dt>Website</dt><dd>manjushreebiotech.com.np</dd></dl></div>
      <form id="cform"><div class="frow"><label>Name<input name="name" required></label><label>Email<input type="email" name="email" required></label></div>
      <label>I'm interested in<select name="topic"><option>ISO consultation</option><option>Molecular research consultation</option><option>Molecular &amp; genomics diagnostic consultation</option><option>Laboratory equipment &amp; pipette calibration</option><option>LIMS software installation</option><option>Trading / product enquiry</option><option>Something else</option></select></label>
      <label>Message<textarea name="msg" rows="5" required></textarea></label><button class="btn btn--solid" type="submit">Send message</button><p class="muted" style="font-size:.82rem">Opens your email app with the message ready to send.</p></form></div>`);
    }
  }
  return "";
}
document.addEventListener("submit", e => {
  if (e.target.id !== "cform") return; e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  location.href = `mailto:${D.contact.email}?subject=${encodeURIComponent(f.topic + " enquiry from " + f.name)}&body=${encodeURIComponent(f.msg + "\n\n" + f.name + " <" + f.email + ">")}`;
});

/* ---------- admin ---------- */
const token = () => { const t = sessionStorage.getItem(SESSION_KEY); if (!t || !t.includes(".")) return null; if (Date.now() / 1000 >= parseInt(t, 10)) { sessionStorage.removeItem(SESSION_KEY); return null; } return t; };
function overlay(html) { const o = document.createElement("div"); o.className = "overlay open"; o.setAttribute("data-lenis-prevent", ""); o.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(o); o.onclick = e => { if (e.target === o) o.remove(); }; return o; }
function setupAdmin() {
  if (!$("#savebar")) document.body.insertAdjacentHTML("beforeend", `<div class="savebar" id="savebar"><span id="savestat">No unsaved changes.</span><span style="display:flex;gap:.6rem"><button class="btn btn--ghost" id="discard">Discard</button><button class="btn btn--saffron" id="save">Save changes (permanent)</button></span></div>`);
  $("#save").onclick = save; $("#discard").onclick = () => { if (confirm("Discard all unsaved changes?")) { sessionStorage.removeItem(DRAFT_KEY); sessionStorage.removeItem(IMG_KEY); IMAGES = {}; D = JSON.parse(JSON.stringify(SERVER)); render(); } };
  const t = token();
  if (t) fetch(`${ADMIN_API_BASE}/verify`, { headers: { Authorization: `Bearer ${t}` } }).then(r => r.ok ? enter() : sessionStorage.removeItem(SESSION_KEY)).catch(() => {});
}
function bindAdmin() {
  $("#admin-login").onclick = login; $("#admin-logout").onclick = () => { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(DRAFT_KEY); location.reload(); };
  $("#admin-login").classList.toggle("hidden", EDIT); $("#admin-logout").classList.toggle("hidden", !EDIT);
}
function enter() { EDIT = true; window.ScrollTrigger?.getAll().forEach(t => t.kill()); render(); document.body.classList.add("edit-mode"); bindAdmin(); $("#savebar")?.classList.add("open"); }
function login() {
  const o = overlay(`<h3>Admin login</h3><p class="muted" style="font-size:.9rem">Enter the site password to edit content in place.</p><form id="lf" autocomplete="on"><label>Password<input type="password" id="pw" name="password" autocomplete="current-password"></label><div class="err" id="lerr" role="alert"></div><div class="row"><button class="btn btn--ghost" type="button" id="c">Cancel</button><button class="btn btn--solid" type="submit" id="ok">Log in</button></div></form>`);
  const pw = $("#pw", o), err = m => { const e = $("#lerr", o); e.textContent = m; e.classList.add("show"); };
  setTimeout(() => pw.focus(), 60); o.onclick = e => { if (e.target === o) o.remove(); };
  $("#c", o).onclick = () => o.remove();
  $("#lf", o).onsubmit = async e => {
    e.preventDefault(); $("#lerr", o).classList.remove("show");
    if (!pw.value) { err("Please enter the password."); pw.focus(); return; }
    const btn = $("#ok", o); btn.disabled = true; btn.textContent = "Logging in...";
    try {
      const r = await fetch(`${ADMIN_API_BASE}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw.value }) });
      if (r.status === 401 || r.status === 403) { err("Incorrect password."); pw.select(); }
      else if (!r.ok) err(`The admin server returned an error (${r.status}). Check the Worker is deployed and its secrets are set.`);
      else { sessionStorage.setItem(SESSION_KEY, (await r.json()).token); o.remove(); enter(); return; }
    } catch (x) { err("Could not reach the admin server. Logins only work from the live site address (https://manjushreebiotech.com.np), because the Worker only accepts requests from that origin."); }
    btn.disabled = false; btn.textContent = "Log in";
  };
}
const dirty = () => { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(D)); $("#savestat").textContent = "Editing — changes are not yet saved."; };
function editor(title, val, ml, done) {
  const o = overlay(`<h3>${title}</h3>${ml ? `<textarea rows="9"></textarea>` : `<input>`}<div class="row"><button class="btn btn--ghost" id="c">Cancel</button><button class="btn btn--solid" id="ok">Apply</button></div>`);
  const f = $("textarea,input", o); f.value = val; f.focus();
  $("#c", o).onclick = () => o.remove(); $("#ok", o).onclick = () => { done(f.value); o.remove(); };
}
function blank(o) { const n = {}; for (const k in o) n[k] = typeof o[k] === "string" ? (k === "status" || k === "href" ? o[k] : "New text") : Array.isArray(o[k]) ? [] : o[k]; return n; }
document.addEventListener("click", e => {
  if (!EDIT) return;
  const t = e.target;
  const ed = t.closest("[data-edit]"), st = t.closest("[data-status]"), ad = t.closest("[data-add]"), dl = t.closest("[data-del]"), li = t.closest("[data-list]");
  if (t.closest("[data-media-clear]")) { e.preventDefault(); const p = t.closest("[data-media-clear]").dataset.mediaClear; set(D, p, null); dirty(); render(); return; }
  if (t.closest("[data-video]")) { e.preventDefault(); const p = t.closest("[data-video]").dataset.video; editor("Video address (.mp4 or .webm)", get(D, p)?.src || "", false, v => { v = v.trim(); if (!v) return; set(D, p, { type: "video", src: v, poster: get(D, p)?.poster || "", alt: "" }); dirty(); render(); }); return; }
  if (t.closest("[data-media]")) { e.preventDefault(); const p = t.closest("[data-media]").dataset.media; pickImage(src => { set(D, p, { type: "image", src, alt: "" }); dirty(); render(); }); return; }
  if (t.closest("[data-logo]")) { e.preventDefault(); const f = document.createElement("input"); f.type = "file"; f.accept = "image/*"; f.onchange = () => { const r = new FileReader(); r.onload = () => { const p = `images/logo-${Date.now()}.${(f.files[0].name.split(".").pop() || "png").toLowerCase()}`; IMAGES[p] = r.result; sessionStorage.setItem(IMG_KEY, JSON.stringify(IMAGES)); D.brand.logoUrl = p; dirty(); $(".brand img").src = r.result; }; r.readAsDataURL(f.files[0]); }; f.click(); return; }
  if (dl) { e.preventDefault(); if (!confirm("Remove this item?")) return; get(D, dl.dataset.del).splice(+dl.dataset.i, 1); dirty(); render(); return; }
  if (ad) { e.preventDefault(); const a = get(D, ad.dataset.add); a.push(blank(a[a.length - 1] || { title: "", desc: "" })); dirty(); render(); return; }
  if (li) { e.preventDefault(); editor("Edit list (one item per line)", get(D, li.dataset.list).join("\n"), true, v => { set(D, li.dataset.list, v.split("\n").map(s => s.trim()).filter(Boolean)); dirty(); render(); }); return; }
  if (st && t.closest(".chip,.pill") && !t.closest("[data-edit]")) { e.preventDefault(); const p = st.dataset.path; set(D, p, get(D, p) === "available" ? "planned" : "available"); dirty(); render(); return; }
  if (ed) { e.preventDefault(); const p = ed.dataset.edit; editor("Edit text", get(D, p) ?? "", ed.hasAttribute("data-ml"), v => { set(D, p, v); dirty(); render(); }); }
}, true);
/* pick an image, shrink it (max 1600px, JPEG) and queue it for the next Save */
function pickImage(done) {
  const f = document.createElement("input"); f.type = "file"; f.accept = "image/*";
  f.onchange = () => {
    const img = new Image(), url = URL.createObjectURL(f.files[0]);
    img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const path = `images/media-${Date.now()}.jpg`; IMAGES[path] = c.toDataURL("image/jpeg", .82); try { sessionStorage.setItem(IMG_KEY, JSON.stringify(IMAGES)); } catch { alert("That photo is too large to keep in the browser while editing. Try a smaller image."); delete IMAGES[path]; return; } done(path); };
    img.src = url;
  };
  f.click();
}
async function save() {
  const t = token(); if (!t) { alert("Your admin session expired. Please log in again."); location.reload(); return; }
  const b = $("#save"); b.disabled = true; b.textContent = "Saving...";
  try {
    const r = await fetch(`${ADMIN_API_BASE}/save`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ dataJson: D, images: Object.entries(IMAGES).map(([path, base64]) => ({ path, base64 })), commitMessage: "Admin: update site content via dashboard" }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.error || `Save failed (${r.status})`) + (j.detail ? "\n\n" + j.detail : "")); }
    alert("Saved and committed to GitHub. It may take a minute to go live.");
    IMAGES = {}; sessionStorage.removeItem(IMG_KEY); sessionStorage.removeItem(DRAFT_KEY); SERVER = JSON.parse(JSON.stringify(D)); $("#savestat").textContent = "All changes saved.";
  } catch (err) { alert("Failed to save: " + err.message); } finally { b.disabled = false; b.textContent = "Save changes (permanent)"; }
}
load();
