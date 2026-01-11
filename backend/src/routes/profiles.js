import { Router } from 'express';
import { getDatabase } from '../services/database.js';

const router = Router();
const MAX_PROFILES = 3;

// Get all profiles
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const profiles = db.prepare('SELECT * FROM profiles ORDER BY updated_at DESC').all();
    res.json(profiles);
  } catch (error) {
    next(error);
  }
});

// Get single profile
router.get('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
});

// Create profile
router.post('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const { name, companion_name, companion_type, last_theme } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    // Check profile count
    const count = db.prepare('SELECT COUNT(*) as count FROM profiles').get().count;
    if (count >= MAX_PROFILES) {
      return res.status(400).json({
        error: `Maximum of ${MAX_PROFILES} profiles allowed. Please delete an existing profile.`
      });
    }

    const result = db.prepare(`
      INSERT INTO profiles (name, companion_name, companion_type, last_theme)
      VALUES (?, ?, ?, ?)
    `).run(name.trim(), companion_name || null, companion_type || null, last_theme || null);

    const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json(profile);
  } catch (error) {
    next(error);
  }
});

// Update profile
router.put('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const { name, companion_name, companion_type, last_theme } = req.body;

    const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    db.prepare(`
      UPDATE profiles
      SET name = COALESCE(?, name),
          companion_name = COALESCE(?, companion_name),
          companion_type = COALESCE(?, companion_type),
          last_theme = COALESCE(?, last_theme),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, companion_name, companion_type, last_theme, req.params.id);

    const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);

    res.json(profile);
  } catch (error) {
    next(error);
  }
});

// Delete profile
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDatabase();

    const existing = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    // Delete associated sessions first
    db.prepare('DELETE FROM sessions WHERE profile_id = ?').run(req.params.id);

    // Delete profile
    db.prepare('DELETE FROM profiles WHERE id = ?').run(req.params.id);

    res.json({ success: true, deleted: existing });
  } catch (error) {
    next(error);
  }
});

export default router;
