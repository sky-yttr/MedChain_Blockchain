import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Web3Provider, useWeb3 } from './contexts/Web3Context';
import AuthPage         from './pages/AuthPage';
import Dashboard        from './pages/Dashboard';
import VerificationPage from './pages/VerificationPage';
import AdminPage        from './pages/AdminPage';

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <span className="material-symbols-outlined text-primary text-4xl animate-spin">autorenew</span>
    </div>
  );
}

// Requires wallet connected AND admin-approved doctor NFT
function RequireApproved({ children }) {
  const { account, isDoctor, mounted } = useWeb3();
  if (!mounted)            return <LoadingScreen />;
  if (!account || !isDoctor) return <Navigate to="/login" replace />;
  return children;
}

// Requires wallet connected AND admin address
function RequireAdmin({ children }) {
  const { account, isAdmin, mounted } = useWeb3();
  if (!mounted)            return <LoadingScreen />;
  if (!account || !isAdmin)  return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route
        path="/dashboard"
        element={
          <RequireApproved>
            <Dashboard />
          </RequireApproved>
        }
      />
      <Route
        path="/verification"
        element={
          <RequireApproved>
            <VerificationPage />
          </RequireApproved>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Web3Provider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </BrowserRouter>
    </Web3Provider>
  );
}
