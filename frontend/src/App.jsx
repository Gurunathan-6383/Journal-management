import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ToastStack from './components/ToastStack';
import PublicHeader from './components/PublicHeader';
import PublicFooter from './components/PublicFooter';

const HomePage = lazy(() => import('./pages/public/HomePage'));
const JournalsPage = lazy(() => import('./pages/public/JournalsPage'));
const SubmissionPage = lazy(() => import('./pages/public/SubmissionPage'));
const JoinEditorPage = lazy(() => import('./pages/public/JoinEditorPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const JournalPage = lazy(() => import('./pages/public/JournalPage'));

const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminJournals = lazy(() => import('./pages/admin/AdminJournals'));
const AdminPages = lazy(() => import('./pages/admin/AdminPages'));
const AdminArchives = lazy(() => import('./pages/admin/AdminArchives'));
const AdminEditorialBoard = lazy(() => import('./pages/admin/AdminEditorialBoard'));
const AdminSubmissions = lazy(() => import('./pages/admin/AdminSubmissions'));
const AdminEditorApplications = lazy(() => import('./pages/admin/AdminEditorApplications'));
const AdminMenus = lazy(() => import('./pages/admin/AdminMenus'));
const AdminMedia = lazy(() => import('./pages/admin/AdminMedia'));
const AdminWebsiteSettings = lazy(() => import('./pages/admin/AdminWebsiteSettings'));
const AdminContactMessages = lazy(() => import('./pages/admin/AdminContactMessages'));
const AdminReviewers = lazy(() => import('./pages/admin/AdminReviewers'));
const AdminReviewAssignments = lazy(() => import('./pages/admin/AdminReviewAssignments'));

function RouteLoading() {
  return <div className="d-flex justify-content-center align-items-center py-5 text-muted" style={{ minHeight: '40vh' }}>Loading...</div>;
}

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
        <Suspense fallback={<RouteLoading />}>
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
        </Suspense>
        <ToastStack />
      </BrowserRouter>
    </AppProvider>
  );
}
