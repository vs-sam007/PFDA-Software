// ============================================================
// Sync Service — Offline-first fee synchronization
// SQLite → Supabase with automatic retry
// ============================================================
import { supabase } from './supabase';
import { authService } from './authService';

export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface FeeTransaction {
  id?: number;
  branch_id: string;
  student_id: number;
  student_name: string;
  amount: number;
  payment_mode: string;
  receipt_no: string;
  payment_date: string;
  sync_status: SyncStatus;
  created_at: string;
  updated_at: string;
}

export interface SyncStats {
  pending: number;
  synced: number;
  failed: number;
  lastSyncAt: string | null;
}

class SyncService {
  private retryInterval: ReturnType<typeof setInterval> | null = null;
  private isOnline: boolean = navigator.onLine;
  private listeners: Set<(stats: SyncStats) => void> = new Set();
  private lastSyncAt: string | null = null;

  constructor() {
    // Monitor online/offline status
    window.addEventListener('online', () => {
      console.log('[SyncService] Back online — starting sync');
      this.isOnline = true;
      this.syncPending();
    });

    window.addEventListener('offline', () => {
      console.log('[SyncService] Gone offline');
      this.isOnline = false;
    });
  }

  /**
   * Initialize the sync service.
   * Starts the retry loop for pending transactions.
   */
  start(): void {
    console.log('[SyncService] Started');

    // Retry pending transactions every 30 seconds
    this.retryInterval = setInterval(() => {
      if (this.isOnline) {
        this.syncPending();
      }
    }, 30_000);

    // Initial sync attempt
    if (this.isOnline) {
      this.syncPending();
    }
  }

  /**
   * Stop the sync service.
   */
  stop(): void {
    if (this.retryInterval) {
      clearInterval(this.retryInterval);
      this.retryInterval = null;
    }
    console.log('[SyncService] Stopped');
  }

  /**
   * Record a fee transaction:
   * 1. Save to local SQLite (via IPC)
   * 2. Attempt push to Supabase
   * 3. Update sync_status accordingly
   */
  async recordFeeTransaction(transaction: Omit<FeeTransaction, 'id' | 'sync_status' | 'created_at' | 'updated_at'>): Promise<FeeTransaction> {
    const now = new Date().toISOString();

    // Step 1: Save to SQLite with status 'pending'
    const localRecord = await window.api.sync.saveFeeTransaction({
      ...transaction,
      sync_status: 'pending',
      created_at: now,
      updated_at: now,
    });

    console.log('[SyncService] Saved locally:', localRecord.id);

    // Step 2: Attempt to push to Supabase
    if (this.isOnline) {
      try {
        await this.pushToSupabase(localRecord);
        await window.api.sync.updateSyncStatus(localRecord.id, 'synced');
        localRecord.sync_status = 'synced';
        console.log('[SyncService] Synced to cloud:', localRecord.id);
      } catch (err) {
        console.warn('[SyncService] Cloud sync failed, will retry:', (err as Error).message);
        // Stays as 'pending', will be retried
      }
    }

    this.notifyListeners();
    return localRecord;
  }

  /**
   * Push a single transaction to Supabase.
   */
  private async pushToSupabase(transaction: FeeTransaction): Promise<void> {
    const { error } = await supabase.from('fee_transactions').upsert(
      {
        id: transaction.id,
        branch_id: transaction.branch_id,
        student_id: transaction.student_id,
        student_name: transaction.student_name,
        amount: transaction.amount,
        payment_mode: transaction.payment_mode,
        receipt_no: transaction.receipt_no,
        payment_date: transaction.payment_date,
        created_at: transaction.created_at,
        updated_at: transaction.updated_at,
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw new Error(`Supabase upsert failed: ${error.message}`);
    }
  }

  /**
   * Sync all pending/failed transactions to Supabase.
   */
  async syncPending(): Promise<number> {
    if (!this.isOnline) return 0;

    try {
      const pending: FeeTransaction[] = await window.api.sync.getPendingTransactions();

      if (pending.length === 0) return 0;

      console.log(`[SyncService] Syncing ${pending.length} pending transactions...`);
      let synced = 0;

      for (const tx of pending) {
        try {
          await this.pushToSupabase(tx);
          await window.api.sync.updateSyncStatus(tx.id!, 'synced');
          synced++;
        } catch (err) {
          console.warn(`[SyncService] Failed to sync tx ${tx.id}:`, (err as Error).message);
          await window.api.sync.updateSyncStatus(tx.id!, 'failed');
        }
      }

      this.lastSyncAt = new Date().toISOString();
      console.log(`[SyncService] Synced ${synced}/${pending.length} transactions`);
      this.notifyListeners();
      return synced;
    } catch (err) {
      console.error('[SyncService] Sync error:', err);
      return 0;
    }
  }

  /**
   * Get sync statistics.
   */
  async getStats(): Promise<SyncStats> {
    try {
      const stats = await window.api.sync.getSyncStats();
      return { ...stats, lastSyncAt: this.lastSyncAt };
    } catch {
      return { pending: 0, synced: 0, failed: 0, lastSyncAt: this.lastSyncAt };
    }
  }

  /**
   * Force retry all failed transactions.
   */
  async retryFailed(): Promise<number> {
    try {
      await window.api.sync.resetFailedToRetry();
      return this.syncPending();
    } catch (err) {
      console.error('[SyncService] Retry failed:', err);
      return 0;
    }
  }

  /**
   * Subscribe to sync status changes.
   */
  onSyncChange(callback: (stats: SyncStats) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private async notifyListeners(): Promise<void> {
    const stats = await this.getStats();
    for (const listener of this.listeners) {
      listener(stats);
    }
  }
}

// Singleton
export const syncService = new SyncService();
