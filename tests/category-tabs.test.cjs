const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../docs/js/app.js'), 'utf8');
const functionSource = source.slice(source.indexOf('function categoryTabs()'), source.indexOf('function tagFilters()'));
function setup(reduced = false) {
 const host = {children: [], hidden: true, append(button) {this.children.push(button);}};
 const state = {category: 'reaction', query: '猫', tags: ['動物'], sort: 'name'};
 const scrolls = [];
 const context = {state, Array, String, $: id => id === 'categoryTabs' ? host : {scrollIntoView: options => scrolls.push(options)},
  DictionaryConstants: {categories: {language:'創作言語',reaction:'創作反応',situation:'創作状況',causality:'創作因果',direction:'創作演出'}},
  DictionaryRender: {el: (tag, className, text) => ({text, dataset:{}, attrs:{}, setAttribute(k,v){this.attrs[k]=v;}, addEventListener(k,fn){this[k]=fn;}})},
  window: {matchMedia: () => ({matches:reduced})}};
 vm.createContext(context);
 vm.runInContext(functionSource, context);
 context.render = () => context.categoryTabs();
 context.categoryTabs();
 return {host,state,scrolls,context};
}
test('thumb index reflects category and retains focusable buttons on rerender', () => {
 const {host,state,context}=setup();
 assert.equal(host.children.length,6);
 assert.equal(host.hidden,false);
 const buttons=[...host.children];
 assert.equal(buttons[2].attrs['aria-pressed'],'true');
 state.category='direction'; context.categoryTabs();
 assert.equal(host.children[5],buttons[5]);
 assert.equal(buttons[2].attrs['aria-pressed'],'false');
 assert.equal(buttons[5].attrs['aria-pressed'],'true');
});
test('category and all tabs preserve query, tags and sorting', () => {
 const {host,state,scrolls}=setup();
 host.children[1].click();
 assert.equal(state.category,'language');
 assert.equal(state.query,'猫'); assert.deepEqual(state.tags,['動物']); assert.equal(state.sort,'name');
 host.children[0].click();
 assert.equal(state.category,''); assert.equal(host.children[0].attrs['aria-pressed'],'true');
 assert.equal(scrolls.length,2);
});
test('thumb index respects reduced motion', () => {
 const {host,scrolls}=setup(true);host.children[1].click();
 assert.equal(scrolls[0].behavior,'instant');
});
