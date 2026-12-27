// Behaviour a static page can't express: theme, state links, the More menu,
// dialog focus, reordering and short notes. No framework, no network.
(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  if (params.get('theme') === 'light' || params.get('theme') === 'dark') root.dataset.theme = params.get('theme');
  if (params.get('chrome') === '0') root.dataset.chrome = '0';

  var here = location.pathname.split('/').slice(-3).join('/');
  var store = {
    get: function () { try { return JSON.parse(sessionStorage.getItem('gz-trigger')); } catch (e) { return null; } },
    set: function (v) { try { sessionStorage.setItem('gz-trigger', JSON.stringify(v)); } catch (e) { /* storage is optional */ } },
  };
  var labelOf = function (el) { return (el.getAttribute('aria-label') || el.textContent || '').trim(); };
  var controls = function (label) {
    return Array.prototype.filter.call(document.querySelectorAll('.shell button, .shell a'), function (el) { return labelOf(el) === label; });
  };

  /* Keep ?theme and ?chrome when moving between mocks. */
  var go = function (href, from) {
    var dialog = /(^|\/)dialogs\//.test(href);
    if (from && dialog && !document.querySelector('[role="dialog"]')) {
      store.set({ page: here, label: labelOf(from), index: controls(labelOf(from)).indexOf(from) });
    }
    location.href = href.split(/[?#]/)[0] + location.search;
  };

  document.addEventListener('click', function (event) {
    var el = event.target.closest('a[href], button');
    if (!el || el.disabled) return;
    if (el.hasAttribute('data-more')) {
      var open = el.getAttribute('aria-expanded') !== 'true';
      el.setAttribute('aria-expanded', String(open));
      document.getElementById('more-menu').hidden = !open;
    } else if (el.hasAttribute('data-theme-toggle')) {
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      params.set('theme', root.dataset.theme);
      history.replaceState(null, '', '?' + params.toString());
    } else if (el.hasAttribute('data-move')) {
      move(el, el.getAttribute('data-move') === 'up' ? -1 : 1);
    } else if (el.hasAttribute('data-toast')) {
      toast(el.getAttribute('data-toast'));
    } else if (el.hasAttribute('data-href')) {
      event.preventDefault();
      go(el.getAttribute('data-href'), el);
    } else if (el.tagName === 'A' && el.getAttribute('href').charAt(0) !== '#' && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      go(el.getAttribute('href'), el);
    }
  });
  document.addEventListener('submit', function (event) { if (event.target.hasAttribute('data-mock-form')) event.preventDefault(); });

  function move(button, by) {
    var item = button.closest('[data-title]');
    var list = item.parentElement;
    var title = item.getAttribute('data-title');
    var other = by < 0 ? item.previousElementSibling : item.nextElementSibling;
    var status = document.querySelector('[data-reorder-status]');
    var group = list.closest('section').getAttribute('aria-label');
    if (!other) {
      status.textContent = '“' + title + '” is already ' + (by < 0 ? 'first' : 'last') + ' in ' + group + '.';
      return;
    }
    list.insertBefore(item, by < 0 ? other : other.nextElementSibling);
    button.focus();
    var position = Array.prototype.indexOf.call(list.children, item) + 1;
    status.textContent = 'Moved “' + title + '” to position ' + position + '. Order saved.';
  }

  function toast(text) {
    var region = document.querySelector('.mock-toast');
    region.innerHTML = '';
    var note = document.createElement('div');
    note.className = 'note';
    note.textContent = text;
    region.appendChild(note);
  }

  var dialog = document.querySelector('[role="dialog"]');
  if (dialog) {
    var focusables = function () {
      return Array.prototype.filter.call(dialog.querySelectorAll('a[href], button, input, select, textarea, [tabindex]'), function (el) { return !el.disabled; });
    };
    var first = dialog.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])') || focusables()[0];
    first.focus({ preventScroll: true });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        go(dialog.querySelector('[data-close]').getAttribute('href'));
      }
      if (event.key !== 'Tab') return;
      var items = focusables();
      var at = items.indexOf(document.activeElement);
      var next = at === -1 ? 0 : (at + (event.shiftKey ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      items[next].focus();
    });
  } else {
    document.addEventListener('keydown', function (event) {
      var more = document.querySelector('[data-more][aria-expanded="true"]');
      if (event.key === 'Escape' && more) {
        more.click();
        more.focus();
      }
    });
    /* A dialog closed back to here: return focus to what opened it. */
    var trigger = store.get();
    if (trigger && trigger.page === here) {
      var match = controls(trigger.label)[Math.max(0, trigger.index)];
      if (match) match.focus();
      store.set(null);
    }
  }

  /* The Theme preference on Settings applies as it is chosen. */
  var theme = document.getElementById('f-theme');
  if (theme) {
    theme.addEventListener('change', function () {
      if (theme.value === 'Follow system') { delete root.dataset.theme; params.delete('theme'); } else { root.dataset.theme = theme.value.toLowerCase(); params.set('theme', root.dataset.theme); }
      history.replaceState(null, '', '?' + params.toString());
    });
  }
})();
