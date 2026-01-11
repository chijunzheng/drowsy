import { useEffect, useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import DrowsyAvatar from '../components/DrowsyAvatar';
import { useSession, PHASES, AVATAR_STATES } from '../context/SessionContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useGemini } from '../hooks/useGemini';
import { useSilenceDetection } from '../hooks/useSilenceDetection';
import { useWakeLock } from '../hooks/useWakeLock';
import { useAmbientSound } from '../hooks/useAmbientSound';

const API_BASE = 'http://localhost:3001/api';

function VoiceSession({ profile, onEnd }) {
  const {
    phase,
    avatarState,
    childName,
    companionName,
    theme,
    dispatch,
    getCurrentOpacity,
    startedAt,
    silenceAccumulator
  } = useSession();

  const [sessionId, setSessionId] = useState(null);
  const [networkError, setNetworkError] = useState(null);
  const sessionStartTimeRef = useRef(null);
  const timeToSleepRef = useRef(null);
  const sessionCreatedRef = useRef(false);
  const storyStartTimeRef = useRef(null);
  const phaseTimerRef = useRef(null);

  const { startListening, stopListening, transcript, isListening, isSupported } = useSpeechRecognition();
  const { speak, isSpeaking, stop: stopSpeaking } = useTextToSpeech();
  const { sendMessage, isLoading } = useGemini();
  const {
    startMonitoring,
    stopMonitoring,
    isAsleep,
    sleepState,
    isMonitoring,
    SILENCE_STATES
  } = useSilenceDetection();
  const { requestWakeLock, releaseWakeLock } = useWakeLock();
  const { play: playAmbient, stop: stopAmbient, isPlaying: isAmbientPlaying } = useAmbientSound();

  const [settings, setSettings] = useState({ ambientSound: 'rain', ambientDuration: 10 });
  const settingsLoadedRef = useRef(false);

  const opacity = getCurrentOpacity();

  // Load settings for ambient sound preferences
  useEffect(() => {
    if (settingsLoadedRef.current) return;
    settingsLoadedRef.current = true;

    const loadSettings = async () => {
      try {
        const response = await fetch(`${API_BASE}/settings`);
        if (response.ok) {
          const data = await response.json();
          setSettings(data);
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };
    loadSettings();
  }, []);

  // Create session in API when component mounts
  const createSession = useCallback(async (name, companion, companionType, sessionTheme) => {
    try {
      const response = await fetch(`${API_BASE}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profile?.id || null,
          child_name: name || 'Guest',
          companion_name: companion,
          companion_type: companionType,
          theme: sessionTheme,
          started_at: new Date().toISOString()
        })
      });
      if (response.ok) {
        const session = await response.json();
        setSessionId(session.id);
        sessionStartTimeRef.current = Date.now();
        return session.id;
      }
    } catch (error) {
      console.error('Failed to create session:', error);
    }
    return null;
  }, [profile]);

  // Update session when ending
  const updateSession = useCallback(async (completed, timeToSleep) => {
    if (!sessionId) return;

    const endTime = new Date().toISOString();
    const durationSeconds = sessionStartTimeRef.current
      ? Math.floor((Date.now() - sessionStartTimeRef.current) / 1000)
      : null;

    try {
      await fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ended_at: endTime,
          duration_seconds: durationSeconds,
          time_to_sleep_seconds: timeToSleep || timeToSleepRef.current,
          completed_normally: completed
        })
      });
    } catch (error) {
      console.error('Failed to update session:', error);
    }
  }, [sessionId]);

  // Watch for ASLEEP state to record time_to_sleep
  useEffect(() => {
    if (sleepState === SILENCE_STATES.ASLEEP && !timeToSleepRef.current) {
      // Record time to sleep - it's the accumulated silence when child fell asleep
      timeToSleepRef.current = silenceAccumulator;

      // Trigger ending phase
      dispatch({ type: 'SET_PHASE', phase: PHASES.ENDING });
      dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SLEEP });

      // Generate and speak ending message
      handleEnding();
    }
  }, [sleepState, silenceAccumulator, dispatch]);

  // Handle the ending sequence
  const handleEnding = useCallback(async () => {
    stopListening();

    const endingMessage = await sendMessage('', PHASES.ENDING, {
      childName,
      companionName,
      theme
    }, 'ending');

    if (endingMessage) {
      await speak(endingMessage);
    }

    // Update session with time_to_sleep
    await updateSession(true, timeToSleepRef.current);

    // Start ambient sound after a brief pause
    setTimeout(() => {
      playAmbient(settings.ambientSound, settings.ambientDuration);
    }, 2000);

    // After ambient duration completes, end the session
    const totalWaitTime = (settings.ambientDuration * 60 * 1000) + 5000;
    setTimeout(() => {
      stopAmbient();
      dispatch({ type: 'RESET' });
      onEnd();
    }, totalWaitTime);
  }, [childName, companionName, theme, sendMessage, speak, updateSession, dispatch, onEnd, stopListening, playAmbient, stopAmbient, settings]);

  // Start session when component mounts
  useEffect(() => {
    dispatch({ type: 'START_SESSION' });
    sessionStartTimeRef.current = Date.now();

    // Request wake lock to keep screen awake during session
    requestWakeLock();

    // Initial greeting
    const greet = async () => {
      let greeting;
      let name, companion, companionType;

      try {
        if (profile) {
          // Returning user
          name = profile.name;
          companion = profile.companion_name;
          companionType = profile.companion_type;

          dispatch({
            type: 'SET_CHILD_INFO',
            childName: name,
            companionName: companion,
            companionType: companionType
          });

          greeting = await sendMessage('', 'GATHERING', {
            childName: name,
            companionName: companion,
            companionType: companionType,
            previousTheme: profile.last_theme
          }, 'gather');
        } else {
          // New user
          name = 'Guest';
          greeting = await sendMessage('', 'GATHERING', {}, 'gather');
        }

        // Create session record in API (guard against StrictMode double-mount)
        if (!sessionCreatedRef.current) {
          sessionCreatedRef.current = true;
          await createSession(name, companion, companionType, null);
        }

        if (greeting) {
          setNetworkError(null); // Clear any previous error
          dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SPEAKING });
          await speak(greeting);
          dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.LISTENING });
          startListening();
        } else {
          // No greeting received - likely network error
          setNetworkError('Unable to connect. Please check your connection and try again.');
        }
      } catch (error) {
        console.error('Error starting session:', error);
        setNetworkError('Something went wrong. Please try again in a moment.');
      }
    };

    greet();

    return () => {
      stopListening();
      stopSpeaking();
      stopMonitoring();
      releaseWakeLock();
      stopAmbient();
    };
  }, []);

  // Start silence monitoring when story phase begins
  useEffect(() => {
    if (phase === PHASES.ADVENTURE || phase === PHASES.SETTLING || phase === PHASES.AMBIENT_STORY) {
      if (!isMonitoring) {
        startMonitoring();
      }
    }
  }, [phase, isMonitoring, startMonitoring]);

  // Phase timing - track story start time and transition phases based on elapsed time
  useEffect(() => {
    // When transitioning to ADVENTURE phase, record the start time
    if (phase === PHASES.ADVENTURE && !storyStartTimeRef.current) {
      storyStartTimeRef.current = Date.now();
    }

    // Set up phase transition timer when in story phases
    if (phase === PHASES.ADVENTURE || phase === PHASES.SETTLING || phase === PHASES.AMBIENT_STORY) {
      // Clear any existing timer
      if (phaseTimerRef.current) {
        clearInterval(phaseTimerRef.current);
      }

      // Check phase timing every 30 seconds
      phaseTimerRef.current = setInterval(() => {
        if (!storyStartTimeRef.current) return;

        const elapsedMinutes = (Date.now() - storyStartTimeRef.current) / 1000 / 60;

        // Phase transitions based on spec timings
        if (elapsedMinutes >= 15 && phase !== PHASES.AMBIENT_STORY) {
          // After 15 minutes, transition to AMBIENT phase
          dispatch({ type: 'SET_PHASE', phase: PHASES.AMBIENT_STORY });
        } else if (elapsedMinutes >= 8 && phase === PHASES.ADVENTURE) {
          // After 8 minutes, transition to SETTLING phase
          dispatch({ type: 'SET_PHASE', phase: PHASES.SETTLING });
        }
      }, 30000); // Check every 30 seconds
    }

    return () => {
      if (phaseTimerRef.current) {
        clearInterval(phaseTimerRef.current);
      }
    };
  }, [phase, dispatch]);

  // Handle transcript changes - interrupt audio if user speaks during playback
  useEffect(() => {
    if (transcript) {
      // If speaking, stop immediately to allow user to interrupt
      if (isSpeaking) {
        stopSpeaking();
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.LISTENING });
      }

      // Process speech when not loading
      if (!isLoading) {
        handleUserSpeech(transcript);
      }
    }
  }, [transcript]);

  const handleUserSpeech = useCallback(async (userSpeech) => {
    stopListening();

    // Determine action based on phase - use 'interruption' for story phases
    let action = 'story_segment';
    if (phase === PHASES.GATHERING) {
      action = 'gather';
    } else if (phase === PHASES.ADVENTURE || phase === PHASES.SETTLING || phase === PHASES.AMBIENT_STORY) {
      // User spoke during story - this is an interruption
      action = 'interruption';
    }

    const response = await sendMessage(userSpeech, phase, {
      childName,
      companionName,
      theme
    }, action);

    if (response) {
      dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SPEAKING });
      await speak(response);

      // If still in gathering, continue listening or transition to story
      if (phase === PHASES.GATHERING) {
        // Check if the response contains transition phrases indicating story is starting
        const isTransitionToStory = response.toLowerCase().includes("let's go") ||
                                    response.toLowerCase().includes("close your eyes") ||
                                    response.toLowerCase().includes("snuggle up");

        if (isTransitionToStory) {
          // Transition to ADVENTURE phase - story begins!
          dispatch({ type: 'SET_PHASE', phase: PHASES.ADVENTURE });
          dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.STORYTELLING });

          // Start generating story segments after a brief pause
          setTimeout(() => {
            continueStory();
          }, 5000);
        } else {
          dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.LISTENING });
          startListening();
        }
      } else {
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.STORYTELLING });
        // Continue generating more story after a pause
        setTimeout(() => {
          continueStory();
        }, 5000); // 5 second pause between story segments
      }
    }
  }, [phase, childName, companionName, theme]);

  // Continue generating and speaking story segments
  const continueStory = useCallback(async () => {
    // Don't continue if in ENDING phase or if asleep
    if (phase === PHASES.ENDING || isAsleep) return;

    const segment = await sendMessage('', phase, {
      childName,
      companionName,
      theme
    }, 'story_segment');

    if (segment) {
      dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SPEAKING });
      await speak(segment);
      dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.STORYTELLING });

      // Schedule next segment (if not in ending phase)
      if (phase !== PHASES.ENDING && !isAsleep) {
        setTimeout(() => {
          continueStory();
        }, 8000); // 8 second pause between segments
      }
    }
  }, [phase, childName, companionName, theme, isAsleep, sendMessage, speak, dispatch]);

  const handleEndSession = async () => {
    stopListening();
    stopSpeaking();
    stopMonitoring();
    releaseWakeLock();
    stopAmbient();

    // Save session (not completed normally if manually ended)
    await updateSession(false, null);

    dispatch({ type: 'RESET' });
    onEnd();
  };

  if (!isSupported) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
        <p className="text-drowsy-text-primary mb-4">
          Voice recognition is not supported in this browser.
        </p>
        <p className="text-drowsy-text-secondary text-sm mb-8">
          Please use Chrome for the best experience.
        </p>
        <button
          onClick={onEnd}
          className="px-6 py-3 rounded-full bg-drowsy-surface text-drowsy-text-primary"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Show network error message
  if (networkError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
        <DrowsyAvatar size={200} opacity={0.5} />
        <p className="text-drowsy-text-primary mt-8 mb-4">
          Oops... something's not working right now.
        </p>
        <p className="text-drowsy-text-secondary text-sm mb-8 max-w-xs">
          {networkError}
        </p>
        <button
          onClick={onEnd}
          className="px-6 py-3 rounded-full bg-drowsy-surface text-drowsy-text-primary hover:opacity-80 transition-opacity duration-300"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className="w-full h-full flex flex-col items-center justify-center relative no-select"
      initial={{ opacity: 0 }}
      animate={{ opacity: opacity.screen }}
      transition={{ duration: 3 }}
    >
      {/* End button - very subtle */}
      <motion.button
        className="absolute top-6 right-6 p-3 text-drowsy-text-secondary/20 hover:text-drowsy-text-secondary/40 transition-colors duration-500"
        onClick={handleEndSession}
        aria-label="End session"
        whileHover={{ opacity: 0.6 }}
        whileTap={{ scale: 0.95, opacity: 0.7 }}
        transition={{ duration: 0.5, ease: [0.37, 0, 0.63, 1] }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </motion.button>

      {/* Listening indicator */}
      {isListening && (
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 text-drowsy-text-secondary/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ duration: 1 }}
        >
          <motion.div
            className="w-2 h-2 rounded-full bg-drowsy-listening"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-sm">listening...</span>
        </motion.div>
      )}

      {/* Avatar */}
      <DrowsyAvatar size={320} opacity={opacity.avatar} />
    </motion.div>
  );
}

export default VoiceSession;
