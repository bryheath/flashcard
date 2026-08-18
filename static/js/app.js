/**
 * Application bootstrap — initializes SPA, registers routes, provides global utilities.
 */
(function () {
    'use strict';

    // ─── Global State ────────────────────────────────────────────────
    const App = {
        currentDeckId: null,
        currentSessionId: null,
        soundEnabled: true,
    };

    // ─── Toast Notifications ─────────────────────────────────────────
    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;
        toast.textContent = message;
        toast.setAttribute('role', 'status');
        container.appendChild(toast);

        // Auto-dismiss after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 300ms ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Expose globally
    window.showToast = showToast;
    window.App = App;

    // ─── Route Registration ──────────────────────────────────────────

    // Deck list (home)
    Router.register('/', (params) => {
        const root = document.getElementById('app-root');
        return DeckList.render(root);
    });

    // Deck detail — shows cards in a deck
    Router.register('/deck/:deck_id', (params) => {
        const root = document.getElementById('app-root');
        return renderDeckDetail(root, params.deck_id);
    });

    // New card editor
    Router.register('/deck/:deck_id/new-card', (params) => {
        const root = document.getElementById('app-root');
        return CardEditor.render(root, params);
    });

    // Edit card
    Router.register('/deck/:deck_id/card/:card_id/edit', (params) => {
        const root = document.getElementById('app-root');
        return CardEditor.render(root, params);
    });

    // Study session view
    Router.register('/study/:deck_id?', (params) => {
        const root = document.getElementById('app-root');
        return StudySession.render(root, params.deck_id ? parseInt(params.deck_id) : null);
    });

    // ─── Deck Detail View ────────────────────────────────────────────
    function renderDeckDetail(root, deckId) {
        let cards = [];
        let searchQuery = '';

        root.innerHTML = `
            <div class="view-header">
                <a href="#/" class="btn btn--ghost btn--sm">← Back</a>
                <h2 id="deck-title">Loading...</h2>
                <button class="btn btn--primary" id="btn-add-card">+ Add Card</button>
            </div>
            <div class="search-wrapper">
                <input type="text" class="search-bar" placeholder="Search cards in this deck..." id="card-search">
            </div>
            <div id="cards-list"></div>
        `;

        root.querySelector('#btn-add-card').addEventListener('click', () => {
            Router.navigate(`/deck/${deckId}/new-card`);
        });

        const searchInput = root.querySelector('#card-search');
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim();
            renderCards();
        });

        // Load deck info and cards
        Promise.all([API.getDecks(), API.getCards(deckId)])
            .then(([decks, loadedCards]) => {
                const deck = decks.find(d => d.id === parseInt(deckId));
                document.getElementById('deck-title').textContent = deck ? deck.name : 'Deck';
                cards = loadedCards;
                renderCards();
            })
            .catch(err => showToast(err.message, 'error'));

        function renderCards() {
            const list = root.querySelector('#cards-list');
            const filtered = cards.filter(c => {
                if (!searchQuery) return true;
                const q = searchQuery.toLowerCase();
                return (
                    c.kanji.includes(searchQuery) ||
                    c.furigana.toLowerCase().includes(q) ||
                    c.hiragana.includes(searchQuery) ||
                    c.katakana.includes(searchQuery) ||
                    c.romaji.toLowerCase().includes(q) ||
                    c.english.toLowerCase().includes(q)
                );
            });

            if (filtered.length === 0) {
                list.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state__icon">🎴</div>
                        <p class="empty-state__text">${cards.length === 0 ? 'No cards yet. Add your first card!' : 'No cards match your search.'}</p>
                    </div>
                `;
                return;
            }

            list.innerHTML = filtered.map(card => `
                <div class="card-row" data-id="${card.id}" role="button" tabindex="0">
                    <div class="card-row__jp">
                        <span class="card-row__kanji jp-text">${escapeHtml(card.kanji || card.hiragana || card.romaji)}</span>
                        ${card.furigana ? `<span class="card-row__furigana jp-text">${escapeHtml(card.furigana)}</span>` : ''}
                    </div>
                    <div class="card-row__romaji">${escapeHtml(card.romaji || '')}</div>
                    <div class="card-row__english">${escapeHtml(card.english || '')}</div>
                    <div class="card-row__actions">
                        <button class="btn btn--ghost btn--sm card-row__edit" data-id="${card.id}" aria-label="Edit card">✏️</button>
                        <button class="btn btn--ghost btn--sm card-row__delete" data-id="${card.id}" aria-label="Delete card">🗑️</button>
                    </div>
                </div>
            `).join('');

            // Click to edit
            list.querySelectorAll('.card-row').forEach(row => {
                row.addEventListener('click', (e) => {
                    if (e.target.closest('.card-row__delete')) return;
                    const id = row.dataset.id;
                    Router.navigate(`/deck/${deckId}/card/${id}/edit`);
                });
            });

            // Delete buttons
            list.querySelectorAll('.card-row__delete').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const id = btn.dataset.id;
                    if (confirm('Delete this card?')) {
                        API.deleteCard(id)
                            .then(() => {
                                cards = cards.filter(c => c.id !== parseInt(id));
                                renderCards();
                                showToast('Card deleted.', 'success');
                            })
                            .catch(err => showToast(err.message, 'error'));
                    }
                });
            });

            // Edit buttons
            list.querySelectorAll('.card-row__edit').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const id = btn.dataset.id;
                    Router.navigate(`/deck/${deckId}/card/${id}/edit`);
                });
            });
        }

        return () => { /* cleanup */ };
    }

    // ─── Sound Toggle (header) ───────────────────────────────────────
    function setupSoundToggle() {
        const actions = document.getElementById('header-actions');
        if (!actions) return;

        const btn = document.createElement('button');
        btn.className = 'btn btn--ghost btn--sm';
        btn.id = 'sound-toggle';
        btn.textContent = '🔊';
        btn.setAttribute('aria-label', 'Toggle sound effects');
        btn.title = 'Toggle sound & TTS';

        btn.addEventListener('click', () => {
            App.soundEnabled = !App.soundEnabled;
            Sound.setTtsEnabled(App.soundEnabled);
            btn.textContent = App.soundEnabled ? '🔊' : '🔇';
            showToast(App.soundEnabled ? 'Sound enabled' : 'Sound muted', 'info');
        });

        actions.appendChild(btn);
    }

    // ─── Initialize ──────────────────────────────────────────────────
    function init() {
        setupSoundToggle();
        Router.init();
    }

    // Start app when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ─── Utility: HTML escape ────────────────────────────────────────
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }
    window.escapeHtml = escapeHtml;

})();
