const { makeSlug } = require('./helpers');

// Default pages and right-side sidebar menu initialized independently for every new journal.
// Content is generated from the journal's own details (never shared/hardcoded IJCTM content).
const DEFAULT_PAGES = (j) => {
  const name = j.full_name || 'this journal';
  const short = j.short_name || name;
  const email = j.contact_email || '';
  const emailLine = email ? ` For queries, please contact <a href="mailto:${email}">${email}</a>.` : '';
  return [
    ['home', 'Journal Home', `<h2>Welcome to ${name}</h2><p>${j.short_description || `${name} is a peer-reviewed academic journal.`}</p>`],
    ['aims-scope', 'Aims and Scope', `<h2>Aims and Scope</h2><p>The ${short} aims to publish original, high-quality research in ${j.subject_area || 'its designated disciplinary area'}. Contributions from researchers, academicians, and practitioners are welcome.${emailLine}</p>`],
    ['author-guidelines', 'Author Guidelines', `<h2>Author Guidelines</h2><p>Authors submitting to ${name} are requested to prepare original, unpublished manuscripts in clear academic English, including title, abstract, keywords, main text, and references. All submissions are subject to peer review.${emailLine}</p>`],
    ['reviewer-guidelines', 'Reviewer Guidelines', `<h2>Reviewer Guidelines</h2><p>Reviewers for ${name} are expected to provide objective, constructive, and confidential feedback within the stipulated review deadline.${emailLine}</p>`],
    ['editor-guidelines', 'Editor Guidelines', `<h2>Editor Guidelines</h2><p>Editors of ${name} ensure a fair, transparent, and ethical peer-review process and base editorial decisions on scholarly merit.${emailLine}</p>`],
    ['ethical-principles', 'Ethical Principles and Publication Policy', `<h2>Ethical Principles and Publication Policy</h2><p>${name} follows recognised publication ethics standards. Plagiarism, data fabrication, duplicate publication, and unethical authorship practices are not accepted.${emailLine}</p>`],
    ['open-access-policy', 'Open Access Policy', `<h2>Open Access Policy</h2><p>Content published in ${name} is made freely available to readers worldwide to support open scholarly communication.${emailLine}</p>`],
    ['plagiarism-policy', 'Plagiarism Policy', `<h2>Plagiarism Policy</h2><p>All manuscripts submitted to ${name} are screened for similarity. Submissions with significant unattributed overlap are returned or rejected.${emailLine}</p>`],
    ['apc', 'Article Processing Charges', `<h2>Article Processing Charges</h2><p>For information regarding article processing charges for ${name}, please contact the editorial office.${emailLine}</p>`],
    ['indexing', 'Indexing', `<h2>Indexing</h2><p>Indexing and abstracting information for ${name} will be updated as the journal is included in recognised databases.${emailLine}</p>`],
    ['contact', 'Contact Us', `<h2>Contact Us</h2><p>For editorial queries regarding ${name}, please write to the editorial office.${emailLine}</p>`],
    ['policies', 'Policies', `<h2>Journal Policies</h2>
<h3>About Our Policies</h3>
<p>The journal is committed to maintaining high standards of academic quality, publication integrity, transparency, and ethical research practices. The journal follows established scholarly publishing principles to ensure fairness, confidentiality, originality, and accountability throughout the publication process.</p>
<p>These policies define the responsibilities of authors, reviewers, editors, and other participants involved in the publication process. All contributors are expected to understand and follow the journal's policies before submitting or reviewing a manuscript.</p>
<h3>1. Ethical Principles and Publication Policy</h3>
<p>The journal is committed to promoting ethical research and responsible scholarly publishing. Authors must ensure that submitted manuscripts represent original research, contain accurate information, and follow appropriate ethical standards.</p>
<p>The journal does not tolerate plagiarism, data fabrication, data falsification, duplicate publication, or other forms of research misconduct. All reported ethical concerns are subject to editorial examination and appropriate action.</p>
<h3>2. Open Access Policy</h3>
<p>The journal follows an open access publishing approach to support the wider availability and dissemination of scholarly research.</p>
<p>Published articles are made available to readers without subscription barriers. The journal supports the sharing and reuse of academic work under the applicable Creative Commons licensing terms.</p>
<p>The journal's open access and licensing conditions are explained in detail in its Open Access Policy.</p>
<h3>3. Plagiarism Policy</h3>
<p>The journal considers originality an essential requirement for academic publication. All submitted manuscripts may be examined using plagiarism detection tools to identify copied content, inappropriate paraphrasing, duplicate publication, and other forms of unacceptable text reuse.</p>
<p>Authors are responsible for ensuring that all borrowed ideas, quotations, figures, tables, and other materials are properly acknowledged and cited.</p>
<p>Manuscripts that violate the journal's originality requirements may be rejected or subjected to further editorial action.</p>
<h3>4. Peer Review Policy</h3>
<p>The journal follows a peer-review process to evaluate the academic quality, originality, relevance, and technical contribution of submitted manuscripts.</p>
<p>Manuscripts are assessed by the editorial team and may be sent to qualified reviewers with relevant subject expertise. Reviewers are expected to provide objective, confidential, and constructive feedback.</p>
<p>Editorial decisions are based on the quality of the manuscript, reviewer comments, and the journal's publication standards.</p>
<h3>5. Authorship and Contribution Policy</h3>
<p>All listed authors must have made meaningful academic or technical contributions to the submitted research. Authors should take responsibility for the accuracy and integrity of their contributions.</p>
<p>The corresponding author is responsible for ensuring that all authors have approved the final manuscript and agreed to its submission to the journal.</p>
<p>Any changes to authorship after submission must be communicated to the editorial team with appropriate justification and agreement from the relevant authors.</p>
<h3>6. Conflict of Interest Policy</h3>
<p>Authors, reviewers, and editors must disclose any financial, professional, personal, or institutional relationships that could influence, or appear to influence, the research or editorial process.</p>
<p>The journal expects all participants to maintain transparency and impartiality. Individuals with relevant conflicts of interest may be excluded from particular editorial or review decisions where necessary.</p>
<h3>7. Research Ethics Policy</h3>
<p>Research involving human participants, animals, personal information, or sensitive data must follow applicable ethical standards and institutional requirements.</p>
<p>Where applicable, authors must provide details of ethical approval, informed consent, permissions, and other relevant documentation within the manuscript.</p>
<p>Authors are responsible for ensuring that their research has been conducted responsibly and in accordance with applicable ethical requirements.</p>
<h3>8. Data Availability and Research Transparency</h3>
<p>The journal encourages authors to maintain accurate research records and provide sufficient methodological information to support transparency and reproducibility.</p>
<p>Authors should clearly explain the availability of research data, software, code, datasets, and other materials where relevant and permitted.</p>
<p>Any restrictions relating to data access, privacy, confidentiality, or legal requirements should be clearly stated.</p>
<h3>9. Use of Artificial Intelligence</h3>
<p>Authors must disclose the use of artificial intelligence tools when such tools have contributed materially to manuscript preparation, research analysis, or content generation, where applicable.</p>
<p>AI tools cannot be listed as authors. Authors remain fully responsible for the accuracy, originality, references, and integrity of all submitted content.</p>
<p>The use of AI must not replace appropriate human responsibility, research validation, or ethical decision-making.</p>
<h3>10. Copyright and Licensing Policy</h3>
<p>Authors must ensure that submitted work does not violate the copyright or intellectual property rights of others.</p>
<p>The journal's copyright and licensing conditions are explained in its Open Access Policy. Authors are responsible for obtaining permission to reproduce copyrighted materials wherever required.</p>
<h3>11. Corrections, Retractions, and Withdrawal Policy</h3>
<p>The journal aims to maintain the accuracy and integrity of its published academic record.</p>
<p>If significant errors, ethical concerns, or research misconduct are identified before or after publication, the editorial team may investigate the matter and take appropriate action.</p>
<p>Depending on the circumstances, actions may include corrections, withdrawal of manuscripts, expressions of concern, or retraction of published articles.</p>
<h3>12. Complaints and Appeals Policy</h3>
<p>The journal welcomes genuine concerns regarding editorial decisions, peer-review procedures, publication ethics, and journal practices.</p>
<p>Authors may submit complaints or appeals to the editorial team with relevant explanations and supporting information. All concerns will be considered fairly and reviewed according to the nature of the issue.</p>
<p>The journal aims to maintain transparency, confidentiality, and impartiality while addressing complaints and appeals.</p>
<h3>Responsibilities of Authors and Contributors</h3>
<p>All authors and contributors submitting manuscripts to the journal are expected to:</p>
<ul>
  <li>Submit original and unpublished research.</li>
  <li>Provide accurate research findings and supporting information.</li>
  <li>Acknowledge all relevant sources and contributions.</li>
  <li>Disclose conflicts of interest and applicable funding information.</li>
  <li>Obtain necessary ethical approvals and permissions.</li>
  <li>Follow the journal's submission and publication guidelines.</li>
  <li>Cooperate with the editorial team during review and publication.</li>
</ul>
<h3>Policy Compliance</h3>
<p>Submission of a manuscript to the journal indicates that the authors agree to follow the journal's applicable publication policies and ethical requirements.</p>
<p>The journal reserves the right to evaluate reported policy violations and take appropriate editorial action to protect the integrity of the scholarly publication record.</p>
<p>For questions or clarification regarding any journal policy, authors and readers may contact the journal's editorial team through the journal's official contact details.</p>`],
  ];
};

const DEFAULT_MENU = (j) => {
  const name = j.full_name || 'this journal';
  return [
    { label: 'Journal Home', page_key: 'home', parent: null, order: 1, type: 'page', title: 'Journal Home', heading: `Welcome to ${name}`, description: j.short_description || '' },
    { label: 'Aims and Scope', page_key: 'aims-scope', parent: null, order: 2, type: 'page', title: 'Aims and Scope', heading: 'Aims and Scope' },
    { label: 'Editorial Board', page_key: 'editorial-board', parent: null, order: 3, type: 'page', title: 'Editorial Board', heading: 'Editorial Board' },
    { label: 'Submit Article', page_key: 'submit-article', parent: null, order: 4, type: 'page', title: 'Article Submission', heading: 'Submit Article' },
    { label: 'Archives', page_key: 'archives', parent: null, order: 5, type: 'page', title: 'Archives', heading: 'Archives' },
    { label: 'Join as Editor', page_key: 'join-editor', parent: null, order: 6, type: 'page', title: 'Join as Editor', heading: 'Join as Editor' },
    { label: 'Guidelines', page_key: '', parent: null, order: 7, type: 'page', title: 'Guidelines', heading: 'Guidelines' },
    { label: 'Author Guidelines', page_key: 'author-guidelines', parent: 'Guidelines', order: 1, type: 'page', title: 'Author Guidelines', heading: 'Author Guidelines' },
    { label: 'Reviewer Guidelines', page_key: 'reviewer-guidelines', parent: 'Guidelines', order: 2, type: 'page', title: 'Reviewer Guidelines', heading: 'Reviewer Guidelines' },
    { label: 'Editor Guidelines', page_key: 'editor-guidelines', parent: 'Guidelines', order: 3, type: 'page', title: 'Editor Guidelines', heading: 'Editor Guidelines' },
    { label: 'Policies', page_key: '', parent: null, order: 8, type: 'page', title: 'Policies', heading: 'Policies' },
    { label: 'Ethical Principles and Publication Policy', page_key: 'ethical-principles', parent: 'Policies', order: 1, type: 'page', title: 'Ethical Principles and Publication Policy', heading: 'Ethical Principles and Publication Policy' },
    { label: 'Open Access Policy', page_key: 'open-access-policy', parent: 'Policies', order: 2, type: 'page', title: 'Open Access Policy', heading: 'Open Access Policy' },
    { label: 'Plagiarism Policy', page_key: 'plagiarism-policy', parent: 'Policies', order: 3, type: 'page', title: 'Plagiarism Policy', heading: 'Plagiarism Policy' },
    { label: 'Article Processing Charges', page_key: 'apc', parent: null, order: 9, type: 'page', title: 'Article Processing Charges', heading: 'Article Processing Charges' },
    { label: 'Indexing', page_key: 'indexing', parent: null, order: 10, type: 'page', title: 'Indexing', heading: 'Indexing' },
  ];
};

async function initializeJournal(pool, journalId, journalRow) {
  const j = journalRow || (await pool.query('SELECT * FROM journals WHERE id = ?', [journalId]))[0][0] || {};
  const fullName = j.full_name || 'New Journal';

  // 1. Per-journal website settings (idempotent)
  await pool.query(
    `INSERT IGNORE INTO journal_settings (journal_id, website_status, publication_status, seo_title, seo_description)
     VALUES (?, 'active', 'active', ?, ?)`,
    [journalId, fullName, j.short_description || '']
  );

  // 2. Default pages (idempotent)
  const pageMap = {};
  for (const [key, title, content] of DEFAULT_PAGES(j)) {
    await pool.query(
      `INSERT IGNORE INTO journal_pages (journal_id, page_key, title, page_heading, content, is_published)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [journalId, key, title, title, content]
    );
    const [rows] = await pool.query('SELECT id FROM journal_pages WHERE journal_id = ? AND page_key = ?', [journalId, key]);
    pageMap[key] = rows[0]?.id;
  }

  // 3. Default sidebar menu (only when this journal has no menus yet)
  const [menus] = await pool.query('SELECT id FROM journal_menus WHERE journal_id = ? LIMIT 1', [journalId]);
  if (menus.length > 0) return { pageMap, createdMenus: false };

  const defs = DEFAULT_MENU(j);
  const parentIds = {};
  for (const item of defs.filter((d) => !d.parent)) {
    const slug = item.page_key || makeSlug(item.label);
    const content = pageMap[item.page_key] ? null : `<h2>${item.heading || item.label}</h2><p>Content for ${item.label} of ${fullName}.</p>`;
    const [res] = await pool.query(
      `INSERT INTO journal_menus
        (journal_id, label, slug, page_key, parent_id, sort_order, menu_type, status,
         page_title, page_heading, page_description, page_content, seo_title, seo_description, is_visible, show_in_sidebar, link_url)
       VALUES (?, ?, ?, ?, NULL, ?, 'page', 'published', ?, ?, ?, ?, ?, ?, 1, 1, '')`,
      [journalId, item.label, slug, item.page_key || '', item.order, item.title || item.label,
        item.heading || item.label, item.description || j.short_description || '',
        content || `<h2>${item.heading || item.label}</h2><p>${j.short_description || ''}</p>`,
        item.title || item.label, j.short_description || '']
    );
    parentIds[item.label] = res.insertId;
  }
  for (const item of defs.filter((d) => d.parent)) {
    const slug = item.page_key || makeSlug(item.label);
    const [pageRow] = await pool.query('SELECT content FROM journal_pages WHERE journal_id = ? AND page_key = ?', [journalId, item.page_key]);
    const [res] = await pool.query(
      `INSERT INTO journal_menus
        (journal_id, label, slug, page_key, parent_id, sort_order, menu_type, status,
         page_title, page_heading, page_description, page_content, seo_title, seo_description, is_visible, show_in_sidebar, link_url)
       VALUES (?, ?, ?, ?, ?, ?, 'page', 'published', ?, ?, ?, ?, ?, ?, 1, 1, '')`,
      [journalId, item.label, slug, item.page_key || '', parentIds[item.parent] || null, item.order,
        item.title || item.label, item.heading || item.label, item.description || '',
        pageRow?.[0]?.content || `<h2>${item.heading || item.label}</h2>`, item.title || item.label, '']
    );
    parentIds[item.label] = res.insertId;
  }
  return { pageMap, createdMenus: true };
}

module.exports = { initializeJournal, DEFAULT_PAGES, DEFAULT_MENU };
