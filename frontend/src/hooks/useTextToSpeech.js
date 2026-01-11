import { useState, useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import { useSession, PHASES } from '../context/SessionContext';

// Map session phases to TTS phase names
const PHASE_TO_TTS = {
  [PHASES.GATHERING]: 'gathering',
  [PHASES.ADVENTURE]: 'adventure',
  [PHASES.SETTLING]: 'settling',
  [PHASES.AMBIENT_STORY]: 'ambient',
  [PHASES.ENDING]: 'ending'
};

export function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { phase, setAudioLevel } = useSession();
  const audioRef = useRef(new Audio());
  const utteranceRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    return () => {
      stop();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Set up audio analysis for avatar reactivity
  const setupAudioAnalysis = useCallback((audio) => {
    // Only create new source if we don't have one for this audio element
    if (sourceRef.current) {
      return; // Already set up
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    try {
      const source = audioContextRef.current.createMediaElementSource(audio);
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 256;

      source.connect(analyser);
      analyser.connect(audioContextRef.current.destination);
      analyserRef.current = analyser;
      sourceRef.current = source;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!isSpeaking) return;

        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(average);

        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (e) {
      // Audio analysis may fail if source already connected
      console.log('Audio analysis setup skipped:', e.message);
    }
  }, [isSpeaking, setAudioLevel]);

  const speak = useCallback(async (text) => {
    // Get the TTS phase name from the current session phase
    const ttsPhase = PHASE_TO_TTS[phase] || 'gathering';

    try {
      // Try Gemini TTS first
      const response = await axios.post('/api/tts', { text, phase: ttsPhase }, {
        responseType: 'arraybuffer'
      });

      // Check if we got a fallback response (JSON)
      const contentType = response.headers['content-type'];
      if (contentType && contentType.includes('application/json')) {
        // Fallback to browser TTS
        return speakWithBrowserTTS(text);
      }

      // Play audio from Gemini TTS
      const blob = new Blob([response.data], { type: contentType || 'audio/mp3' });
      const url = URL.createObjectURL(blob);

      return new Promise((resolve) => {
        audioRef.current.src = url;

        audioRef.current.onplay = () => {
          setIsSpeaking(true);
          try {
            setupAudioAnalysis(audioRef.current);
          } catch (e) {
            // Audio analysis may fail in some browsers
          }
        };

        audioRef.current.onended = () => {
          setIsSpeaking(false);
          setAudioLevel(0);
          URL.revokeObjectURL(url);
          resolve();
        };

        audioRef.current.onerror = () => {
          setIsSpeaking(false);
          setAudioLevel(0);
          URL.revokeObjectURL(url);
          // Fallback to browser TTS
          speakWithBrowserTTS(text).then(resolve);
        };

        audioRef.current.play().catch((err) => {
          console.error('Audio playback failed:', err);
          speakWithBrowserTTS(text).then(resolve);
        });
      });
    } catch (err) {
      console.error('TTS API error:', err);
      return speakWithBrowserTTS(text);
    }
  }, [phase, setAudioLevel, setupAudioAnalysis]);

  const speakWithBrowserTTS = useCallback((text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        console.error('Browser TTS not supported');
        resolve();
        return;
      }

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      // Adjust rate based on phase for browser TTS fallback
      const ttsPhase = PHASE_TO_TTS[phase] || 'gathering';
      const rateMap = {
        gathering: 0.9,
        adventure: 0.85,
        settling: 0.75,
        ambient: 0.65,
        ending: 0.7
      };
      utterance.rate = rateMap[ttsPhase] || 0.9;
      utterance.pitch = 0.9;
      utterance.volume = 1;

      // Try to find a suitable voice
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v =>
        v.name.includes('Samantha') ||
        v.name.includes('Karen') ||
        v.name.includes('Victoria') ||
        (v.lang === 'en-US' && v.name.includes('Female'))
      ) || voices.find(v => v.lang.startsWith('en'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setAudioLevel(0);
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('Browser TTS error:', event);
        setIsSpeaking(false);
        setAudioLevel(0);
        resolve();
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    });
  }, [phase, setAudioLevel]);

  const stop = useCallback(() => {
    // Stop audio element
    audioRef.current.pause();
    audioRef.current.currentTime = 0;

    // Stop browser TTS
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(false);
    setAudioLevel(0);

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  }, [setAudioLevel]);

  return {
    speak,
    stop,
    isSpeaking
  };
}

export default useTextToSpeech;
