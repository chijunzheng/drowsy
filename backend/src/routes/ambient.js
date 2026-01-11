import { Router } from 'express';
import { createReadStream, existsSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const router = Router();
const __dirname = dirname(fileURLToPath(import.meta.url));
const audioDir = join(__dirname, '../../audio');

const AMBIENT_TYPES = ['rain', 'ocean', 'forest', 'white_noise'];

/**
 * Generate procedural WAV audio data for ambient sounds
 * Creates a simple noise-based audio stream
 */
function generateProceduralAudio(type, durationSeconds = 30) {
  const sampleRate = 22050; // Lower sample rate for smaller file size
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = sampleRate * durationSeconds;

  // Calculate sizes
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const headerSize = 44;
  const fileSize = headerSize + dataSize;

  // Create buffer
  const buffer = Buffer.alloc(fileSize);

  // Write WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(fileSize - 8, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // fmt chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28); // byte rate
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32); // block align
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Generate audio samples based on type
  let offset = headerSize;

  for (let i = 0; i < numSamples; i++) {
    let sample = 0;
    const t = i / sampleRate;

    switch (type) {
      case 'rain':
        // Rain: high-frequency filtered noise with occasional drops
        sample = (Math.random() * 2 - 1) * 0.3;
        // Add occasional "drop" sounds
        if (Math.random() < 0.001) {
          sample += Math.sin(t * 1000 * Math.PI) * 0.5 * Math.exp(-((i % 1000) / 200));
        }
        // Low-pass filter simulation (simple averaging)
        sample = sample * 0.7;
        break;

      case 'ocean':
        // Ocean: low-frequency modulated noise
        const waveFreq = 0.1; // Wave cycle frequency
        const waveMod = Math.sin(t * waveFreq * 2 * Math.PI) * 0.5 + 0.5;
        sample = (Math.random() * 2 - 1) * 0.4 * waveMod;
        // Add low rumble
        sample += Math.sin(t * 20 * Math.PI) * 0.1 * waveMod;
        break;

      case 'forest':
        // Forest: quiet noise with occasional bird-like sounds
        sample = (Math.random() * 2 - 1) * 0.15;
        // Wind modulation
        const windMod = Math.sin(t * 0.2 * Math.PI) * 0.3 + 0.7;
        sample *= windMod;
        // Occasional cricket-like sounds
        if (Math.random() < 0.0001) {
          sample += Math.sin(t * 4000 * Math.PI) * 0.3;
        }
        break;

      case 'white_noise':
      default:
        // Pure white noise, slightly filtered
        sample = (Math.random() * 2 - 1) * 0.25;
        break;
    }

    // Clamp and convert to 16-bit integer
    sample = Math.max(-1, Math.min(1, sample));
    const intSample = Math.round(sample * 32767);
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }

  return buffer;
}

// Get ambient sound stream
router.get('/:type', (req, res, next) => {
  try {
    const { type } = req.params;

    if (!AMBIENT_TYPES.includes(type)) {
      return res.status(400).json({
        error: `Invalid ambient type. Must be one of: ${AMBIENT_TYPES.join(', ')}`
      });
    }

    // First check for static audio file
    const audioPath = join(audioDir, `${type}.mp3`);

    if (existsSync(audioPath)) {
      // Serve static file if available
      const stat = statSync(audioPath);

      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': stat.size,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=86400'
      });

      // Handle range requests for audio seeking
      const range = req.headers.range;
      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
        const chunkSize = end - start + 1;

        res.status(206).set({
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Content-Length': chunkSize
        });

        createReadStream(audioPath, { start, end }).pipe(res);
      } else {
        createReadStream(audioPath).pipe(res);
      }
    } else {
      // Generate procedural audio
      const durationSeconds = 30; // 30 second loop
      const audioBuffer = generateProceduralAudio(type, durationSeconds);

      res.set({
        'Content-Type': 'audio/wav',
        'Content-Length': audioBuffer.length,
        'Cache-Control': 'public, max-age=3600'
      });

      res.send(audioBuffer);
    }
  } catch (error) {
    next(error);
  }
});

// List available ambient sounds
router.get('/', (req, res) => {
  const available = AMBIENT_TYPES.map(type => {
    const audioPath = join(audioDir, `${type}.mp3`);
    return {
      type,
      available: true, // Now always available due to procedural generation
      hasStaticFile: existsSync(audioPath)
    };
  });

  res.json(available);
});

export default router;
