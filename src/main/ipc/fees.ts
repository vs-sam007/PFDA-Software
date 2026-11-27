import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerFeeHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('fees:getAll', (_event, filters?: { student_id?: number; status?: string; branchIds?: string[] }) => {
    let query = `
      SELECT f.*, s.full_name as student_name, s.student_id as student_code, c.name as course_name
      FROM fee_records f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN courses c ON s.course_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters?.student_id) {
      query += ' AND f.student_id = ?';
      params.push(filters.student_id);
    }
    if (filters?.status) {
      query += ' AND f.status = ?';
      params.push(filters.status);
    }

    if (filters?.branchIds && filters.branchIds.length > 0) {
      if (!filters.branchIds.includes('*')) {
        const placeholders = filters.branchIds.map(() => '?').join(',');
        query += ` AND s.branch_id IN (${placeholders})`;
        params.push(...filters.branchIds);
      }
    }

    query += ' ORDER BY f.due_date DESC';
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('fees:createFeeRecord', (_event, data: any) => {
    const stmt = db.prepare(`
      INSERT INTO fee_records (student_id, amount, paid_amount, payment_mode, payment_date, due_date, status, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.student_id,
      data.amount,
      data.paid_amount || 0,
      data.payment_mode || null,
      data.payment_date || null,
      data.due_date,
      data.status || 'pending',
      data.remarks || ''
    );
    return db.prepare(`
      SELECT f.*, s.full_name as student_name, s.student_id as student_code
      FROM fee_records f
      JOIN students s ON f.student_id = s.id
      WHERE f.id = ?
    `).get(info.lastInsertRowid);
  });

  ipcMain.handle('fees:collect', (_event, data: any) => {
    const { student_id, fee_record_id, amount, total_fee, payment_mode, payment_date, due_date, remarks, installments, next_installment_date } = data;

    if (amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    // Create or update fee record
    let feeRecord: any;
    
    // If fee_record_id is provided, we update that exact record
    let existingPending;
    if (fee_record_id) {
      existingPending = db.prepare("SELECT * FROM fee_records WHERE id = ?").get(fee_record_id);
    } else {
      // Fallback: guess by student_id and due_date
      existingPending = db.prepare(
        "SELECT * FROM fee_records WHERE student_id = ? AND due_date = ? AND status IN ('pending', 'partial')"
      ).get(student_id, due_date);
    }

    if (existingPending) {
      const remainingBalance = (existingPending as any).amount - (existingPending as any).paid_amount;
      if (amount > remainingBalance) {
        throw new Error(`Overpayment prevented: Cannot pay more than the remaining balance of ₹${remainingBalance}`);
      }
      
      const newPaidAmount = (existingPending as any).paid_amount + amount;
      
      if (installments > 0 && amount < remainingBalance) {
        // Adjust existing record to be fully paid with what was paid so far
        db.prepare(`
          UPDATE fee_records SET amount = ?, paid_amount = ?, payment_mode = ?, payment_date = ?, status = 'paid', remarks = ?
          WHERE id = ?
        `).run(newPaidAmount, newPaidAmount, payment_mode, payment_date, remarks || '', (existingPending as any).id);
        
        // Generate future installments
        const remainingToSplit = remainingBalance - amount;
        const instAmount = remainingToSplit / installments;
        const currentDate = new Date(next_installment_date || due_date);
        
        for (let i = 0; i < installments; i++) {
          db.prepare(`
            INSERT INTO fee_records (student_id, amount, paid_amount, payment_mode, payment_date, due_date, status, remarks)
            VALUES (?, ?, 0, NULL, NULL, ?, 'pending', '')
          `).run(student_id, instAmount, currentDate.toISOString().split('T')[0]);
          currentDate.setMonth(currentDate.getMonth() + 1);
        }
      } else {
        const newStatus = newPaidAmount >= (existingPending as any).amount ? 'paid' : 'partial';
        db.prepare(`
          UPDATE fee_records SET paid_amount = ?, payment_mode = ?, payment_date = ?, status = ?, remarks = ?
          WHERE id = ?
        `).run(newPaidAmount, payment_mode, payment_date, newStatus, remarks || '', (existingPending as any).id);
      }
      
      feeRecord = db.prepare('SELECT * FROM fee_records WHERE id = ?').get((existingPending as any).id);
    } else {
      // New fee record
      const feeAmountForCurrent = (installments > 0 && total_fee > amount) ? amount : total_fee;
      const statusForCurrent = (amount >= feeAmountForCurrent) ? 'paid' : 'partial';
      
      const stmt = db.prepare(`
        INSERT INTO fee_records (student_id, amount, paid_amount, payment_mode, payment_date, due_date, status, remarks)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const info = stmt.run(student_id, feeAmountForCurrent, amount, payment_mode, payment_date, due_date, statusForCurrent, remarks || '');
      feeRecord = db.prepare('SELECT * FROM fee_records WHERE id = ?').get(info.lastInsertRowid);
      
      if (installments > 0 && total_fee > amount) {
        const remainingToSplit = total_fee - amount;
        const instAmount = remainingToSplit / installments;
        const currentDate = new Date(next_installment_date || due_date);
        
        for (let i = 0; i < installments; i++) {
          db.prepare(`
            INSERT INTO fee_records (student_id, amount, paid_amount, payment_mode, payment_date, due_date, status, remarks)
            VALUES (?, ?, 0, NULL, NULL, ?, 'pending', '')
          `).run(student_id, instAmount, currentDate.toISOString().split('T')[0]);
          currentDate.setMonth(currentDate.getMonth() + 1);
        }
      }
    }

    // Generate receipt
    const year = new Date().getFullYear();
    const prefix = `REC-${year}-`;
    const lastReceipt = db.prepare(
      "SELECT receipt_number FROM receipts WHERE receipt_number LIKE ? ORDER BY receipt_number DESC LIMIT 1"
    ).get(`${prefix}%`) as any;

    let receiptNumber: string;
    if (lastReceipt) {
      const lastNum = parseInt(lastReceipt.receipt_number.split('-').pop(), 10);
      receiptNumber = `${prefix}${String(lastNum + 1).padStart(5, '0')}`;
    } else {
      receiptNumber = `${prefix}00001`;
    }

    const receiptStmt = db.prepare(`
      INSERT INTO receipts (receipt_number, fee_record_id, student_id, amount, payment_mode, payment_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const receiptInfo = receiptStmt.run(receiptNumber, (feeRecord as any).id, student_id, amount, payment_mode, payment_date);

    // [NEW] Insert into fee_transactions for cloud synchronization
    const studentName = data.student_name || 'Unknown Student';
    const branchId = data.branch_id || 'UNKNOWN';
    
    db.prepare(`
      INSERT INTO fee_transactions (branch_id, student_id, student_name, amount, payment_mode, receipt_no, payment_date, sync_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'), datetime('now'))
    `).run(branchId, student_id, studentName, amount, payment_mode, receiptNumber, payment_date);

    return db.prepare(`
      SELECT r.*, s.full_name as student_name, s.student_id as student_code, c.name as course_name
      FROM receipts r
      JOIN students s ON r.student_id = s.id
      LEFT JOIN courses c ON s.course_id = c.id
      WHERE r.id = ?
    `).get(receiptInfo.lastInsertRowid);
  });

  ipcMain.handle('fees:getReceipt', (_event, id: number) => {
    return db.prepare(`
      SELECT r.*, s.full_name as student_name, s.student_id as student_code, c.name as course_name,
             s.mobile as student_mobile, s.father_name, s.branch_id
      FROM receipts r
      JOIN students s ON r.student_id = s.id
      LEFT JOIN courses c ON s.course_id = c.id
      WHERE r.id = ?
    `).get(id);
  });

  ipcMain.handle('fees:getLatestReceiptForFee', (_event, feeRecordId: number) => {
    return db.prepare(`
      SELECT r.id
      FROM receipts r
      WHERE r.fee_record_id = ?
      ORDER BY r.id DESC LIMIT 1
    `).get(feeRecordId);
  });

  ipcMain.handle('fees:getReceiptByNo', (_event, receiptNo: string) => {
    return db.prepare(`
      SELECT r.id
      FROM receipts r
      WHERE r.receipt_number = ?
    `).get(receiptNo);
  });

  ipcMain.handle('fees:getDefaulters', (_event, filters?: { branchIds?: string[] }) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Update overdue status
    db.prepare(`
      UPDATE fee_records SET status = 'overdue' 
      WHERE status = 'pending' AND due_date < ?
    `).run(today);

    let query = `
      SELECT f.*, s.full_name as student_name, s.student_id as student_code, s.mobile as student_mobile,
             c.name as course_name,
             CAST(julianday(?) - julianday(f.due_date) AS INTEGER) as days_overdue
      FROM fee_records f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN courses c ON s.course_id = c.id
      WHERE f.status = 'overdue'
    `;
    const params: any[] = [today];

    if (filters?.branchIds && filters.branchIds.length > 0) {
      if (!filters.branchIds.includes('*')) {
        const placeholders = filters.branchIds.map(() => '?').join(',');
        query += ` AND s.branch_id IN (${placeholders})`;
        params.push(...filters.branchIds);
      }
    }

    query += ' ORDER BY f.due_date ASC';
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('fees:getDueSoon', (_event, days: number) => {
    const today = new Date().toISOString().split('T')[0];
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);
    const futureDateStr = futureDate.toISOString().split('T')[0];

    return db.prepare(`
      SELECT f.*, s.full_name as student_name, s.student_id as student_code, s.mobile as student_mobile,
             c.name as course_name,
             CAST(julianday(f.due_date) - julianday(?) AS INTEGER) as days_until_due
      FROM fee_records f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN courses c ON s.course_id = c.id
      WHERE f.status = 'pending' AND f.due_date BETWEEN ? AND ?
      ORDER BY f.due_date ASC
    `).all(today, today, futureDateStr);
  });

  ipcMain.handle('fees:getHistory', (_event, branchIds: string[]) => {
    // History is synced across branches via fee_transactions
    if (!branchIds || branchIds.length === 0) return [];
    
    if (branchIds.includes('*')) {
      return db.prepare(`
        SELECT * FROM fee_transactions
        ORDER BY created_at DESC
      `).all();
    } else {
      const placeholders = branchIds.map(() => '?').join(',');
      return db.prepare(`
        SELECT * FROM fee_transactions
        WHERE branch_id IN (${placeholders})
        ORDER BY created_at DESC
      `).all(...branchIds);
    }
  });
}
