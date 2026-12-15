
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { Activity, LoaderCircle } from "lucide-react";

import { useAuth } from "../hooks/useAuth";

// ==========================================
// Authentication Loading Screen
// ==========================================

export function AuthLoadingScreen() {
  return (
    <main className="aurora-background flex min-h-screen items-center justify-center px-4">

      <div className="glass-panel flex w-full max-w-sm animate-fade-in flex-col items-center p-10 text-center">

        <div className="mb-6 rounded-2xl bg-aurora-primary p-4 text-white shadow-floating">
          <Activity size={32} />
        </div>

        <h1 className="text-2xl font-extrabold text-aurora-text">
          DiffPulse
        </h1>

        <LoaderCircle
          size={28}
          className="mt-6 animate-spin text-aurora-primary"
        />

        <p
          role="status"
          className="mt-4 text-sm text-aurora-muted"
        >
          Preparing your workspace...
        </p>

      </div>

    </main>
  );
}

// ==========================================
// Protected Route
// ==========================================

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
