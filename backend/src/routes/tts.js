import { Router } from 'express';
import { synthesizeSpeech } from '../services/tts.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { text, phase = 'gathering' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }

    const result = await synthesizeSpeech(text, phase);

    if (result.fallback) {
      // Indicate to frontend to use browser TTS
      return res.json({ fallback: true, text });
    }

    // Send the audio buffer directly
    res.set('Content-Type', result.contentType);
    res.send(result.audioBuffer);

  } catch (error) {
    next(error);
  }
});

export default router;
