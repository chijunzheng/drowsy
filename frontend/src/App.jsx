import { useState, useEffect } from 'react';
import { SessionProvider } from './context/SessionContext';
import HomeScreen from './pages/HomeScreen';
import VoiceSession from './pages/VoiceSession';
import SettingsModal from './components/SettingsModal';

// Simple 404 component
function NotFound() {
  return (
    <div className="w-full h-full bg-drowsy-bg-primary flex flex-col items-center justify-center text-drowsy-text-primary">
      <h1 className="text-4xl font-light mb-4 opacity-70">404</h1>
      <p className="text-lg opacity-50 mb-8">Page not found</p>
      <button
        onClick={() => window.location.href = '/'}
        className="px-6 py-2 bg-drowsy-surface rounded-full text-drowsy-text-secondary hover:text-drowsy-text-primary transition-colors duration-500"
      >
        Return home
      </button>
    </div>
  );
}

function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [showSettings, setShowSettings] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [is404, setIs404] = useState(false);

  // Check for valid routes on mount
  useEffect(() => {
    const path = window.location.pathname;
    if (path !== '/' && path !== '') {
      setIs404(true);
    }
  }, []);

  const handleStartSession = (profile = null) => {
    setSelectedProfile(profile);
    setCurrentScreen('session');
  };

  const handleEndSession = () => {
    setCurrentScreen('home');
    setSelectedProfile(null);
  };

  // Show 404 for invalid routes
  if (is404) {
    return (
      <div className="w-full h-full bg-drowsy-bg-primary overflow-hidden">
        <NotFound />
      </div>
    );
  }

  return (
    <SessionProvider>
      <div className="w-full h-full bg-drowsy-bg-primary overflow-hidden">
        {currentScreen === 'home' && (
          <HomeScreen
            onStartSession={handleStartSession}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {currentScreen === 'session' && (
          <VoiceSession
            profile={selectedProfile}
            onEnd={handleEndSession}
          />
        )}

        {showSettings && (
          <SettingsModal onClose={() => setShowSettings(false)} />
        )}
      </div>
    </SessionProvider>
  );
}

export default App;
