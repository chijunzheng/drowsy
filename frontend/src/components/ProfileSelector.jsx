import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

function ProfileSelector({ onSelectProfile, onNewProfile }) {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      const response = await axios.get('/api/profiles');
      setProfiles(response.data);
    } catch (err) {
      console.error('Failed to load profiles:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, profileId) => {
    e.stopPropagation();
    try {
      await axios.delete(`/api/profiles/${profileId}`);
      setProfiles(prev => prev.filter(p => p.id !== profileId));
    } catch (err) {
      console.error('Failed to delete profile:', err);
    }
  };

  if (loading || profiles.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <motion.button
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-drowsy-surface/50 text-drowsy-text-secondary text-sm"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ opacity: 0.9 }}
        transition={{ duration: 0.3 }}
      >
        <span className="opacity-70">Choose sleepyhead</span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          ▼
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="absolute top-full mt-2 left-0 right-0 bg-drowsy-surface rounded-xl overflow-hidden shadow-xl"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {profiles.map((profile) => (
              <motion.div
                key={profile.id}
                className="flex items-center justify-between px-4 py-3 hover:bg-drowsy-bg-secondary/50 cursor-pointer transition-colors"
                onClick={() => {
                  onSelectProfile(profile);
                  setIsOpen(false);
                }}
                whileHover={{ backgroundColor: 'rgba(10,10,16,0.5)' }}
              >
                <div>
                  <div className="text-drowsy-text-primary text-sm">{profile.name}</div>
                  {profile.companion_name && (
                    <div className="text-drowsy-text-secondary text-xs opacity-70">
                      with {profile.companion_name}
                    </div>
                  )}
                </div>
                <button
                  onClick={(e) => handleDelete(e, profile.id)}
                  className="text-drowsy-text-secondary/50 hover:text-drowsy-text-secondary p-1"
                  aria-label={`Delete ${profile.name}'s profile`}
                >
                  ×
                </button>
              </motion.div>
            ))}

            {profiles.length >= 3 ? (
              <div className="px-4 py-3 border-t border-drowsy-bg-secondary/50">
                <div className="text-drowsy-text-secondary text-xs opacity-70 text-center">
                  Maximum 3 sleepyheads reached
                </div>
                <div className="text-drowsy-text-secondary text-xs opacity-50 text-center mt-1">
                  Delete a profile to add a new one
                </div>
              </div>
            ) : (
              <motion.div
                className="px-4 py-3 border-t border-drowsy-bg-secondary/50 hover:bg-drowsy-bg-secondary/50 cursor-pointer transition-colors"
                onClick={() => {
                  onNewProfile();
                  setIsOpen(false);
                }}
              >
                <div className="text-drowsy-accent text-sm opacity-70">
                  + New sleepyhead
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ProfileSelector;
