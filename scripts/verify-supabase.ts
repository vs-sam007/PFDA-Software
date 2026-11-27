import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8').split('\n').reduce((acc, line) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {} as any);

const supabaseUrl = env['VITE_SUPABASE_URL'];
const supabaseKey = env['VITE_SUPABASE_PUBLISHABLE_KEY'];



if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const clientOwner = createClient(supabaseUrl, supabaseKey);
const clientB1 = createClient(supabaseUrl, supabaseKey);
const clientB2 = createClient(supabaseUrl, supabaseKey);

async function runTest() {
  console.log("=== SUPABASE ARCHITECTURE VERIFICATION ===\n");

  // 1. Authenticate users
  console.log("1. Authenticating users...");
  const authOwner = await clientOwner.auth.signInWithPassword({ email: 'owner@pfda.local', password: 'owner123' });
  if (authOwner.error) console.error("   ❌ Failed to login owner:", authOwner.error.message);
  else console.log("   ✅ Owner logged in");

  const authB1 = await clientB1.auth.signInWithPassword({ email: 'branch001@pfda.local', password: 'branch001' });
  if (authB1.error) console.error("   ❌ Failed to login branch001:", authB1.error.message);
  else console.log("   ✅ Branch001 logged in");

  const authB2 = await clientB2.auth.signInWithPassword({ email: 'branch002@pfda.local', password: 'branch002' });
  if (authB2.error) console.error("   ❌ Failed to login branch002:", authB2.error.message);
  else console.log("   ✅ Branch002 logged in");

  if (authOwner.error || authB1.error || authB2.error) {
    console.error("\nCannot proceed with tests without successful authentication.");
    process.exit(1);
  }

  // 2. Verify schema setup
  console.log("\n2. Verifying schema structure...");
  const { data: usersData, error: usersErr } = await clientOwner.from('users').select('*');
  if (usersErr) console.error("   ❌ Failed to query users table:", usersErr.message);
  else {
    console.log("   ✅ Users table exists and accessible");
    console.log(`   ✅ Seed data inserted (${usersData.length} users found)`);
  }

  const { error: branchesErr } = await clientOwner.from('branches').select('*');
  if (branchesErr) console.error("   ❌ Failed to query branches table:", branchesErr.message);
  else console.log("   ✅ Branches table exists");

  // 3. Create a test transaction from Branch 002
  console.log("\n3. Testing RLS Data Isolation...");
  const testTxId = Date.now();
  const testTx = {
    id: testTxId,
    branch_id: '002',
    student_id: 999,
    student_name: 'Test Student',
    amount: 1500,
    payment_mode: 'Cash',
    receipt_no: `REC-${testTxId}`,
    payment_date: new Date().toISOString().split('T')[0],
    sync_status: 'synced'
  };

  console.log("   -> Inserting transaction as branch002...");
  const { error: insertErr } = await clientB2.from('fee_transactions').insert([testTx]);
  if (insertErr) {
    console.error("   ❌ Failed to insert transaction:", insertErr.message);
    process.exit(1);
  }
  console.log("   ✅ Transaction inserted successfully");

  // 4. Verify Branch 002 can see it
  const { data: b2View, error: b2Err } = await clientB2.from('fee_transactions').select('*').eq('id', testTxId);
  if (b2Err || !b2View || b2View.length === 0) console.error("   ❌ Branch002 cannot view their own transaction");
  else console.log("   ✅ Branch002 can view transaction (Expected)");

  // 5. Verify Branch 001 CANNOT see it
  const { data: b1View, error: b1Err } = await clientB1.from('fee_transactions').select('*').eq('id', testTxId);
  if (b1Err) console.error("   ❌ Branch001 query failed:", b1Err.message);
  else if (b1View && b1View.length > 0) console.error("   ❌ Branch001 CAN view transaction! (SECURITY FLAW)");
  else console.log("   ✅ Branch001 CANNOT view transaction (Expected strict isolation)");

  // 6. Verify Owner CAN see it
  const { data: ownerView, error: ownerErr } = await clientOwner.from('fee_transactions').select('*').eq('id', testTxId);
  if (ownerErr || !ownerView || ownerView.length === 0) console.error("   ❌ Owner cannot view transaction (SECURITY FLAW)");
  else console.log("   ✅ Owner can view transaction (Expected full access)");

  console.log("\n=== VERIFICATION COMPLETE ===");
}

runTest();
