// Canonical effects, old plain-text saves, and custom powers share one rendering path.
window.AxialPowerText = (() => {
  'use strict';

  const normalize = value => String(value || '').trim().replace(/[‘’]/g, "'");
  const key = value => normalize(value).toLowerCase();
  const catalog = new Map(window.AXIAL_POWER_LIBRARY.map(power => [key(power.name), power]));
  const stripMarker = line => line.replace(/^\s*[-•●]\s+/, '').trim();
  const comparable = line => normalize(stripMarker(line));

  // Update verbatim catalog effects from older sheets without changing handwritten effects.
  const previousDescriptions = new Map([
    ["called shot", [
      "When you succeed an attack with a weapon that has the near-range, long-range, or far-range tags, you may choose 2 of the following:",
      "You instantly kill the creature if it has less than 10 health after you deal damage.",
      "You may knock a weapon or object out of the target's hand.",
      "The target becomes stunned until the end of its next turn.",
      "You regain usage of this ability and increase your strain by one."
    ].join('\n')],
    ["master quartermaster", [
      "Whenever you contest to help set up camp, manage logistics, or cook, you may step up 2 dice. You cannot incur complications when doing these tasks, even on a rolled one."
    ].join('\n')],
    ["pillar of flame", [
      "When you control a weapon, device, magical effect, or environmental source capable of producing significant fire, choose a zone that source can reach.",
      "Contest using the appropriate Skills for controlling the source. On a success, the zone erupts into a towering column of flame. Every creature in that zone, including allies, must resist peril or become Enflamed 3.",
      "Until the beginning of your next turn, any creature entering the affected zone must also resist peril or become Enflamed 2.",
      "The flames may ignite surrounding objects, with particularly dangerous consequences from complications. This power requires a credible source of fire; it does not inherently grant supernatural abilities."
    ].join('\n')],
    ["final destination", [
      "When an enemy successfully avoids an environmental hazard, you may describe a plausible secondary hazard created by the way they escaped: collapsing debris, unsecured machinery, a swinging cable, a runaway vehicle, or another cascading accident.",
      "The target must immediately resist peril against this secondary hazard.",
      "On a failure, the target takes 1d6 damage and becomes Slowed until the end of its next turn. On a success, it avoids the danger.",
      "The secondary hazard must be physically plausible in the current environment. This power cannot simply create objects or dangers from nothing."
    ].join('\n')],
    ["payment in kind", [
      "When you fail to acquire an object because your Wealth is insufficient, you may offer a service, obligation, or favor as part of the payment instead.",
      "Describe something valuable you could realistically provide and negotiate with the seller. On a success, the seller accepts the exchange, and you gain the object.",
      "Write a favor bond representing the obligation. The GM determines an appropriately difficult or costly way to fulfill it, proportional to the value of the transaction.",
      "A seller must be capable of extending credit or accepting the proposed exchange. This cannot compel someone to trade an unavailable object."
    ].join('\n')]
  ]);

  function scopeLabel(power) {
    if (power.scope === 'Starship') return 'Starship (unfinished)';
    if (power.scope === 'Core' && power.name === 'A Better Mousetrap') return 'Retired core Power';
    return power.scope || '';
  }

  function currentDescription(power) {
    const description = power?.description ?? power?.desc;
    const name = key(power?.name);
    if (description != null && description === previousDescriptions.get(name)) return catalog.get(name)?.description ?? description;
    return description;
  }

  function sourceBlocks(body) {
    if (!Array.isArray(body)) return [];
    return body.map(block => {
      if (typeof block === 'string') return {kind: 'p', level: 0, runs: [{text: block}]};
      const kind = ['ul', 'ol'].includes(block?.kind) ? block.kind : 'p';
      const runs = Array.isArray(block?.runs) ? block.runs.flatMap(run => {
        if (typeof run === 'string') return [{text: run}];
        if (typeof run?.text !== 'string') return [];
        return [{text: run.text, bold: run.bold === true, italic: run.italic === true}];
      }) : [];
      return {kind, level: 0, marker: kind === 'ul' && block.marker === '-' ? '-' : undefined, runs};
    }).filter(block => block.runs.length);
  }

  function blocks(power) {
    const official = catalog.get(key(power?.name));
    const original = sourceBlocks(official?.body ?? power?.body);
    const description = currentDescription(power);
    if (description == null) return original;
    const lines = String(description).split(/\r\n?|\n|\u000b/).map(s => s.trim()).filter(Boolean);
    const byLine = new Map(original.map(b => [comparable(b.runs.map(r => r.text).join('')), b]));
    // A hand-edited effect keeps the source styling of its untouched lines.
    return lines.map((line, index) => {
      const atIndex = original[index];
      const content = comparable(line);
      if (atIndex && comparable(atIndex.runs.map(r => r.text).join('')) === content) return atIndex;
      if (byLine.has(content)) return byLine.get(content);
      if (/^[-•●]\s+/.test(line)) return {kind: 'ul', level: 0, marker: line.startsWith('-') ? '-' : undefined, runs: [{text: stripMarker(line)}]};
      return {kind: 'p', level: 0, runs: [{text: line}]};
    });
  }

  const escape = text => text.replace(/[&<>]/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'})[ch]);
  function html(power) {
    const result = [];
    let list;
    let marker;
    for (const block of blocks(power)) {
      const kind = block.kind === 'p' ? null : block.kind;
      if (list !== kind || marker !== block.marker) {
        if (list) result.push('</' + list + '>');
        if (kind) result.push(block.marker === '-' ? '<ul style="list-style-type:\'-  \'">' : '<' + kind + '>');
      }
      list = kind;
      marker = block.marker;
      const content = block.runs.map(run => {
        let text = escape(run.text);
        if (run.italic) text = '<em>' + text + '</em>';
        if (run.bold) text = '<strong>' + text + '</strong>';
        return text;
      }).join('');
      result.push(kind ? '<li>' + content + '</li>' : '<p>' + content + '</p>');
    }
    if (list) result.push('</' + list + '>');
    return result.join('');
  }

  function render(power) {
    const element = document.createElement('div');
    element.innerHTML = html(power);
    return element;
  }
  return {blocks, html, render, currentDescription, scopeLabel};
})();
