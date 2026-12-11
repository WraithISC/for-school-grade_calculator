const KEY = 'gradeCalc.v1';

const icons = {
  trash: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5M7 7v4M9 7v4"/></svg>',
  plus: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 3v10M3 8h10"/></svg>',
  sun: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z"/></svg>'
};

let state = load();

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.subjects)) return saved;
  } catch (e) {}
  return { subjects: [], selected: null, theme: 'light' };
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {}
}

function defaultCategories() {
  return [
    { id: uid(), name: 'Written Work', weight: 25, items: [] },
    { id: uid(), name: 'Performance Tasks', weight: 50, items: [] },
    { id: uid(), name: 'Quarterly Assessment', weight: 25, items: [] }
  ];
}

function newSubject(name) {
  return { id: uid(), name, categories: defaultCategories(), target: { grade: 90, catId: '', total: 50 } };
}

function item(name, score, total) {
  return { id: uid(), name, score, total };
}

function currentSubject() {
  return state.subjects.find(s => s.id === state.selected);
}

function calcCategory(cat) {
  let earned = 0, total = 0;
  cat.items.forEach(it => {
    if (it.score === null || it.total === null || it.total <= 0) return;
    earned += it.score;
    total += it.total;
  });
  return { earned, total, pct: total > 0 ? (earned / total) * 100 : null };
}

// Transmutation
function transmute(initial) {
  const g = initial >= 60 ? 75 + (initial - 60) * 25 / 40 : 60 + initial * 15 / 60;
  return Math.round(g);
}

function calcWeightedGrade(sub) {
  const cats = sub.categories.map(c => {
    const r = calcCategory(c);
    return { id: c.id, pct: r.pct, weighted: r.pct === null ? null : r.pct * c.weight / 100 };
  });
  const weightSum = sub.categories.reduce((n, c) => n + c.weight, 0);
  const usedWeight = sub.categories.reduce((n, c, i) => n + (cats[i].pct === null ? 0 : c.weight), 0);
  let initial = null, final = null;
  if (usedWeight > 0) {
    initial = cats.reduce((n, c) => n + (c.weighted || 0), 0) * 100 / usedWeight;
    final = transmute(initial);
  }
  return { cats, weightSum, initial, final };
}

function fmt(n, d = 2) {
  return n === null ? '-' : n.toFixed(d);
}

function calcTarget(sub) {
  const t = sub.target;
  const cat = sub.categories.find(c => c.id === t.catId);
  if (!cat) return 'Pick the category of your next assessment.';
  if (!(t.total > 0)) return 'Enter the total items of the next assessment.';
  if (!(cat.weight > 0)) return 'This category has no weight, so it will not change your grade.';
  const want = t.grade - 0.5;
  const needInitial = want >= 75 ? 60 + (want - 75) * 40 / 25 : (want - 60) * 4;

  let otherSum = 0, weightUsed = cat.weight;
  sub.categories.forEach(c => {
    if (c.id === cat.id) return;
    const r = calcCategory(c);
    if (r.pct === null) return;
    otherSum += r.pct * c.weight;
    weightUsed += c.weight;
  });
  const own = calcCategory(cat);
  const needPct = (needInitial * weightUsed - otherSum) / cat.weight;
  const needScore = Math.ceil(needPct / 100 * (own.total + t.total) - own.earned);

  if (needScore <= 0) return 'Target already secured, even with a zero on the next ' + cat.name.toLowerCase() + '.';
  if (needScore > t.total) return 'Not reachable with this assessment. You would need ' + needScore + ' out of ' + t.total + '.';
  return 'You need at least ' + needScore + ' out of ' + t.total + ' to reach ' + t.grade + '.';
}

function renderSidebar() {
  const list = document.getElementById('subjectList');
  list.innerHTML = state.subjects.map(s => {
    const g = calcWeightedGrade(s).final;
    return '<button class="nav-item' + (s.id === state.selected ? ' active' : '') + '" data-act="select" data-id="' + s.id + '">' +
      '<span>' + esc(s.name || 'Untitled') + '</span>' +
      '<span class="badge' + (g !== null && g < 75 ? ' low' : '') + '">' + (g === null ? '-' : g) + '</span></button>';
  }).join('');
}

function itemRow(it) {
  return '<tr data-item="' + it.id + '">' +
    '<td><input type="text" data-field="item-name" value="' + esc(it.name) + '" placeholder="Item name"></td>' +
    '<td><input type="number" min="0" step="any" data-field="item-score" value="' + (it.score ?? '') + '"></td>' +
    '<td><input type="number" min="0" step="any" data-field="item-total" value="' + (it.total ?? '') + '"></td>' +
    '<td id="ipct-' + it.id + '"></td>' +
    '<td class="del"><button class="btn small danger" data-act="delete-item" aria-label="Delete item">' + icons.trash + '</button></td></tr>';
}

function categoryCard(c) {
  const rows = c.items.length ? c.items.map(itemRow).join('') :
    '<tr class="empty-row"><td colspan="5">No graded items yet.</td></tr>';
  return '<section class="card" data-cat="' + c.id + '">' +
    '<div class="cat-head">' +
      '<input type="text" class="cat-name" data-field="cat-name" value="' + esc(c.name) + '">' +
      '<label class="weight-field">Weight <input type="number" min="0" max="100" step="any" data-field="cat-weight" value="' + c.weight + '">%</label>' +
      '<div class="cat-result" id="cres-' + c.id + '"></div>' +
      '<button class="btn small danger" data-act="delete-cat" aria-label="Delete category">' + icons.trash + '</button>' +
    '</div>' +
    '<table><thead><tr><th>Item</th><th>Score</th><th>Total items</th><th>Percent</th><th class="del"></th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="cat-foot"><button class="btn small" data-act="add-item">' + icons.plus + 'Add item</button></div></section>';
}

function renderWorkspace() {
  const box = document.getElementById('workspace');
  const sub = currentSubject();
  if (!sub) {
    box.innerHTML = '<div class="empty-state">No subjects yet. Add one from the sidebar or load the sample grades.</div>';
    return;
  }
  const catOptions = '<option value="">Select category</option>' + sub.categories.map(c =>
    '<option value="' + c.id + '"' + (c.id === sub.target.catId ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');

  box.innerHTML =
    '<div class="page-head">' +
      '<input type="text" class="title-input" data-field="subject-name" value="' + esc(sub.name) + '" aria-label="Subject name">' +
      '<button class="btn danger" data-act="delete-subject">' + icons.trash + 'Delete subject</button>' +
    '</div>' +
    '<div class="summary">' +
      '<div class="card"><div class="stat-label">Initial grade</div><div class="stat-value" id="initial"></div></div>' +
      '<div class="card"><div class="stat-label">Final grade</div><div class="stat-value final" id="final"></div></div>' +
      '<div class="card"><div class="stat-label">Category weights</div><div id="weightStatus"></div></div>' +
    '</div>' +
    sub.categories.map(categoryCard).join('') +
    '<button class="btn" data-act="add-cat">' + icons.plus + 'Add category</button>' +
    '<section class="card card-pad" style="margin-top:12px">' +
      '<h2>Target grade</h2>' +
      '<div class="target-row">' +
        '<label>Desired final grade<input type="number" min="60" max="100" data-field="target-grade" value="' + sub.target.grade + '"></label>' +
        '<label>Next assessment is in<select data-field="target-cat">' + catOptions + '</select></label>' +
        '<label>Total items<input type="number" min="1" data-field="target-total" value="' + sub.target.total + '"></label>' +
      '</div>' +
      '<p class="target-result" id="targetResult"></p>' +
    '</section>';
}

function updateNumbers() {
  renderSidebar();
  const sub = currentSubject();
  if (!sub) return;
  const calc = calcWeightedGrade(sub);

  sub.categories.forEach((c, i) => {
    const r = calcCategory(c);
    document.getElementById('cres-' + c.id).innerHTML =
      '<strong>' + fmt(r.pct) + '%</strong> &middot; ' + fmt(calc.cats[i].weighted) + ' pts';
    c.items.forEach(it => {
      const ok = it.score !== null && it.total > 0;
      document.getElementById('ipct-' + it.id).textContent = ok ? fmt(it.score / it.total * 100) + '%' : '-';
    });
  });

  document.getElementById('initial').textContent = fmt(calc.initial);
  document.getElementById('final').textContent = calc.final === null ? '-' : calc.final;
  const ws = document.getElementById('weightStatus');
  const rounded = Math.round(calc.weightSum * 100) / 100;
  ws.innerHTML = rounded === 100
    ? '<span class="status ok">Total 100%</span>'
    : '<span class="status bad">Total ' + rounded + '% (should be 100%)</span>';
  document.getElementById('targetResult').textContent = calcTarget(sub);
}

function render() {
  renderSidebar();
  renderWorkspace();
  if (currentSubject()) updateNumbers();
  const dark = state.theme === 'dark';
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('[data-act="theme"]').innerHTML = dark ? icons.sun : icons.moon;
}

function toNumber(v) {
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
}

function loadSample() {
  const make = (name, weights, data) => {
    const s = newSubject(name);
    s.categories.forEach((c, i) => {
      c.weight = weights[i];
      c.items = data[i].map(d => item(d[0], d[1], d[2]));
    });
    s.target.catId = s.categories[2].id;
    return s;
  };
  state.subjects = [
    make('Practical Research 2', [25, 50, 25], [
      [['Quiz 1', 18, 20], ['Quiz 2', 14, 20], ['Activity: Variables', 9, 10]],
      [['Research Title Defense', 42, 50], ['Chapter 1 Draft', 45, 50]],
      [['Quarterly Exam', 38, 50]]
    ]),
    make('General Mathematics', [20, 60, 20], [
      [['Quiz 1', 8, 10], ['Quiz 2', 9, 10]],
      [['Infographic', 28, 30], ['Collaborative Presentation', 47, 50], ['Multimedia Project', 85, 100]],
      [['Quarterly Exam', 41, 50]]
    ]),
    make('21st Century Literature', [40, 40, 20], [
      [['Quiz 1', 12, 20], ['Quiz 2', 15, 20], ['Quiz 3', 17, 25]],
      [['Problem Set 1', 16, 20], ['Group Activity', 28, 30]],
      [['Quarterly Exam', 32, 50]]
    ])
  ];
  state.selected = state.subjects[0].id;
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  const sub = currentSubject();
  const catEl = btn.closest('[data-cat]');
  const cat = sub && catEl ? sub.categories.find(c => c.id === catEl.dataset.cat) : null;

  if (act === 'theme') {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
  } else if (act === 'sample') {
    if (state.subjects.length && !confirm('Replace your current subjects with the sample grades?')) return;
    loadSample();
  } else if (act === 'clear-all') {
    if (!confirm('Delete all subjects and grades?')) return;
    state.subjects = [];
    state.selected = null;
  } else if (act === 'select') {
    state.selected = btn.dataset.id;
  } else if (act === 'add-subject') {
    const s = newSubject('New subject');
    s.target.catId = s.categories[2].id;
    state.subjects.push(s);
    state.selected = s.id;
  } else if (act === 'delete-subject') {
    if (!confirm('Delete ' + sub.name + '?')) return;
    state.subjects = state.subjects.filter(s => s !== sub);
    state.selected = state.subjects.length ? state.subjects[0].id : null;
  } else if (act === 'add-cat') {
    sub.categories.push({ id: uid(), name: 'New category', weight: 0, items: [] });
  } else if (act === 'delete-cat') {
    sub.categories = sub.categories.filter(c => c !== cat);
    if (sub.target.catId === cat.id) sub.target.catId = '';
  } else if (act === 'add-item') {
    cat.items.push(item('Item ' + (cat.items.length + 1), null, null));
  } else if (act === 'delete-item') {
    const id = btn.closest('[data-item]').dataset.item;
    cat.items = cat.items.filter(it => it.id !== id);
  }
  save();
  render();
  if (act === 'add-subject') {
    const input = document.querySelector('.title-input');
    input.focus();
    input.select();
  }
});

function onEdit(e) {
  const field = e.target.dataset.field;
  if (!field) return;
  const sub = currentSubject();
  const v = e.target.value;
  const cat = sub.categories.find(c => c.id === (e.target.closest('[data-cat]') || {}).dataset?.cat);
  const row = e.target.closest('[data-item]');
  const it = cat && row ? cat.items.find(i => i.id === row.dataset.item) : null;

  if (field === 'subject-name') sub.name = v;
  else if (field === 'cat-name') cat.name = v;
  else if (field === 'cat-weight') cat.weight = toNumber(v) || 0;
  else if (field === 'item-name') it.name = v;
  else if (field === 'item-score') it.score = toNumber(v);
  else if (field === 'item-total') it.total = toNumber(v);
  else if (field === 'target-grade') sub.target.grade = toNumber(v) || 0;
  else if (field === 'target-cat') sub.target.catId = v;
  else if (field === 'target-total') sub.target.total = toNumber(v) || 0;

  save();
  updateNumbers();
}

document.addEventListener('input', onEdit);
document.addEventListener('change', e => {
  if (e.target.dataset.field === 'cat-name') renderWorkspace(), updateNumbers();
  else if (e.target.dataset.field === 'target-cat') onEdit(e);
});

if (!state.selected && state.subjects.length) state.selected = state.subjects[0].id;
render();
