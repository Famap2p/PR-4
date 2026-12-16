const directory = document.getElementById('list');
const query = document.getElementById('search');
const next = document.getElementById('more');
const feedback = document.getElementById('message');
const root = 'https://dummyjson.com/users';
const step = 6;
let position = 0;
let timer;
let currentRequest;

async function readUsers(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

function userTile(user) {
  const cell = document.createElement('div');
  cell.dataset.id = user.id;
  cell.tabIndex = 0;
  const avatar = new Image(50, 50);
  avatar.src = user.image;
  avatar.alt = '';
  const words = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = user.firstName + ' ' + user.lastName;
  const detail = document.createElement('p');
  detail.textContent = user.address.city + ' · ' + user.email;
  words.append(title, detail);
  cell.append(avatar, words);
  return cell;
}

async function fill(term, reset) {
  currentRequest?.abort();
  const operation = new AbortController();
  currentRequest = operation;
  if (reset) {
    position = 0;
    directory.replaceChildren();
  }
  next.hidden = Boolean(term);
  next.disabled = true;
  next.textContent = 'Загрузка...';
  feedback.textContent = '';
  try {
    const url = term ? root + '/search?q=' + encodeURIComponent(term) : root + '?limit=' + step + '&skip=' + position;
    const data = await readUsers(url, operation.signal);
    if (operation.signal.aborted) return;
    directory.append(...data.users.map(userTile));
    feedback.textContent = data.users.length === 0 ? 'Пользователи не найдены' : '';
    if (!term) {
      position += data.users.length;
      next.hidden = position >= data.total;
    }
  } catch (error) {
    if (!operation.signal.aborted) feedback.textContent = 'Ошибка загрузки. ' + error.message;
  } finally {
    if (currentRequest === operation) {
      next.disabled = false;
      next.textContent = 'Загрузить ещё';
    }
  }
}

async function openUser(id, previous) {
  const modal = document.createElement('dialog');
  modal.setAttribute('role', 'dialog');
  const exit = document.createElement('button');
  exit.type = 'button';
  exit.textContent = 'Закрыть';
  const detail = document.createElement('div');
  detail.textContent = 'Загрузка...';
  modal.append(exit, detail);
  document.body.append(modal);
  function exitOnKey(event) {
    if (event.key === 'Escape') dismiss();
  }
  function dismiss() {
    document.removeEventListener('keydown', exitOnKey);
    modal.remove();
    previous.focus();
  }
  modal.onclose = dismiss;
  exit.onclick = dismiss;
  modal.onclick = event => {
    if (event.target !== modal) return;
    const bounds = modal.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss();
  };
  document.addEventListener('keydown', exitOnKey);
  modal.showModal();
  try {
    const user = await readUsers(root + '/' + id);
    const title = document.createElement('h2');
    title.textContent = user.firstName + ' ' + user.lastName;
    const rows = [
      ['Телефон', user.phone], ['Возраст', user.age], ['Компания', user.company.name],
      ['Должность', user.company.title], ['Адрес', [user.address.country, user.address.city, user.address.address].join(', ')]
    ];
    detail.replaceChildren(title, ...rows.map(([key, value]) => {
      const p = document.createElement('p');
      p.textContent = key + ' — ' + value;
      return p;
    }));
  } catch (error) { detail.textContent = 'Ошибка. ' + error.message; }
}

query.oninput = () => {
  clearTimeout(timer);
  currentRequest?.abort();
  next.disabled = true;
  timer = setTimeout(() => fill(query.value.trim(), true), 400);
};
next.onclick = () => fill('', false);
directory.onclick = ({ target }) => {
  const cell = target.closest('[data-id]');
  if (cell) openUser(cell.dataset.id, cell);
};
fill('', true);
