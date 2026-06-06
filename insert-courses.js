const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const os = require('node:os');

// Path to user data db: C:\Users\samsr\AppData\Roaming\pfda software\pfda.db
const dbPath = path.join(os.homedir(), 'AppData', 'Roaming', 'pfda software', 'pfda.db');

try {
  const db = new DatabaseSync(dbPath);
  
  const coursesToInsert = [
    { name: 'NDA', fee: 25000 },
    { name: 'CDS', fee: 20000 },
    { name: 'Foundation', fee: 15000 }
  ];

  for (const c of coursesToInsert) {
    const existing = db.prepare('SELECT id FROM courses WHERE name = ?').get(c.name);
    if (!existing) {
      db.prepare('INSERT INTO courses (name, fee_amount) VALUES (?, ?)').run(c.name, c.fee);
      const newId = db.prepare('SELECT id FROM courses WHERE name = ?').get(c.name).id;
      db.prepare('INSERT INTO batches (name, course_id, timing) VALUES (?, ?, ?)')
        .run(`${c.name} Batch 1`, newId, 'Morning');
      console.log(`Inserted course and batch for ${c.name}`);
    } else {
      console.log(`${c.name} already exists.`);
    }
  }

  db.close();
  console.log('Done!');
} catch(err) {
  console.error('Error:', err.message);
}
