const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const count = async (sql, params = []) => (await pool.query(sql, params))[0][0].count;
    const [
      totalJournals,
      activeJournals,
      totalVolumes,
      totalIssues,
      totalArticles,
      pendingSubmissions,
      pendingEditorApplications,
      unreadMessages,
      totalReviewers,
      pendingReviewAssignments,
      [recentActivities],
      [recentSubmissions],
    ] = await Promise.all([
      count('SELECT COUNT(*) AS count FROM journals'),
      count("SELECT COUNT(*) AS count FROM journals WHERE status = 'active'"),
      count('SELECT COUNT(*) AS count FROM volumes'),
      count('SELECT COUNT(*) AS count FROM issues'),
      count('SELECT COUNT(*) AS count FROM articles'),
      count("SELECT COUNT(*) AS count FROM submissions WHERE status = 'Pending'"),
      count("SELECT COUNT(*) AS count FROM editor_applications WHERE status = 'Pending'"),
      count("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'New'"),
      count('SELECT COUNT(*) AS count FROM reviewers'),
      count("SELECT COUNT(*) AS count FROM review_assignments WHERE review_status = 'Assigned'"),
      pool.query(
        `SELECT al.*, a.name AS admin_name FROM activity_logs al
         LEFT JOIN admins a ON a.id = al.admin_id ORDER BY al.id DESC LIMIT 10`
      ),
      pool.query(
        'SELECT s.id, s.reference_number, s.article_title, s.author_name, s.status, s.created_at FROM submissions s ORDER BY s.id DESC LIMIT 5'
      ),
    ]);

    const stats = {
      totalJournals,
      activeJournals,
      totalVolumes,
      totalIssues,
      totalArticles,
      pendingSubmissions,
      pendingEditorApplications,
      unreadMessages,
      totalReviewers,
      pendingReviewAssignments,
    };
    res.json({ stats, recentActivities, recentSubmissions });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Failed to load dashboard' });
  }
});

module.exports = router;
