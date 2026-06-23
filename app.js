/* ===================================
   ALADDIN SHAWARMA — APP JS
=================================== */

(function() {
  'use strict';

  // ── STATE ──────────────────────────
  let activeCategory = 'all';
  let searchQuery = '';
  let observer;

  // ── DOM REFS ───────────────────────
  const loadingScreen  = document.getElementById('loading-screen');
  const searchInput    = document.getElementById('search-input');
  const searchClear    = document.querySelector('.search-clear');
  const categoryScroll = document.querySelector('.category-scroll');
  const menuContainer  = document.getElementById('menu-container');
  const noResults      = document.getElementById('no-results');
  const scrollTopBtn   = document.getElementById('scroll-top');
  const detailModal    = document.getElementById('detail-modal');
  const detailModalClose = document.querySelector('.detail-modal-close');
  const detailModalImg = document.getElementById('detail-modal-img');
  const detailModalTitle = document.getElementById('detail-modal-title');
  const detailModalPrice = document.getElementById('detail-modal-price');
  const detailModalRating = document.getElementById('detail-modal-rating');
  const detailModalDescription = document.getElementById('detail-modal-description');
  const detailModalTaste = document.getElementById('detail-modal-taste');
  const detailModalIngredients = document.getElementById('detail-modal-ingredients');
  const detailModalSpice = document.getElementById('detail-modal-spice');
  const detailModalNote = document.getElementById('detail-modal-note');
  const bnavBtns       = document.querySelectorAll('.bnav-btn[data-section]');
  const sections       = {
    home:    document.getElementById('home-section'),
    menu:    document.getElementById('menu-section-page'),
    specials:document.getElementById('specials-section'),
    contact: document.getElementById('contact-section')
  };

  // ── INIT ───────────────────────────
  function init() {
    buildCategories();
    renderMenu();
    buildRestaurantInfo();
    buildSpecials();
    setupSearch();
    setupBottomNav();
    setupDetailModal();
    setupScrollTop();
    // Hide loading screen
    setTimeout(() => {
      if (loadingScreen) loadingScreen.classList.add('hidden');
    }, 1200);
  }

  // ── BUILD CATEGORIES ───────────────
  function buildCategories() {
    if (!categoryScroll) return;
    categoryScroll.innerHTML = '';
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'cat-btn' + (cat.id === 'all' ? ' active' : '');
      btn.dataset.cat = cat.id;
      btn.innerHTML = `<span class="cat-icon">${cat.icon}</span>${cat.name}`;
      btn.addEventListener('click', () => selectCategory(cat.id, btn));
      categoryScroll.appendChild(btn);
    });
  }

  function selectCategory(catId, btn) {
    activeCategory = catId;
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.remove('visible');
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderMenu();
    // Scroll category into view
    btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  // ── FILTER DATA ────────────────────
  function getFiltered() {
    let items = [...menuData];
    if (activeCategory !== 'all') {
      items = items.filter(i => i.category === activeCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.shortDescription.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.tasteProfile.some(t => t.toLowerCase().includes(q))
      );
    }
    return items;
  }

  // ── RENDER MENU ────────────────────
  function renderMenu() {
    if (!menuContainer) return;
    menuContainer.innerHTML = '';
    const items = getFiltered();
    noResults.classList.toggle('visible', items.length === 0);
    if (items.length === 0) return;

    if (activeCategory === 'all' && !searchQuery) {
      renderGrouped(items);
    } else {
      const grid = createGrid();
      items.forEach(item => grid.appendChild(createCard(item)));
      menuContainer.appendChild(grid);
    }
  }

  function renderGrouped(items) {
    const catMap = {};
    items.forEach(item => {
      if (!catMap[item.category]) catMap[item.category] = [];
      catMap[item.category].push(item);
    });
    const catOrder = categories.slice(1).map(c => c.id);
    catOrder.forEach(catId => {
      if (!catMap[catId]) return;
      const catMeta = categories.find(c => c.id === catId);
      const labelWrap = document.createElement('div');
      labelWrap.className = 'cat-label-section';
      labelWrap.innerHTML = `<div class="cat-label"><span class="cat-label-icon">${catMeta.icon}</span>${catMeta.name}</div>`;
      menuContainer.appendChild(labelWrap);
      const grid = createGrid();
      catMap[catId].forEach(item => grid.appendChild(createCard(item)));
      menuContainer.appendChild(grid);
    });
  }

  function createGrid() {
    const grid = document.createElement('div');
    grid.className = 'menu-grid menu-section';
    return grid;
  }

  // ── CREATE CARD ────────────────────
  function createCard(item) {
    const card = document.createElement('div');
    card.className = 'menu-card';
    const badgesHtml = `
      ${item.bestseller ? '<span class="badge badge-best">⭐ Best</span>' : ''}
      <span class="badge ${item.type === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">
        <span class="badge-dot"></span>${item.type === 'Veg' ? 'Veg' : 'Non Veg'}
      </span>`;
    const priceDisplay = item.priceRange || `₹${item.price}`;
    card.innerHTML = `
      <div class="card-img-wrap">
        <img src="${item.image}" alt="${escHtml(item.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=60'">
        <div class="card-badges">${badgesHtml}</div>
      </div>
      <div class="card-body">
        <div class="card-name">${escHtml(item.name)}</div>
        <div class="card-price-inline">${priceDisplay.startsWith('₹') ? priceDisplay : '₹'+item.price}</div>
        <div class="card-desc">${escHtml(item.shortDescription)}</div>
        <div class="card-rating">⭐ ${item.rating}</div>
        <div class="card-footer">
          <button type="button" class="view-btn" data-id="${item.id}" aria-label="View details for ${escHtml(item.name)}">View Details →</button>
        </div>
      </div>`;
    return card;
  }

  // ── INTERSECTION OBSERVER ──────────
  // ── DETAILS MODAL ──────────────────
  function setupDetailModal() {
    if (!detailModal) return;
    menuContainer?.addEventListener('click', event => {
      const button = event.target.closest('.view-btn');
      if (!button) return;
      const itemId = Number(button.dataset.id);
      openDetailModal(itemId);
    });
    detailModalClose?.addEventListener('click', closeDetailModal);
    detailModal.addEventListener('click', event => {
      if (event.target === detailModal || event.target.closest('.detail-modal-panel') === null) {
        closeDetailModal();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && detailModal.classList.contains('open')) {
        closeDetailModal();
      }
    });
  }

  function openDetailModal(itemId) {
    const item = menuData.find(i => i.id === itemId);
    if (!item || !detailModal) return;
    detailModalImg.src = item.image;
    detailModalImg.alt = item.name;
    detailModalTitle.textContent = item.name;
    detailModalPrice.textContent = item.priceRange || `₹${item.price}`;
    detailModalRating.textContent = `⭐ ${item.rating}`;
    detailModalDescription.textContent = item.fullDescription || item.shortDescription;
    detailModalNote.textContent = item.chefNote || 'A delicious choice prepared with care.';
    detailModalTaste.innerHTML = item.tasteProfile.map(t => `<span class="taste-chip">${escHtml(t)}</span>`).join('');
    detailModalIngredients.innerHTML = (item.ingredients || []).map(ing => `<span class="ingredient-chip">${escHtml(ing)}</span>`).join('');
    detailModalSpice.innerHTML = renderSpiceLevel(item.spiceLevel);
    detailModal.classList.add('open');
    detailModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeDetailModal() {
    if (!detailModal) return;
    detailModal.classList.remove('open');
    detailModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  function renderSpiceLevel(level) {
    const item = menuData.find(i => i.id === itemId);
    if (!item || !detailModal) return;
    detailModalImg.src = item.image;
    detailModalImg.alt = item.name;
    detailModalTitle.textContent = item.name;
    detailModalPrice.textContent = item.priceRange || `₹${item.price}`;
    detailModalRating.textContent = `⭐ ${item.rating}`;
    detailModalDescription.textContent = item.fullDescription || item.shortDescription;
    detailModalNote.textContent = item.chefNote || 'A delicious choice prepared with care.';
    detailModalTaste.innerHTML = item.tasteProfile.map(t => `<span class="taste-chip">${escHtml(t)}</span>`).join('');
    detailModalIngredients.innerHTML = (item.ingredients || []).map(ing => `<span class="ingredient-chip">${escHtml(ing)}</span>`).join('');
    detailModalSpice.innerHTML = renderSpiceLevel(item.spiceLevel);
    detailModal.classList.add('open');
    document.body.classList.add('modal-open');
  }

  function closeDetailModal() {
    if (!detailModal) return;
    detailModal.classList.remove('open');
    document.body.classList.remove('modal-open');
  }

  function renderSpiceLevel(level) {
    const levels = ['Mild', 'Medium', 'Hot'];
    return levels.map(l => `
      <span class="spice-dot${l === level ? ' active' : ''}" aria-label="${l}"></span>
    `).join('') + `<span class="spice-label">${escHtml(level || 'Mild')}</span>`;
  }

  // ── SEARCH ─────────────────────────
  function setupSearch() {
    if (!searchInput) return;
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value.trim();
      searchClear.classList.toggle('visible', searchQuery.length > 0);
      activeCategory = 'all';
      document.querySelectorAll('.cat-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === 'all');
      });
      renderMenu();
    });
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClear.classList.remove('visible');
      renderMenu();
      searchInput.focus();
    });
  }

  // ── BOTTOM NAV ─────────────────────
  function setupBottomNav() {
    bnavBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.section;
        bnavBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        Object.keys(sections).forEach(key => {
          if (sections[key]) sections[key].classList.toggle('page-hidden', key !== target);
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (target === 'menu') renderMenu();
      });
    });
  }

  // ── SCROLL TOP ─────────────────────
  function setupScrollTop() {
    if (!scrollTopBtn) return;
    window.addEventListener('scroll', () => {
      scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ── RESTAURANT INFO ────────────────
  function buildRestaurantInfo() {
    const about = document.getElementById('about-text');
    if (about) about.textContent = restaurantInfo.about;
    const phone = document.getElementById('phone-link');
    if (phone) phone.href = `tel:${restaurantInfo.phone}`;
    const wa = document.getElementById('wa-link');
    if (wa) wa.href = `https://wa.me/${restaurantInfo.whatsapp}`;
    const ig = document.getElementById('ig-link');
    if (ig) ig.href = `https://instagram.com/${restaurantInfo.instagram}`;
  }

  // ── SPECIALS ───────────────────────
  function buildSpecials() {
    const grid = document.getElementById('specials-grid');
    if (!grid) return;
    const bestSellers = menuData.filter(i => i.bestseller).slice(0, 6);
    bestSellers.forEach(item => {
      const card = createCard(item);
      grid.appendChild(card);
    });
  }

  // ── UTILITIES ──────────────────────
  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── START ──────────────────────────
  document.addEventListener('DOMContentLoaded', init);

})();
