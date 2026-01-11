import { useState } from 'react';
import { SessionProvider } from './context/SessionContext';
import HomeScreen from './pages/HomeScreen';
import VoiceSession from './pages/VoiceSession';
import SettingsModal from './components/SettingsModal';

function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [showSettings, setShowSettings] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const handleStartSession = (profile = null) => {
    setSelectedProfile(profile);
    setCurrentScreen('session');
  };

  const handleEndSession = () => {
    setCurrentScreen('home');
    setSelectedProfile(null);
  };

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
