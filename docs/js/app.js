(async function(){"use strict";const $=id=>document.getElementById(id);let entries=[];let randomOrder=null;let lastRandom="";let hasAdmin=false;const params=new URLSearchParams(location.search);const state={query:params.get("q")||"",category:params.get("category")||"",tags:(params.get("tags")||"").split(",").filter(Boolean),sort:params.get("sort")||"updated"};$("searchInput").value=state.query;$("sortSelect").value=state.sort;
function syncUrl(){const p=new URLSearchParams();if(state.query)p.set("q",state.query);if(state.category)p.set("category",state.category);if(state.tags.length)p.set("tags",state.tags.join(","));if(state.sort!=="updated")p.set("sort",state.sort);history.replaceState(null,"",`${location.pathname}${p.size?`?${p}`:""}`)}
function categories(){const host=$("categoryCards");host.replaceChildren();Object.entries(DictionaryConstants.categories).forEach(([key,label])=>{const count=entries.filter(e=>e.category===key).length;const b=DictionaryRender.el("button","category-button");b.type="button";b.dataset.category=key;b.setAttribute("aria-pressed",String(state.category===key));b.append(DictionaryRender.el("strong",null,label),DictionaryRender.el("small",null,`${count}件`));b.addEventListener("click",()=>{state.category=state.category===key?"":key;render()});host.append(b)})}
function categoryTabs(){
 const host=$("categoryTabs");
 if(!host)return;
 if(!host.children.length){
  [["","すべて"],...Object.entries(DictionaryConstants.categories)].forEach(([key,label])=>{
   const button=DictionaryRender.el("button","category-tab",label);
   button.type="button";
   button.dataset.category=key;
   button.setAttribute("aria-controls","entryGrid");
   button.addEventListener("click",()=>{
    state.category=key;
    render();
    $("resultsTitle").scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
   });
   host.append(button);
  });
 }
 Array.from(host.children).forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.category===state.category)));
 host.hidden=false;
}
function tagFilters(){const host=$("tagFilters");host.replaceChildren();const tags=[...new Set(entries.flatMap(e=>e.tags))].sort((a,b)=>a.localeCompare(b,"ja"));tags.forEach(tag=>{const b=DictionaryRender.el("button","tag-chip",`#${tag}`);b.type="button";b.setAttribute("aria-pressed",String(state.tags.includes(tag)));b.addEventListener("click",()=>{state.tags=state.tags.includes(tag)?state.tags.filter(t=>t!==tag):[...state.tags,tag];render()});host.append(b)})}
function nextRandomEntry(){if(!entries.length)return null;let seen=nextRandomEntry.seen||[];try{const saved=JSON.parse(sessionStorage.getItem("sousakuGrammar.public.v1.randomSeen")||"[]");if(Array.isArray(saved))seen=saved.filter(id=>typeof id==="string")}catch{}const seenSet=new Set(seen);let pool=entries.filter(e=>!seenSet.has(e.id));if(!pool.length){lastRandom=seen[seen.length-1]||lastRandom;seen=[];pool=entries.filter(e=>e.id!==lastRandom);if(!pool.length)pool=entries}const entry=pool[Math.floor(Math.random()*pool.length)];seen.push(entry.id);nextRandomEntry.seen=seen;try{sessionStorage.setItem("sousakuGrammar.public.v1.randomSeen",JSON.stringify(seen))}catch{}return entry}
function random(){const e=nextRandomEntry();if(!e)return;lastRandom=e.id;const host=$("randomEntry");host.replaceChildren();host.append(DictionaryRender.el("p","category-label",DictionaryConstants.categories[e.category]));const h=DictionaryRender.el("h3");h.append(DictionaryRender.link(`entry.html?id=${encodeURIComponent(e.id)}`,e.title));host.append(h,DictionaryRender.el("p",null,e.summary));host.append(DictionaryRender.link(`entry.html?id=${encodeURIComponent(e.id)}`,"この項目の詳細を読む →","random-detail-link"));if(hasAdmin)host.append(DictionaryLocalAdmin.editLink(e))}
function activeFilters(){const host=$("activeFilters");host.replaceChildren();const add=(label,remove)=>{const b=DictionaryRender.el("button","tag-chip",`${label} ×`);b.type="button";b.setAttribute("aria-label",`${label}の絞り込みを解除`);b.addEventListener("click",()=>{remove();render()});host.append(b)};if(state.category)add(DictionaryConstants.categories[state.category],()=>{state.category=""});state.tags.forEach(tag=>add(`#${tag}`,()=>{state.tags=state.tags.filter(t=>t!==tag)}));host.hidden=!host.children.length;$("tagSelectionCount").textContent=state.tags.length?`（${state.tags.length}件選択中）`:""}
let frequencyOrder;
function render(){categories();categoryTabs();tagFilters();activeFilters();if(state.sort==="random"&&!randomOrder)randomOrder=DictionarySearch.relatedShuffle(entries);if(state.sort==="frequency"&&!frequencyOrder)frequencyOrder=DictionarySearch.sort(entries,"frequency");
const source=state.sort==="frequency"?frequencyOrder:state.sort==="random"?randomOrder:entries;
const matches=DictionarySearch.filter(source,state);
const filtered=state.sort==="frequency"?matches:DictionarySearch.sort(matches,state.sort);window.DictionaryReading?.remember(filtered);const cards=filtered.map(e=>{const card=DictionaryRender.entryCard(e);if(hasAdmin)card.append(DictionaryLocalAdmin.editLink(e));return card});$("entryGrid").replaceChildren(...cards);window.DictionaryReading?.refresh();$("resultCount").textContent=`${filtered.length}件 / 全${entries.length}件`;$("emptyState").hidden=filtered.length!==0;syncUrl()}
function clear(){state.query="";state.category="";state.tags=[];state.sort="updated";$("searchInput").value="";$("sortSelect").value="updated";render()}
try{hasAdmin=await DictionaryLocalAdmin.available();if(hasAdmin){DictionaryLocalAdmin.addNavigation();DictionaryLocalAdmin.watchWorkspace()}entries=hasAdmin?await DictionaryLocalAdmin.loadEntries():await DictionaryData.loadEntries(false);render();random();const visit=localStorage.getItem("sousakuGrammar.public.v1.lastVisit");if(visit){const newer=entries.filter(e=>e.updated_at>visit).length;if(newer)$("resultCount").title=`前回訪問後に${newer}件更新されています`}localStorage.setItem("sousakuGrammar.public.v1.lastVisit",DictionaryData.today())}catch(err){$("entryGrid").append(DictionaryRender.el("p","empty",err.message))}
$("searchInput").addEventListener("input",e=>{state.query=e.target.value;render()});$("sortSelect").addEventListener("change",e=>{state.sort=e.target.value;if(state.sort==="random")randomOrder=DictionarySearch.relatedShuffle(entries);render()});$("clearFilters").addEventListener("click",clear);$("emptyClear").addEventListener("click",clear);$("randomButton").addEventListener("click",random);
})();
