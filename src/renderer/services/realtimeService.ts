// ============================================================
// Realtime Service — Supabase Realtime subscriptions
// Role-filtered: each user only receives events they're authorized for
// ============================================================
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { authService } from './authService';
import type { FeeTransaction } from './syncService';

export type RealtimeEventType = 'fee_collected' | 'large_payment' | 'sync_failed' | 'sync_pending';

export interface RealtimeEvent {
  type: RealtimeEventType;
  branch_id: string;
  data: any;
  timestamp: string;
}

type RealtimeCallback = (event: RealtimeEvent) => void;

class RealtimeService {
  private channel: RealtimeChannel | null = null;
  private listeners: Set<RealtimeCallback> = new Set();
  private isSubscribed: boolean = false;

  /**
   * Start listening to realtime updates based on the current user's permissions.
   * OWNER: receives from all branches
   * BRANCH_ADMIN: receives from their assigned branch only
   */
  subscribe(): void {
    const user = authService.getCurrentUser();
    if (!user) {
      console.warn('[RealtimeService] Cannot subscribe without authenticated user');
      return;
    }

    // Unsubscribe from any existing channel
    this.unsubscribe();

    const permissions = authService.getBranchPermissions();
    const realtimeBranches = permissions.realtime;

    console.log(`[RealtimeService] Subscribing for ${user.username}, branches: ${realtimeBranches.join(', ')}`);

    // Subscribe to fee_transactions table changes
    this.channel = supabase
      .channel('fee_transactions_realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'fee_transactions',
        },
        (payload) => {
          const record = payload.new as any;
          const branchId = record.branch_id as string;

          // Role-based filter: only process events from authorized branches
          if (!realtimeBranches.includes('*') && !realtimeBranches.includes(branchId)) {
            console.log(`[RealtimeService] Ignoring event from branch ${branchId} (not authorized)`);
            return;
          }

          const event: RealtimeEvent = {
            type: record.amount >= 50000 ? 'large_payment' : 'fee_collected',
            branch_id: branchId,
            data: record,
            timestamp: new Date().toISOString(),
          };

          console.log(`[RealtimeService] Received: ${event.type} from branch ${branchId}`);
          this.notifyListeners(event);
        }
      )
      .subscribe((status) => {
        console.log('[RealtimeService] Subscription status:', status);
        this.isSubscribed = status === 'SUBSCRIBED';
      });
  }

  /**
   * Unsubscribe from all realtime channels.
   */
  unsubscribe(): void {
    if (this.channel) {
      supabase.removeChannel(this.channel);
      this.channel = null;
      this.isSubscribed = false;
      console.log('[RealtimeService] Unsubscribed');
    }
  }

  /**
   * Register a callback for realtime events.
   */
  onEvent(callback: RealtimeCallback): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Check if currently subscribed.
   */
  getSubscriptionStatus(): boolean {
    return this.isSubscribed;
  }

  private notifyListeners(event: RealtimeEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('[RealtimeService] Listener error:', err);
      }
    }
  }
}

// Singleton
export const realtimeService = new RealtimeService();
