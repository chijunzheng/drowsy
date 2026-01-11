import { useRef, useCallback, useEffect, useState } from 'react';
import { useSession } from '../context/SessionContext';

// Silence detection thresholds
const SILENCE_THRESHOLD = 15; // Audio level 0-255
const SILENCE_STATES = {
  AWAKE: 'AWAKE',
  DROWSY: 'DROWSY', // 30s silence
  NEARLY_ASLEEP: 'NEARLY_ASLEEP', // 60s silence
  ASLEEP: 'ASLEEP' // 120s silence
};

const NOISE_REDUCTION_AMOUNT = 5; // seconds to reduce on noise detection
const CHECK_INTERVAL = 1000; // Check every second

export function useSilenceDetection() {
  const { dispatch, silenceAccumulator } = useSession();
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [sleepState, setSleepState] = useState(SILENCE_STATES.AWAKE);
  const [silenceStartTime, setSilenceStartTime] = useState(null);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const checkIntervalRef = useRef(null);
  const accumulatorRef = useRef(0);

  // Keep accumulator ref in sync
  useEffect(() => {
    accumulatorRef.current = silenceAccumulator;
  }, [silenceAccumulator]);

  // Determine sleep state based on accumulated silence
  const updateSleepState = useCallback((accumulated) => {
    if (accumulated >= 120) {
      setSleepState(SILENCE_STATES.ASLEEP);
    } else if (accumulated >= 60) {
      setSleepState(SILENCE_STATES.NEARLY_ASLEEP);
    } else if (accumulated >= 30) {
      setSleepState(SILENCE_STATES.DROWSY);
    } else {
      setSleepState(SILENCE_STATES.AWAKE);
    }
  }, []);

  // Get current audio level from microphone
  const getAudioLevel = useCallback(() => {
    if (!analyserRef.current) return 0;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Calculate average volume
    const sum = dataArray.reduce((a, b) => a + b, 0);
    const average = sum / dataArray.length;

    return average;
  }, []);

  // Start monitoring microphone for silence
  const startMonitoring = useCallback(async () => {
    if (isMonitoring) return;

    try {
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      // Create audio context and analyser
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.8;

      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);

      setIsMonitoring(true);
      setSilenceStartTime(Date.now());

      // Start checking audio levels
      checkIntervalRef.current = setInterval(() => {
        const level = getAudioLevel();

        if (level < SILENCE_THRESHOLD) {
          // Silence detected - add 1 second
          const newAccumulator = accumulatorRef.current + 1;
          dispatch({ type: 'ADD_SILENCE', amount: 1 });
          updateSleepState(newAccumulator);
        } else {
          // Noise detected - reduce by 5 seconds
          const newAccumulator = Math.max(0, accumulatorRef.current - NOISE_REDUCTION_AMOUNT);
          if (accumulatorRef.current > 0) {
            dispatch({ type: 'REDUCE_SILENCE', amount: NOISE_REDUCTION_AMOUNT });
          }
          updateSleepState(newAccumulator);
        }
      }, CHECK_INTERVAL);

    } catch (error) {
      console.error('Failed to start silence monitoring:', error);
    }
  }, [isMonitoring, getAudioLevel, dispatch, updateSleepState]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    setIsMonitoring(false);
    setSilenceStartTime(null);
  }, []);

  // Reset accumulator
  const resetAccumulator = useCallback(() => {
    dispatch({ type: 'REDUCE_SILENCE', amount: accumulatorRef.current });
    setSleepState(SILENCE_STATES.AWAKE);
  }, [dispatch]);

  // Get time to sleep in seconds (from session start to when ASLEEP state was reached)
  const getTimeToSleep = useCallback(() => {
    if (sleepState !== SILENCE_STATES.ASLEEP || !silenceStartTime) {
      return null;
    }
    // Return the accumulated silence which represents how long child has been quiet
    return accumulatorRef.current;
  }, [sleepState, silenceStartTime]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, [stopMonitoring]);

  return {
    isMonitoring,
    sleepState,
    silenceAccumulator,
    startMonitoring,
    stopMonitoring,
    resetAccumulator,
    getTimeToSleep,
    isAsleep: sleepState === SILENCE_STATES.ASLEEP,
    isDrowsy: sleepState === SILENCE_STATES.DROWSY || sleepState === SILENCE_STATES.NEARLY_ASLEEP || sleepState === SILENCE_STATES.ASLEEP,
    SILENCE_STATES
  };
}

export { SILENCE_STATES };
export default useSilenceDetection;
