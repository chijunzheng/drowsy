import { GoogleGenerativeAI } from '@google/generative-ai';

// Convert raw PCM audio to WAV format
function pcmToWav(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmBuffer.length;
  const headerSize = 44;
  const fileSize = headerSize + dataSize - 8;

  const wavBuffer = Buffer.alloc(headerSize + dataSize);

  // RIFF header
  wavBuffer.write('RIFF', 0);
  wavBuffer.writeUInt32LE(fileSize, 4);
  wavBuffer.write('WAVE', 8);

  // fmt subchunk
  wavBuffer.write('fmt ', 12);
  wavBuffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  wavBuffer.writeUInt16LE(1, 20);  // AudioFormat (1 for PCM)
  wavBuffer.writeUInt16LE(numChannels, 22);
  wavBuffer.writeUInt32LE(sampleRate, 24);
  wavBuffer.writeUInt32LE(byteRate, 28);
  wavBuffer.writeUInt16LE(blockAlign, 32);
  wavBuffer.writeUInt16LE(bitsPerSample, 34);

  // data subchunk
  wavBuffer.write('data', 36);
  wavBuffer.writeUInt32LE(dataSize, 40);

  // Copy PCM data
  pcmBuffer.copy(wavBuffer, 44);

  return wavBuffer;
}

// TTS Configuration by phase - uses "Director's Notes" style prompting
const TTS_CONFIGS = {
  gathering: {
    voice: 'Kore',  // Warm, nurturing voice
    prompt: (text) => `# AUDIO PROFILE: Drowsy - The Bedtime Storyteller

### DIRECTOR'S NOTES
Style: Warm and nurturing, like a loving parent at bedtime. Gentle vocal smile - kind and inviting. Unhurried, patient, never rushed.
Pacing: Slow, relaxed conversational pace with natural pauses between sentences. Let words breathe.
Tone: Soft volume, never loud. Warm resonance, comforting. Slightly lower pitch for calm.

#### TRANSCRIPT
${text}`
  },
  adventure: {
    voice: 'Kore',  // Continue warm voice
    prompt: (text) => `# AUDIO PROFILE: Drowsy - The Bedtime Storyteller

### DIRECTOR'S NOTES
Style: Gentle storyteller warmth - painting pictures with words. Soft and dreamy. Everything feels peaceful.
Pacing: Slower than normal speech. Longer pauses between sentences. Words flow like honey - smooth and unhurried.
Tone: Softer, lulling, rhythmic quality. Almost like sharing a secret.

#### TRANSCRIPT
${text}`
  },
  settling: {
    voice: 'Kore',  // Soft, whisper-like voice
    prompt: (text) => `# AUDIO PROFILE: Drowsy - The Bedtime Storyteller

### DIRECTOR'S NOTES
Style: Hypnotic, almost meditative quality. Words become sensory - describing warmth, softness, heaviness.
Pacing: Very slow. Long pauses between sentences. Each word given time to land.
Tone: Near-whisper softness. Breathy quality. Volume decreasing gradually.

#### TRANSCRIPT
${text}`
  },
  ambient: {
    voice: 'Kore',  // Breathy, ethereal voice
    prompt: (text) => `# AUDIO PROFILE: Drowsy - The Bedtime Storyteller

### DIRECTOR'S NOTES
Style: Barely there - like thoughts drifting. Repetitive, cyclical phrases. Verbal white noise with thin narrative thread.
Pacing: Extremely slow. Very long pauses between phrases. Words almost float.
Tone: Whisper. Breathy and ethereal. Fading volume.

#### TRANSCRIPT
${text}`
  },
  ending: {
    voice: 'Kore',  // Soft goodbye voice
    prompt: (text) => `# AUDIO PROFILE: Drowsy - The Bedtime Storyteller

### DIRECTOR'S NOTES
Style: The softest goodbye. Pure love and warmth. Closing ritual - same every night.
Pacing: Slowest possible while remaining intelligible. Long pauses between each word.
Tone: Whisper. Full of tenderness. Fading to silence.

#### TRANSCRIPT
${text}`
  }
};

let genAI;
let useMockMode = false;

function isValidApiKey(key) {
  return key && key.length > 20 && !key.includes('your_') && !key.includes('_here');
}

function getGenAI() {
  if (!genAI && !useMockMode) {
    if (!isValidApiKey(process.env.GEMINI_API_KEY)) {
      console.log('GEMINI_API_KEY not configured for TTS - using browser TTS fallback');
      useMockMode = true;
      return null;
    }
    try {
      genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    } catch (error) {
      console.log('Failed to initialize Gemini for TTS:', error.message);
      useMockMode = true;
      return null;
    }
  }
  return genAI;
}

export async function synthesizeSpeech(text, phase = 'gathering') {
  const ai = getGenAI();

  if (!ai || useMockMode) {
    return { fallback: true };
  }

  const config = TTS_CONFIGS[phase] || TTS_CONFIGS.gathering;

  try {
    const model = ai.getGenerativeModel({
      model: 'gemini-2.5-flash-preview-tts',
    });

    const result = await model.generateContent({
      contents: [{
        role: 'user',
        parts: [{ text: config.prompt(text) }]
      }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: config.voice
            }
          }
        }
      }
    });

    const response = result.response;

    // Extract audio data from response
    if (response.candidates &&
        response.candidates[0] &&
        response.candidates[0].content &&
        response.candidates[0].content.parts &&
        response.candidates[0].content.parts[0] &&
        response.candidates[0].content.parts[0].inlineData) {

      const audioData = response.candidates[0].content.parts[0].inlineData.data;
      const mimeType = response.candidates[0].content.parts[0].inlineData.mimeType || 'audio/wav';
      const pcmBuffer = Buffer.from(audioData, 'base64');

      // Convert PCM to WAV if needed (Gemini returns audio/L16 which is raw PCM)
      if (mimeType.includes('L16') || mimeType.includes('pcm')) {
        const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
        return {
          audioBuffer: wavBuffer,
          contentType: 'audio/wav'
        };
      }

      return {
        audioBuffer: pcmBuffer,
        contentType: mimeType
      };
    }

    console.error('Unexpected Gemini TTS response structure:', JSON.stringify(response, null, 2));
    return { fallback: true };

  } catch (error) {
    console.error('Gemini TTS error:', error.message);

    // Check for specific error types
    if (error.message?.includes('not found') || error.message?.includes('404')) {
      console.log('Gemini TTS model not available - using browser TTS fallback');
    }

    return { fallback: true };
  }
}

export default { synthesizeSpeech };
