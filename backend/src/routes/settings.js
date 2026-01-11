import { Router } from 'express';
import { getDatabase } from '../services/database.js';

const router = Router();

const VALID_KEYS = ['voice', 'ambientSound', 'ambientDuration'];
const VALID_AMBIENT_SOUNDS = ['rain', 'ocean', 'forest', 'white_noise'];
const VALID_DURATIONS = [5, 10, 15];

// Get all settings
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const rows = db.prepare('SELECT key, value FROM settings').all();

    const settings = {};
    for (const row of rows) {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    }

    // Ensure defaults
    settings.voice = settings.voice || 'sarah';
    settings.ambientSound = settings.ambientSound || 'rain';
    settings.ambientDuration = settings.ambientDuration || 10;

    res.json(settings);
  } catch (error) {
    next(error);
  }
});

// Update settings
router.put('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const updates = req.body;
    const errors = [];

    // Validate
    if (updates.ambientSound && !VALID_AMBIENT_SOUNDS.includes(updates.ambientSound)) {
      errors.push(`ambientSound must be one of: ${VALID_AMBIENT_SOUNDS.join(', ')}`);
    }

    if (updates.ambientDuration !== undefined) {
      const duration = Number(updates.ambientDuration);
      if (!VALID_DURATIONS.includes(duration)) {
        errors.push(`ambientDuration must be one of: ${VALID_DURATIONS.join(', ')}`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Update each valid key
    const updateStmt = db.prepare(`
      INSERT INTO settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = CURRENT_TIMESTAMP
    `);

    for (const [key, value] of Object.entries(updates)) {
      if (VALID_KEYS.includes(key)) {
        updateStmt.run(key, JSON.stringify(value));
      }
    }

    // Return updated settings
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    for (const row of rows) {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    }

    res.json(settings);
  } catch (error) {
    next(error);
  }
});

export default router;
