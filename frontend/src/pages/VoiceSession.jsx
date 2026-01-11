import { useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import DrowsyAvatar from '../components/DrowsyAvatar';
import { useSession, PHASES, AVATAR_STATES } from '../context/SessionContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useGemini } from '../hooks/useGemini';

function VoiceSession({ profile, onEnd }) {
  const {
    phase,
    avatarState,
    childName,
    companionName,
    theme,
    dispatch,
    getCurrentOpacity
  } = useSession();

  const { startListening, stopListening, transcript, isListening, isSupported } = useSpeechRecognition();
  const { speak, isSpeaking, stop: stopSpeaking } = useTextToSpeech();
  const { sendMessage, isLoading } = useGemini();

  const opacity = getCurrentOpacity();

  // Start session when component mounts
  useEffect(() => {
    dispatch({ type: 'START_SESSION' });

    // Initial greeting
    const greet = async () => {
      let greeting;
      if (profile) {
        // Returning user
        dispatch({
          type: 'SET_CHILD_INFO',
          childName: profile.name,
          companionName: profile.companion_name,
          companionType: profile.companion_type
        });

        greeting = await sendMessage('', 'GATHERING', {
          childName: profile.name,
          companionName: profile.companion_name,
          companionType: profile.companion_type,
          previousTheme: profile.last_theme
        }, 'gather');
      } else {
        // New user
        greeting = await sendMessage('', 'GATHERING', {}, 'gather');
      }

      if (greeting) {
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SPEAKING });
        await speak(greeting);
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.LISTENING });
        startListening();
      }
    };

    greet();

    return () => {
      stopListening();
      stopSpeaking();
    };
  }, []);

  // Handle transcript changes
  useEffect(() => {
    if (transcript && !isSpeaking && !isLoading) {
      handleUserSpeech(transcript);
    }
  }, [transcript]);

  const handleUserSpeech = useCallback(async (userSpeech) => {
    stopListening();

    const response = await sendMessage(userSpeech, phase, {
      childName,
      companionName,
      theme
    }, phase === PHASES.GATHERING ? 'gather' : 'story_segment');

    if (response) {
      dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.SPEAKING });
      await speak(response);

      // If still in gathering, continue listening
      if (phase === PHASES.GATHERING) {
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.LISTENING });
        startListening();
      } else {
        dispatch({ type: 'SET_AVATAR_STATE', avatarState: AVATAR_STATES.STORYTELLING });
        // Continue story...
      }
    }
  }, [phase, childName, companionName, theme]);

  const handleEndSession = () => {
    stopListening();
    stopSpeaking();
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
