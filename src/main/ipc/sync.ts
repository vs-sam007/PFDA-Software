import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerSyncHandlers(): void {
  const db = getDatabase();

  // Save a fee transaction locally
  ipcMain.handle('sync:saveFeeTransaction', (_event, data: any) => {
    const stmt = db.prepare(`
      INSERT INTO fee_transactions (branch_id, student_id, student_name, amount, payment_mode, receipt_no, payment_date, sync_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.branch_id,
      data.student_id,
      data.student_name,
      data.amount,
      data.payment_mode,
      data.receipt_no,
      data.payment_date,
      data.sync_status || 'pending',
      data.created_at,
      data.updated_at
    );
    return db.prepare('SELECT * FROM fee_transactions WHERE id = ?').get(info.lastInsertRowid);
  });

  // Update sync status of a transaction
  ipcMain.handle('sync:updateSyncStatus', (_event, id: number, status: string) => {
    db.prepare('UPDATE fee_transactions SET sync_status = ?, updated_at = datetime(\'now\') WHERE id = ?').run(status, id);
  });

  // Get all pending/failed transactions for sync
  ipcMain.handle('sync:getPendingTransactions', () => {
    return db.prepare("SELECT * FROM fee_transactions WHERE sync_status IN ('pending', 'failed') ORDER BY created_at ASC").all();
  });

  // Get sync statistics
  ipcMain.handle('sync:getSyncStats', () => {
    const pending = (db.prepare("SELECT COUNT(*) as count FROM fee_transactions WHERE sync_status = 'pending'").get() as any).count;
    const synced = (db.prepare("SELECT COUNT(*) as count FROM fee_transactions WHERE sync_status = 'synced'").get() as any).count;
    const failed = (db.prepare("SELECT COUNT(*) as count FROM fee_transactions WHERE sync_status = 'failed'").get() as any).count;
    return { pending, synced, failed };
  });

  // Reset failed transactions to pending for retry
  ipcMain.handle('sync:resetFailedToRetry', () => {
    db.prepare("UPDATE fee_transactions SET sync_status = 'pending' WHERE sync_status = 'failed'").run();
  });

  // Get fee transactions by branch (for dashboard)
  ipcMain.handle('sync:getFeeTransactionsByBranch', (_event, branchIds: string[]) => {
    if (branchIds.includes('*')) {
      return db.prepare('SELECT * FROM fee_transactions ORDER BY created_at DESC LIMIT 500').all();
    }
    const placeholders = branchIds.map(() => '?').join(', ');
    return db.prepare(`SELECT * FROM fee_transactions WHERE branch_id IN (${placeholders}) ORDER BY created_at DESC LIMIT 500`).all(...branchIds);
  });

  // Get branch-wise revenue
  ipcMain.handle('sync:getBranchRevenue', (_event, branchIds: string[]) => {
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const monthStart = today.substring(0, 7) + '-01';

    if (branchIds.includes('*')) {
      const rows = db.prepare(`
        SELECT branch_id,
               COALESCE(SUM(amount), 0) as total_revenue,
               COALESCE(SUM(CASE WHEN payment_date = ? THEN amount ELSE 0 END), 0) as today_collection,
               COALESCE(SUM(CASE WHEN payment_date >= ? THEN amount ELSE 0 END), 0) as monthly_collection,
               COUNT(*) as total_transactions
        FROM fee_transactions
        GROUP BY branch_id
      `).all(today, monthStart) as any[];
      return rows;
    }

    const placeholders = branchIds.map(() => '?').join(', ');
    const rows = db.prepare(`
      SELECT branch_id,
             COALESCE(SUM(amount), 0) as total_revenue,
             COALESCE(SUM(CASE WHEN payment_date = ? THEN amount ELSE 0 END), 0) as today_collection,
             COALESCE(SUM(CASE WHEN payment_date >= ? THEN amount ELSE 0 END), 0) as monthly_collection,
             COUNT(*) as total_transactions
      FROM fee_transactions
      WHERE branch_id IN (${placeholders})
      GROUP BY branch_id
    `).all(today, monthStart, ...branchIds) as any[];
    return rows;
  });

  // Get all branches
  ipcMain.handle('sync:getBranches', () => {
    return db.prepare('SELECT * FROM branches ORDER BY branch_code').all();
  });

  // Insert a realtime transaction received from Supabase into local SQLite
  ipcMain.handle('sync:insertRealtimeTransaction', (_event, data: any) => {
    // Only insert if we don't already have this transaction locally
    const existing = db.prepare('SELECT id FROM fee_transactions WHERE receipt_no = ?').get(data.receipt_no) as any;
    if (existing) return existing;

    const stmt = db.prepare(`
      INSERT INTO fee_transactions (branch_id, student_id, student_name, amount, payment_mode, receipt_no, payment_date, sync_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'synced', ?, ?)
    `);
    const info = stmt.run(
      data.branch_id,
      data.student_id,
      data.student_name,
      data.amount,
      data.payment_mode,
      data.receipt_no,
      data.payment_date,
      data.created_at,
      data.updated_at
    );
    return db.prepare('SELECT * FROM fee_transactions WHERE id = ?').get(info.lastInsertRowid);
  });
}
