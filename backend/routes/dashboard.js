const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const q = async (sql) => (await pool.query(sql))[0][0].count;
    const stats = {
      totalJournals: await q('SELECT COUNT(*) AS count FROM journals'),
      activeJournals: await q("SELECT COUNT(*) AS count FROM journals WHERE status = 'active'"),
      totalVolumes: await q('SELECT COUNT(*) AS count FROM volumes'),
      totalIssues: await q('SELECT COUNT(*) AS count FROM issues'),
      totalArticles: await q('SELECT COUNT(*) AS count FROM articles'),
      pendingSubmissions: await q("SELECT COUNT(*) AS count FROM submissions WHERE status = 'Pending'"),
      pendingEditorApplications: await q("SELECT COUNT(*) AS count FROM editor_applications WHERE status = 'Pending'"),
      unreadMessages: await q("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'New'"),
      totalReviewers: await q('SELECT COUNT(*) AS count FROM reviewers'),
      pendingReviewAssignments: await q("SELECT COUNT(*) AS count FROM review_assignments WHERE review_status = 'Assigned'"),
    };
    const [recentActivities] = await pool.query(
      `SELECT al.*, a.name AS admin_name FROM activity_logs al
       LEFT JOIN admins a ON a.id = al.admin_id ORDER BY al.id DESC LIMIT 10`
    );
    const [recentSubmissions] = await pool.query(
      'SELECT s.id, s.reference_number, s.article_title, s.author_name, s.status, s.created_at FROM submissions s ORDER BY s.id DESC LIMIT 5'
    );
    res.json({ stats, recentActivities, recentSubmissions });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Failed to load dashboard' });
  }
});

module.exports = router;
