// Модуль рендера: чистые функции, принимают данные и возвращают DOM-элемент.
// innerHTML не используется — только createElement и textContent.
const h = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const isoDate = (date) => new Date(`${date}T12:00:00`);

function badge(entity, status) {
  const [label, tone] = STATUS[entity][status] ?? ['—', 'muted'];
  const node = h('p', 'badge', label);
  node.dataset.tone = tone;
  return node;
}

function priority(value) {
  const [label] = PRIORITY[value] ?? ['—'];
  const node = h('p', 'prio', label);
  node.dataset.p = value;
  return node;
}

function dateNode(date) {
  const node = h('time', null, dateFmt.format(isoDate(date)));
  node.dateTime = date;
  return node;
}

const titleButton = (item) => {
  const btn = h('button', 'link-btn', item.title);
  btn.type = 'button';
  btn.dataset.id = item.id;
  btn.setAttribute('aria-label', `Открыть запись: ${item.title}`);
  return btn;
};

function card(entity, item) {
  const node = h('article', 'card');
  const head = h('header', 'card-head');
  const heading = h('h3', 'card-title');
  heading.append(titleButton(item));
  head.append(h('p', 'card-id', item.id), heading, badge(entity, item.status));
  node.append(head, h('p', 'card-desc', item.desc));

  const dl = h('dl', 'kv');
  for (const [key, value] of Object.entries(item.meta)) {
    dl.append(h('dt', null, META_LABELS[key] ?? key), h('dd', null, value));
  }
  node.append(dl);

  const tags = h('ul', 'tags');
  tags.setAttribute('aria-label', 'Теги');
  for (const tag of item.tags) tags.append(h('li', null, tag));

  const foot = h('footer', 'card-foot');
  foot.append(dateNode(item.date), h('p', null, item.owner), priority(item.priority), tags);
  node.append(foot);
  return node;
}

function cards(entity, items) {
  const list = h('ul', 'cards');
  list.setAttribute('aria-label', `Список: ${LABELS[entity].toLowerCase()}`);
  for (const item of items) {
    const li = h('li');
    li.append(card(entity, item));
    list.append(li);
  }
  return list;
}

const COLS = [
  ['id', 'ID'],
  ['title', 'Название'],
  ['status', 'Статус'],
  ['date', 'Дата'],
  ['owner', 'Ответственный'],
  ['priority', 'Приоритет']
];

function table(entity, items, sort) {
  const wrap = h('section', 'table-wrap');
  wrap.setAttribute('aria-label', `${LABELS[entity]}: таблица`);
  const node = h('table', 'grid-table');
  node.append(h('caption', null, `${LABELS[entity]}: ${items.length} записей`));

  const thead = h('thead');
  const headRow = h('tr');
  for (const [key, label] of COLS) {
    const th = h('th');
    th.scope = 'col';
    th.setAttribute('aria-sort', key === sort.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
    const btn = h('button', 'sort', label);
    btn.type = 'button';
    btn.dataset.key = key;
    th.append(btn);
    headRow.append(th);
  }
  thead.append(headRow);

  const tbody = h('tbody');
  for (const item of items) {
    const row = h('tr');
    row.dataset.id = item.id;
    for (const [key, label] of COLS) {
      const td = h('td');
      td.dataset.label = label;
      if (key === 'title') td.append(titleButton(item));
      else if (key === 'status') td.append(badge(entity, item.status));
      else if (key === 'date') td.append(dateNode(item.date));
      else if (key === 'priority') td.append(priority(item.priority));
      else td.textContent = item[key];
      row.append(td);
    }
    tbody.append(row);
  }
  node.append(thead, tbody);
  wrap.append(node);
  return wrap;
}

function empty() {
  const fig = h('figure', 'empty');
  const icon = h('p', 'empty-ico', '🔍');
  icon.setAttribute('aria-hidden', 'true');
  const caption = h('figcaption');
  caption.append(h('strong', null, 'Ничего не найдено'), h('span', null, 'Измените запрос или сбросьте фильтры.'));
  fig.append(icon, caption);
  return fig;
}