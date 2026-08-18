/**
 * Card Editor component — create/edit flashcards with Japanese representations.
 */
const CardEditor = (() => {

    function render(root, params) {
        const deckId = parseInt(params.deck_id);
        const cardId = params.card_id ? parseInt(params.card_id) : null;

        let cardData = {};
        if (cardId) {
            // Load existing card for edit
            API.getCards(deckId).then(cards => {
                cardData = cards.find(c => c.id === cardId) || {};
                populateForm(cardData);
            });
        }

        root.innerHTML = `
            <div class="card-editor">
                <h2>${cardId ? 'Edit Card' : 'New Card'}</h2>
                <form id="card-form" novalidate>
                    <div class="form-group">
                        <label class="form-label">Kanji (漢字) <span class="jp-hint">漢字</span></label>
                        <input type="text" class="form-input jp" name="kanji" placeholder="山" maxlength="50" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Furigana (ふりがな) <span class="jp-hint">ひらがな</span></label>
                        <input type="text" class="form-input jp" name="furigana" placeholder="やま" maxlength="50" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Hiragana (ひらがな) <span class="jp-hint">平仮名</span></label>
                        <input type="text" class="form-input jp" name="hiragana" placeholder="やま" maxlength="50" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Katakana (カタカナ) <span class="jp-hint">片仮名</span></label>
                        <input type="text" class="form-input jp" name="katakana" placeholder="ヤマ" maxlength="50" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Romaji (ローマ字)</label>
                        <input type="text" class="form-input" name="romaji" placeholder="yama" maxlength="100" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">English</label>
                        <input type="text" class="form-input" name="english" placeholder="mountain" maxlength="200" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Notes (optional)</label>
                        <textarea class="form-input form-textarea" name="notes" rows="3" placeholder="Additional context, mnemonics..."></textarea>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Example Sentence (Japanese) — 例文</label>
                        <input type="text" class="form-input jp" name="example_jp" placeholder="富士山は日本にあります。" maxlength="300" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Example Sentence (English)</label>
                        <input type="text" class="form-input" name="example_en" placeholder="Mount Fuji is in Japan." maxlength="300" autocomplete="off">
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn--primary">${cardId ? 'Save Changes' : 'Create Card'}</button>
                        <a href="#/deck/${deckId}" class="btn btn--secondary">Cancel</a>
                        ${cardId ? `<button type="button" class="btn btn--danger" id="btn-delete-card">Delete</button>` : ''}
                    </div>
                </form>
            </div>
        `;

        const form = root.querySelector('#card-form');

        function populateForm(data) {
            for (const [key, value] of Object.entries(data)) {
                const input = form.elements[key];
                if (input && value !== null && value !== undefined) {
                    input.value = value;
                }
            }
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const formData = new FormData(form);
            const data = {};
            for (const [key, value] of formData.entries()) {
                data[key] = value.trim();
            }

            // Remove empty optional fields
            if (!data.notes) delete data.notes;
            if (!data.example_jp) delete data.example_jp;
            if (!data.example_en) delete data.example_en;

            const action = cardId ? API.updateCard(cardId, data) : API.createCard(deckId, data);

            action
                .then(() => {
                    Sound.playSfx('success');
                    showToast(cardId ? 'Card updated!' : 'Card created!', 'success');
                    Router.navigate(`/deck/${deckId}`);
                })
                .catch(err => showToast(err.message, 'error'));
        });

        if (cardId) {
            root.querySelector('#btn-delete-card').addEventListener('click', () => {
                if (confirm('Delete this card?')) {
                    API.deleteCard(cardId)
                        .then(() => {
                            showToast('Card deleted.', 'success');
                            Router.navigate(`/deck/${deckId}`);
                        })
                        .catch(err => showToast(err.message, 'error'));
                }
            });
        }

        // Focus first field
        setTimeout(() => form.elements['kanji'].focus(), 100);
    }

    return { render };
})();
