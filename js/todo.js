// Simple To-Do app using localStorage
(function () {
  const input = document.getElementById('todo-input');
  const addBtn = document.getElementById('todo-add');
  const listEl = document.getElementById('todo-list');
  const STORAGE_KEY = 'mt_todos_v1';

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] } catch (e) { return [] }
  }
  function save(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) }

  function render() {
    const items = load();
    listEl.innerHTML = '';
    items.forEach((it, idx) => {
      const li = document.createElement('li');
      const left = document.createElement('div'); left.className = 'todo-item-left';
      const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!it.done;
      chk.addEventListener('change', () => { items[idx].done = chk.checked; save(items); render(); });
      const span = document.createElement('span'); span.textContent = it.text; if (it.done) span.style.textDecoration = 'line-through';
      left.appendChild(chk); left.appendChild(span);
      const del = document.createElement('button'); del.textContent = 'Delete'; del.addEventListener('click', () => { items.splice(idx, 1); save(items); render(); });
      li.appendChild(left); li.appendChild(del);
      listEl.appendChild(li);
    })
  }

  addBtn.addEventListener('click', () => {
    const v = input.value.trim(); if (!v) return; const items = load(); items.unshift({ text: v, done: false, created: Date.now() }); save(items); input.value = ''; render();
  });

  input.addEventListener('keyup', (e) => { if (e.key === 'Enter') addBtn.click() });

  // initial render
  render();
})();
