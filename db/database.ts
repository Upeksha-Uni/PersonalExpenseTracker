import type { SQLiteDatabase } from 'expo-sqlite';

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string,
) {
  await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    [title, amount, category, new Date().toISOString()],
  );
}

export async function getFilteredExpenses(
  db: SQLiteDatabase,
  category: string,
  searchQuery: string,
) {
  return await db.getAllAsync(
    `SELECT * FROM expenses
     WHERE (? = 'All' OR category = ?)
     AND title LIKE ?
     ORDER BY id DESC`,
    [category, category, `%${searchQuery}%`],
  );
}

export async function getFilteredTotal(
  db: SQLiteDatabase,
  category: string,
  searchQuery: string,
) {
  const result = await db.getFirstAsync<{ total: number }>(
    `SELECT SUM(amount) AS total FROM expenses
     WHERE (? = 'All' OR category = ?)
     AND title LIKE ?`,
    [category, category, `%${searchQuery}%`],
  );

  return result?.total ?? 0;
}

export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string,
) {
  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    [title, amount, category, id],
  );
}

export async function deleteExpense(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}
