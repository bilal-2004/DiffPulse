
import {
  createContext,
  useEffect,
  useState,
} from "react";

import type { ReactNode } from "react";

import { apiClient } from "../api/ApiClient";

import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
} from "../api/ApiClient";

import type { User } from "../types/models";

// ==========================================
// Authentication Context Interface
// ==========================================

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

// ==========================================
// Create Authentication Context
// ==========================================

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext =
  createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = "diffpulse_auth_token";

// ==========================================
// Authentication Provider
// ==========================================

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  // ========================================
  // Restore Existing Session
  // ========================================

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = sessionStorage.getItem(TOKEN_KEY);

        if (!token) {
          return;
        }

        apiClient.setToken(token);

        const currentUser =
          await apiClient.getCurrentUser();

        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          sessionStorage.removeItem(TOKEN_KEY);
          apiClient.clearToken();
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // Save Authentication Session
  // ========================================

  function saveSession(response: AuthResponse): void {
    sessionStorage.setItem(
      TOKEN_KEY,
      response.token
    );

    apiClient.setToken(response.token);

    setUser(response.user);
  }

  // ========================================
  // Login
  // ========================================

  async function login(
    data: LoginRequest
  ): Promise<void> {
    const response = await apiClient.login(data);

    saveSession(response);
  }

  // ========================================
  // Registration
  // ========================================

  async function register(
    data: RegisterRequest
  ): Promise<void> {
    const response = await apiClient.register(data);

    saveSession(response);
  }

  // ========================================
  // Logout
  // ========================================

  async function logout(): Promise<void> {
    try {
      await apiClient.logout();
    } finally {
      sessionStorage.removeItem(TOKEN_KEY);

      apiClient.clearToken();

      setUser(null);
    }
  }

  // ========================================
  // Context Provider
  // ========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
