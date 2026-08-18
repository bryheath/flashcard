/**
 * API client — wraps fetch for the backend REST API.
 */
const API = (() => {
    const BASE_URL = '/api/v1';

    async function request(method, path, body = null) {
        const options = {
            method: method,
            headers: { 'Content-Type': 'application/json' },
        };

        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(BASE_URL + path, options);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `Request failed: ${response.status}`);
            }

            return data;
        } catch (err) {
            if (err instanceof TypeError) {
                throw new Error('Network error. Is the server running?');
            }
            throw err;
        }
    }

    return {
        // Decks
        getDecks: () => request('GET', '/decks'),
        createDeck: (data) => request('POST', '/decks', data),
        updateDeck: (id, data) => request('PUT', `/decks/${id}`, data),
        deleteDeck: (id) => request('DELETE', `/decks/${id}`),
        reorderDecks: (ids) => request('PUT', '/decks/reorder', { ids }),

        // Cards
        getCards: (deckId) => request('GET', `/decks/${deckId}/cards`),
        createCard: (deckId, data) => request('POST', `/decks/${deckId}/cards`, data),
        updateCard: (id, data) => request('PUT', `/cards/${id}`, data),
        deleteCard: (id) => request('DELETE', `/cards/${id}`),

        // Search
        searchCards: (query, deckId = null) => {
            const params = new URLSearchParams({ q: query });
            if (deckId) params.set('deck_id', deckId);
            return request('GET', `/search?${params}`);
        },

        // Study
        startStudy: (deckId) => request('POST', `/study/${deckId}/start`),
        gradeCard: (sessionId, cardId, rating) => request('POST', `/study/${sessionId}/grade`, { card_id: cardId, rating }),
        finishStudy: (sessionId) => request('POST', `/study/${sessionId}/finish`),
    };
})();
