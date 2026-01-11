import { Router } from 'express';
import { synthesizeSpeech } from '../services/tts.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { text, speed = 1.0 } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    const result = await synthesizeSpeech(text, speed);

    if (result.fallback) {
      // Indicate to frontend to use browser TTS
      return res.json({ fallback: true, text });
    }

    res.set('Content-Type', result.contentType);

    // Stream the audio response
    const reader = result.stream.getReader();

    async function pump() {
      const { done, value } = await reader.read();
      if (done) {
        res.end();
        return;
      }
      res.write(value);
      return pump();
    }

    await pump();
  } catch (error) {
    next(error);
  }
});

export default router;
