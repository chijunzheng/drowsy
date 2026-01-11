import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const VOICE_OPTIONS = [
  { value: 'sarah', label: 'Sarah (Warm)' },
  { value: 'rachel', label: 'Rachel (Gentle)' },
  { value: 'emily', label: 'Emily (Soft)' },
  { value: 'adam', label: 'Adam (Calm)' }
];

const AMBIENT_OPTIONS = [
  { value: 'rain', label: 'Soft Rain' },
  { value: 'ocean', label: 'Ocean Waves' },
  { value: 'forest', label: 'Forest Sounds' },
  { value: 'white_noise', label: 'White Noise' }
];

const DURATION_OPTIONS = [
  { value: 5, label: '5 minutes' },
  { value: 10, label: '10 minutes' },
  { value: 15, label: '15 minutes' }
];

function SettingsModal({ onClose }) {
  const [settings, setSettings] = useState({
    voice: 'sarah',
    ambientSound: 'rain',
    ambientDuration: 10
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadSettings();

    // Add history state for modal so back button closes it
    window.history.pushState({ modal: 'settings' }, '');

    const handlePopState = (e) => {
      onClose();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [onClose]);

  const loadSettings = async () => {
    try {
      const response = await axios.get('/api/settings');
      setSettings(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load settings');
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
    setError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put('/api/settings', settings);
      setHasChanges(false);
      onClose();
    } catch (err) {
      setError('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleResetToDefaults = async () => {
    const defaultSettings = {
      voice: 'sarah',
      ambientSound: 'rain',
      ambientDuration: 10
    };

    setSaving(true);
    try {
      await axios.put('/api/settings', defaultSettings);
      setSettings(defaultSettings);
      setHasChanges(false);
      setError(null);
    } catch (err) {
      setError('Failed to reset settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        onClick={handleBackdropClick}
      >
        <motion.div
          className="bg-drowsy-surface rounded-2xl p-6 w-full max-w-md"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h2 className="text-drowsy-text-primary text-xl font-normal mb-6 opacity-80">
            Settings
          </h2>

          {loading ? (
            <div className="py-8 text-center text-drowsy-text-secondary animate-slow-pulse">
              Loading...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Voice */}
              <div>
                <label className="block text-drowsy-text-secondary text-sm mb-2">
                  Storyteller voice
                </label>
                <select
                  value={settings.voice}
                  onChange={(e) => handleChange('voice', e.target.value)}
                  className="w-full bg-drowsy-bg-secondary text-drowsy-text-primary p-3 rounded-lg border border-drowsy-text-secondary/20 focus:border-drowsy-accent outline-none transition-colors"
                >
                  {VOICE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ambient Sound */}
              <div>
                <label className="block text-drowsy-text-secondary text-sm mb-2">
                  After-story ambient sound
                </label>
                <select
                  value={settings.ambientSound}
                  onChange={(e) => handleChange('ambientSound', e.target.value)}
                  className="w-full bg-drowsy-bg-secondary text-drowsy-text-primary p-3 rounded-lg border border-drowsy-text-secondary/20 focus:border-drowsy-accent outline-none transition-colors"
                >
                  {AMBIENT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ambient Duration */}
              <div>
                <label className="block text-drowsy-text-secondary text-sm mb-2">
                  Ambient duration
                </label>
                <div className="flex gap-2">
                  {DURATION_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => handleChange('ambientDuration', opt.value)}
                      className={`flex-1 py-3 px-4 rounded-lg text-sm transition-all duration-300 ${
                        settings.ambientDuration === opt.value
                          ? 'bg-drowsy-accent/30 text-drowsy-text-primary'
                          : 'bg-drowsy-bg-secondary text-drowsy-text-secondary hover:bg-drowsy-bg-secondary/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset to Defaults */}
              <div className="pt-2">
                <button
                  onClick={handleResetToDefaults}
                  disabled={saving}
                  className="w-full py-2 text-drowsy-text-secondary/60 text-sm hover:text-drowsy-text-secondary transition-colors disabled:opacity-50"
                >
                  Reset to defaults
                </button>
              </div>

              {/* Error message */}
              {error && (
                <p className="text-red-400/70 text-sm">{error}</p>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 px-4 rounded-lg bg-drowsy-bg-secondary text-drowsy-text-secondary hover:bg-drowsy-bg-secondary/80 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  className="flex-1 py-3 px-4 rounded-lg bg-drowsy-accent/40 text-drowsy-text-primary hover:bg-drowsy-accent/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default SettingsModal;
