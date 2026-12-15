
import axios from "axios";

import type {
  AxiosInstance,
  AxiosRequestConfig,
} from "axios";

import { normalizeApiError } from "./ApiError";

import {
  mockAuth,
  mockRepositories,
  mockMembers,
  mockAnalyses,
  mockFindings,
  mockReviewReports,
  mockChangelogs,
} from "./mocks";

import type {
  User,
  Repository,
  Analysis,
  Finding,
  Changelog,
  Role,
} from "../types/models";

// ==========================================
// Request and Response Models
// ==========================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RepositoryMember extends User {
  role: Role;
}

export interface ReviewReport {
  markdown_body: string;
}

// ==========================================
// API Client Class
// ==========================================

export class ApiClient {
  private readonly baseUrl: string;
  private readonly client: AxiosInstance;
  private readonly useMocks: boolean;

  private token: string | null = null;

  constructor(
    baseUrl: string,
    useMocks = false
  ) {
    this.baseUrl = baseUrl;
    this.useMocks = useMocks;

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    // Attach authentication token to requests

    this.client.interceptors.request.use((config) => {
      if (this.token) {
        config.headers.Authorization =
          `Bearer ${this.token}`;
      }

      return config;
    });
  }

  // ==========================================
  // Token Management
  // ==========================================

  public setToken(token: string | null): void {
    this.token = token;
  }

  public clearToken(): void {
    this.token = null;
  }

  // ==========================================
  // Centralized HTTP Request Handler
  // ==========================================

  private async request<T>(
    config: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response =
        await this.client.request<T>(config);

      return response.data;
    } catch (error: unknown) {
      throw normalizeApiError(error);
    }
  }

  // ==========================================
  // Authentication Endpoints
  // ==========================================

  public async login(
    data: LoginRequest
  ): Promise<AuthResponse> {
    if (this.useMocks) {
      return mockAuth.login(data);
    }

    return this.request<AuthResponse>({
      method: "POST",
      url: "/api/auth/login",
      data,
    });
  }

  public async register(
    data: RegisterRequest
  ): Promise<AuthResponse> {
    if (this.useMocks) {
      return mockAuth.register(data);
    }

    return this.request<AuthResponse>({
      method: "POST",
      url: "/api/auth/register",
      data,
    });
  }

  public async logout(): Promise<void> {
    try {
      if (this.useMocks) {
        await mockAuth.logout(this.token);
      } else {
        await this.request<void>({
          method: "POST",
          url: "/api/auth/logout",
        });
      }
    } finally {
      this.clearToken();
    }
  }

  public async getCurrentUser(): Promise<User> {
    if (this.useMocks) {
      return mockAuth.getCurrentUser(
        this.token
      );
    }

    return this.request<User>({
      method: "GET",
      url: "/api/me",
    });
  }

  // ==========================================
  // Repository Endpoints
  // ==========================================

  public async getRepositories(): Promise<Repository[]> {
    if (this.useMocks) {
      return mockRepositories.getRepositories(
        this.token
      );
    }

    return this.request<Repository[]>({
      method: "GET",
      url: "/api/repositories",
    });
  }

  public async addRepository(
    url: string
  ): Promise<Repository> {
    if (this.useMocks) {
      return mockRepositories.addRepository(
        this.token,
        url
      );
    }

    return this.request<Repository>({
      method: "POST",
      url: "/api/repositories",
      data: { url },
    });
  }

  public async getRepository(
    repositoryId: number
  ): Promise<Repository> {
    if (this.useMocks) {
      return mockRepositories.getRepository(
        this.token,
        repositoryId
      );
    }

    return this.request<Repository>({
      method: "GET",
      url: `/api/repositories/${repositoryId}`,
    });
  }

  // ==========================================
  // Repository Member Endpoints
  // ==========================================

  // Get Repository Members

  public async getMembers(
    repositoryId: number
  ): Promise<RepositoryMember[]> {
    if (this.useMocks) {
      return mockMembers.getMembers(
        this.token,
        repositoryId
      );
    }

    return this.request<RepositoryMember[]>({
      method: "GET",
      url: `/api/repositories/${repositoryId}/members`,
    });
  }

  // Add Repository Member

  public async addMember(
    repositoryId: number,
    email: string
  ): Promise<RepositoryMember> {
    if (this.useMocks) {
      return mockMembers.addMember(
        this.token,
        repositoryId,
        email
      );
    }

    return this.request<RepositoryMember>({
      method: "POST",
      url: `/api/repositories/${repositoryId}/members`,
      data: { email },
    });
  }

  // Remove Repository Member

  public async removeMember(
    repositoryId: number,
    userId: number
  ): Promise<void> {
    if (this.useMocks) {
      return mockMembers.removeMember(
        this.token,
        repositoryId,
        userId
      );
    }

    return this.request<void>({
      method: "DELETE",
      url: `/api/repositories/${repositoryId}/members/${userId}`,
    });
  }

  // ==========================================
  // Analysis Endpoints
  // ==========================================

  // Get Repository Analysis History

  public async getAnalyses(
    repositoryId: number
  ): Promise<Analysis[]> {
    if (this.useMocks) {
      return mockAnalyses.getAnalyses(
        this.token,
        repositoryId
      );
    }

    return this.request<Analysis[]>({
      method: "GET",
      url: `/api/repositories/${repositoryId}/analyses`,
    });
  }

  // Submit Pull Request for Analysis

  public async submitAnalysis(
    repositoryId: number,
    prUrl: string
  ): Promise<Analysis> {
    if (this.useMocks) {
      return mockAnalyses.submitAnalysis(
        this.token,
        repositoryId,
        prUrl
      );
    }

    return this.request<Analysis>({
      method: "POST",
      url: `/api/repositories/${repositoryId}/analyses`,
      data: {
        pr_url: prUrl,
      },
    });
  }

  // Get Current Analysis Status

  public async getAnalysis(
    analysisId: number
  ): Promise<Analysis> {
    if (this.useMocks) {
      return mockAnalyses.getAnalysis(
        this.token,
        analysisId
      );
    }

    return this.request<Analysis>({
      method: "GET",
      url: `/api/analyses/${analysisId}`,
    });
  }

  // Retry AI Review Without Repeating Rule-Based Checks

  public async retryAIReview(
    analysisId: number
  ): Promise<Analysis> {
    if (this.useMocks) {
      return mockAnalyses.retryAI(
        this.token,
        analysisId
      );
    }

    // Proposed endpoint; confirm with the backend team.
    return this.request<Analysis>({
      method: "POST",
      url: `/api/analyses/${analysisId}/retry-ai`,
    });
  }

  // ==========================================
  // Finding Endpoints
  // ==========================================

  // Get Findings for a Completed Analysis

  public async getFindings(
    analysisId: number
  ): Promise<Finding[]> {
    if (this.useMocks) {
      return mockFindings.getFindings(
        this.token,
        analysisId
      );
    }

    return this.request<Finding[]>({
      method: "GET",
      url: `/api/analyses/${analysisId}/findings`,
    });
  }

  // Accept or Dismiss a Finding

  public async updateFinding(
    findingId: number,
    decision: "accepted" | "dismissed",
    reason?: string
  ): Promise<Finding> {
    if (this.useMocks) {
      return mockFindings.updateFinding(
        this.token,
        findingId,
        decision,
        reason
      );
    }

    return this.request<Finding>({
      method: "PATCH",
      url: `/api/findings/${findingId}`,
      data: {
        decision,
        reason,
      },
    });
  }

  // ==========================================
  // Review Report Endpoint
  // ==========================================

  public async getReviewReport(
    analysisId: number
  ): Promise<ReviewReport> {
    if (this.useMocks) {
      return mockReviewReports.getReviewReport(
        this.token,
        analysisId
      );
    }

    return this.request<ReviewReport>({
      method: "GET",
      url: `/api/analyses/${analysisId}/review`,
    });
  }

  // ==========================================
  // Changelog Endpoints
  // ==========================================

  public async getChangelog(
    analysisId: number
  ): Promise<Changelog> {
    if (this.useMocks) {
      return mockChangelogs.getChangelog(this.token, analysisId);
    }

    return this.request<Changelog>({
      method: "GET",
      url: `/api/analyses/${analysisId}/changelog`,
    });
  }

  public async updateChangelog(
    analysisId: number,
    markdownBody: string
  ): Promise<Changelog> {
    if (this.useMocks) {
      return mockChangelogs.updateChangelog(this.token, analysisId, markdownBody);
    }

    return this.request<Changelog>({
      method: "PUT",
      url: `/api/analyses/${analysisId}/changelog`,
      data: {
        markdown_body: markdownBody,
      },
    });
  }

  public async approveChangelog(
    analysisId: number
  ): Promise<Changelog> {
    if (this.useMocks) {
      return mockChangelogs.approveChangelog(this.token, analysisId);
    }

    return this.request<Changelog>({
      method: "POST",
      url: `/api/analyses/${analysisId}/changelog/approve`,
    });
  }
}

// ==========================================
// Shared API Client Instance
// ==========================================

export const apiClient = new ApiClient(
  import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:8000",

  import.meta.env.DEV &&
    import.meta.env.VITE_USE_MOCKS === "true"
);
