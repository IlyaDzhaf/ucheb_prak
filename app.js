// Главный модуль приложения: состояние, события, темы, модальное окно, a11y.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const html = document.documentElement;

const state = {
  entity: 'events',
  q: '',
  status: '',
  tags: new Set(),
  priority: '',
  view: 'table',
  sort: { key: 'date', dir: 'desc' }
};

const list = $('#list');
const count = $('#count');
const contentTitle = $('#content-title');
const contentPanel = $('#content');
const filters = $('#filters');
const resetBtn = $('#reset');
const tabs = $$('.tab');
const nav = $('#sidebar');
const burger = $('#burger');
const scrim = $('#scrim');
const dialog = $('#modal');
const form = $('#modal-form');
let editing = null;

/* ---------- Рендер списка ---------- */
const RANK = { high: 0, medium: 1, low: 2 };

const matches = (item) => {
  const q = state.q.trim().toLowerCase();
  const haystack = `${item.id} ${item.title} ${item.desc} ${item.owner} ${item.tags.join(' ')}`.toLowerCase();
  return (!q || haystack.includes(q))
    && (!state.status || item.status === state.status)
    && (!state.priority || item.priority === state.priority)
    && (!state.tags.size || item.tags.some((tag) => state.tags.has(tag)));
};

const sorted = (items) => {
  const { key, dir } = state.sort;
  const value = (item) => {
    if (key === 'priority') return RANK[item.priority];
    if (key === 'status') return STATUS[state.entity][item.status][0];
    return item[key];
  };
  return [...items].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    const result = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'ru');
    return dir === 'asc' ? result : -result;
  });
};

function render() {
  const items = sorted(DATA[state.entity].filter(matches));
  contentTitle.textContent = LABELS[state.entity];
  contentPanel.setAttribute('aria-labelledby', `tab-${state.entity}`);
  count.textContent = `${items.length} из ${DATA[state.entity].length} записей`;
  list.replaceChildren(
    items.length === 0 ? empty() : state.view === 'table' ? table(state.entity, items, state.sort) : cards(state.entity, items)
  );
  list.setAttribute('aria-busy', 'false');
  resetBtn.disabled = !(state.q || state.status || state.tags.size || state.priority);
}

/* ---------- Счётчики в сводке ---------- */
const animate = (node, to, format = (v) => String(Math.round(v))) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    node.textContent = format(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / 900);
    node.textContent = format(to * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => { node.textContent = format(to); }, 1100);
};

function renderStats() {
  animate($('#stat-events'), DATA.events.length);
  animate($('#stat-speakers'), DATA.speakers.length);
  animate($('#stat-tickets'), DATA.tickets.filter((t) => t.status === 'available').length);
}

/* ---------- Фильтры ---------- */
const statusSelect = $('#status');
const option = (value, text) => {
  const node = document.createElement('option');
  node.value = value;
  node.textContent = text;
  return node;
};

function fillStatuses() {
  statusSelect.replaceChildren(option('', 'Все статусы'));
  for (const [value, [label]] of Object.entries(STATUS[state.entity])) statusSelect.append(option(value, label));
}

let searchTimer;
filters.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.q = e.target.value;
    render();
  }, 250);
});

filters.addEventListener('change', (e) => {
  const field = e.target;
  if (field.name === 'tag') field.checked ? state.tags.add(field.value) : state.tags.delete(field.value);
  else if (field.name === 'priority') state.priority = field.value;
  else if (field.name === 'view') state.view = field.value;
  else if (field.id === 'status') state.status = field.value;
  render();
});

filters.addEventListener('submit', (e) => e.preventDefault());

filters.addEventListener('reset', (e) => {
  e.preventDefault();
  state.q = '';
  state.status = '';
  state.priority = '';
  state.tags.clear();
  $('#q').value = '';
  statusSelect.value = '';
  $$('input[name="tag"]', filters).forEach((box) => { box.checked = false; });
  $$('input[name="priority"]', filters).forEach((radio) => { radio.checked = radio.value === ''; });
  render();
});

/* ---------- Вкладки и навигация ---------- */
function selectEntity(entity, focusTab = false) {
  state.entity = entity;
  state.status = '';
  state.sort = { key: 'date', dir: 'desc' };
  fillStatuses();
  tabs.forEach((tab) => {
    const active = tab.dataset.entity === entity;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focusTab) tab.focus();
  });
  $$('.nav-link').forEach((link) => {
    const active = link.dataset.view === entity;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  render();
}

tabs.forEach((tab) => tab.addEventListener('click', () => selectEntity(tab.dataset.entity)));

$('.tabs').addEventListener('keydown', (e) => {
  const moves = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: 0 };
  if (!(e.key in moves)) return;
  e.preventDefault();
  const index = tabs.findIndex((tab) => tab === document.activeElement);
  const next = e.key === 'Home' ? 0
    : e.key === 'End' ? tabs.length - 1
      : (index + moves[e.key] + tabs.length) % tabs.length;
  selectEntity(tabs[next].dataset.entity, true);
});

nav.addEventListener('click', (e) => {
  const link = e.target.closest('.nav-link');
  if (!link) return;
  if (link.classList.contains('is-disabled')) { e.preventDefault(); return; }
  if (link.dataset.view) {
    e.preventDefault();
    setNav(false, true);
    selectEntity(link.dataset.view, true);
  }
});

/* ---------- Мобильное меню ---------- */
function syncLock() {
  html.classList.toggle('lock', dialog.open || document.body.classList.contains('nav-open'));
}

function setNav(open, keepFocus = false) {
  document.body.classList.toggle('nav-open', open);
  burger.setAttribute('aria-expanded', String(open));
  $('.sr-only', burger).textContent = open ? 'Закрыть меню' : 'Открыть меню';
  syncLock();
  if (open) $('.nav-link', nav).focus();
  else if (!keepFocus) burger.focus();
}

burger.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
scrim.addEventListener('click', () => setNav(false));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setNav(false);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !document.body.classList.contains('nav-open')) return;
  const focusables = $$('a[href], button:not([disabled]), select, input, [tabindex="0"]', nav)
    .filter((node) => node.offsetParent !== null);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

matchMedia('(min-width:1024px)').addEventListener('change', (e) => {
  if (e.matches && document.body.classList.contains('nav-open')) setNav(false, true);
});

/* ---------- Тема и акцентный цвет ---------- */
const themeSelect = $('#theme');
const accentInput = $('#accent');
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* приватный режим */ } };

themeSelect.value = html.dataset.theme;
themeSelect.addEventListener('change', () => {
  html.dataset.theme = themeSelect.value;
  store('sobytie-theme', themeSelect.value);
});

const systemTheme = matchMedia('(prefers-color-scheme: dark)');
systemTheme.addEventListener('change', (e) => {
  if (stored('sobytie-theme')) return;
  const theme = e.matches ? 'dark' : 'light';
  html.dataset.theme = theme;
  themeSelect.value = theme;
});

function applyAccent(hex) {
  const value = parseInt(hex.slice(1), 16);
  html.style.setProperty('--accent', hex);
  html.style.setProperty('--accent-rgb', `${(value >> 16) & 255},${(value >> 8) & 255},${value & 255}`);
}

accentInput.value = /^#[0-9a-f]{6}$/i.test(stored('sobytie-accent') ?? '') ? stored('sobytie-accent') : '#0d9488';
accentInput.addEventListener('input', () => {
  applyAccent(accentInput.value);
  store('sobytie-accent', accentInput.value);
});

/* ---------- Аккордеон ---------- */
$$('.acc-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).toggleAttribute('data-open', open);
  });
});

/* ---------- Список: делегирование клика и сортировка ---------- */
list.addEventListener('click', (e) => {
  const sortBtn = e.target.closest('.sort');
  if (sortBtn) {
    const key = sortBtn.dataset.key;
    state.sort = {
      key,
      dir: state.sort.key === key && state.sort.dir === 'asc' ? 'desc' : 'asc'
    };
    render();
    $(`.sort[data-key="${key}"]`, list)?.focus();
    return;
  }
  const target = e.target.closest('[data-id]');
  if (target) openModal(target.dataset.id);
});

/* ---------- Модальное окно с формой ---------- */
const FIELD_RULES = {
  'f-title': (v) => (v.length < 3 ? 'Минимум 3 символа' : v.length > 60 ? 'Максимум 60 символов' : ''),
  'f-desc': (v) => (v.length < 5 ? 'Минимум 5 символов' : v.length > 160 ? 'Максимум 160 символов' : ''),
  'f-email': (v) => (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? '' : 'Формат: name@company.ru'),
  'f-date': (v) => (v ? '' : 'Укажите дату'),
  'f-owner': (v) => (v.length < 2 ? 'Минимум 2 символа' : '')
};

function check(field) {
  const rule = FIELD_RULES[field.id];
  if (!rule) return true;
  const message = rule(field.value.trim());
  const error = field.closest('.field').querySelector('.err');
  error.textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  return !message;
}

function clearErrors() {
  $$('.err', form).forEach((node) => { node.textContent = ''; });
  $$('[aria-invalid]', form).forEach((field) => field.removeAttribute('aria-invalid'));
}

function fillForm(item) {
  const entity = state.entity;
  const statusSelectModal = $('#f-status');
  statusSelectModal.replaceChildren(
    ...Object.entries(STATUS[entity]).map(([value, [label]]) => option(value, label))
  );
  $('#modal-kicker').textContent = `${LABELS[entity]} · ${item ? item.id : 'новая запись'}`;
  $('#modal-title').textContent = item ? item.title : 'Новая запись';
  $('#f-title').value = item?.title ?? '';
  $('#f-desc').value = item?.desc ?? '';
  $('#f-email').value = item?.email ?? '';
  $('#f-date').value = item?.date ?? new Date().toISOString().slice(0, 10);
  $('#f-owner').value = item?.owner ?? '';
  statusSelectModal.value = item?.status ?? Object.keys(STATUS[entity])[0];
  $('#f-priority').value = item?.priority ?? 'medium';
}

function openModal(id) {
  const item = id ? DATA[state.entity].find((entry) => entry.id === id) : null;
  editing = item;
  form.reset();
  clearErrors();
  fillForm(item);
  dialog.showModal();
  syncLock();
  $('#f-title').focus();
}

function closeModal() { dialog.close(); }

function toast(message) {
  const node = document.createElement('output');
  node.className = 'toast';
  node.textContent = message;
  $('#toasts').append(node);
  setTimeout(() => {
    node.classList.add('is-hiding');
    setTimeout(() => node.remove(), 300);
  }, 2800);
}

function save() {
  const value = (id) => $(id).value.trim();
  const payload = {
    title: value('#f-title'),
    desc: value('#f-desc'),
    email: value('#f-email'),
    date: $('#f-date').value,
    owner: value('#f-owner'),
    status: $('#f-status').value,
    priority: $('#f-priority').value
  };
  if (editing) {
    Object.assign(editing, payload);
    toast('Изменения сохранены');
  } else {
    const numbers = DATA[state.entity].map((entry) => Number(entry.id.split('-')[1]));
    const next = Math.max(...numbers) + 1;
    DATA[state.entity].unshift({
      id: `${ID_PREFIX[state.entity]}-${String(next).padStart(2, '0')}`,
      tags: [],
      meta: {},
      ...payload
    });
    toast('Запись создана');
  }
  closeModal();
  render();
  renderStats();
}

$('#modal-close').addEventListener('click', closeModal);
$('#modal-cancel').addEventListener('click', closeModal);
$('#add').addEventListener('click', () => openModal(null));

dialog.addEventListener('click', (e) => { if (e.target === dialog) closeModal(); });
dialog.addEventListener('close', syncLock);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const fields = $$('.input, .select', form);
  const invalid = fields.filter((field) => !check(field));
  if (invalid.length) invalid[0].focus();
  else save();
});

form.addEventListener('focusout', (e) => {
  if (FIELD_RULES[e.target.id]) check(e.target);
});

let validateTimer;
form.addEventListener('input', (e) => {
  if (!FIELD_RULES[e.target.id]) return;
  clearTimeout(validateTimer);
  validateTimer = setTimeout(() => {
    if (e.target.getAttribute('aria-invalid') === 'true') check(e.target);
  }, 350);
});

/* ---------- Старт: скелетон, затем рендер ---------- */
fillStatuses();
renderStats();
setTimeout(render, 650);