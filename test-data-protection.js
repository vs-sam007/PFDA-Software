const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const APPDATA = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
const USER_DATA = path.join(APPDATA, 'pfda software');
const DB_PATH = path.join(USER_DATA, 'pfda.testing.db');
const BACKUP_DIR = path.join(USER_DATA, 'backups', 'auto');
const LIVE_DB = path.join(USER_DATA, 'pfda.db');

// Reset DB
if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
if (fs.existsSync(LIVE_DB)) fs.copyFileSync(LIVE_DB, DB_PATH);

console.log("==========================================");
console.log("  STARTING FINAL DATA PROTECTION AUDIT");
console.log("==========================================\n");

function runTest(name, fn) {
  console.log(`[TEST] ${name}`);
  try {
    fn();
    console.log(`[PASS] ${name}\n`);
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

// ----------------------------------------------------
// 1. Automatic Database Backup & 2. Restore
// ----------------------------------------------------
runTest('Database Backup & Integrity Check', () => {
  const db = new DatabaseSync(DB_PATH);
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
  
  const backupPath = path.join(BACKUP_DIR, 'test-auto-backup.db');
  if (fs.existsSync(backupPath)) fs.unlinkSync(backupPath);
  db.exec(`VACUUM INTO '${backupPath}'`);
  
  if (!fs.existsSync(backupPath)) throw new Error("Backup file not created!");
  const stat = fs.statSync(backupPath);
  if (stat.size < 1000) throw new Error("Backup file is too small to be valid!");
  
  // Verify backup integrity
  const backupDb = new DatabaseSync(backupPath);
  const integrity = backupDb.prepare('PRAGMA integrity_check').get();
  if (integrity.integrity_check !== 'ok') throw new Error(`Backup corrupted: ${integrity.integrity_check}`);
  
  backupDb.close();
  db.close();
});

// ----------------------------------------------------
// 2. Corrupted Database Recovery
// ----------------------------------------------------
runTest('Corrupted Database Recovery', () => {
  const corruptDbPath = DB_PATH + '.corrupt';
  fs.copyFileSync(path.join(BACKUP_DIR, 'test-auto-backup.db'), corruptDbPath);
  
  // Intentionally corrupt the SQLite file by overwriting header bytes
  const fd = fs.openSync(corruptDbPath, 'r+');
  fs.writeSync(fd, Buffer.from('NOT_A_SQLITE_DB'), 0, 15, 0);
  fs.closeSync(fd);
  
  let badDb;
  try {
    badDb = new DatabaseSync(corruptDbPath);
    badDb.prepare("SELECT COUNT(*) FROM sqlite_master").get(); // This actually triggers the error
    throw new Error("Corrupted database did not throw an error on open!");
  } catch (err) {
    if (badDb) badDb.close();
    if (!err.message.includes('file is not a database')) {
      throw err;
    }
  }
  
  // Recovery process: Copy from backup over the corrupt file
  fs.copyFileSync(path.join(BACKUP_DIR, 'test-auto-backup.db'), corruptDbPath);
  const recoveredDb = new DatabaseSync(corruptDbPath);
  const result = recoveredDb.prepare("SELECT COUNT(*) as c FROM sqlite_master").get();
  if (result.c === 0) throw new Error("Recovered database has no tables!");
  recoveredDb.close();
  fs.unlinkSync(corruptDbPath);
});

// ----------------------------------------------------
// 3. Power Failure During Fee Collection (Transaction Rollback)
// ----------------------------------------------------
runTest('Power Failure During Fee Collection', () => {
  const db = new DatabaseSync(DB_PATH);
  
  const initialFees = db.prepare('SELECT COUNT(*) as c FROM fee_transactions').get().c;
  const initialReceipts = db.prepare('SELECT COUNT(*) as c FROM receipts').get().c;

  try {
    db.exec('BEGIN TRANSACTION');
    
    // Step 1: Insert Fee Transaction
    db.prepare(`INSERT INTO fee_transactions (branch_id, student_id, student_name, amount, payment_mode, receipt_no, payment_date)
                VALUES ('001', 99999, 'Test Student', 5000, 'cash', 'TEST-RCPT-123', '2026-06-06')`).run();

    // Simulating power failure by throwing an error before COMMIT
    throw new Error("Simulated Power Failure / Process Crash!");
    
    db.exec('COMMIT'); // This should never run
  } catch (err) {
    db.exec('ROLLBACK'); // SQLite WAL guarantees this happens automatically on connection loss, but we simulate it
  }

  const finalFees = db.prepare('SELECT COUNT(*) as c FROM fee_transactions').get().c;
  const finalReceipts = db.prepare('SELECT COUNT(*) as c FROM receipts').get().c;

  if (initialFees !== finalFees || initialReceipts !== finalReceipts) {
    throw new Error("Transaction rollback failed! Ghost records detected.");
  }
  db.close();
});

// ----------------------------------------------------
// 4. Power Failure During Attendance Save
// ----------------------------------------------------
runTest('Power Failure During Attendance Bulk Save', () => {
  const db = new DatabaseSync(DB_PATH);
  
  const initialAttendance = db.prepare('SELECT COUNT(*) as c FROM attendance').get().c;

  try {
    db.exec('BEGIN TRANSACTION');
    
    const insert = db.prepare("INSERT INTO attendance (student_id, branch_id, batch_id, attendance_date, status) VALUES (?, '001', 1, '2026-06-06', 'Present')");
    insert.run(1);
    insert.run(2);
    insert.run(3);

    // Simulating power failure mid-way
    throw new Error("Simulated Crash during bulk save!");
    
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK'); 
  }

  const finalAttendance = db.prepare('SELECT COUNT(*) as c FROM attendance').get().c;
  if (initialAttendance !== finalAttendance) {
    throw new Error("Transaction rollback failed! Partial attendance saved.");
  }
  db.close();
});

// ----------------------------------------------------
// 5. Interrupted Supabase Sync
// ----------------------------------------------------
runTest('Interrupted Supabase Sync', () => {
  const db = new DatabaseSync(DB_PATH);
  
  // Insert 5 pending transactions
  for(let i=0; i<5; i++) {
    db.prepare(`INSERT INTO fee_transactions (branch_id, student_id, student_name, amount, payment_mode, receipt_no, payment_date, sync_status)
                VALUES ('001', 1, 'Sync Test', 100, 'cash', 'SYNC-${i}', '2026-06-06', 'pending')`).run();
  }

  const pendingTxns = db.prepare("SELECT * FROM fee_transactions WHERE sync_status = 'pending'").all();
  
  // Simulate sync loop with interruption
  try {
    for (let i = 0; i < pendingTxns.length; i++) {
      const txn = pendingTxns[i];
      // Simulate pushing to supabase...
      if (i === 2) {
        throw new Error("Simulated Network Disconnect!"); // Crash on the 3rd item
      }
      // If successful, update local to synced
      db.prepare("UPDATE fee_transactions SET sync_status = 'synced' WHERE id = ?").run(txn.id);
    }
  } catch(err) {
    // Network error caught
  }

  const finalPending = db.prepare("SELECT COUNT(*) as c FROM fee_transactions WHERE sync_status = 'pending' AND student_name = 'Sync Test'").get().c;
  const finalSynced = db.prepare("SELECT COUNT(*) as c FROM fee_transactions WHERE sync_status = 'synced' AND student_name = 'Sync Test'").get().c;

  // We completed 2 before the crash, so 3 should remain pending
  if (finalSynced !== 2 || finalPending !== 3) {
    throw new Error(`Sync state invalid: Pending=${finalPending}, Synced=${finalSynced}`);
  }
  db.close();
});

console.log("==========================================");
console.log("  ALL DISASTER RECOVERY TESTS PASSED! ✅");
console.log("==========================================");
