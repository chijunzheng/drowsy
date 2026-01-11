const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1/text-to-speech';
const VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah voice

export async function synthesizeSpeech(text, speed = 1.0) {
  if (!process.env.ELEVENLABS_API_KEY) {
    // Return fallback indicator - frontend will use browser TTS
    return { fallback: true };
  }

  try {
    const response = await fetch(`${ELEVENLABS_API_URL}/${VOICE_ID}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': process.env.ELEVENLABS_API_KEY
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.8,
          similarity_boost: 0.75,
          speed: speed
        }
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('ElevenLabs API error:', error);
      return { fallback: true };
    }

    return {
      stream: response.body,
      contentType: 'audio/mpeg'
    };
  } catch (error) {
    console.error('TTS error:', error);
    return { fallback: true };
  }
}

export default { synthesizeSpeech };
