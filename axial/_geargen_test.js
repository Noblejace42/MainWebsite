// Headless stress test for the Gear Forge engine (run: node _geargen_test.js)
const fs = require('fs');
const path = require('path');

// --- DOM stubs ---
const fakeEl = () => ({
  innerHTML: '', value: '', style: {}, textContent: '',
  classList: { toggle() { }, add() { }, remove() { } },
  scrollIntoView() { }
});
const els = {};
global.document = {
  getElementById: id => (els[id] || (els[id] = fakeEl())),
  createElement: () => ({ style: {}, click() { }, select() { }, remove() { }, set value(v) { }, href: '', download: '' }),
  body: { appendChild() { } },
  execCommand() { return true; }
};
global.window = { matchMedia: () => ({ matches: true }) };
global.navigator = {};
global.URL = { createObjectURL: () => '', revokeObjectURL: () => { } };
global.Blob = class { constructor() { } };

// --- load data + engine ---
const dataSrc = fs.readFileSync(path.join(__dirname, 'geardata.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'geargen.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 1) throw new Error('Expected exactly 1 inline script, got ' + scripts.length);

// In a browser, top-level consts are shared across <script> tags via the global
// lexical scope; emulate that by evaluating both sources together, and export
// the bits the test needs.
const exported = (0, eval)(dataSrc + '\n' + scripts[0] + `
;({ generateItem, structText, tagTip, toSheetObject, forgeItemFrom, WEAPONS, ERA_WEAPON_WEIGHTS, WEARABLES, TOOLS,
   quickGenerate, forgeGenerate, renderResults, copyAll, clearAll, setMode, addSupplyItem, supplyItem, SUPPLY_OBJECTS, FOCUS, ORDINARY_GEAR, supportsFocus, forgeSubOptions, setForgeEra, setForgeType, setForgeFocus, rerollItem, items: () => items });
`);
const { generateItem, structText, tagTip, toSheetObject, forgeItemFrom, WEAPONS, ERA_WEAPON_WEIGHTS, WEARABLES, TOOLS,
  quickGenerate, forgeGenerate, renderResults, copyAll, clearAll, setMode, addSupplyItem, supplyItem, SUPPLY_OBJECTS, FOCUS, ORDINARY_GEAR, supportsFocus, forgeSubOptions, setForgeEra, setForgeType, setForgeFocus, rerollItem, items: getItems } = exported;

// --- stress test ---
const eras = ['medieval', 'fantasy', 'modern', 'scifi', 'any'];
const types = ['weapon', 'tool', 'wearable', 'attachment', 'any'];
const tiers = ['crude', 'standard', 'fine', 'masterwork', 'legendary', 'random'];

let n = 0, structSamples = [];
const fail = (msg, item) => { console.error('FAIL:', msg, JSON.stringify(item, null, 2)); process.exit(1); };

for (const era of eras) for (const type of types) for (const tier of tiers) {
  for (let i = 0; i < 80; i++) {
    const item = generateItem({ era, type, tier });
    n++;
    if (!item.name || /undefined|NaN|null/.test(item.name)) fail('bad name', item);
    if (item.kind !== 'attachment' && ![4, 6, 8, 10, 12].includes(item.die)) fail('bad die', item);
    if (item.kind !== 'attachment' && (item.pot < 1 || item.pot > 5)) fail('bad potency', item);
    if (item.mass < 1) fail('bad mass', item);
    if (!types.includes(item.kind)) fail('bad kind', item);
    if (item.kind === 'weapon') {
      const ammo = item.core.some(tag => tag === 'Ammo' || tag === 'Loading' || tag.startsWith('Loading|'));
      if (!ammo && item.core.some(tag => tag.startsWith('Reload '))) fail('reload on an object with no ammunition', item);
      if (!ammo && item.extras.some(tag => tag === 'Cycling' || tag === 'Efficient')) fail('ammo-dependent effect without ammo', item);
      if (ammo && item.core.includes('Energized')) fail('conflicting ammo and energy tags', item);
      if (['handgun', 'shotgun', 'rifle', 'mass driver'].includes(item.subtype) && /kevlar-weave|waxed linen|moth-eaten/i.test(item.name)) fail('clothing material on ranged weapon', item);
    }
    if (item.kind === 'weapon' && !item.range) fail('weapon missing range', item);
    if (item.kind === 'weapon' && !WEAPONS[item.subtype].names[item.era]) fail('subtype unavailable in era', item);
    if (item.kind === 'tool' && !item.core.some(t => t.startsWith('Aid|'))) fail('tool missing Aid', item);
    if (item.kind !== 'attachment' && !item.skills.length) fail('no skill tags', item);
    if (item.kind === 'attachment' && (item.die || item.extras.length + item.universal.length !== 1)) fail('bad attachment', item);
    if (!item.desc) fail('no description', item);
    const s = structText(item);
    if (/undefined|NaN|\[object/.test(s)) fail('bad struct: ' + s, item);
    // every tag in parens must resolve to a tooltip
    const groups = [...s.split('\n')[0].matchAll(/\(([^)]+)\)/g)];
    for (const g of groups) for (const tag of g[1].split(', ')) {
      if (!tagTip(tag)) fail('no tooltip for tag "' + tag + '" in: ' + s, item);
    }
    const sheet = toSheetObject(item);
    if (sheet.struct !== s || !sheet.name || (item.die && !sheet.size)) fail('bad sheet object', item);
    if (structSamples.length < 24 && Math.random() < .03) structSamples.push(s.replace('\n', ' '));
  }
}

// forge mode: pin every subtype combo once
for (const era of ['medieval', 'fantasy', 'modern', 'scifi']) {
  for (const sub of Object.keys(ERA_WEAPON_WEIGHTS[era])) {
    const item = forgeItemFrom({ era, type: 'weapon', sub, tier: 'random' });
    n++;
    if (item.subtype !== sub) fail(`forge pin failed: wanted ${sub} got ${item.subtype} (${era})`, item);
  }
  for (const slot of Object.keys(WEARABLES)) {
    const item = forgeItemFrom({ era, type: 'wearable', sub: slot, tier: 'random' });
    n++;
    if (item.subtype !== slot) fail(`forge wearable pin failed: ${slot}`, item);
  }
  for (const t of TOOLS.filter(t => (!t.eras || t.eras.includes(era)) && t.names[era])) {
    const item = forgeItemFrom({ era, type: 'tool', sub: t.talent, tier: 'random' });
    n++;
    if (!item.core.includes('Aid|' + t.talent)) fail(`forge tool pin failed: ${t.talent}`, item);
  }
  for (const mount of ['Permanent', 'Removable']) {
    const item = forgeItemFrom({ era, type: 'attachment', sub: mount, tier: 'random' });
    n++;
    if (!item.core.includes(mount)) fail('wrong attachment mount', item);
  }
}

// Exercise every selectable combination, including a focus pinned across rerolls.
function checkFocus(item, focus) {
  if (item.kind === 'weapon' && item.range !== focus) fail('wrong weapon range', item);
  if (item.kind === 'wearable') {
    const implanted = item.core.includes('Implanted');
    const gear = item.core.includes('Gear');
    const adorn = item.core.includes('Adornment');
    if ({ implant: !implanted, armor: gear || adorn || implanted, gear: !gear || implanted, adorn: !adorn || implanted }[focus]) fail('wrong wearable function', item);
    if (gear && item.extras.some(t => t.startsWith('Shielding '))) fail('utility gear has unusable Shielding', item);
    if (item.core.some(t => t.startsWith('Aid|')) && !item.universal.includes('Multipurpose|tool')) fail('wearable uses tool tags without permission', item);
  }
  if (item.kind === 'tool') {
    const consumable = item.universal.some(t => t.startsWith('Consumable '));
    if (focus === 'consumable' && !consumable || focus === 'reusable' && consumable) fail('wrong tool uses', item);
    if (focus === 'ordinary' && (item.die || structText(item) !== item.name + ' | ' + item.mass + ' Mass' || toSheetObject(item).type !== '')) fail('bad simple object', item);
  }
  if (item.kind === 'attachment' && item.extras.some(t => t === 'Ornate' || t.startsWith('Consistent '))) fail('universal attachment benefit in extra tags', item);
  if (item.kind === 'attachment' && !!item.subtype !== (focus === 'fitted')) fail('wrong attachment compatibility', item);
  for (const t of [...item.universal, ...item.core, ...item.extras]) if (!tagTip(t)) fail('undefined tag ' + t, item);
}
let focusedCount = 0;
for (const era of eras.filter(era => era !== 'any')) {
  setForgeEra(era);
  for (const [type, options] of Object.entries(FOCUS)) {
    setForgeType(type);
    for (const focus of Object.keys(options).filter(key => supportsFocus(era, type, key))) {
      setForgeFocus(focus);
      for (const {value: sub} of forgeSubOptions()) {
        for (const tier of tiers) {
          const item = forgeItemFrom({era, type, sub, tier, focus});
          checkFocus(item, focus);
          if (focus === 'ordinary' && sub !== 'random' && !ORDINARY_GEAR[sub][era].some(([name]) => name === item.name)) fail('wrong everyday object category', item);
          focusedCount++;
        }
      }
      for (const requestType of [type, 'any']) {
        for (const requestEra of [era, 'any']) {
          const item = generateItem({ type: requestType, era: requestEra, focus, tier: 'random' });
          if (item.kind !== type) fail('mixed generator ignored focus', item);
          checkFocus(item, focus);
          checkFocus(generateItem(item.params), focus);
        }
      }
    }
  }
}
if (supportsFocus('medieval', 'wearable', 'implant')) fail('implants incorrectly available in the medieval era');
if (!tagTip('Consistent 2').includes('Leave the dice as rolled') || tagTip('Explosive').includes('avoid the attack') ||
    !tagTip('Poisoned 2').includes('zero damage') || !tagTip('Aid|Climbing').includes('Two different')) fail('superseded rules text');
if (!supplyItem(SUPPLY_OBJECTS[0]).special.includes('night’s rest')) fail('ration omits the rest');
// UI code paths
const $ = id => global.document.getElementById(id);
$('q-era').value = 'any'; $('q-type').value = 'any'; $('q-tier').value = 'random'; $('q-count').value = '10';
setMode('quick');
quickGenerate();
if (getItems().length !== 10) fail('quickGenerate count mismatch: ' + getItems().length);
if (!/item-card/.test(els['results'].innerHTML)) fail('renderResults produced no cards');
if (/undefined|NaN/.test(els['results'].innerHTML)) fail('renderResults HTML contains undefined/NaN');
setMode('forge');
setForgeEra('scifi');
setForgeType('wearable');
setForgeFocus('implant');
forgeGenerate();
rerollItem(0);
checkFocus(getItems()[0].item, 'implant');
if (getItems().length !== 11) fail('forgeGenerate did not add an item');
copyAll({ classList: { add() { }, remove() { } }, textContent: '' });
clearAll();
if (getItems().length !== 0) fail('clearAll left unlocked items');
for (const [i, entry] of SUPPLY_OBJECTS.entries()) {
  $('supply-choice').value = String(i);
  addSupplyItem();
  const item = getItems()[0].item;
  if (item.name !== entry.name || !item.fixed || item.supplyCost !== entry.cost) fail('bad supplies item', item);
  if (toSheetObject(item).struct !== structText(supplyItem(entry))) fail('supplies export mismatch', item);
}
if (structText(getItems()[0].item) !== 'Glass Bottle | 1 Mass') fail('abbreviated object gained optional fields');
if (/undefined|NaN|0dnull/.test(els.results.innerHTML)) fail('bad supply card');

console.log(`OK — ${n} random items and ${focusedCount} focused Forge combinations passed. UI paths OK.\n\nSample structs:`);
structSamples.forEach(s => console.log('  ' + s));
