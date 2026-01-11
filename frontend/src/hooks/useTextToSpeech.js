import { useState, useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import { useSession } from '../context/SessionContext';

export function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { getCurrentSpeed, setAudioLevel } = useSession();
  const audioRef = useRef(new Audio());
  const utteranceRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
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
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    const source = audioContextRef.current.createMediaElementSource(audio);
    const analyser = audioContextRef.current.createAnalyser();
    analyser.fftSize = 256;

    source.connect(analyser);
    analyser.connect(audioContextRef.current.destination);
    analyserRef.current = analyser;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const updateLevel = () => {
      if (!isSpeaking) return;

      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      setAudioLevel(average);

      animationFrameRef.current = requestAnimationFrame(updateLevel);
    };

    updateLevel();
  }, [isSpeaking, setAudioLevel]);

  const speak = useCallback(async (text) => {
    const speed = getCurrentSpeed();

    try {
      // Try ElevenLabs first
      const response = await axios.post('/api/tts', { text, speed }, {
        responseType: 'arraybuffer'
      });

      // Check if we got a fallback response
      const contentType = response.headers['content-type'];
      if (contentType && contentType.includes('application/json')) {
        // Fallback to browser TTS
        return speakWithBrowserTTS(text, speed);
      }

      // Play audio from ElevenLabs
      const blob = new Blob([response.data], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);

      return new Promise((resolve) => {
        audioRef.current.src = url;
        audioRef.current.playbackRate = speed;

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
          speakWithBrowserTTS(text, speed).then(resolve);
        };

        audioRef.current.play().catch((err) => {
          console.error('Audio playback failed:', err);
          speakWithBrowserTTS(text, speed).then(resolve);
        });
      });
    } catch (err) {
      console.error('TTS API error:', err);
      return speakWithBrowserTTS(text, speed);
    }
  }, [getCurrentSpeed, setAudioLevel, setupAudioAnalysis]);

  const speakWithBrowserTTS = useCallback((text, speed) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        console.error('Browser TTS not supported');
        resolve();
        return;
      }

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = speed;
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
  }, [setAudioLevel]);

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
