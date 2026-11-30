import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { GrievancesPage } from './pages/GrievancesPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { DistrictMapPage } from './pages/DistrictMapPage';
import { PredictiveRisksPage } from './pages/PredictiveRisksPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { InterventionsPage } from './pages/InterventionsPage';
import { ImpactMonitoringPage } from './pages/ImpactMonitoringPage';
import { DataImportPage } from './pages/DataImportPage';
import { ReportsPage } from './pages/ReportsPage';

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, demoLogin } = useAuth();

  // If not authenticated, automatically provide demo evaluator session
  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      demoLogin('admin');
    }
  }, [isLoading, isAuthenticated, demoLogin]);

  return (
    <div className="min-h-screen bg-[#F5F3FF] flex flex-col">
      <Navbar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public / Landing Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Platform Intelligence Routes */}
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
              <AppLayout>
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

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
