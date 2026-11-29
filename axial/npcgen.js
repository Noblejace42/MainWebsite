(() => {
  'use strict';

  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = arr => arr[rand(0, arr.length - 1)];
  // The four group sizes are encounter suggestions. Each NPC uses the §7.4 pools.
  const tiers = [
    {label: "Boss", n: 1, hp: [20, 100], skill: ["3d8", "4d6"], combat: ["2d10", "3d8"], talents: 2, abilities: 2},
    {label: "Hard", n: 2, hp: [15, 60], skill: ["3d6", "2d8"], combat: ["2d8", "3d6"], talents: 2, abilities: 1},
    {label: "Intermediate", n: 2, hp: [10, 40], skill: ["2d6", "3d6"], combat: ["2d6", "3d4"], talents: 1, abilities: 1},
    {label: "Easy", n: 2, hp: [5, 25], skill: ["2d4", "2d6"], combat: ["2d4", "2d6"], talents: 1, abilities: 1}
  ];
  const profiles = [
    {role: "Sentry", weapon: "Watch staff", die: "d6", tags: "Melee", armor: "Watch coat", armorDie: "d4",
      talents: [["Patrol", "Skill"], ["Polearm", "Combat"]], ability: "Hold the Line. When defending in a doorway the sentry holds, step up one Combat die.",
      wants: "Keep the passage closed.", changes: "Someone presents a valid pass or relieves the sentry."},
    {role: "Courier", weapon: "Utility knife", die: "d4", tags: "", armor: null,
      talents: [["Streetwise", "Skill"], ["Shortblade", "Combat"]], ability: "Local Route. When racing through familiar streets, step up one Skill die.",
      wants: "Get the parcel to the address on its label.", changes: "The recipient gives them a new destination."},
    {role: "Freight Officer", weapon: "Duty sidearm", die: "d8", tags: "Near-range, Ammo", armor: "Patrol vest", armorDie: "d4",
      talents: [["Logistics", "Skill"], ["Handgun", "Combat"]], ability: "Paper Trail. When checking a cargo manifest against dock records, step up one Skill die.",
      wants: "Recover a missing load before the next shift.", changes: "Someone accounts for the cargo or offers to lead the search."},
    {role: "Scout", weapon: "Scout carbine", die: "d8", tags: "Long-range, Ammo", armor: "Field jacket", armorDie: "d4",
      talents: [["Tracking", "Skill"], ["Rifle", "Combat"]], ability: "Trail Sign. When following tracks the scout saw being made, step up one Skill die.",
      wants: "Find out who crossed the boundary.", changes: "They learn who crossed and why."},
    {role: "Salvager", weapon: "Wrecking bar", die: "d6", tags: "", armor: "Work harness", armorDie: "d6",
      talents: [["Salvage", "Skill"], ["Bludgeon", "Combat"]], ability: "Know the Wreck. When moving through the wreck they are dismantling, step up one Skill die.",
      wants: "Keep others clear until the salvage is secure.", changes: "The claim is settled or someone is trapped inside."}
  ];
  const secondAbility = "Stand By Me. Once per encounter, when defending alongside an ally in the same zone, step up one Combat die.";

  const persNames = [
    "Vorgath", "Selene", "Harkan", "Ilyra", "Kryos", "Zerak", "Nyss", "Rhadon", "Azura", "Marek",
    "Liora", "Kaelen", "Virek", "Althea", "Jorik", "Sava", "Thorne", "Lyrix", "Kallen", "Seris",
    "Doran", "Myka", "Riven", "Calen", "Vexa", "Elion", "Zareth", "Thalia", "Revik", "Soren",
    "Iskra", "Talon", "Vanya", "Kaida", "Orik", "Neris", "Gavric", "Elias", "Vael", "Rowan",
    "Torin", "Ashka", "Naevia", "Zarek", "Lucan", "Kairin", "Sorrel", "Evara", "Kelric", "Vayen",
    "Brynn", "Cassir", "Theren", "Zayra", "Rilith", "Jareth", "Emric", "Malra", "Shael", "Teryn",
    "Varen", "Calyra", "Fenric", "Orryn", "Laziel", "Nereth", "Alric", "Riona", "Xerik", "Myrr",
    "Lazra", "Kethan", "Ivara", "Drelan", "Maelis", "Varn", "Kirin", "Olyx", "Auren", "Thira",
    "Kovak", "Ysolde", "Drayen", "Lyss", "Galric", "Zarin", "Kaelis", "Melrek", "Syrin", "Veyla",
    "Aeris", "Korvan", "Zale", "Nira", "Ashen", "Tavik", "Rika", "Elara", "Kaen", "Brenna",
    "Corvin", "Nyra", "Talric", "Zephra", "Darian", "Mireth", "Skara", "Rovik", "Thane", "Isen",
    "Keira", "Vaelin", "Calyx", "Neris", "Mira", "Orlan", "Silas", "Talia", "Karn", "Liora",
    "Renrik", "Zoren", "Alera", "Therik", "Jorrel", "Naia", "Halric", "Verin", "Elira", "Cyrik",
    "Tharan", "Meira", "Orric", "Yven", "Kael", "Saphra", "Nerik", "Lazrin", "Tressa", "Zakar",
    "Vaelis", "Nyric", "Kelra", "Olyss", "Darven", "Shaera", "Kareth", "Miryel", "Orien", "Lazra",
    "Valric", "Zyra", "Kestrin", "Elandra", "Tovik", "Sarrin", "Kyran", "Elira", "Bravik", "Narien",
    "Tyrel", "Selka", "Varek", "Isryn", "Galen", "Darya", "Rylin", "Fenra", "Sorin", "Jalric",
    "Mevra", "Tiron", "Ashan", "Xyra", "Rivena", "Kaelin", "Thorne", "Kyra", "Varen", "Alryk",
    "Darion", "Nyrel", "Liora", "Calix", "Vestra", "Kaen", "Orric", "Maelin", "Zivra", "Yorik",
    "Kelth", "Irion", "Serka", "Thyra", "Azerik", "Lazik", "Velan", "Eirra", "Thalor", "Zevra",
    "Koryn", "Navra", "Thess", "Zevik", "Marin", "Tarn", "Elrik", "Virel", "Teral", "Iska",
    "Kelric", "Sarev", "Ysera", "Thessia", "Valen", "Dravik", "Orika", "Vaxa", "Calen", "Kireth",
    "Darik", "Sorren", "Vaelya", "Jarek", "Xerra", "Lazryn", "Thera", "Toriel", "Valis", "Zarik",
    "Yvenne", "Mirael", "Neril", "Thessa", "Davin", "Maelis", "Revin", "Evara", "Skell", "Ashen",
    "Thyric", "Kaelan", "Orryn", "Zelka", "Rannis", "Velric", "Sorek", "Naelin", "Caldrik", "Zephyr",
    "Arven", "Nyrr", "Lazira", "Vesryn", "Iral", "Torva", "Serik", "Delya", "Mirel", "Talos",
    "Kaenra", "Ylira", "Zeryn", "Darven", "Oria", "Malric", "Kelryn", "Korrin", "Thessa", "Naera",
    "Eryk", "Vorna", "Sytha", "Rael", "Tylric", "Sarith", "Myrrin", "Kelra", "Torik", "Valek",
    "Xaric", "Kaelis", "Jaryn", "Eris", "Thalara", "Nayla", "Zolar", "Kairis", "Lioren", "Orrik",
    "Shaelan", "Maric", "Velka", "Nerith", "Daren", "Lazrin", "Elian", "Cyran", "Yelric", "Thressa",
    "Mireen", "Jarek", "Orla", "Dyrik", "Tavrin", "Zariel", "Kovran", "Selya", "Tharek", "Aria",
    "Razin", "Vyric", "Lioraen", "Drelis", "Skora", "Thylen", "Nalara", "Vaurik", "Zelric", "Kyris",
    "Valro", "Mirelith", "Thena", "Shaelis", "Torvin", "Ylarra", "Doreth", "Vess", "Narik", "Isola",
    "Lazriel", "Thayla", "Orris", "Karil", "Elrya", "Nyral", "Soraya", "Khalric", "Zevek", "Tirian"
  ];
  const epithets = [
    ", the Devourer", ", the Unbound", ", Iron Warden", ", Void Singer", ", Storm Fury",
    ", Captain", ", Gang Leader", ", Squad Commander", ", Field Operative", ", Warlord",
    ", Enforcer", ", Outrider", ", Gunslinger", ", Veteran", ", Shieldbearer",
    ", Watcher", ", Bladehand", ", Raider", ", Executioner", ", Saboteur",
    ", Bloodied", ", Inquisitor", ", Pack Alpha", ", Bombardier", ", Sentinel",
    ", Dreadshot", ", Vanguard", ", Marauder", ", Assassin", ", Corsair",
    ", Incendiary", ", Interceptor", ", Combat Medic", ", Trenchborn", ", Killteam Lead",
    ", Sniper", ", Ironhelm", ", Zone Warden", ", Shockwave", ", Sawbones",
    ", Plasma-Born", ", Voidwalker", ", Tactician", ", Evacuator", ", Recon Chief",
    ", Exo-Specialist", ", Tunnelmaster", ", Juggernaut", ", Quartermaster", ", Dock Marshal",
    ", Skirmisher", ", Convict", ", The Wasted", ", Deep Tracker", ", Barrier Scout",
    ", Torchbearer", ", Exile", ", Shatterpoint", ", Subjugator", ", Loneblade",
    ", Execution Squad", ", Garrison Boss", ", Nightshade", ", Stalker", ", Survivor",
    ", Lancer", ", Death Dealer", ", Hound", ", Cutter", ", Overseer",
    ", Slaughterhand", ", Urban Hunter", ", Spire Agent", ", Gatebreaker", ", Zone Captain",
    ", Blade Marshal", ", Cryo-Breaker", ", Vault Ripper", ", Flayer", ", Gunmaster",
    ", Firebrand", ", Dome Wrecker", ", Detonator", ", Floodwalker", ", Grav-Touched",
    ", Drift King", ", Skiff Rider", ", Perimeter Chief", ", Scrapper", ", Splicer",
    ", Tracker", ", Burnout", ", the Half-Made", ", Wastes Scholar", ", Proxy",
    ", Glitchborn", ", Cyber-Splicer", ", the Nameless", ", Cloneburnt", ", Mind-Shattered",
    ", Flamebreather", ", Incursionist", ", Wallbreaker", ", Terminal", ", Dockguard",
    ", Flagbearer", ", Bastion Warden", ", Retaliator", ", Redmask", ", Subnet Butcher",
    ", Siege-Captain", ", Stray", ", Tunnel Crow", ", Chainbreaker", ", Quiet One",
    ", Nullcaster", ", Edgewatch", ", Circuitbound", ", Forgelancer", ", Vulture",
    ", Witherborn", ", Hollow-Eyed", ", Blackzone Chief", ", Mutineer", ", Pit Champion",
    ", Hightower Gun", ", Grenadier", ", Acid Fang", ", Pale Flame", ", Silent Arrow",
    ", Iron Fox", ", Hexblade", ", Crowsight", ", Cutthroat", ", Screamer",
    ", Longmarcher", ", Sand Strider", ", Kill Mark", ", Orbital Striker", ", Bolt Raptor",
    ", Riftchild", ", the Bleeding", ", Drifter", ", Outland Skirmisher", ", Geargrinder",
    ", Hivebreaker", ", Ghost", ", Night Commander", ", Warlord", ", Dust Baron",
    ", Blade Reaver", ", Pale Warden", ", Nocturne", ", Masked", ", the Doomed",
    ", Emberclad", ", Wildclaw", ", Ranged Marshal", ", Pack Leader", ", Void-Touched",
    ", Steelfang", ", the Wounded", ", the Forgotten", ", Cold-Eye", ", Fusecaster",
    ", Hunter-Killer", ", Barricade Breaker", ", Ravager", ", the Branded", ", Lostblade",
    ", Steel Vulture", ", Carrion Eye", ", Winterborn", ", Acid-Clad", ", Reclaimer",
    ", Echo", ", Slagmouth", ", Killtide", ", Red-Eye", ", Chainwolf",
    ", Zone Reaver", ", Flamegutter", ", the Fallen", ", Dust Stalker", ", Scrapskin"
  ];
  const pfx = ["Heavy", "Armored", "Rapid", "Stealth", "Hazard", "Elite", "Riot", "Siege", "Recon"];
  function createEnemy(tier) {
    const profile = pick(profiles);
    const name = tier.label === "Boss" ? pick(persNames) + pick(epithets) : pick(pfx) + " " + profile.role;
    const hp = tier.hp[0] + Math.floor(Math.pow(Math.random(), 2.3) * (tier.hp[1] - tier.hp[0] + 1));
    const candidates = [...profile.talents];
    const talents = [];
    const count = rand(0, tier.talents);
    for (let i = 0; i < count; i++) {
      const [talent, pool] = candidates.splice(rand(0, candidates.length - 1), 1)[0];
      talents.push(talent + " d" + pick([6, 8, 10]) + " (" + pool + ")");
    }
    const abilities = [profile.ability, secondAbility].slice(0, rand(0, tier.abilities));
    return {name, hp, skill: pick(tier.skill), combat: pick(tier.combat), profile, talents, abilities};
  }

  // Only the fixed profile, name and ability tables above supply card text.
  function field(label, values) {
    return values.length
      ? `<div><dt>${label}</dt>${values.map(value => `<dd>${value}</dd>`).join("")}</div>`
      : "";
  }

  function renderCard(npc, tier) {
    const profile = npc.profile;
    const tags = profile.tags ? " (" + profile.tags + ")" : "";
    const supply = profile.tags.includes("Ammo") ? " Carries ammo." : "";
    const weapon = profile.weapon + " 1" + profile.die + tags + "." + supply;
    const armor = profile.armor ? [profile.armor + " 1" + profile.armorDie + "."] : [];
    const stats = [["Health", npc.hp], ["Skill", npc.skill], ["Combat", npc.combat]];
    return `<article class="npc-card">
      <h4>${npc.name}</h4>
      ${tier.label === "Boss" ? `<p class="role">${profile.role}</p>` : ""}
      <dl class="npc-stats">${stats.map(([label, value]) => field(label, [value])).join("")}</dl>
      <div class="npc-body">
        <dl class="npc-fields">
          ${field("Weapon", [weapon])}
          ${field("Armor", armor)}
          ${field("Talents", npc.talents)}
          ${field(npc.abilities.length === 1 ? "Ability" : "Abilities", npc.abilities)}
        </dl>
        <dl class="npc-fields">
          ${field("Wants", [profile.wants])}
          ${field("Changes course when", [profile.changes])}
        </dl>
      </div>
    </article>`;
  }

  const button = document.getElementById("generate");
  const roster = document.getElementById("roster");
  const groups = document.getElementById("roster-groups");
  const status = document.getElementById("roster-status");

  let generation = 0;
  button.addEventListener("click", () => {
    const results = tiers.map(tier => {
      const cards = Array.from({length: tier.n}, () => renderCard(createEnemy(tier), tier));
      return `<section class="npc-tier"><h3>${tier.label}</h3><div class="npc-cards">${cards.join("")}</div></section>`;
    });
    groups.innerHTML = results.join("");
    roster.hidden = false;
    generation++;
    status.textContent = `Roster ${generation} ready. Seven NPCs generated.`;
  });
})();
