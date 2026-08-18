/**
 * Deck List component — displays decks in a grid with drag reorder and multi-select.
 */
const DeckList = (() => {
    let state = {
        decks: [],
        selectedIds: new Set(),
        isSelectMode: false,
        searchQuery: '',
    };

    function render(root) {
        root.innerHTML = `
            <div class="view-header">
                <h2>Your Decks</h2>
                <button class="btn btn--primary" id="btn-new-deck">+ New Deck</button>
            </div>
            <div class="search-wrapper">
                <input type="text" class="search-bar" placeholder="Search decks..." id="deck-search" value="${state.searchQuery}">
            </div>
            <div class="deck-grid" id="deck-grid"></div>
            <div class="bulk-bar hidden" id="bulk-bar">
                <span class="bulk-bar__count" id="bulk-count"></span>
                <button class="btn btn--danger btn--sm" id="btn-bulk-delete">Delete</button>
                <button class="btn btn--secondary btn--sm" id="btn-bulk-export">Export</button>
                <button class="btn btn--ghost btn--sm" id="btn-deselect">Cancel</button>
            </div>
        `;

        const grid = root.querySelector('#deck-grid');
        const bulkBar = root.querySelector('#bulk-bar');

        function renderGrid() {
            const filtered = state.decks.filter(d =>
                d.name.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                (d.description && d.description.toLowerCase().includes(state.searchQuery.toLowerCase()))
            );

            if (filtered.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state__icon">📚</div>
                        <p class="empty-state__text">${state.decks.length === 0 ? 'Create your first deck to get started!' : 'No decks match your search.'}</p>
                    </div>
                `;
                return;
            }

            grid.innerHTML = filtered.map(deck => `
                <div class="deck-card ${state.selectedIds.has(deck.id) ? 'selected' : ''}" 
                     data-id="${deck.id}" 
                     draggable="true"
                     role="button"
                     tabindex="0"
                     aria-label="Deck: ${deck.name}">
                    <input type="checkbox" class="deck-card__checkbox" ${state.selectedIds.has(deck.id) ? 'checked' : ''} 
                           data-id="${deck.id}" aria-label="Select deck">
                    <span class="deck-card__drag-handle" aria-hidden="true">⠿</span>
                    <div class="deck-card__name">${escapeHtml(deck.name)}</div>
                    <div class="deck-card__desc">${escapeHtml(deck.description || 'No description')}</div>
                    <div class="deck-card__stats">
                        <span><span class="stat-value">${deck.card_count}</span> cards</span>
                        <span class="deck-card__due"><span class="stat-value">${deck.due_count}</span> due</span>
                    </div>
                </div>
            `).join('');

            // Attach drag events
            attachDragEvents(grid);
        }

        renderGrid();

        // New Deck button
        root.querySelector('#btn-new-deck').addEventListener('click', () => {
            const name = prompt('Deck name:');
            if (name && name.trim()) {
                API.createDeck({ name: name.trim(), description: '' })
                    .then(() => refresh())
                    .catch(err => showToast(err.message, 'error'));
            }
        });

        // Search
        const searchInput = root.querySelector('#deck-search');
        searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderGrid();
        });

        // Bulk actions
        bulkBar.classList.add('hidden');

        function showBulkBar() {
            bulkBar.classList.remove('hidden');
            root.querySelector('#bulk-count').textContent = `${state.selectedIds.size} selected`;
        }

        function hideBulkBar() {
            bulkBar.classList.add('hidden');
            state.selectedIds.clear();
            state.isSelectMode = false;
            renderGrid();
        }

        root.querySelector('#btn-deselect').addEventListener('click', hideBulkBar);
        root.querySelector('#btn-bulk-delete').addEventListener('click', async () => {
            if (!confirm(`Delete ${state.selectedIds.size} deck(s) and all their cards?`)) return;
            for (const id of state.selectedIds) {
                try {
                    await API.deleteDeck(id);
                } catch (e) { /* continue */ }
            }
            hideBulkBar();
            refresh();
        });

        root.querySelector('#btn-bulk-export').addEventListener('click', async () => {
            // Export selected decks
            const data = {};
            for (const id of state.selectedIds) {
                try {
                    const cards = await API.getCards(id);
                    data[`deck_${id}`] = { name: state.decks.find(d => d.id === id)?.name || `Deck ${id}`, cards };
                } catch (e) { /* skip */ }
            }
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'flashcards-export.json';
            a.click();
            URL.revokeObjectURL(url);
        });

        // Click handler for deck cards
        grid.addEventListener('click', (e) => {
            const card = e.target.closest('.deck-card');
            if (!card) return;
            const id = parseInt(card.dataset.id);

            if (state.isSelectMode || e.target.classList.contains('deck-card__checkbox')) {
                // Toggle selection
                if (state.selectedIds.has(id)) {
                    state.selectedIds.delete(id);
                } else {
                    state.selectedIds.add(id);
                }
                state.isSelectMode = true;
                showBulkBar();
                renderGrid();
            } else {
                // Navigate to deck's cards
                Router.navigate(`/deck/${id}`);
            }
        });

        // Double-click to edit
        grid.addEventListener('dblclick', (e) => {
            const card = e.target.closest('.deck-card');
            if (!card) return;
            const id = parseInt(card.dataset.id);
            const deck = state.decks.find(d => d.id === id);
            if (deck) {
                const newName = prompt('Rename deck:', deck.name);
                if (newName && newName.trim()) {
                    API.updateDeck(id, { name: newName.trim(), description: deck.description })
                        .then(refresh)
                        .catch(err => showToast(err.message, 'error'));
                }
            }
        });

        // Right-click to delete
        grid.addEventListener('contextmenu', (e) => {
            const card = e.target.closest('.deck-card');
            if (!card) return;
            e.preventDefault();
            const id = parseInt(card.dataset.id);
            const deck = state.decks.find(d => d.id === id);
            if (deck && confirm(`Delete "${deck.name}" and all its cards?`)) {
                API.deleteDeck(id)
                    .then(refresh)
                    .catch(err => showToast(err.message, 'error'));
            }
        });

        function refresh() {
            API.getDecks()
                .then(decks => {
                    state.decks = decks;
                    renderGrid();
                })
                .catch(err => showToast(err.message, 'error'));
        }

        // Initial load
        refresh();

        // Cleanup
        return () => { /* no cleanup needed */ };
    }

    function attachDragEvents(grid) {
        let dragId = null;

        grid.querySelectorAll('.deck-card').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                dragId = parseInt(card.dataset.id);
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                // Save new order
                const cards = [...grid.querySelectorAll('.deck-card')];
                const ids = cards.map(c => parseInt(c.dataset.id));
                if (ids.length > 0) {
                    API.reorderDecks(ids).catch(() => {});
                }
            });

            card.addEventListener('dragover', (e) => {
                e.preventDefault();
                const rect = card.getBoundingClientRect();
                const y = e.clientY - rect.top;
                if (y > rect.height / 2) {
                    card.after(grid.querySelector(`[data-id="${dragId}"]`));
                } else {
                    card.before(grid.querySelector(`[data-id="${dragId}"]`));
                }
            });
        });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }

    return { render };
})();
