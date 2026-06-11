import { OPENCODE_PROVIDERS, FREE_MODELS, CATEGORIES } from './models.js';
import { filterProviders, filterModels } from './filters.js';

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (key === 'className') {
        el.className = val;
      } else if (key.startsWith('on')) {
        el.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (key === 'dataset') {
        Object.assign(el.dataset, val);
      } else {
        el.setAttribute(key, val);
      }
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false || child === true) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      el.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof Node) {
      el.appendChild(child);
    }
  }
  return el;
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function copyToClipboard(text, element) {
  navigator.clipboard.writeText(text).then(() => {
    showCopyFeedback(element);
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showCopyFeedback(element);
  });
}

function showCopyFeedback(element) {
  const existing = element.querySelector('.copy-feedback');
  if (existing) existing.remove();

  const tooltip = h('span', { className: 'copy-feedback' }, 'Copiado');
  element.appendChild(tooltip);
  element.classList.add('copy-success');

  requestAnimationFrame(() => tooltip.classList.add('show'));

  setTimeout(() => {
    tooltip.classList.remove('show');
    element.classList.remove('copy-success');
    setTimeout(() => tooltip.remove(), 200);
  }, 1200);
}

function renderEmpty(message) {
  return h('div', { className: 'no-results' }, message);
}

function renderProviderCard(p) {
  const card = h('div', { className: 'card' });
  const header = h('div', { className: 'card-header' });
  const info = h('div', { className: 'card-info' });

  const nameRow = h('div', { className: 'card-name' });
  nameRow.appendChild(h('span', null, `${p.icon} ${p.name}`));
  const tag = p.free
    ? h('span', { className: 'cat-tag free-tag' }, 'GRATIS')
    : h('span', { className: 'cat-tag paid-tag' }, 'PAGO');
  nameRow.appendChild(tag);
  info.appendChild(nameRow);

  info.appendChild(h('div', { className: 'card-sub provider-auth' }, `🔑 ${p.auth}`));
  header.appendChild(info);

  const link = h('a', {
    className: 'card-link',
    href: p.url,
    target: '_blank',
    rel: 'noopener noreferrer',
  }, '🌐');
  header.appendChild(link);
  card.appendChild(header);

  card.appendChild(h('div', { className: 'card-note' }, p.note));

  if (p.freeTier) {
    card.appendChild(h('div', { className: 'spec' },
      h('span', { className: 'spec-label' }, 'Free tier: '),
      ` ${p.freeTier}`,
    ));
  }

  const connectRow = h('div', { className: 'provider-connect' });
  connectRow.appendChild(h('span', { className: 'spec-label' }, 'Conectar:'));
  connectRow.appendChild(h('code', { className: 'connect-cmd' }, p.connect));
  card.appendChild(connectRow);

  if (p.freeModels && p.freeModels.length > 0) {
    const section = h('div', { className: 'provider-models' });
    section.appendChild(h('span', { className: 'spec-label' }, 'Modelos:'));
    const chips = h('div', { className: 'model-chips' });
    p.freeModels.forEach(m => chips.appendChild(h('span', { className: 'model-chip' }, m)));
    section.appendChild(chips);
    card.appendChild(section);
  }

  return card;
}

function renderModelCard(m) {
  const catLabel = CATEGORIES.find(c => c.id === m.category)?.label || m.category;
  const card = h('div', { className: 'card' });
  const header = h('div', { className: 'card-header' });
  const info = h('div', { className: 'card-info' });

  info.appendChild(h('div', { className: 'card-name' }, m.name));
  info.appendChild(h('div', { className: 'card-sub' }, `por ${m.provider}`));
  header.appendChild(info);
  header.appendChild(h('span', { className: 'cat-tag model-cat-tag' }, catLabel));
  card.appendChild(header);

  const specs = h('div', { className: 'model-specs' });
  if (m.params) specs.appendChild(h('span', { className: 'spec' }, `📐 ${m.params}`));
  if (m.context) specs.appendChild(h('span', { className: 'spec' }, `📏 ${m.context}`));
  if (m.license && !m.license.includes('Propietario') && !m.license.includes('API')) {
    specs.appendChild(h('span', { className: 'spec' }, `📜 ${m.license}`));
  }
  if (specs.children.length > 0) card.appendChild(specs);

  card.appendChild(h('div', { className: 'card-note' }, m.note));

  const actions = h('div', { className: 'model-actions' });
  actions.appendChild(h('a', {
    href: m.url,
    target: '_blank',
    rel: 'noopener noreferrer',
  }, 'Abrir'));
  card.appendChild(actions);

  if (m.run) {
    const cmd = h('div', { className: 'run-cmd' }, m.run);
    cmd.addEventListener('click', () => copyToClipboard(m.run, cmd));
    card.appendChild(cmd);
  }

  return card;
}

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('search');
  const countEl = document.getElementById('count');
  const footerCount = document.getElementById('footer-count');
  const tabOpenCode = document.getElementById('tab-opencode');
  const resultsEl = document.getElementById('results');
  const categoriesEl = document.getElementById('categories');
  const providerCountEl = document.getElementById('provider-count');
  const modelCountEl = document.getElementById('model-count');

  let activeTab = 'opencode';
  let activeCategory = 'all';
  let searchQuery = '';

  providerCountEl.textContent = OPENCODE_PROVIDERS.length;
  modelCountEl.textContent = FREE_MODELS.length;
  footerCount.textContent = `${OPENCODE_PROVIDERS.length} proveedores · ${FREE_MODELS.length} modelos`;

  CATEGORIES.forEach(cat => {
    const isAll = cat.id === 'all';
    const btn = h('button', {
      className: `category-btn${isAll ? ' active' : ''}`,
      dataset: { cat: cat.id },
      onclick: () => {
        categoriesEl.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = cat.id;
        if (activeTab === 'models') render();
      },
    }, `${cat.icon} ${cat.label}`);
    categoriesEl.appendChild(btn);
  });

  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      activeTab = btn.dataset.tab;
      const panel = document.getElementById(`tab-${activeTab}`);
      panel.classList.add('active');

      tabs.forEach(b => {
        if (b !== btn) b.setAttribute('aria-selected', 'false');
      });

      categoriesEl.classList.toggle('show', activeTab === 'models');
      render();
    });
  });

  const debouncedRender = debounce(render, 80);
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    debouncedRender();
  });

  function render() {
    if (activeTab === 'opencode') {
      const filtered = filterProviders(OPENCODE_PROVIDERS, searchQuery);
      countEl.textContent = filtered.length;
      tabOpenCode.textContent = '';
      if (!filtered.length) {
        tabOpenCode.appendChild(renderEmpty('No se encontraron proveedores'));
        return;
      }
      filtered.forEach(p => tabOpenCode.appendChild(renderProviderCard(p)));
    } else {
      const filtered = filterModels(FREE_MODELS, { category: activeCategory, query: searchQuery });
      countEl.textContent = filtered.length;
      resultsEl.textContent = '';
      if (!filtered.length) {
        resultsEl.appendChild(renderEmpty('No se encontraron modelos'));
        return;
      }
      filtered.forEach(m => resultsEl.appendChild(renderModelCard(m)));
    }
  }

  render();
});
