const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const pool = new Pool();

// POST /api/users - create a simple user (no auth)
router.post('/', async (req, res) => {
  const { name, email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });
  try {
    const result = await pool.query('INSERT INTO users(name,email,created_at) VALUES($1,$2,NOW()) RETURNING id', [name, email]);
    res.status(201).json({ id: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT id,name,email,created_at FROM users WHERE id=$1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;
