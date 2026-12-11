(function(){"use strict";function norm(v){return String(v||"").normalize("NFKC").toLocaleLowerCase("ja").trim()}function searchable(e){return norm([e.title,e.summary,...e.tags,...e.pattern,e.fiction_function,e.reality_gap,e.medium_reason,e.intentional_use,e.realistic_alternative,e.comedy_flip,...e.exceptions,...e.counterexamples,e.notes].join(" "))}function filter(items,state){const terms=norm(state.query).split(/\s+/).filter(Boolean);return items.filter(e=>(!state.category||e.category===state.category)&&state.tags.every(t=>e.tags.includes(t))&&terms.every(t=>searchable(e).includes(t)))}function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function relatedShuffle(items) {
  const pool = shuffle(items);
  const ordered = [];
  const tagCounts = new Map();
  for (const entry of pool) {
    for (const tag of new Set(entry.tags)) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  while (pool.length) {
    let current = pool.pop();
    ordered.push(current);
    const groupSize = 2 + Math.floor(Math.random() * 3);
    for (let step = 1; step < groupSize && pool.length; step++) {
      let bestIndex = -1;
      let bestScore = 0;
      const tags = new Set(current.tags);
      for (const [index, candidate] of pool.entries()) {
        const linked = current.related_ids?.includes(candidate.id) ||
          candidate.related_ids?.includes(current.id);
        let relevance = linked ? 8 : 0;
        for (const tag of new Set(candidate.tags)) {
          if (tags.has(tag)) relevance += 4 / Math.sqrt(tagCounts.get(tag));
        }
        const score = relevance * (0.65 + Math.random() * 0.7);
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      }
      if (bestIndex < 0) break;
      [current] = pool.splice(bestIndex, 1);
      ordered.push(current);
    }
  }
  return ordered;
}
function sort(items,mode){if(mode==="random")return [...items];if(mode==="frequency"){
  const groups = new Map();
  for (const entry of items) {
    const rank = DictionaryConstants.frequencyOrder.indexOf(entry.fiction_frequency);
    if (!groups.has(rank)) groups.set(rank, []);
    groups.get(rank).push(entry);
  }
  return [...groups.keys()].sort((a,b)=>a-b).flatMap(rank=>relatedShuffle(groups.get(rank)));
}
const a=[...items];return a.sort((x,y)=>mode==="name"?x.title.localeCompare(y.title,"ja"):mode==="new"?y.created_at.localeCompare(x.created_at):y.updated_at.localeCompare(x.updated_at)||y.created_at.localeCompare(x.created_at))}window.DictionarySearch={filter,sort,relatedShuffle};})();
