import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerSearchHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('search:global', (_event, query: string) => {
    if (!query || query.trim().length < 2) return [];

    const searchTerm = `%${query.trim()}%`;
    const results: any[] = [];

    // Search students
    const students = db.prepare(`
      SELECT id, full_name as title, student_id as code, 
             'Student • ' || COALESCE(mobile, '') as subtitle,
             'student' as type
      FROM students 
      WHERE full_name LIKE ? OR student_id LIKE ? OR mobile LIKE ?
      LIMIT 10
    `).all(searchTerm, searchTerm, searchTerm);
    results.push(...students);

    // Search teachers
    const teachers = db.prepare(`
      SELECT id, name as title, teacher_id as code,
             'Teacher • ' || COALESCE(subject, '') as subtitle,
             'teacher' as type
      FROM teachers 
      WHERE name LIKE ? OR teacher_id LIKE ? OR mobile LIKE ?
      LIMIT 10
    `).all(searchTerm, searchTerm, searchTerm);
    results.push(...teachers);

    // Search enquiries
    const enquiries = db.prepare(`
      SELECT id, name as title, enquiry_id as code,
             'Enquiry • ' || COALESCE(course_interested, '') as subtitle,
             'enquiry' as type
      FROM enquiries 
      WHERE name LIKE ? OR enquiry_id LIKE ? OR mobile LIKE ?
      LIMIT 10
    `).all(searchTerm, searchTerm, searchTerm);
    results.push(...enquiries);

    return results.slice(0, 20);
  });
}
