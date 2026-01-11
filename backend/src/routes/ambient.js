import { Router } from 'express';
import { createReadStream, existsSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const router = Router();
const __dirname = dirname(fileURLToPath(import.meta.url));
const audioDir = join(__dirname, '../../audio');

const AMBIENT_TYPES = ['rain', 'ocean', 'forest', 'white_noise'];

// Get ambient sound stream
router.get('/:type', (req, res, next) => {
  try {
    const { type } = req.params;

    if (!AMBIENT_TYPES.includes(type)) {
      return res.status(400).json({
        error: `Invalid ambient type. Must be one of: ${AMBIENT_TYPES.join(', ')}`
      });
    }

    const audioPath = join(audioDir, `${type}.mp3`);

    if (!existsSync(audioPath)) {
      return res.status(404).json({
        error: `Ambient sound file not found: ${type}. Please add ${type}.mp3 to the audio folder.`
      });
    }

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
      available: existsSync(audioPath)
    };
  });

  res.json(available);
});

export default router;
