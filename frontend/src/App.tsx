import {
  Routes,
  Route,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Repository from "./pages/Repository";
import Analysis from "./pages/Analysis";
import NotFound from "./pages/NotFound";

import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import ErrorBoundary from "./components/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary>

      <Routes>

        {/* Public Routes */}

        <Route element={<PublicRoute />}>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

        </Route>

        {/* Protected Routes */}

        <Route element={<ProtectedRoute />}>

          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/repos/:id"
            element={<Repository />}
          />

          <Route
            path="/analyses/:id"
            element={<Analysis />}
          />

        </Route>

        {/* 404 Page Not Found */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>

    </ErrorBoundary>
  );
}

export default App;