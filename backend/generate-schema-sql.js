/* Generates database/setup.sql from the authoritative schema in utils/initDb.js */
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'utils', 'initDb.js'), 'utf8');
const block = src.match(/const statements = \[([\s\S]*?)\n  \];/);
if (!block) throw new Error('Could not locate statements block');
const sqls = [...block[1].matchAll(/`(CREATE TABLE IF NOT EXISTS [\s\S]*?)`/g)].map((m) => m[1] + ';');
const sql = [
  '-- S3-PRZ Journal Publishing Platform — MySQL schema',
  '-- The backend also creates the database and tables automatically on start (node server.js).',
  '-- Use this script only if you prefer to initialize the schema manually via phpMyAdmin / MySQL CLI.',
  '',
  "CREATE DATABASE IF NOT EXISTS `s3prz_journal_platform` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
  'USE `s3prz_journal_platform`;',
  '',
  ...sqls.map((s) => s + '\n'),
].join('\n');

const outDir = path.join(__dirname, '..', 'database');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'setup.sql'), sql, 'utf8');
console.log(`Generated database/setup.sql (${sqls.length} tables)`);
