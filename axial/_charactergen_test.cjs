// Run with node axial/_charactergen_test.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const elements = new Map();
const storage = new Map();
const context = vm.createContext({
  document: {
    addEventListener() {},
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {});
      return elements.get(id);
    }
  },
  sessionStorage: {
    getItem(key) { return storage.get(key) || null; },
    setItem(key, value) { storage.set(key, value); }
  },
  location: { assign(url) { this.href = url; } },
  scrollTo() {}
});
context.window = context;
const run = source => vm.runInContext(source, context);
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
for (const script of read('charactergen.html').matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
  run(script[1] ? read(script[1]) : script[2]);
}

const rules = context.AxialCharacterRules;
assert.equal(Object.keys(rules.kits).length, 3);
for (const kits of Object.values(rules.kits)) {
  assert.equal(Object.keys(kits).length, 5);
  for (const kit of Object.values(kits)) assert.ok(kit.every(item => /\d+ Mass$/.test(item)));
}
assert.equal(run('Object.keys(MAIN_LIFEPATHS).length'), 15);
const richText = context.AxialPowerText;
const cheapShot = context.AXIAL_POWER_LIBRARY.find(p => p.name === 'Cheap Shot');
const effect = richText.html(cheapShot);
assert.match(effect, /<p><em>Attack<\/em> a creature/);
assert.equal((effect.match(/<li>/g) || []).length, 4);
assert.equal((effect.match(/<ul\b/g) || []).length, 1);
assert.equal(richText.blocks(cheapShot)[1].marker, '-');
assert.equal(richText.html({name: cheapShot.name, description: cheapShot.description}), effect);
assert.match(richText.html({name: 'Custom', description: '<a>\n- First\n- Second'}), /&lt;a&gt;<\/p><ul[^>]*><li>First<\/li><li>Second/);
assert.equal(rules.health(6, 8, 39).health, 38);
assert.equal(rules.health(6, 8, 40).health, 36);
assert.equal(rules.health(4, 4, 100).health, 0);

run(`
  S.name = 'Tal';
  S.birth = 'Keen';
  pickEarly('Tough');
  addMain('Salvager');
  S.mains[0].years = [2, 5];
  S.mains[0].skillChoice = 'Fortitude';
  addMain('Diplomat');
  S.mains[1].years = [6, 6];
  S.mains[1].power = 'Kingly Wit';
  S.setting = 'Science Fiction';
  S.kit = 'Expert';
  S.extraGear = 'Spare battery | 1 Mass';
  S.bonds = [{type: 'Favor', text: 'I owe Jules a berth.'}];
  S.powers = ['Surging Support', 'Kingly Wit', 'Steal the Moon'];
  tpPlus('early', 'Practical', 'Engineering');
  tpPlus('early', 'Social', 'Persuasion'); // The active pool allows only Practical and Combat.
`);
const sheet = run('getCharacterSheet()');
assert.equal(sheet.age, 39);
assert.equal(sheet.skills.Fortitude, 'd8');
assert.equal(sheet.vitals.Health, '38 / 38');
assert.equal(sheet.vitals.Surges, '0 / 10');
assert.equal(sheet.vitals.Encumbrance, '20 / 100');
assert.equal(sheet.vitals['Unspent TP'], 21);
assert.equal(sheet.gear.length, 10);
assert.equal(sheet.powers.length, 3, 'The same Diplomat and library power appears once.');
assert.equal(sheet.talents.find(t => t.name === 'Heist planning').die, 'd8');
assert.equal(sheet.talents.find(t => t.name === 'Engineering').die, 'd4');
assert.ok(!sheet.talents.some(t => t.name === 'Persuasion'));
assert.match(sheet.notes, /8 Practical\/Combat TP/);

run('go(6)');
assert.match(elements.get('main').innerHTML, /I owe Jules a berth/);
assert.match(elements.get('main').innerHTML, /Download Word/);
run('openDigitalSheet()');
assert.equal(context.location.href, 'axialcharactersheet.html?from=generator');
assert.equal(storage.get('axial.generator.sheet.v1'), JSON.stringify(sheet));

run(`
  removeMain(1);
  S.powers = [];
  S.kit = '';
  S.extraGear = '';
  pickEarly('Comfy');
`);
const revised = run('getCharacterSheet()');
assert.equal(revised.age, 27);
assert.equal(revised.vitals.Surges, '0 / 5');
assert.equal(revised.vitals.Encumbrance, '2 / 70');
assert.equal(revised.talents.length, 0);
assert.equal(revised.powers.length, 0);
assert.equal(revised.bonds.length, 1);
assert.equal(sheet.powers.length, 3, 'Earlier export snapshots stay intact after edits.');
// §3.1's worked character uses every Talent point. The exporter and the editor
// handoff read the same totals, items, Bonds, and distinct starting Powers.
run(`
  S = blankState();
  S.birth = 'Tough'; pickEarly('Secure'); addMain('Organizer');
  S.mains[0].skillChoice = 'Resolve'; S.mains[0].years = [3, 4];
  S.setting = 'Science Fiction'; S.kit = 'Technologist';
  S.powers = ['Speakeasy', 'Jury-Rigged', 'Second Wind'];
  S.bonds = [{type:'Friend', text:'Jules kept my shop open. I will cover their next shift.'},
    {type:'Foe', text:'Ren went alone. I will go with them next time.'},
    {type:'Favor', text:'I owe Mara a night watch.'}];
  const buy = (owner, pool, cat, items) => {
    setActivePool(owner, pool);
    items.forEach(name => tpPlus(owner, cat, name));
  };
  buy('early', 0, 'Knowledge', ['Logistics', 'Logistics', 'Law']);
  buy('early', 1, 'Combat', ['Handgun', 'Handgun', 'Bludgeon']);
  buy('early', 2, 'Practical', ['Electronics', 'Electronics', 'Electronics']);
  buy('early', 3, 'Athletics', ['Climbing', 'Climbing', 'Running']);
  buy('early', 4, 'Social', ['Negotiation', 'Negotiation', 'Negotiation']);
  buy('0', 0, 'Social', ['Leadership', 'Leadership', 'Insight', 'Insight']);
  buy('0', 1, 'Practical', ['Engineering', 'Engineering']);
  buy('0', 2, 'Knowledge', ['Law']);
`);
const imani = run('getCharacterSheet()');
assert.equal(imani.age, 27);
assert.equal(imani.vitals.Health, '38 / 38');
assert.equal(imani.vitals.Encumbrance, '18 / 90');
assert.equal(imani.vitals.Supplies, 4);
assert.equal(imani.vitals.Wealth, 3);
assert.equal(imani.incomplete.length, 0);
assert.equal(imani.talents.find(t => t.name === 'Law').die, 'd6');

// Five Academics after Thoughtful: two grants exceed Intellect d12.
run(`
  S = blankState(); S.birth = 'Thoughtful'; pickEarly('Dire');
  for (let index = 0; index < 5; index++) addMain('Academic');
`);
assert.equal(run('computeSkills().increases.length'), 2);
run("S.mains[3].reassign = {Intellect0:'Sense'}; S.mains[4].reassign = {Intellect0:'Sense'}");
assert.equal(run("getCharacterSheet().skills.Sense"), 'd10');
assert.equal(run("getCharacterSheet().skills.Intellect"), 'd12');
assert.match(run("getCharacterSheet().notes"), /applied its \+1 to Sense/);
run("removeMain(0)");
assert.equal(run("computeSkills().increases.length"), 1);
assert.equal(run("getCharacterSheet().skills.Sense"), 'd8');
const choices = context.AxialPowerPicker.startingChoices;
const withGrant = choices({powers:['Kingly Wit','Speakeasy','Jury-Rigged','Second Wind','A Better Mousetrap']}, ['Kingly Wit']);
assert.equal(withGrant.chosen,3);
assert.equal(withGrant.target,3);
assert.equal(choices({powers:['Max Burn'], startingPowerCount:0}).chosen,0);
assert.equal(choices({powers:[], startingPowerCount:0}).target,0);
for (const talent of ['Tension','Hurled','Trap']) assert.ok(rules.talents.Combat.includes(talent));
const aged39 = rules.health(6,8,39);
const aged40 = rules.health(6,8,40);
assert.deepEqual(Array.from(rules.adjustHealth(21,38,aged39,aged40)), [21,36]);
assert.deepEqual(Array.from(rules.adjustHealth(21,36,aged40,rules.health(8,8,40))), [25,40]);
assert.deepEqual(Array.from(rules.adjustHealth(35,35,aged39,aged40)), [33,33]);
assert.deepEqual(Array.from(rules.adjustHealth(17,35,aged39,rules.health(8,8,39))), [21,39]);

console.log('Character creation, rules, starting gear, powers, and digital sheet handoff passed.');
