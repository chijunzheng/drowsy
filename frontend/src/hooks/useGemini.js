import { useState, useCallback } from 'react';
import axios from 'axios';

export function useGemini() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendMessage = useCallback(async (message, phase, context, action) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.post('/api/chat', {
        message,
        phase,
        context,
        action
      });

      setIsLoading(false);
      return response.data.response;
    } catch (err) {
      console.error('Gemini API error:', err);
      setError(err.response?.data?.error || 'Failed to get response');
      setIsLoading(false);
      return null;
    }
  }, []);

  return {
    sendMessage,
    isLoading,
    error
  };
}

export default useGemini;
