/**
 * Sound module — UI sound effects and Japanese text-to-speech.
 */
const Sound = (() => {
    let audioCtx = null;
    let ttsEnabled = true;

    function getContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioCtx;
    }

    /**
     * Play a short UI beep sound.
     * @param {string} type - "click" | "success" | "error" | "flip"
     */
    function playSfx(type) {
        try {
            const ctx = getContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            switch (type) {
                case 'click':
                    osc.frequency.value = 800;
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.1);
                    break;
                case 'success':
                    osc.frequency.value = 1200;
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(0.15, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                    break;
                case 'error':
                    osc.frequency.value = 200;
                    osc.type = 'square';
                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.2);
                    break;
                case 'flip':
                    osc.frequency.setValueAtTime(600, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(0.12, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.15);
                    break;
            }
        } catch (e) {
            // Audio not available — fail silently
        }
    }

    /**
     * Speak Japanese text using the browser's Speech Synthesis API.
     * @param {string} text - Japanese text to pronounce
     */
    function speakJapanese(text) {
        if (!ttsEnabled || !('speechSynthesis' in window)) return;

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ja-JP';
        utterance.rate = 0.85; // Slightly slower for learners
        utterance.pitch = 1.0;

        // Try to find a Japanese voice
        const voices = window.speechSynthesis.getVoices();
        const jpVoice = voices.find(v => v.lang.startsWith('ja'));
        if (jpVoice) {
            utterance.voice = jpVoice;
        }

        window.speechSynthesis.speak(utterance);
    }

    /**
     * Toggle TTS on/off.
     */
    function setTtsEnabled(enabled) {
        ttsEnabled = enabled;
        if (!enabled) {
            window.speechSynthesis.cancel();
        }
    }

    return {
        playSfx,
        speakJapanese,
        setTtsEnabled,
        isTtsEnabled: () => ttsEnabled,
    };
})();
