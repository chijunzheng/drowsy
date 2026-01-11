import { motion } from 'framer-motion';
import DrowsyAvatar from '../components/DrowsyAvatar';
import ProfileSelector from '../components/ProfileSelector';

function HomeScreen({ onStartSession, onOpenSettings }) {
  const handleTapToStart = () => {
    onStartSession(null);
  };

  return (
    <motion.div
      className="w-full h-full flex flex-col items-center justify-center relative no-select"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 2 }}
      onClick={handleTapToStart}
    >
      {/* Settings icon - very subtle */}
      <motion.button
        className="absolute top-6 right-6 p-3 text-drowsy-text-secondary/30 hover:text-drowsy-text-secondary/50 transition-colors duration-500"
        onClick={(e) => {
          e.stopPropagation();
          onOpenSettings();
        }}
        aria-label="Open settings"
        whileHover={{ opacity: 0.7 }}
        whileTap={{ scale: 0.95, opacity: 0.8 }}
        transition={{ duration: 0.5, ease: [0.37, 0, 0.63, 1] }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </motion.button>

      {/* Profile selector - subtle at bottom */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        onClick={(e) => e.stopPropagation()}
      >
        <ProfileSelector
          onSelectProfile={(profile) => onStartSession(profile)}
          onNewProfile={() => onStartSession(null)}
        />
      </div>

      {/* Main content - Avatar and text */}
      <div className="flex flex-col items-center">
        <DrowsyAvatar size={280} />

        {/* App name */}
        <motion.h1
          className="text-drowsy-text-primary/50 text-2xl font-light mt-8 tracking-wider"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ duration: 2, delay: 0.5 }}
        >
          Drowsy
        </motion.h1>

        {/* Tap to begin prompt */}
        <motion.p
          className="text-drowsy-text-secondary/40 text-sm mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{
            duration: 3,
            delay: 1,
            repeat: Infinity,
            repeatType: 'reverse'
          }}
        >
          tap to begin
        </motion.p>
      </div>
    </motion.div>
  );
}

export default HomeScreen;
