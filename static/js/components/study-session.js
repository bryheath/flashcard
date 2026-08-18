/**
 * Study Session component — flip-card interface with SRS grading.
 */
const StudySession = (() => {
    let currentCards = [];
    let currentIndex = 0;
    let sessionId = null;
    let isFlipped = false;
    let stats = { reviewed: 0, correct: 0 };

    function render(root, deckId) {
        // Reset state
        currentCards = [];
        currentIndex = 0;
        sessionId = null;
        isFlipped = false;
        stats = { reviewed: 0, correct: 0 };

        root.innerHTML = `
            <div class="study-container" id="study-view">
                ${deckId ? '' : `<div class="empty-state">
                    <div class="empty-state__icon">🎴</div>
                    <p class="empty-state__text">Select a deck to start studying.</p>
                    <a href="#/" class="btn btn--primary" style="margin-top:1rem">Go to Decks</a>
                </div>`}
            </div>
        `;

        if (deckId) {
            startSession(deckId, root);
        }

        return () => { /* cleanup: cancel any TTS */ window.speechSynthesis.cancel(); };
    }

    async function startSession(deckId, root) {
        const view = root.querySelector('#study-view');
        view.innerHTML = `<div class="empty-state"><p>Loading session...</p></div>`;

        try {
            const data = await API.startStudy(deckId);
            sessionId = data.session_id;
            currentCards = data.cards;

            if (currentCards.length === 0) {
                view.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state__icon">🎉</div>
                        <p class="empty-state__text">No cards due for review right now!</p>
                        <a href="#/" class="btn btn--secondary" style="margin-top:1rem">Back to Decks</a>
                    </div>
                `;
                return;
            }

            renderSession(view);
        } catch (err) {
            view.innerHTML = `<div class="empty-state"><p class="empty-state__text">${escapeHtml(err.message)}</p></div>`;
        }
    }

    function renderSession(view) {
        const card = currentCards[currentIndex];
        const progress = (currentIndex / currentCards.length) * 100;

        view.innerHTML = `
            <div class="progress-bar" role="progressbar" aria-valuenow="${Math.round(progress)}" aria-valuemin="0" aria-valuemax="100">
                <div class="progress-bar__fill" style="width: ${progress}%"></div>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.85rem;">${currentIndex + 1} / ${currentCards.length} — ${stats.reviewed} reviewed</p>

            <div class="card-3d" id="flashcard" role="button" tabindex="0" aria-label="Flashcard, press Enter to flip">
                <div class="card-3d__inner" id="card-inner">
                    <!-- Front -->
                    <div class="card-3d__face card-3d__face--front">
                        <button class="tts-btn" id="tts-btn" aria-label="Hear Japanese pronunciation" title="Hear pronunciation">🔊</button>
                        <div class="card-face__kanji jp-text">${escapeHtml(card.kanji || card.hiragana || card.katakana)}</div>
                        ${card.furigana ? `<div class="card-face__furigana jp-text">${escapeHtml(card.furigana)}</div>` : ''}
                        <div class="card-face__romaji">${escapeHtml(card.romaji || '')}</div>
                        <p style="color: var(--text-secondary); font-size: 0.8rem; margin-top: 1.5rem;">Click or press Enter to flip</p>
                    </div>
                    <!-- Back -->
                    <div class="card-3d__face card-3d__face--back">
                        <div class="card-face__english">${escapeHtml(card.english || '')}</div>
                        ${card.example_jp ? `<div class="card-face__example jp-text">${escapeHtml(card.example_jp)}</div>` : ''}
                        ${card.example_en ? `<div class="card-face__example" style="font-size:0.9rem;">${escapeHtml(card.example_en)}</div>` : ''}
                        ${card.notes ? `<div class="card-face__notes">${escapeHtml(card.notes)}</div>` : ''}
                    </div>
                </div>
            </div>

            <div class="grade-bar" id="grade-bar" ${isFlipped ? '' : 'style="opacity:0.3; pointer-events:none;"'}>
                <button class="grade-btn grade-btn--again" data-rating="again">Again</button>
                <button class="grade-btn grade-btn--hard" data-rating="hard">Hard</button>
                <button class="grade-btn grade-btn--good" data-rating="good">Good</button>
                <button class="grade-btn grade-btn--easy" data-rating="easy">Easy</button>
            </div>

            <button class="btn btn--ghost" id="btn-stop-study">Stop Session</button>
        `;

        // Flip card
        const flashcard = view.querySelector('#flashcard');
        const cardInner = view.querySelector('#card-inner');

        function flipCard() {
            isFlipped = !isFlipped;
            cardInner.classList.toggle('flipped', isFlipped);
            Sound.playSfx('flip');

            // Enable/disable grade buttons
            const gradeBar = view.querySelector('#grade-bar');
            if (isFlipped) {
                gradeBar.style.opacity = '1';
                gradeBar.style.pointerEvents = 'auto';
                // Speak Japanese on flip
                const jpText = card.kanji || card.hiragana || card.katakana;
                if (jpText) Sound.speakJapanese(jpText);
            } else {
                gradeBar.style.opacity = '0.3';
                gradeBar.style.pointerEvents = 'none';
            }
        }

        flashcard.addEventListener('click', flipCard);
        flashcard.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                flipCard();
            }
        });

        // TTS button
        const ttsBtn = view.querySelector('#tts-btn');
        if (ttsBtn) {
            ttsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const jpText = card.kanji || card.hiragana || card.katakana;
                if (jpText) Sound.speakJapanese(jpText);
            });
        }

        // Grade buttons
        view.querySelectorAll('.grade-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const rating = btn.dataset.rating;
                try {
                    const result = await API.gradeCard(sessionId, card.id, rating);

                    stats.reviewed++;
                    if (rating !== 'again') stats.correct++;

                    Sound.playSfx(rating === 'again' ? 'error' : 'success');

                    // Move to next card or finish
                    if (result.next_card) {
                        currentIndex++;
                        currentCards[currentIndex] = result.next_card;
                        isFlipped = false;
                        renderSession(view);
                    } else {
                        finishSession(view);
                    }
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        });

        // Stop session
        view.querySelector('#btn-stop-study').addEventListener('click', () => {
            finishSession(view);
        });
    }

    async function finishSession(view) {
        try {
            const result = await API.finishStudy(sessionId);
            const s = result.stats;
            const accuracy = Math.round((s.correct / s.cards_reviewed) * 100) || 0;
            const mins = Math.floor(s.duration_seconds / 60);
            const secs = Math.round(s.duration_seconds % 60);

            view.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state__icon">📊</div>
                    <h2 style="margin-bottom:1rem;">Session Complete!</h2>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1rem; max-width:300px; margin:0 auto;">
                        <div style="text-align:center;">
                            <div style="font-size:2rem; font-weight:700; color:var(--accent-secondary);">${s.cards_reviewed}</div>
                            <div style="font-size:0.8rem; color:var(--text-secondary);">Cards Reviewed</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:2rem; font-weight:700; color:var(--accent);">${accuracy}%</div>
                            <div style="font-size:0.8rem; color:var(--text-secondary);">Accuracy</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:2rem; font-weight:700;">${mins}m ${secs}s</div>
                            <div style="font-size:0.8rem; color:var(--text-secondary);">Duration</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:2rem; font-weight:700; color:var(--success);">${s.correct}/${s.cards_reviewed}</div>
                            <div style="font-size:0.8rem; color:var(--text-secondary);">Correct</div>
                        </div>
                    </div>
                    <a href="#/" class="btn btn--primary" style="margin-top:1.5rem;">Back to Decks</a>
                </div>
            `;

            Sound.playSfx('success');
        } catch (err) {
            // Session might already be ended — just navigate away
            Router.navigate('/');
        }
    }

    return { render };
})();
