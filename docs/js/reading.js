(() => {
  "use strict";
  const prefix = "sousakuGrammar.reading.";
  function read(key, fallback) {
    try { return JSON.parse(sessionStorage.getItem(prefix + key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, value) {
    try { sessionStorage.setItem(prefix + key, JSON.stringify(value)); } catch {}
  }
  function todayIds() {
    const record = read("today", {});
    return record.date === DictionaryData.today() ? record.ids : [];
  }
  function refresh() {
    const seen = new Set(todayIds());
    for (const mark of document.querySelectorAll("[data-read-id]")) {
      mark.hidden = !seen.has(mark.dataset.readId);
    }
  }
  function visit(id) {
    write("today", {date: DictionaryData.today(), ids: [...new Set([...todayIds(), id])]});
  }
  function marker(id) {
    const mark = DictionaryRender.el("small", "read-mark", "既読");
    mark.dataset.readId = id;
    mark.hidden = true;
    return mark;
  }
  function navigate(host, entries, id) {
    const available = new Set(entries.map(item => item.id));
    let order = read("order", []).filter(key => available.has(key));
    if (!order.includes(id)) {
      order = DictionarySearch.sort([...entries], "updated").map(item => item.id);
      write("order", order);
    }
    const index = order.indexOf(id);
    const nav = DictionaryRender.el("nav", "entry-pager");
    nav.setAttribute("aria-label", "項目の移動");
    for (const [offset, label] of [[-1, "← 前の項"], [1, "次の項 →"]]) {
      const target = order[index + offset];
      if (target) {
        const link = DictionaryRender.link("entry.html?id=" + encodeURIComponent(target), label);
        link.rel = offset < 0 ? "prev" : "next";
        nav.append(link);
      }
    }
    if (nav.childElementCount) {
      host.before(nav.cloneNode(true));
      host.append(nav);
    }
  }
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  function scheduleMidnight() {
    const next = new Date();
    next.setHours(24, 0, 0, 0);
    setTimeout(() => { refresh(); scheduleMidnight(); }, next.getTime() - Date.now());
  }
  scheduleMidnight();
  window.DictionaryReading = {marker, refresh, visit, navigate, remember: items => write("order", items.map(item => item.id))};
})();
