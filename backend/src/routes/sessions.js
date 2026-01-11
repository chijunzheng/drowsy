import { Router } from 'express';
import { getDatabase } from '../services/database.js';

const router = Router();

// Get all sessions (optionally filtered by profile)
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const { profileId } = req.query;

    let query = 'SELECT * FROM sessions';
    let params = [];

    if (profileId) {
      query += ' WHERE profile_id = ?';
      params.push(profileId);
    }

    query += ' ORDER BY created_at DESC';

    const sessions = db.prepare(query).all(...params);
    res.json(sessions);
  } catch (error) {
    next(error);
  }
});

// Get single session
router.get('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    next(error);
  }
});

// Create session
router.post('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const {
      profile_id,
      child_name,
      companion_name,
      companion_type,
      theme,
      started_at
    } = req.body;

    if (!child_name) {
      return res.status(400).json({ error: 'child_name is required' });
    }

    const result = db.prepare(`
      INSERT INTO sessions (profile_id, child_name, companion_name, companion_type, theme, started_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      profile_id || null,
      child_name,
      companion_name || null,
      companion_type || null,
      theme || null,
      started_at || new Date().toISOString()
    );

    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

// Update session (for ending)
router.put('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const {
      ended_at,
      duration_seconds,
      time_to_sleep_seconds,
      completed_normally
    } = req.body;

    const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Session not found' });
    }

    db.prepare(`
      UPDATE sessions
      SET ended_at = COALESCE(?, ended_at),
          duration_seconds = COALESCE(?, duration_seconds),
          time_to_sleep_seconds = COALESCE(?, time_to_sleep_seconds),
          completed_normally = COALESCE(?, completed_normally)
      WHERE id = ?
    `).run(ended_at, duration_seconds, time_to_sleep_seconds, completed_normally ? 1 : 0, req.params.id);

    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);

    res.json(session);
  } catch (error) {
    next(error);
  }
});

// Delete session
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDatabase();

    const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Session not found' });
    }

    db.prepare('DELETE FROM sessions WHERE id = ?').run(req.params.id);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
