(function () {
  'use strict';

  var STORAGE_KEY = 'books:list';
  var FILTER_KEY = 'books:filter';
  var DRAFT_KEY = 'books:draft';

  var VALID_FILTERS = ['all', 'todo', 'done'];
  var STATUS_TODO = 'todo';
  var STATUS_DONE = 'done';

  var books = [];
  var currentFilter = 'all';

  var form = document.getElementById('book-form');
  var input = document.getElementById('book-input');
  var listEl = document.getElementById('book-list');
  var emptyEl = document.getElementById('empty-message');
  var warningEl = document.getElementById('warning');
  var filtersEl = document.getElementById('filters');


  function showWarning(message) {
    warningEl.textContent = message;
    warningEl.hidden = false;
  }

  function hideWarning() {
    warningEl.hidden = true;
    warningEl.textContent = '';
  }

  function generateId() {
    return 'book_' + Date.now().toString(36);
  }

  function isValidBook(item) {
    return (
      item !== null &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.length > 0 &&
      typeof item.title === 'string' &&
      item.title.trim().length > 0 &&
      (item.status === STATUS_TODO || item.status === STATUS_DONE)
    );
  }


  function saveBooks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
      return true;
    } catch (err) {
      console.error('Не удалось сохранить список:', err);
      showWarning('Не удалось сохранить данные.');
      return false;
    }
  }

  function loadBooks() {
    var raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      console.error('Ошибка чтения localStorage:', err);
      showWarning('Не удалось прочитать сохранённые данные.');
      books = [];
      return;
    }

    if (raw === null) {
      books = [];
      return;
    }

    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      console.error('Повреждённый JSON:', err);
      showWarning('Сохранённый список повреждён.');
      books = [];
      return;
    }

    if (!Array.isArray(parsed)) {
      showWarning('Сохранённые данные имеют неверный формат.');
      books = [];
      return;
    }

    var validBooks = parsed.filter(isValidBook);

    if (validBooks.length !== parsed.length) {
      showWarning('Часть сохранённых записей повреждена.');
    } else {
      hideWarning();
    }

    books = validBooks.map(function (b) {
      return {
        id: b.id,
        title: b.title.trim(),
        status: b.status
      };
    });
  }

  function saveFilter() {
    try {
      localStorage.setItem(FILTER_KEY, currentFilter);
    } catch (err) {
      console.error('Не удалось сохранить фильтр:', err);
    }
  }

  function loadFilter() {
    var saved;
    try {
      saved = localStorage.getItem(FILTER_KEY);
    } catch (err) {
      console.error('Ошибка чтения фильтра:', err);
      currentFilter = 'all';
      return;
    }
    currentFilter = VALID_FILTERS.indexOf(saved) !== -1 ? saved : 'all';
  }


  function saveDraft() {
    try {
      var value = input.value;
      if (value === '') {
        sessionStorage.removeItem(DRAFT_KEY);
      } else {
        sessionStorage.setItem(DRAFT_KEY, value);
      }
    } catch (err) {
      console.error('Не удалось сохранить черновик:', err);
    }
  }

  function loadDraft() {
    try {
      var draft = sessionStorage.getItem(DRAFT_KEY);
      if (typeof draft === 'string' && draft !== '') {
        input.value = draft;
      }
    } catch (err) {
      console.error('Не удалось восстановить черновик:', err);
    }
  }

  function clearDraft() {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch (err) {
      console.error('Не удалось удалить черновик:', err);
    }
  }


  function getVisibleBooks() {
    if (currentFilter === 'todo') {
      return books.filter(function (b) { return b.status === STATUS_TODO; });
    }
    if (currentFilter === 'done') {
      return books.filter(function (b) { return b.status === STATUS_DONE; });
    }
    return books.slice();
  }

  function renderFilters() {
    var buttons = filtersEl.querySelectorAll('.filter-btn');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var isActive = btn.getAttribute('data-filter') === currentFilter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
  }

  function renderList() {
    var visible = getVisibleBooks();
    listEl.textContent = '';

    visible.forEach(function (book) {
      var li = document.createElement('li');
      li.className = 'book-item' + (book.status === STATUS_DONE ? ' done' : '');
      li.setAttribute('data-id', book.id);

      var title = document.createElement('span');
      title.className = 'book-title';
      title.textContent = book.title;

      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'status-toggle';
      toggleBtn.textContent = book.status === STATUS_DONE ? 'Прочитано' : 'К прочтению';
      toggleBtn.addEventListener('click', function () {
        toggleStatus(book.id);
      });

      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'status-toggle btn-delete';
      deleteBtn.textContent = 'Удалить';
      deleteBtn.addEventListener('click', function () {
        deleteBook(book.id);
      });

      li.appendChild(title);
      li.appendChild(toggleBtn);
      li.appendChild(deleteBtn);
      listEl.appendChild(li);
    });

    var messages = {
      all: 'Список пуст',
      todo: 'Нет книг к прочтению.',
      done: 'Нет прочитанных книг.'
    };
    if (visible.length === 0) {
      emptyEl.textContent = messages[currentFilter];
      emptyEl.hidden = false;
    } else {
      emptyEl.hidden = true;
      emptyEl.textContent = '';
    }
  }

  function render() {
    renderFilters();
    renderList();
  }


  function addBook(rawTitle) {
    var title = String(rawTitle).trim();
    if (title === '') {
      return false;
    }
    books.push({
      id: generateId(),
      title: title,
      status: STATUS_TODO
    });
    saveBooks();
    render();
    return true;
  }

  function toggleStatus(id) {
    var book = books.find(function (b) { return b.id === id; });
    if (!book) return;
    book.status = book.status === STATUS_DONE ? STATUS_TODO : STATUS_DONE;
    saveBooks();
    render();
  }

  function deleteBook(id) {
    books = books.filter(function (b) { return b.id !== id; });
    saveBooks();
    render();
  }


  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = input.value.trim();
    if (value === '') {
      input.focus();
      return;
    }
    var added = addBook(value);
    if (added) {
      input.value = '';
      clearDraft();
      input.focus();
    }
  });

  input.addEventListener('input', saveDraft);

  filtersEl.addEventListener('click', function (e) {
    var target = e.target.closest('.filter-btn');
    if (!target) return;
    var filter = target.getAttribute('data-filter');
    if (VALID_FILTERS.indexOf(filter) === -1) return;
    if (filter === currentFilter) return;
    currentFilter = filter;
    saveFilter();
    render();
  });

  function init() {
    loadBooks();
    loadFilter();
    loadDraft();
    render();
  }

  init();
})();