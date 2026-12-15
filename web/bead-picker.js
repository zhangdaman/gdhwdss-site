// Petrelic's public studio-pet-perler-codes chart. Each digit is a palette
// index and each period is an empty cell. The same rows drive the mask and list.
(() => {
  'use strict';
  const panel = document.querySelector('#panel2');
  if (!panel) return;
  const root = panel.querySelector('#bead-picker');
  const prints = panel.querySelector('.gridart .prints');
  const pattern = prints?.querySelectorAll('img')[1];
  const steps = [...panel.querySelectorAll('.steps button')];
  if (!root || !pattern || steps.length !== 3 || root.childElementCount) return;

  const rows = [
    '................................................',
    '..............................222...............',
    '.............................20062..............',
    '............................201112..............',
    '...........................20115112.............',
    '..........................200155512.............',
    '..........................201555552.............',
    '.........................20115555562............',
    '........................260155455512............',
    '......................22600154555512............',
    '....................2203003144545512............',
    '..................2263300003434555162...........',
    '.....2222222....226003330000333111102...........',
    '....2001110022220330003330003030001062..........',
    '...201111111006003330000330030000000362.........',
    '...201555511100000330000330000000000002.........',
    '...2015554451103000333003301101000000002........',
    '....2155444441333000330003011111110000062.......',
    '....2155554433000300033003011122200000002.......',
    '....21155443000001300033000012882200333002......',
    '.....2155530000001110003000128211223303332......',
    '.....21155000000001100000001282287200000062.....',
    '......2155000001111111000001282277200000002.....',
    '......2010000011222221000001277772003333302.....',
    '......2000000412282122100000027720033000302.....',
    '.......200000002882282110003000000000000002.....',
    '.......200003332782277210333400000001100002.....',
    '......2600333302278772203345511101100000062.....',
    '......200333000422772200045561111101111112......',
    '......2003300000402200001111111111100000612.....',
    '.......23300033300000011111131111411110062......',
    '.......2300330000111111111131331444400112.......',
    '.......2000330001000114111111114444440062.......',
    '.......260330010001001444411111144444462........',
    '........2030000001001444441111114444462.........',
    '.........20000010001444441111114444462..........',
    '.........263001000144411111111444443002.........',
    '........26333100014441111114444443300002........',
    '........23333330014444411144449991000032........',
    '.......2330003333999944444444911111000302.......',
    '.......2300000001119194444411111111003302.......',
    '......260033300111111144441111111000330002......',
    '......200333330001111111411111110003300002......',
    '.....26333300330004141111111144100300000062.....',
    '.....23330000003004441111111444110000003332.....',
    '....233300000011111444411144441110000033002.....',
    '....2222222222222222222222222222222222222222....',
    '................................................'
  ];
  const palette = [
    ['P49', '#FBB146', '金黄', 'Cheddar'],
    ['P13', '#DEDACE', '米白', 'Toasted Marshmallow'],
    ['P90', '#4A3C41', '深棕', 'Cocoa'],
    ['P29', '#EB7B31', '橙色', 'Orange'],
    ['P67', '#E5BE9E', '浅沙', 'Sand'],
    ['P55', '#F99297', '浅粉', 'Blush'],
    ['P78', '#7E5446', '姜棕', 'Gingerbread'],
    ['P66', '#BBC938', '黄绿', 'Prickly Pear'],
    ['P23', '#7F971A', '蕨绿', 'Fern'],
    ['P17', '#F5A168', '杏橙', 'Apricot']
  ].map(([code, color, zh, en]) => ({code, color, zh, en, cells: []}));
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key !== '.') palette[key].cells.push([x, y]);
  }));
  const total = palette.reduce((sum, item) => sum + item.cells.length, 0);
  const english = () => document.documentElement.lang.startsWith('en');
  const local = (zh, en) => english() ? en : zh;
  const patternKey = 'petrelic-highlight';
  const el = (tag, className, parent) => {
    const node = document.createElement(tag);
    node.className = className;
    if (tag === 'button') node.type = 'button';
    parent.appendChild(node);
    return node;
  };

  const mask = el('canvas', 'bp-mask', prints);
  mask.width = mask.height = 960;
  mask.id = patternKey;
  mask.hidden = true;
  mask.setAttribute('aria-hidden', 'true');
  const ctx = mask.getContext('2d');
  if (!ctx) return;
  const row = el('div', 'bp-row', root);
  const readout = el('div', 'bp-readout', row);
  readout.setAttribute('role', 'status');
  readout.setAttribute('aria-atomic', 'true');
  const clear = el('button', 'bp-clear', row);
  clear.textContent = '×';
  const copy = el('button', 'bp-copy', row);
  copy.innerHTML = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M12 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1"/></svg>';
  const copyText = el('span', '', copy);
  copyText.setAttribute('aria-live', 'polite');
  const swatches = el('div', 'bp-swatches', root);
  swatches.setAttribute('role', 'group');
  const manual = el('textarea', 'bp-fallback', root);
  manual.readOnly = true;
  manual.hidden = true;
  manual.rows = 4;

  let active = -1, copied = false, resetTimer;
  const buttons = palette.map(({code, color}, index) => {
    const button = el('button', 'bp-swatch', swatches);
    button.dataset.code = code;
    button.style.setProperty('--bead', color);
    button.setAttribute('aria-controls', patternKey);
    button.textContent = code;
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', e => {
      const columns = getComputedStyle(swatches).gridTemplateColumns.split(' ').length;
      const keys = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns};
      if (!(e.key in keys)) return;
      e.preventDefault();
      const move = keys[e.key];
      const step = Math.abs(move) === buttons.length ? Math.sign(move) : move;
      buttons[(index + step + buttons.length) % buttons.length].focus();
    });
    return button;
  });

  function list() {
    const count = total.toLocaleString('en-US');
    const title = local('Petrelic · 橘猫拼豆清单', 'Petrelic · Orange tabby bead list');
    const summary = local(palette.length + ' 色 · ' + count + ' 颗', palette.length + ' colors · ' + count + ' beads');
    const lines = palette.map(({code, zh, en, cells}) =>
      code + '  ' + local(zh, en) + '  × ' + cells.length);
    return [title, 'Perler · 48 × 48 · ' + summary, ...lines].join('\n');
  }

  function sync() {
    swatches.setAttribute('aria-label', local('选择拼豆色号', 'Choose a Perler shade'));
    buttons.forEach((button, index) => {
      const {code, zh, en, cells} = palette[index];
      const label = local(code + ' ' + zh + '，' + cells.length + ' 颗', code + ' ' + en + ', ' + cells.length + ' beads');
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(index === active));
      button.title = label;
    });
    clear.hidden = active < 0;
    clear.title = local('取消高亮', 'Clear highlight');
    clear.setAttribute('aria-label', clear.title);
    if (active < 0) {
      readout.textContent = local('点选颜色，查看用量', 'Pick a color to see its count');
    } else {
      const {code, zh, en, cells} = palette[active];
      const name = en === 'Toasted Marshmallow' ? 'Cream' : en;
      readout.textContent = local(code + ' ' + zh + ' · ' + cells.length + ' 颗',
                                  code + ' ' + name + ' · ' + cells.length);
    }
    copyText.textContent = copied ? local('已复制', 'Copied') : local('复制清单', 'Copy list');
    manual.setAttribute('aria-label', local('请手动复制清单', 'Copy this list manually'));
    if (!manual.hidden) manual.value = list();
  }

  function paint(index) {
    active = index;
    mask.hidden = active < 0 || pattern.hidden;
    if (!mask.hidden) {
      const item = palette[active];
      // No readback from the webp is required, so the local preview works offline.
      ctx.clearRect(0, 0, 960, 960);
      ctx.fillStyle = 'rgba(244,246,250,.82)';
      ctx.fillRect(0, 0, 960, 960);
      ctx.fillStyle = item.color;
      ctx.strokeStyle = '#171b32';
      ctx.lineWidth = 1.7;
      item.cells.forEach(([x, y]) => {
        ctx.fillRect(x * 20, y * 20, 20, 20);
        ctx.strokeRect(x * 20 + .8, y * 20 + .8, 18.4, 18.4);
      });
    }
    sync();
  }
  function select(index) {
    if (pattern.hidden) steps[1].click();
    paint(index === active ? -1 : index);
  }
  clear.addEventListener('click', () => {
    const button = buttons[active];
    paint(-1);
    button?.focus({preventScroll: true});
  });
  steps.forEach(button => button.addEventListener('click', () => paint(-1)));
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      paint(-1);
      manual.hidden = true;
    }
  });
  // The chart is displayed using object-fit:contain. Exclude its letterboxing.
  prints.addEventListener('click', e => {
    if (pattern.hidden) return;
    const rect = pattern.getBoundingClientRect();
    const side = Math.min(rect.width, rect.height);
    if (!side) return;
    const x = Math.floor(((e.clientX - rect.left - rect.width / 2) / side + .5) * 48);
    const y = Math.floor(((e.clientY - rect.top - rect.height / 2) / side + .5) * 48);
    const cell = rows[y]?.[x];
    if (!cell || cell === '.') paint(-1);
    else select(Number(cell));
  });
  copy.addEventListener('click', async () => {
    const data = list();
    let ok = false;
    try {
      await navigator.clipboard.writeText(data);
      ok = true;
    } catch {
      // If the Clipboard API is blocked, leave the list selected for manual copy.
      manual.hidden = false;
      manual.value = data;
      manual.focus({preventScroll: true});
      manual.select();
      try { ok = document.execCommand('copy'); } catch {}
    }
    if (ok && !manual.hidden) copy.focus({preventScroll: true});
    manual.hidden = ok;
    copied = ok;
    sync();
    if (!ok) {
      copyText.textContent = local('手动复制', 'Select text');
      manual.select();
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { copied = false; sync(); }, 2100);
  });
  new MutationObserver(sync).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  panel.classList.add('has-bead-picker');
  sync();
})();
