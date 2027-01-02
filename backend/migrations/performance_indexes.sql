-- =====================================================================
-- Journal Management Platform - Optional Performance Index Migration
-- =====================================================================
-- Additive only: creates indexes; never deletes records, tables, columns
-- or existing indexes. NOT executed automatically during backend startup.
-- Enable automatic opt-in only by explicitly setting
-- ENABLE_PERFORMANCE_INDEX_MIGRATION=true (default: false).
--
-- BEFORE RUNNING ON PRODUCTION TiDB, run this read-only check:
--
-- SELECT table_name, index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns
-- FROM information_schema.statistics
-- WHERE table_schema = DATABASE()
--   AND table_name IN ('journals','volumes','issues','articles','article_authors',
--                      'article_documents','editorial_board','journal_menus',
--                      'submissions','contact_messages','editor_applications')
-- GROUP BY table_name, index_name
-- ORDER BY table_name, index_name;
--
-- Skip any statement whose target columns are already covered by an
-- equivalent existing index. In schemas created by initDb.js, foreign-key
-- indexes may already cover these 3 single-column targets:
--   idx_issues_volume            <-> fk_issues_volume (volume_id)
--   idx_articles_issue           <-> fk_articles_issue (issue_id)
--   idx_article_documents_article <-> fk_article_docs_article (article_id)
-- =====================================================================

CREATE INDEX `idx_journals_status_order` ON `journals` (`status`, `display_order`);
CREATE INDEX `idx_volumes_journal_year` ON `volumes` (`journal_id`, `year`);
CREATE INDEX `idx_issues_journal_volume` ON `issues` (`journal_id`, `volume_id`);
CREATE INDEX `idx_issues_volume` ON `issues` (`volume_id`);
CREATE INDEX `idx_articles_journal_issue_status` ON `articles` (`journal_id`, `issue_id`, `status`);
CREATE INDEX `idx_articles_issue` ON `articles` (`issue_id`);
CREATE INDEX `idx_article_authors_article` ON `article_authors` (`article_id`, `sort_order`);
CREATE INDEX `idx_article_documents_article` ON `article_documents` (`article_id`);
CREATE INDEX `idx_editorial_board_journal_active` ON `editorial_board` (`journal_id`, `is_active`, `display_order`);
CREATE INDEX `idx_journal_menus_journal_visible` ON `journal_menus` (`journal_id`, `is_visible`, `status`, `sort_order`);
CREATE INDEX `idx_submissions_journal_status` ON `submissions` (`journal_id`, `status`, `id`);
CREATE INDEX `idx_contact_messages_status` ON `contact_messages` (`status`, `id`);
CREATE INDEX `idx_editor_applications_status` ON `editor_applications` (`status`, `id`);
