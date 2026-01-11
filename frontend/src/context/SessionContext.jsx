import { createContext, useContext, useState, useReducer } from 'react';

const SessionContext = createContext(null);

// Session phases
export const PHASES = {
  IDLE: 'IDLE',
  GATHERING: 'GATHERING',
  ADVENTURE: 'ADVENTURE',
  SETTLING: 'SETTLING',
  AMBIENT_STORY: 'AMBIENT_STORY',
  ENDING: 'ENDING'
};

// Avatar states
export const AVATAR_STATES = {
  IDLE: 'idle',
  LISTENING: 'listening',
  SPEAKING: 'speaking',
  STORYTELLING: 'storytelling',
  SLEEP: 'sleep'
};

// Phase-based opacity settings
export const PHASE_OPACITY = {
  [PHASES.IDLE]: { screen: 1.0, avatar: 1.0 },
  [PHASES.GATHERING]: { screen: 0.9, avatar: 1.0 },
  [PHASES.ADVENTURE]: { screen: 0.7, avatar: 0.8 },
  [PHASES.SETTLING]: { screen: 0.4, avatar: 0.5 },
  [PHASES.AMBIENT_STORY]: { screen: 0.2, avatar: 0.3 },
  [PHASES.ENDING]: { screen: 0.05, avatar: 0.1 }
};

// TTS speed by phase
export const PHASE_SPEED = {
  [PHASES.GATHERING]: 0.95,
  [PHASES.ADVENTURE]: 0.9,
  [PHASES.SETTLING]: 0.8,
  [PHASES.AMBIENT_STORY]: 0.7,
  [PHASES.ENDING]: 0.7
};

const initialState = {
  phase: PHASES.IDLE,
  avatarState: AVATAR_STATES.IDLE,
  childName: null,
  companionName: null,
  companionType: null,
  theme: null,
  sessionId: null,
  startedAt: null,
  silenceAccumulator: 0
};

function sessionReducer(state, action) {
  switch (action.type) {
    case 'START_SESSION':
      return {
        ...state,
        phase: PHASES.GATHERING,
        avatarState: AVATAR_STATES.SPEAKING,
        startedAt: new Date().toISOString()
      };
    case 'SET_PHASE':
      return { ...state, phase: action.phase };
    case 'SET_AVATAR_STATE':
      return { ...state, avatarState: action.avatarState };
    case 'SET_CHILD_INFO':
      return {
        ...state,
        childName: action.childName,
        companionName: action.companionName,
        companionType: action.companionType
      };
    case 'SET_THEME':
      return { ...state, theme: action.theme };
    case 'SET_SESSION_ID':
      return { ...state, sessionId: action.sessionId };
    case 'ADD_SILENCE':
      return { ...state, silenceAccumulator: state.silenceAccumulator + action.amount };
    case 'REDUCE_SILENCE':
      return { ...state, silenceAccumulator: Math.max(0, state.silenceAccumulator - action.amount) };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export function SessionProvider({ children }) {
  const [state, dispatch] = useReducer(sessionReducer, initialState);
  const [audioLevel, setAudioLevel] = useState(0);

  const value = {
    ...state,
    dispatch,
    audioLevel,
    setAudioLevel,
    getCurrentSpeed: () => PHASE_SPEED[state.phase] || 1.0,
    getCurrentOpacity: () => PHASE_OPACITY[state.phase] || PHASE_OPACITY[PHASES.IDLE]
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return context;
}

export default SessionContext;
