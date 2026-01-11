import { Router } from 'express';
import { generateResponse } from '../services/gemini.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { message, phase, context, action, profileId } = req.body;

    if (!phase || !action) {
      return res.status(400).json({ error: 'phase and action are required' });
    }

    const response = await generateResponse(
      message || '',
      phase,
      context || {},
      action
    );

    res.json({ response });
  } catch (error) {
    if (error.message === 'GEMINI_API_KEY not configured') {
      return res.status(503).json({ error: 'AI service not configured' });
    }
    next(error);
  }
});

export default router;
