/* ============================================================
   BOUTIQUE — rendu du catalogue
   Lit PRODUITS et CATEGORIES depuis produits.js
   ============================================================ */

(function () {
  'use strict';

  const grid = document.getElementById('product-grid');
  const filtersEl = document.getElementById('filters');
  const countEl = document.getElementById('shop-count');
  const emptyEl = document.getElementById('shop-empty');
  const modal = document.getElementById('product-modal');
  const modalBody = document.getElementById('modal-body');

  const produits = (window.PRODUITS || []).filter(p => p.actif !== false);

  const fmtPrix = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });
  const catLabel = key => (window.CATEGORIES[key] && window.CATEGORIES[key].label) || key;

  // Catégorie active : ?cat= dans l'URL, sinon "tous"
  function categorieInitiale() {
    const params = new URLSearchParams(location.search);
    const cat = params.get('cat');
    return produits.some(p => p.categorie === cat) ? cat : 'tous';
  }

  let categorieActive = categorieInitiale();

  /* ---------- Filtres ---------- */
  function buildFilters() {
    const cats = [...new Set(produits.map(p => p.categorie))];
    const tous = { key: 'tous', label: 'Tout' };
    const list = [tous, ...cats.map(k => ({ key: k, label: catLabel(k) }))];

    filtersEl.innerHTML = list.map(c =>
      `<button class="filter-chip${c.key === categorieActive ? ' active' : ''}" data-cat="${c.key}" role="tab" aria-selected="${c.key === categorieActive}">${c.label}</button>`
    ).join('');

    filtersEl.querySelectorAll('.filter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        categorieActive = btn.dataset.cat;
        filtersEl.querySelectorAll('.filter-chip').forEach(b => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn);
        });
        const url = new URL(location.href);
        if (categorieActive === 'tous') url.searchParams.delete('cat');
        else url.searchParams.set('cat', categorieActive);
        history.replaceState(null, '', url);
        render();
      });
    });
  }

  /* ---------- Grille produits ---------- */
  function render() {
    const filtres = produits.filter(p => categorieActive === 'tous' || p.categorie === categorieActive);
    countEl.textContent = filtres.length
      ? `${filtres.length} produit${filtres.length > 1 ? 's' : ''}`
      : '';
    emptyEl.hidden = filtres.length > 0;

    grid.innerHTML = filtres.map((p, i) => {
      const idx = produits.indexOf(p);
      return `
      <article class="product-card" data-idx="${idx}">
        <button class="product-media" data-open="${idx}" aria-label="Voir ${escapeHtml(p.nom)}">
          <img src="${p.photo}" alt="${escapeHtml(p.nom)}" loading="lazy" />
          ${p.badge ? `<span class="product-badge">${escapeHtml(p.badge)}</span>` : ''}
        </button>
        <div class="product-info">
          <p class="product-cat">${catLabel(p.categorie)}</p>
          <h3>${escapeHtml(p.nom)}</h3>
          <p class="product-price">${fmtPrix.format(p.prix)}</p>
          <div class="product-actions">
            <button class="btn btn-primary btn-small" data-open="${idx}">Détails</button>
            ${p.paiement && !p.paiement.includes('A_REMPLIR')
              ? `<a class="btn btn-outline btn-small" href="${p.paiement}" target="_blank" rel="noopener noreferrer">Acheter</a>`
              : `<span class="btn btn-outline btn-small disabled">Bientôt</span>`}
          </div>
        </div>
      </article>`;
    }).join('');
  }

  /* ---------- Modale ---------- */
  function openModal(idx) {
    const p = produits[idx];
    if (!p) return;

    const photos = (p.photos && p.photos.length ? p.photos : [p.photo]);
    const galerie = photos.length > 1
      ? `<div class="modal-gallery">${photos.map((src, i) =>
          `<img src="${src}" alt="${escapeHtml(p.nom)} — photo ${i + 1}"${i === 0 ? '' : ' loading="lazy"'} />`).join('')}</div>`
      : `<img class="modal-photo" src="${p.photo}" alt="${escapeHtml(p.nom)}" />`;

    modalBody.innerHTML = `
      ${galerie}
      <div class="modal-info">
        <p class="product-cat">${catLabel(p.categorie)}</p>
        <h2 id="modal-title">${escapeHtml(p.nom)}</h2>
        <p class="product-price product-price-lg">${fmtPrix.format(p.prix)}</p>
        ${p.description ? `<p class="modal-desc">${escapeHtml(p.description)}</p>` : ''}
        ${p.options && p.options.length ? `
        <div class="modal-options">
          <p class="modal-options-title">Options disponibles</p>
          <ul>${p.options.map(o => `<li>${escapeHtml(o)}</li>`).join('')}</ul>
        </div>` : ''}
        ${p.paiement && !p.paiement.includes('A_REMPLIR') ? `
        <a class="btn btn-primary modal-buy" href="${p.paiement}" target="_blank" rel="noopener noreferrer">
          Acheter — ${fmtPrix.format(p.prix)}
        </a>
        <p class="modal-note">Paiement sécurisé par Square. Une confirmation vous sera envoyée par courriel.</p>`
        : `<button class="btn btn-primary modal-buy" disabled>Disponible bientôt</button>
        <p class="modal-note">Le paiement en ligne arrive bientôt — écrivez-nous pour commander en attendant.</p>`}
      </div>`;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-close').focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  grid.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) openModal(Number(open.dataset.open));
  });

  modal.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) closeModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  buildFilters();
  render();
})();
