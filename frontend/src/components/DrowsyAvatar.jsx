import { motion } from 'framer-motion';
import { useSession, AVATAR_STATES } from '../context/SessionContext';

// Animation variants for different states
const avatarVariants = {
  idle: {
    scale: [1, 1.02, 1],
    opacity: 1,
    transition: {
      scale: {
        duration: 6,
        repeat: Infinity,
        ease: [0.37, 0, 0.63, 1] // ease-in-out-sine
      }
    }
  },
  listening: {
    scale: [1, 1.05, 1],
    opacity: 1,
    transition: {
      scale: {
        duration: 2,
        repeat: Infinity,
        ease: [0.37, 0, 0.63, 1]
      }
    }
  },
  speaking: {
    scale: 1,
    opacity: 1,
    transition: {
      duration: 0.3
    }
  },
  storytelling: {
    scale: [1, 1.015, 1],
    opacity: 1,
    transition: {
      scale: {
        duration: 6,
        repeat: Infinity,
        ease: [0.37, 0, 0.63, 1]
      }
    }
  },
  sleep: {
    scale: 1,
    opacity: 0,
    transition: {
      opacity: {
        duration: 30,
        ease: [0.37, 0, 0.63, 1]
      }
    }
  }
};

// Glow animation variants
const glowVariants = {
  idle: {
    boxShadow: [
      '0 0 60px 30px #4a3f6b',
      '0 0 80px 40px #2d3a5f',
      '0 0 60px 30px #4a3f6b'
    ],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: [0.37, 0, 0.63, 1]
    }
  },
  listening: {
    boxShadow: [
      '0 0 70px 35px #4a3f6b',
      '0 0 90px 45px #4a5568',
      '0 0 70px 35px #4a3f6b'
    ],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: [0.37, 0, 0.63, 1]
    }
  },
  speaking: {
    boxShadow: '0 0 70px 35px #4a3f6b',
    transition: {
      duration: 0.3
    }
  },
  storytelling: {
    boxShadow: [
      '0 0 50px 25px #4a3f6b',
      '0 0 60px 30px #2d3a5f',
      '0 0 50px 25px #4a3f6b'
    ],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: [0.37, 0, 0.63, 1]
    }
  },
  sleep: {
    boxShadow: '0 0 0px 0px transparent',
    transition: {
      duration: 30,
      ease: [0.37, 0, 0.63, 1]
    }
  }
};

function DrowsyAvatar({ size = 250, opacity = 1 }) {
  const { avatarState, audioLevel } = useSession();

  // Calculate dynamic scale for speaking state based on audio level
  const speakingScale = avatarState === AVATAR_STATES.SPEAKING
    ? 1 + (audioLevel / 255) * 0.05
    : 1;

  // Calculate dynamic glow for speaking state
  const speakingGlow = avatarState === AVATAR_STATES.SPEAKING
    ? `0 0 ${60 + (audioLevel / 255) * 30}px ${30 + (audioLevel / 255) * 15}px #4a3f6b`
    : undefined;

  return (
    <motion.div
      className="relative flex items-center justify-center"
      style={{
        width: size,
        height: size,
        opacity
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      transition={{ duration: 2, ease: [0.37, 0, 0.63, 1] }}
    >
      {/* Outer glow layer */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: size * 0.8,
          height: size * 0.8,
          background: 'radial-gradient(circle, rgba(74,63,107,0.3) 0%, transparent 70%)'
        }}
        variants={glowVariants}
        animate={avatarState}
      />

      {/* Main avatar orb */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: size * 0.6,
          height: size * 0.6,
          background: 'radial-gradient(circle at 30% 30%, #4a3f6b 0%, #2d3a5f 50%, #1a1a2e 100%)',
          boxShadow: speakingGlow || '0 0 60px 30px #4a3f6b',
          transform: `scale(${speakingScale})`
        }}
        variants={avatarVariants}
        animate={avatarState}
      />

      {/* Inner highlight */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: size * 0.3,
          height: size * 0.3,
          background: 'radial-gradient(circle at 40% 40%, rgba(107,91,138,0.5) 0%, transparent 60%)',
          top: '25%',
          left: '25%'
        }}
        animate={{
          opacity: [0.5, 0.7, 0.5],
          scale: [1, 1.05, 1]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: [0.37, 0, 0.63, 1]
        }}
      />
    </motion.div>
  );
}

export default DrowsyAvatar;
