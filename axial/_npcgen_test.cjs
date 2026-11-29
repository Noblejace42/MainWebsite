// Run with node axial/_npcgen_test.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const page = read('axial/npcgen.html');
const data = new Map();
let state = 91523;
const math = Object.create(Math);
math.random = () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 0x100000000;
};
const document = {
  getElementById(id) {
    assert.ok(page.includes('id="' + id + '"'), 'The page must supply #' + id);
    if (!data.has(id)) data.set(id, {
      hidden: id === 'roster',
      addEventListener(event, cb) { this[event] = cb; },
      focus() {}
    });
    return data.get(id);
  }
};
assert.match(page, /<script[^>]+src="npcgen\.js"[^>]*defer/);
vm.runInNewContext(read('axial/npcgen.js'), { document, Math: math });
const control = document.getElementById('generate');
const roster = document.getElementById('roster');
assert.equal(roster.hidden, true);

let previous;
for (let n = 0; n < 200; n++) {
  control.click();
  const result = document.getElementById('roster-groups').innerHTML;
  assert.equal(roster.hidden, false);
  assert.notEqual(result, previous);
  previous = result;
  const tiers = [...result.matchAll(/<h3>([^<]+)<\/h3>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(tiers.map(t => t[1]), ['Boss', 'Hard', 'Intermediate', 'Easy']);
  assert.deepEqual(tiers.map(t => [...t[2].matchAll(/<article\b/g)].length), [1, 2, 2, 2]);
  for (const [, card] of result.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)) {
    assert.match(card, /<dt>Health<\/dt><dd>[1-9]\d*<\/dd>/);
    for (const pool of ['Skill', 'Combat']) {
      assert.match(card, new RegExp('<dt>' + pool + '</dt><dd>[1-9]d(?:4|6|8|10|12)</dd>'));
    }
    assert.match(card, /<dt>Weapon<\/dt><dd>[^<]+ 1d(?:4|6|8|10|12)\b/);
    assert.match(card, /<dt>Wants<\/dt><dd>[^<]+/);
    assert.match(card, /<dt>Changes course when<\/dt><dd>[^<]+/);
    assert.doesNotMatch(card, /undefined|NaN|\[object Object\]/);
  }
}

// Exercise the script actually shipped on both old bookmarks, including query and fragment.
for (const oldPath of ['enemygen.html', 'projects/astral-axial/enemygen.html']) {
  const host = 'https://example.org/site/';
  const oldUrl = new URL(oldPath + '?table=friday#roster', host);
  const stub = read(oldPath);
  const script = stub.match(/<script>([\s\S]*?)<\/script>/)[1];
  let destination;
  vm.runInNewContext(script, { URL, location: {
    href: oldUrl.href, search: oldUrl.search, hash: oldUrl.hash,
    replace(url) { destination = String(url); }
  }});
  assert.equal(destination, host + 'axial/npcgen.html?table=friday#roster');
  const fallback = stub.match(/<noscript>.*?url=([^"]+)/)[1];
  assert.equal(new URL(fallback, oldUrl).href, host + 'axial/npcgen.html');
}
console.log('1,400 NPC statblocks, repeated rolls and both legacy bookmarks passed.');
