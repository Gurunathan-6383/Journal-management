import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ToastStack from './components/ToastStack';
import PublicHeader from './components/PublicHeader';
import PublicFooter from './components/PublicFooter';
import HomePage from './pages/public/HomePage';
import JournalsPage from './pages/public/JournalsPage';
import SubmissionPage from './pages/public/SubmissionPage';
import JoinEditorPage from './pages/public/JoinEditorPage';
import ContactPage from './pages/public/ContactPage';
import JournalPage from './pages/public/JournalPage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminJournals from './pages/admin/AdminJournals';
import AdminPages from './pages/admin/AdminPages';
import AdminArchives from './pages/admin/AdminArchives';
import AdminEditorialBoard from './pages/admin/AdminEditorialBoard';
import AdminSubmissions from './pages/admin/AdminSubmissions';
import AdminEditorApplications from './pages/admin/AdminEditorApplications';
import AdminMenus from './pages/admin/AdminMenus';
import AdminMedia from './pages/admin/AdminMedia';
import AdminWebsiteSettings from './pages/admin/AdminWebsiteSettings';
import AdminContactMessages from './pages/admin/AdminContactMessages';
import AdminReviewers from './pages/admin/AdminReviewers';
import AdminReviewAssignments from './pages/admin/AdminReviewAssignments';

function PublicLayout({ children }) {
  return (
    <div className="public-site">
      <PublicHeader />
      <main>{children}</main>
      <PublicFooter />
    </div>
  );
}

function ProtectedAdmin({ children }) {
  const token = localStorage.getItem('s3prz_admin_token');
  if (!token) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
          <Route path="/journals" element={<PublicLayout><JournalsPage /></PublicLayout>} />
          <Route path="/submission" element={<PublicLayout><SubmissionPage /></PublicLayout>} />
          <Route path="/join-editor" element={<PublicLayout><JoinEditorPage /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
          <Route path="/journals/:slug" element={<JournalPage />} />
          <Route path="/journals/:slug/:section" element={<JournalPage />} />

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<ProtectedAdmin><AdminLayout /></ProtectedAdmin>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="journals" element={<AdminJournals />} />
            <Route path="journals/:id" element={<AdminJournals />} />
            <Route path="journal-sidebar" element={<AdminMenus />} />
            <Route path="archives" element={<AdminArchives initialTab="volumes" />} />
            <Route path="articles" element={<AdminArchives initialTab="articles" />} />
            <Route path="submissions" element={<AdminSubmissions />} />
            <Route path="reviewers" element={<AdminReviewers />} />
            <Route path="review-assignments" element={<AdminReviewAssignments />} />
            <Route path="editor-applications" element={<AdminEditorApplications />} />
            <Route path="settings" element={<AdminWebsiteSettings />} />
            {/* Hidden legacy aliases (kept for compatibility, not in sidebar) */}
            <Route path="pages" element={<AdminPages />} />
            <Route path="volumes" element={<AdminArchives initialTab="volumes" />} />
            <Route path="issues" element={<AdminArchives initialTab="issues" />} />
            <Route path="editorial-board" element={<AdminEditorialBoard />} />
            <Route path="menus" element={<AdminMenus />} />
            <Route path="media" element={<AdminMedia />} />
            <Route path="website-settings" element={<AdminWebsiteSettings />} />
            <Route path="contact-messages" element={<AdminContactMessages />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastStack />
      </BrowserRouter>
    </AppProvider>
  );
}
