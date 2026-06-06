const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const APPDATA = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
const USER_DATA = path.join(APPDATA, 'pfda software');
const DB_PATH = path.join(USER_DATA, 'pfda.db');

if (!fs.existsSync(DB_PATH)) {
  console.error("Database not found at:", DB_PATH);
  process.exit(1);
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const db = new DatabaseSync(DB_PATH);

console.log('--- Updating Passwords ---');

const usersToUpdate = [
  { username: 'owner', newPassword: 'PFDA@Admin2026' },
  { username: 'branch001', newPassword: 'Branch001@2026' },
  { username: 'branch002', newPassword: 'Branch002@2026' }
];

for (const user of usersToUpdate) {
  const hash = hashPassword(user.newPassword);
  const result = db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').run(hash, user.username);
  if (result.changes > 0) {
    console.log(`✅ Successfully updated password for user: ${user.username}`);
  } else {
    console.log(`⚠️ User not found in database: ${user.username}`);
  }
}

console.log('\n--- Verifying Old Passwords (Should Fail) ---');
const oldPasswords = [
  { username: 'owner', password: 'owner123' },
  { username: 'branch001', password: 'branch001' },
  { username: 'branch002', password: 'branch002' }
];

let oldFailed = true;
for (const user of oldPasswords) {
  const record = db.prepare('SELECT password_hash FROM users WHERE username = ?').get(user.username);
  if (record && record.password_hash === hashPassword(user.password)) {
    console.log(`❌ FAILED: Old password still works for user: ${user.username}`);
    oldFailed = false;
  } else {
    console.log(`✅ Verified: Old password rejected for user: ${user.username}`);
  }
}

console.log('\n--- Verifying New Passwords (Should Pass) ---');
let newPassed = true;
for (const user of usersToUpdate) {
  const record = db.prepare('SELECT password_hash FROM users WHERE username = ?').get(user.username);
  if (record && record.password_hash === hashPassword(user.newPassword)) {
    console.log(`✅ Verified: New password accepted for user: ${user.username}`);
  } else {
    console.log(`❌ FAILED: New password rejected for user: ${user.username}`);
    newPassed = false;
  }
}

db.close();

if (oldFailed && newPassed) {
  console.log('\n🎉 ALL PASSWORD MIGRATIONS AND VERIFICATIONS COMPLETED SUCCESSFULLY!');
} else {
  console.log('\n⚠️ SOME VERIFICATIONS FAILED. PLEASE CHECK LOGS.');
  process.exit(1);
}
