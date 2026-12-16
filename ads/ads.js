/* Game Ads reel (/ads): only the Game Ads rows of the same Google Sheet as the main site.
   Optional sheet column "AI" (Có / Không): "Có" puts a small AI badge on that clip. */
(async () => {
  const D = window.PORTFOLIO, $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
  const yes = (v) => /^(co|yes|true|1|x|ai)$/.test(fold(v));

  $("#yr").textContent = new Date().getFullYear();
  addEventListener("scroll", () => $(".top").classList.toggle("scrolled", scrollY > 8), { passive: true });

  // tools: editing software first, then the AI tools
  const soft = ["Premiere Pro", "After Effects", "Photoshop"].filter((s) => D.software.includes(s));
  $("#tools").innerHTML = soft.map((s) => `<li>${esc(s)}</li>`).join("") + D.ai.map((s) => `<li class="ai">${esc(s)}</li>`).join("");

  // email: copy on click (works without a mail app), mailto as fallback
  const mail = $("#mail"), email = D.contact.email, mailLabel = `✉ ${email}`;
  mail.textContent = mailLabel;
  mail.onclick = async () => {
    try { await navigator.clipboard.writeText(email); mail.textContent = "✓ Email copied"; } catch (e) { location.href = `mailto:${email}`; }
    setTimeout(() => (mail.textContent = mailLabel), 1800);
  };

  const sec = D.sections.find((s) => s.id === "game-ads");
  if (sec.archive) { const a = $("#archive"); a.href = sec.archive.url; a.hidden = false; }

  /* ---------- videos ---------- */
  function parseVideo(url) {
    if (!url) return null; let m;
    if ((m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([\w-]{11})/)))
      return { kind: "yt", loop: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&mute=1&loop=1&playlist=${m[1]}&controls=0&playsinline=1&rel=0&modestbranding=1&disablekb=1`,
        embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1&playsinline=1`, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
    if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/))) {
      const h = m[2] && !/^\d+$/.test(m[2]) ? `&h=${m[2]}` : "";
      return { kind: "vimeo", loop: `https://player.vimeo.com/video/${m[1]}?autoplay=1&muted=1&loop=1&autopause=0&controls=0&title=0&byline=0&portrait=0&dnt=1${h}`,
        embed: `https://player.vimeo.com/video/${m[1]}?autoplay=1&title=0&byline=0&portrait=0&dnt=1${h}`, thumb: `https://vumbnail.com/${m[1]}.jpg` };
    }
    if ((m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)))
      return { kind: "drive", embed: `https://drive.google.com/file/d/${m[1]}/preview`, thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800` };
    if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { kind: "file", src: url, embed: url };
    return null;
  }
  function parseCSV(t) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; } else if (c !== "\r") cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  const isVert = (k) => { const f = fold(k); if (/doc|vert|9:16/.test(f)) return true; const m = f.match(/(\d+)\s*[x:]\s*(\d+)/); return m ? +m[2] > +m[1] : false; };

  let list = sec.items.map((it) => ({ video: it.video, vert: it.format === "vertical", ai: false }));
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${D.sheetId}/gviz/tq?tqx=out:csv`);
    if (!r.ok) throw 0;
    const rows = parseCSV(await r.text()), head = rows.shift().map(fold);
    const col = (re) => head.findIndex((h) => re.test(h));
    const ci = { link: col(/link/), group: col(/nhom|group/), frame: col(/khung|frame/), show: col(/hien|show/), ai: col(/^ai\b|ai tool|dung ai/) };
    const got = rows.filter((rw) => /game/.test(fold(rw[ci.group])) && !(ci.show >= 0 && /^(khong|no|an)$/.test(fold(rw[ci.show]))))
      .map((rw) => ({ video: (rw[ci.link] || "").trim(), vert: isVert(rw[ci.frame]), ai: ci.ai >= 0 && yes(rw[ci.ai]) }));
    if (got.length) list = got;
  } catch (e) { /* keep data.js */ }
  list.forEach((it) => (it.v = parseVideo(it.video)));
  const wide = list.filter((it) => !it.vert), vert = list.filter((it) => it.vert);
  const all = [...wide, ...vert];
  all.forEach((it, i) => (it.name = `Game_creative_${String(i + 1).padStart(2, "0")}`));

  const card = (it) => {
    const i = all.indexOf(it);
    if (!it.v) return `<div class="clip soon">coming soon</div>`;
    return `<button class="clip${it.v.loop || it.v.src ? "" : " still"}" type="button" data-i="${i}" aria-label="Play ${it.name} with sound"` +
      (it.v.thumb ? ` style="background-image:url('${it.v.thumb}')"` : "") + `>` +
      `<span class="play"><i>▶</i></span><span class="tag">${String(i + 1).padStart(2, "0")}</span>${it.ai ? `<span class="ai">AI</span>` : ""}</button>`;
  };
  $("#g-wide").innerHTML = wide.map(card).join("");
  $("#g-vert").innerHTML = vert.map(card).join("");
  $("#n-wide").textContent = `${wide.length} clips`;
  $("#n-vert").textContent = `${vert.length} clips`;
  // desktop: 5, 6 or 7 columns, whichever leaves the fewest clips alone on the last row
  const fit = [5, 6, 7].map((c) => [(c - vert.length % c) % c, c]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][1];
  const setCols = () => $("#g-vert").style.setProperty("--vc", innerWidth > 1100 ? fit : ""); setCols(); addEventListener("resize", setCols);
  if (!wide.length) $("#landscape").hidden = true;
  if (!vert.length) $("#vertical").hidden = true;

  /* ---------- silent loops for the clips on screen (a few at a time, nearest the middle first) ---------- */
  const MAX = matchMedia("(max-width: 640px)").matches ? 4 : 10;
  const clips = [...document.querySelectorAll(".clip[data-i]")].filter((el) => { const v = all[+el.dataset.i].v; return v.loop || v.src; });
  const inView = new Set();
  function start(el) {
    if (el.dataset.on) return; el.dataset.on = "1";
    const v = all[+el.dataset.i].v;
    const m = v.src ? Object.assign(document.createElement("video"), { src: v.src, muted: true, loop: true, playsInline: true, autoplay: true })
      : Object.assign(document.createElement("iframe"), { src: v.loop, allow: "autoplay; fullscreen; picture-in-picture", tabIndex: -1, title: "" });
    m.setAttribute("aria-hidden", "true");
    if (v.src) m.addEventListener("playing", () => el.classList.add("live"), { once: true });
    else m.addEventListener("load", () => setTimeout(() => el.classList.add("live"), 700), { once: true });
    el.prepend(m);
  }
  function stop(el) { if (!el.dataset.on) return; delete el.dataset.on; el.classList.remove("live"); el.querySelector("iframe,video")?.remove(); }
  let tmr = 0;
  function pick() {
    clearTimeout(tmr);
    tmr = setTimeout(() => {
      if (!$("#lb").hidden) return;
      const mid = innerHeight / 2;
      const keep = [...inView].map((el) => { const r = el.getBoundingClientRect(); return [Math.abs(r.top + r.height / 2 - mid), el]; })
        .sort((a, b) => a[0] - b[0]).slice(0, MAX).map((x) => x[1]);
      clips.forEach((el) => (keep.includes(el) ? start(el) : stop(el)));
    }, 250);
  }
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target))); pick(); }, { threshold: 0.35 });
  clips.forEach((el) => io.observe(el));
  addEventListener("scroll", pick, { passive: true });

  /* ---------- viewer with sound ---------- */
  const lb = $("#lb"), frame = $("#lb-frame");
  let cur = -1;
  const playable = all.map((it, i) => (it.v ? i : -1)).filter((i) => i >= 0);
  function open(i) {
    cur = i; const it = all[i];
    clips.forEach(stop);
    frame.className = "lb-frame " + (it.vert ? "v" : "w");
    frame.innerHTML = it.v.src ? `<video src="${esc(it.v.src)}" controls autoplay playsinline></video>`
      : `<iframe src="${esc(it.v.embed)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${it.name}"></iframe>`;
    lb.hidden = false; document.body.style.overflow = "hidden";
    $("#lb-x").focus();
  }
  function close() { lb.hidden = true; frame.innerHTML = ""; document.body.style.overflow = ""; document.querySelector(`.clip[data-i="${cur}"]`)?.focus(); pick(); }
  const step = (d) => { const k = playable.indexOf(cur); open(playable[(k + d + playable.length) % playable.length]); };
  document.addEventListener("click", (e) => { const c = e.target.closest(".clip[data-i]"); if (c) open(+c.dataset.i); });
  $("#lb-x").onclick = close; $("#lb-prev").onclick = () => step(-1); $("#lb-next").onclick = () => step(1);
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
  });
})();
