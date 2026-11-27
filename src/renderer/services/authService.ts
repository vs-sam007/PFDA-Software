// ============================================================
// Auth Service — Local SQLite auth + Supabase session mapping
// Supports OWNER, BRANCH_ADMIN_001, BRANCH_ADMIN_002 roles
// ============================================================
import { supabase } from './supabase';

export type UserRole = 'owner' | 'branch_admin' | 'admin' | 'teacher';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  name: string;
  branch_id: string | null;
}

// Permission matrix: which branches each role can access
const BRANCH_PERMISSIONS: Record<string, { view: string[]; manage: string[]; realtime: string[] }> = {
  owner: {
    view: ['*'],      // All branches
    manage: ['*'],    // All branches
    realtime: ['*'],  // All branches
  },
  // branch_admin permissions are dynamic based on branch_id
};

export class AuthService {
  private currentUser: AuthUser | null = null;
  private listeners: Set<(user: AuthUser | null) => void> = new Set();

  /**
   * Authenticate locally against SQLite users table.
   * Works offline — no internet required for login.
   */
  async login(username: string, password: string): Promise<AuthUser | null> {
    try {
      const user = await window.api.users.login(username, password);
      if (!user) return null;

      this.currentUser = {
        id: user.id,
        username: user.username,
        role: user.role as UserRole,
        name: user.name,
        branch_id: (user as any).branch_id || null,
      };

      // Attempt Supabase auth in background (non-blocking, for RLS)
      this.authenticateSupabase(username, password).catch((err) => {
        console.warn('[AuthService] Supabase auth failed (offline mode):', err.message);
      });

      this.notifyListeners();
      return this.currentUser;
    } catch (err) {
      console.error('[AuthService] Login error:', err);
      return null;
    }
  }

  /**
   * Attempt to authenticate with Supabase for RLS enforcement.
   * Fails silently if offline.
   */
  private async authenticateSupabase(username: string, password: string): Promise<void> {
    const email = `${username}@pfda.local`;
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      // If user doesn't exist in Supabase yet, try to create
      if (error.message.includes('Invalid login')) {
        const { error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) {
          console.warn('[AuthService] Supabase sign-up failed:', signUpError.message);
        }
      }
    }
  }

  logout(): void {
    this.currentUser = null;
    supabase.auth.signOut().catch((err) => {
      console.warn('[AuthService] Sign-out warning:', err);
    });
    this.notifyListeners();
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  /**
   * Get the branch permissions for the current user.
   */
  getBranchPermissions(user?: AuthUser | null): { view: string[]; manage: string[]; realtime: string[] } {
    const activeUser = user || this.currentUser;
    if (!activeUser) {
      return { view: [], manage: [], realtime: [] };
    }

    const { role, branch_id } = activeUser;

    if (role === 'owner') {
      return BRANCH_PERMISSIONS.owner;
    }

    // Default: branch_admin/admin/teacher — strictly limited to their own branch
    if (branch_id) {
      return { view: [branch_id], manage: [branch_id], realtime: [branch_id] };
    }

    return { view: [], manage: [], realtime: [] };
  }

  /**
   * Check if the current user can view data from a specific branch.
   */
  canViewBranch(branchId: string): boolean {
    const perms = this.getBranchPermissions();
    return perms.view.includes('*') || perms.view.includes(branchId);
  }

  /**
   * Check if the current user can manage (insert/update) data for a branch.
   */
  canManageBranch(branchId: string): boolean {
    const perms = this.getBranchPermissions();
    return perms.manage.includes('*') || perms.manage.includes(branchId);
  }

  /**
   * Check if the current user should receive realtime updates from a branch.
   */
  canReceiveRealtimeFrom(branchId: string): boolean {
    const perms = this.getBranchPermissions();
    return perms.realtime.includes('*') || perms.realtime.includes(branchId);
  }

  /**
   * Get list of branch IDs the user can view.
   */
  getViewableBranchIds(): string[] {
    return this.getBranchPermissions().view;
  }

  /**
   * Subscribe to auth state changes.
   */
  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.currentUser);
    }
  }
}

// Singleton instance
export const authService = new AuthService();
