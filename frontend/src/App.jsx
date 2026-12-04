import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Public Pages
import HomePage from './pages/public/HomePage';
import ChallengeDetailPublicPage from './pages/public/ChallengeDetailPublicPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import AdminLoginPage from './pages/public/AdminLoginPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';

// Government Pages
import GovOverviewPage from './pages/government/GovOverviewPage';
import GovChallengesPage from './pages/government/GovChallengesPage';
import GovApprovedStartupsPage from './pages/government/GovApprovedStartupsPage';
import GovMatchingProposalsPage from './pages/government/GovMatchingProposalsPage';
import GovPilotsPage from './pages/government/GovPilotsPage';
import GovPilotDetailPage from './pages/government/GovPilotDetailPage';

// Startup Pages
import StartupOverviewPage from './pages/startup/StartupOverviewPage';
import StartupProfilePage from './pages/startup/StartupProfilePage';
import StartupChallengesPage from './pages/startup/StartupChallengesPage';
import StartupInvitationsPage from './pages/startup/StartupInvitationsPage';
import StartupProposalsPage from './pages/startup/StartupProposalsPage';
import StartupPilotsPage from './pages/startup/StartupPilotsPage';
import StartupPilotDetailPage from './pages/startup/StartupPilotDetailPage';

// Expert Pages (Transferred Admin Evaluation & Milestone Review features + Proposal Evaluation)
import ExpertOverviewPage from './pages/expert/ExpertOverviewPage';
import ExpertProblemsPage from './pages/expert/ExpertProblemsPage';
import ExpertEvaluationPage from './pages/expert/ExpertEvaluationPage';
import ExpertMilestonesReviewPage from './pages/expert/ExpertMilestonesReviewPage';
import ExpertEvaluationsPage from './pages/expert/ExpertEvaluationsPage';
import ExpertPilotsPage from './pages/expert/ExpertPilotsPage';
import ExpertPilotReviewPage from './pages/expert/ExpertPilotReviewPage';

// Admin System Management Pages
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminProblemsPage from './pages/admin/AdminProblemsPage';
import AdminPilotsPage from './pages/admin/AdminPilotsPage';
import AdminSystemPage from './pages/admin/AdminSystemPage';

// Shared Pages
import AuditLogsPage from './pages/shared/AuditLogsPage';
import NotificationsPage from './pages/shared/NotificationsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/challenges/:id" element={<ChallengeDetailPublicPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Government Protected Routes */}
          <Route
            path="/government/dashboard"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/challenges"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovChallengesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/approved-startups"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovApprovedStartupsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/matching"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovMatchingProposalsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/pilots"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovPilotsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/pilots/:id"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <GovPilotDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/notifications"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/audit"
            element={
              <ProtectedRoute allowedRoles={['government']}>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />

          {/* Startup Protected Routes */}
          <Route
            path="/startup/dashboard"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/profile"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/challenges"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupChallengesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/invitations"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupInvitationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/proposals"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupProposalsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/pilots"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupPilotsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/pilots/:id"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <StartupPilotDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/startup/notifications"
            element={
              <ProtectedRoute allowedRoles={['startup']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Expert Protected Routes (All transferred Admin evaluation & milestone review features) */}
          <Route
            path="/expert/dashboard"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/problems"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertProblemsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/evaluation"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertEvaluationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/milestone-planning"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertMilestonesReviewPage defaultTab="planning" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/milestones"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertMilestonesReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/notifications"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/evaluations"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertEvaluationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/pilots"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertPilotsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/pilots/:id"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <ExpertPilotReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert/audit"
            element={
              <ProtectedRoute allowedRoles={['expert']}>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />

          {/* Admin System-Management Protected Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/problems"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminProblemsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/pilots"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPilotsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/system"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminSystemPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
