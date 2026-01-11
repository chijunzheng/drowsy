import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Hook for generating procedural ambient sounds using Web Audio API
 * Supports: rain, ocean, forest, white_noise
 */
export function useAmbientSound() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentType, setCurrentType] = useState(null);
  const audioContextRef = useRef(null);
  const nodesRef = useRef([]);
  const gainNodeRef = useRef(null);
  const fadeIntervalRef = useRef(null);

  // Clean up audio nodes
  const cleanupNodes = useCallback(() => {
    nodesRef.current.forEach(node => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch (e) {
        // Ignore errors during cleanup
      }
    });
    nodesRef.current = [];
  }, []);

  // Create noise buffer
  const createNoiseBuffer = useCallback((context, duration = 2) => {
    const bufferSize = context.sampleRate * duration;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    return buffer;
  }, []);

  // Create filtered noise (for rain, ocean)
  const createFilteredNoise = useCallback((context, filterType, frequency, Q = 1) => {
    const noiseBuffer = createNoiseBuffer(context);
    const noiseSource = context.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = Q;

    noiseSource.connect(filter);
    noiseSource.start();

    nodesRef.current.push(noiseSource);
    return filter;
  }, [createNoiseBuffer]);

  // Generate rain sound - layered filtered noise with modulation
  const generateRain = useCallback((context, masterGain) => {
    // Light rain - high frequency noise
    const lightRain = createFilteredNoise(context, 'highpass', 8000, 0.5);
    const lightRainGain = context.createGain();
    lightRainGain.gain.value = 0.15;
    lightRain.connect(lightRainGain);
    lightRainGain.connect(masterGain);
    nodesRef.current.push(lightRainGain);

    // Medium rain - bandpass noise
    const mediumRain = createFilteredNoise(context, 'bandpass', 3000, 0.3);
    const mediumRainGain = context.createGain();
    mediumRainGain.gain.value = 0.2;
    mediumRain.connect(mediumRainGain);
    mediumRainGain.connect(masterGain);
    nodesRef.current.push(mediumRainGain);

    // Heavy rain base - low rumble
    const heavyRain = createFilteredNoise(context, 'lowpass', 500, 0.8);
    const heavyRainGain = context.createGain();
    heavyRainGain.gain.value = 0.1;
    heavyRain.connect(heavyRainGain);
    heavyRainGain.connect(masterGain);
    nodesRef.current.push(heavyRainGain);

    // Modulate the rain intensity slightly
    const modulateRain = () => {
      const variation = 0.8 + Math.random() * 0.4;
      lightRainGain.gain.setTargetAtTime(0.15 * variation, context.currentTime, 2);
      mediumRainGain.gain.setTargetAtTime(0.2 * variation, context.currentTime, 2);
    };

    const interval = setInterval(modulateRain, 3000);
    nodesRef.current.push({ stop: () => clearInterval(interval), disconnect: () => {} });
  }, [createFilteredNoise]);

  // Generate ocean sound - low frequency waves with modulation
  const generateOcean = useCallback((context, masterGain) => {
    // Base ocean rumble
    const oceanBase = createFilteredNoise(context, 'lowpass', 200, 2);
    const oceanBaseGain = context.createGain();
    oceanBaseGain.gain.value = 0.25;
    oceanBase.connect(oceanBaseGain);
    oceanBaseGain.connect(masterGain);
    nodesRef.current.push(oceanBaseGain);

    // Mid frequencies for wave texture
    const waveMid = createFilteredNoise(context, 'bandpass', 800, 0.5);
    const waveMidGain = context.createGain();
    waveMidGain.gain.value = 0.1;
    waveMid.connect(waveMidGain);
    waveMidGain.connect(masterGain);
    nodesRef.current.push(waveMidGain);

    // High frequencies for foam/surf
    const foam = createFilteredNoise(context, 'highpass', 4000, 0.3);
    const foamGain = context.createGain();
    foamGain.gain.value = 0.05;
    foam.connect(foamGain);
    foamGain.connect(masterGain);
    nodesRef.current.push(foamGain);

    // Simulate wave cycles (6-10 second cycles)
    let wavePhase = 0;
    const modulateWaves = () => {
      wavePhase += 0.1;
      const waveCycle = Math.sin(wavePhase * 0.5) * 0.5 + 0.5;
      const intensity = 0.7 + waveCycle * 0.6;

      oceanBaseGain.gain.setTargetAtTime(0.25 * intensity, context.currentTime, 1);
      waveMidGain.gain.setTargetAtTime(0.1 * intensity, context.currentTime, 0.5);
      foamGain.gain.setTargetAtTime(0.05 * (intensity * 1.5), context.currentTime, 0.3);
    };

    const interval = setInterval(modulateWaves, 500);
    nodesRef.current.push({ stop: () => clearInterval(interval), disconnect: () => {} });
  }, [createFilteredNoise]);

  // Generate forest sound - layered nature sounds
  const generateForest = useCallback((context, masterGain) => {
    // Wind through trees - filtered noise
    const wind = createFilteredNoise(context, 'bandpass', 400, 0.5);
    const windGain = context.createGain();
    windGain.gain.value = 0.08;
    wind.connect(windGain);
    windGain.connect(masterGain);
    nodesRef.current.push(windGain);

    // Rustling leaves - higher frequency
    const leaves = createFilteredNoise(context, 'highpass', 3000, 1);
    const leavesGain = context.createGain();
    leavesGain.gain.value = 0.05;
    leaves.connect(leavesGain);
    leavesGain.connect(masterGain);
    nodesRef.current.push(leavesGain);

    // Occasional cricket-like tones (very subtle)
    const createCricket = () => {
      if (Math.random() > 0.3) return; // Only sometimes

      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 4000 + Math.random() * 2000;

      const cricketGain = context.createGain();
      cricketGain.gain.value = 0;
      cricketGain.gain.setTargetAtTime(0.02, context.currentTime, 0.1);
      cricketGain.gain.setTargetAtTime(0, context.currentTime + 0.2, 0.1);

      osc.connect(cricketGain);
      cricketGain.connect(masterGain);
      osc.start();
      osc.stop(context.currentTime + 0.5);
    };

    // Modulate wind
    const modulateWind = () => {
      const intensity = 0.6 + Math.random() * 0.8;
      windGain.gain.setTargetAtTime(0.08 * intensity, context.currentTime, 3);
      leavesGain.gain.setTargetAtTime(0.05 * intensity, context.currentTime, 2);
    };

    const windInterval = setInterval(modulateWind, 4000);
    const cricketInterval = setInterval(createCricket, 2000);

    nodesRef.current.push({ stop: () => clearInterval(windInterval), disconnect: () => {} });
    nodesRef.current.push({ stop: () => clearInterval(cricketInterval), disconnect: () => {} });
  }, [createFilteredNoise]);

  // Generate white noise
  const generateWhiteNoise = useCallback((context, masterGain) => {
    const noiseBuffer = createNoiseBuffer(context);
    const noiseSource = context.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    // Gentle low-pass filter to make it less harsh
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 8000;

    const noiseGain = context.createGain();
    noiseGain.gain.value = 0.15;

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);

    noiseSource.start();
    nodesRef.current.push(noiseSource, noiseGain);
  }, [createNoiseBuffer]);

  // Start playing ambient sound
  const play = useCallback(async (type, durationMinutes = 10) => {
    // Stop any existing playback
    stop();

    try {
      // Create audio context
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContextClass();
      audioContextRef.current = context;

      // Resume context if suspended (needed for user interaction requirement)
      if (context.state === 'suspended') {
        await context.resume();
      }

      // Master gain for overall volume and fade out
      const masterGain = context.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(context.destination);
      gainNodeRef.current = masterGain;
      nodesRef.current.push(masterGain);

      // Generate the selected ambient type
      switch (type) {
        case 'rain':
          generateRain(context, masterGain);
          break;
        case 'ocean':
          generateOcean(context, masterGain);
          break;
        case 'forest':
          generateForest(context, masterGain);
          break;
        case 'white_noise':
        default:
          generateWhiteNoise(context, masterGain);
          break;
      }

      // Fade in over 3 seconds
      masterGain.gain.setTargetAtTime(1, context.currentTime, 1);

      setIsPlaying(true);
      setCurrentType(type);

      // Set up fade out and stop after duration
      const durationMs = durationMinutes * 60 * 1000;
      const fadeOutStartMs = durationMs - 30000; // Start fade 30 seconds before end

      // Schedule fade out
      setTimeout(() => {
        if (gainNodeRef.current && audioContextRef.current) {
          gainNodeRef.current.gain.setTargetAtTime(0, audioContextRef.current.currentTime, 10);
        }
      }, fadeOutStartMs);

      // Schedule stop
      setTimeout(() => {
        stop();
      }, durationMs);

    } catch (error) {
      console.error('Failed to start ambient sound:', error);
      setIsPlaying(false);
    }
  }, [generateRain, generateOcean, generateForest, generateWhiteNoise]);

  // Stop playing
  const stop = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }

    cleanupNodes();

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    gainNodeRef.current = null;
    setIsPlaying(false);
    setCurrentType(null);
  }, [cleanupNodes]);

  // Fade out over specified duration (in seconds)
  const fadeOut = useCallback((duration = 10) => {
    if (gainNodeRef.current && audioContextRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(0, audioContextRef.current.currentTime, duration / 3);

      // Stop after fade completes
      setTimeout(() => {
        stop();
      }, duration * 1000);
    }
  }, [stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    play,
    stop,
    fadeOut,
    isPlaying,
    currentType
  };
}

export default useAmbientSound;
