import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { Navbar } from './components/common/Navbar';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { Role } from './types';

// Route-based code splitting with React.lazy
const LandingPage = React.lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = React.lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const GrievancesPage = React.lazy(() => import('./pages/GrievancesPage').then((m) => ({ default: m.GrievancesPage })));
const AnalysisPage = React.lazy(() => import('./pages/AnalysisPage').then((m) => ({ default: m.AnalysisPage })));
const DistrictMapPage = React.lazy(() => import('./pages/DistrictMapPage').then((m) => ({ default: m.DistrictMapPage })));
const PredictiveRisksPage = React.lazy(() => import('./pages/PredictiveRisksPage').then((m) => ({ default: m.PredictiveRisksPage })));
const RecommendationsPage = React.lazy(() => import('./pages/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage })));
const InterventionsPage = React.lazy(() => import('./pages/InterventionsPage').then((m) => ({ default: m.InterventionsPage })));
const ImpactMonitoringPage = React.lazy(() => import('./pages/ImpactMonitoringPage').then((m) => ({ default: m.ImpactMonitoringPage })));
const DataImportPage = React.lazy(() => import('./pages/DataImportPage').then((m) => ({ default: m.DataImportPage })));
const ReportsPage = React.lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const NotificationsPage = React.lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

interface AppLayoutProps {
  children: React.ReactNode;
  allowedRoles?: Role[];
}

const AppLayout: React.FC<AppLayoutProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF3D6] flex items-center justify-center">
        <LoadingSpinner message="Loading GOVNEXA..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen bg-[#FFF3D6] flex flex-col">
        <Navbar />
        <main className="flex-1 p-6 max-w-3xl mx-auto w-full">
          <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] p-8 text-center space-y-3 shadow-[3px_3px_0px_#222222]">
            <h2 className="text-lg font-bold text-[#171717]">Access Restricted</h2>
            <p className="text-xs text-[#525252]">
              Your active role (<strong>{role}</strong>) does not have permission for this page.
            </p>
            <a
              href="/dashboard"
              className="inline-block mt-2 px-4 py-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] text-xs font-bold shadow-[2px_2px_0px_#222222]"
            >
              Back to Dashboard
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF3D6] flex flex-col">
      <Navbar />
      <main className="flex-1 p-4 sm:p-6 max-w-[1360px] mx-auto w-full">{children}</main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingSpinner message="Loading page..." />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <AppLayout>
                      <DashboardPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/grievances"
                  element={
                    <AppLayout>
                      <GrievancesPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/analysis"
                  element={
                    <AppLayout>
                      <AnalysisPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/map"
                  element={
                    <AppLayout>
                      <DistrictMapPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/prediction"
                  element={
                    <AppLayout>
                      <PredictiveRisksPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/recommendations"
                  element={
                    <AppLayout>
                      <RecommendationsPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/interventions"
                  element={
                    <AppLayout>
                      <InterventionsPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/impact"
                  element={
                    <AppLayout>
                      <ImpactMonitoringPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/data-import"
                  element={
                    <AppLayout allowedRoles={['admin', 'officer']}>
                      <DataImportPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <AppLayout>
                      <ReportsPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <AppLayout>
                      <NotificationsPage />
                    </AppLayout>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <AppLayout>
                      <SettingsPage />
                    </AppLayout>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
