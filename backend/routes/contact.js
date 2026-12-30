const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.name || !b.email || !b.message) return res.status(400).json({ message: 'Name, email and message are required' });
    await getPool().query(
      'INSERT INTO contact_messages (name, email, subject, message, journal_id) VALUES (?,?,?,?,?)',
      [b.name, b.email, b.subject || '', b.message, b.journal_id || null]
    );
    res.status(201).json({ message: 'Your message has been sent successfully' });
  } catch (err) {
    console.error('Contact error:', err);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

router.get('/', authRequired, async (req, res) => {
  try {
    const cond = req.query.journal_id ? 'WHERE journal_id = ?' : '';
    const params = req.query.journal_id ? [Number(req.query.journal_id)] : [];
    const [rows] = await getPool().query(`SELECT * FROM contact_messages ${cond} ORDER BY id DESC`, params);
    res.json(rows);
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const [ex] = await getPool().query('SELECT * FROM contact_messages WHERE id = ?', [Number(req.params.id)]);
    if (!ex.length) return res.status(404).json({ message: 'Message not found' });
    await getPool().query('UPDATE contact_messages SET status = ? WHERE id = ?', [req.body.status || ex[0].status, Number(req.params.id)]);
    res.json({ message: 'Message status updated' });
  } catch (err) {
    console.error('Update message error:', err);
    res.status(500).json({ message: 'Failed to update message' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM contact_messages WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Message deleted' });
  } catch (err) {
    console.error('Delete message error:', err);
    res.status(500).json({ message: 'Failed to delete message' });
  }
});

module.exports = router;
