/* =====================================================================
 * RESPIRO A LA CARTA — ¿Té sabías esta? (Dato curioso único del día)
 * ---------------------------------------------------------------------
 * Muestra EXCLUSIVAMENTE el dato curioso único (`funFact`) generado
 * para la edición de cada día — nunca repite un banco fijo de 30 datos.
 * ===================================================================== */
(function () {
  'use strict';

  let containerEl = null;
  let onBackFn = null;
  let activeFact = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeDailyFact(editionFact) {
    if (editionFact && typeof editionFact === 'object' && editionFact.headline && editionFact.text) {
      return {
        category: editionFact.category || 'Dato del día',
        emoji: editionFact.emoji || '💡',
        stat: editionFact.stat || '¿Té sabías esta?',
        headline: editionFact.headline,
        text: editionFact.text,
        analogy: editionFact.analogy || ''
      };
    }
    return null;
  }

  function render() {
    if (!containerEl) return;
    const bodyHtml = activeFact ? `
      <article class="facts-card max-w-2xl mx-auto rounded-2xl border p-6 sm:p-8 space-y-5 text-center shadow-sm">
        <div class="flex flex-wrap items-center justify-center gap-2">
          <span class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider facts-pill">
            ${escapeHtml(activeFact.emoji)} ${escapeHtml(activeFact.category)}
          </span>
          <span class="px-3 py-1 rounded-full text-[11px] font-bold facts-pill-solid">
            ★ Único dato de hoy
          </span>
        </div>

        <div class="py-3">
          <div class="font-display text-4xl sm:text-6xl font-black tracking-tight leading-none" style="color: var(--fact-accent);">
            ${escapeHtml(activeFact.stat)}
          </div>
        </div>

        <h3 class="font-display text-xl sm:text-2xl font-bold leading-snug" style="color: var(--fact-ink);">
          ${escapeHtml(activeFact.headline)}
        </h3>

        <p class="text-sm sm:text-[15.5px] leading-[1.78] text-left sm:text-center opacity-95" style="color: var(--fact-ink);">
          ${escapeHtml(activeFact.text)}
        </p>

        ${activeFact.analogy ? `
          <div class="facts-soft rounded-xl border p-4 text-left text-xs sm:text-sm leading-relaxed" style="border-color: var(--fact-border); color: var(--fact-ink);">
            <strong style="color: var(--fact-accent);">Para imaginártelo:</strong> ${escapeHtml(activeFact.analogy)}
          </div>
        ` : ''}
      </article>
    ` : `
      <article class="facts-card max-w-2xl mx-auto rounded-2xl border p-6 sm:p-8 text-center shadow-sm space-y-3">
        <div class="text-3xl">💡</div>
        <h3 class="font-display text-lg sm:text-xl font-bold" style="color: var(--fact-ink);">
          Esta edición no incluye dato curioso diario
        </h3>
        <p class="text-xs sm:text-sm" style="color: var(--fact-muted);">
          Cada nuevo noticiario trae un único dato curioso inédito que nunca se repite con ediciones anteriores.
        </p>
      </article>
    `;

    containerEl.innerHTML = `
      <div class="facts-shell rounded-3xl border p-5 sm:p-8 shadow-sm space-y-6 fade-in">
        <header class="text-center pb-5 border-b" style="border-color: var(--fact-border);">
          <div class="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] mb-2" style="color: var(--fact-muted);">
            <span>💡</span>
            <span>Píldora de curiosidad matinal</span>
            <span>✨</span>
          </div>
          <h2 class="font-display text-3xl sm:text-4xl font-black tracking-tight" style="color: var(--fact-ink);">
            ¿Té sabías esta?
          </h2>
          <p class="mt-2 text-xs sm:text-sm max-w-xl mx-auto" style="color: var(--fact-muted);">
            Un único dato real e inédito en cada edición, sin repetir jamás los de días anteriores.
          </p>
        </header>

        ${bodyHtml}

        <div class="max-w-2xl mx-auto flex justify-center">
          ${typeof onBackFn === 'function'
            ? `<button type="button" id="facts-back-paper-btn" class="px-5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-85 transition-all theme-card">← Volver al periódico</button>`
            : ''}
        </div>
      </div>
    `;

    const backBtn = containerEl.querySelector('#facts-back-paper-btn');
    if (backBtn && typeof onBackFn === 'function') backBtn.addEventListener('click', onBackFn);
  }

  window.RespiroDatosCuriosos = {
    mount(container, onBack, _dateIso, editionFact) {
      containerEl = container;
      onBackFn = typeof onBack === 'function' ? onBack : null;
      activeFact = normalizeDailyFact(editionFact);
      render();
    },
    open(_dateIso, editionFact) {
      if (!containerEl) return;
      if (editionFact !== undefined) activeFact = normalizeDailyFact(editionFact);
      render();
    }
  };
})();
