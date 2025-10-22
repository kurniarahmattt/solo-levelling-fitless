import * as SQLite from 'expo-sqlite';

let database: SQLite.SQLiteDatabase | null = null;

const migrationStatements: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    xp INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    streakDays INTEGER NOT NULL DEFAULT 0,
    lastActiveDate TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS quests (
    id TEXT PRIMARY KEY NOT NULL,
    dateISO TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    metric TEXT NOT NULL,
    target REAL NOT NULL,
    difficulty TEXT NOT NULL,
    xpReward INTEGER NOT NULL,
    goldReward INTEGER NOT NULL,
    status TEXT NOT NULL,
    completedAt TEXT,
    source TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS inventory (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slot TEXT NOT NULL,
    rarity TEXT NOT NULL,
    priceGold INTEGER NOT NULL,
    equipped INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE TABLE IF NOT EXISTS shop_items (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slot TEXT NOT NULL,
    rarity TEXT NOT NULL,
    priceGold INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL,
    amount INTEGER NOT NULL,
    createdAt TEXT NOT NULL,
    metadata TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS health_daily (
    dateISO TEXT PRIMARY KEY NOT NULL,
    steps INTEGER NOT NULL,
    activeMin INTEGER NOT NULL,
    distanceKm REAL NOT NULL,
    workouts INTEGER NOT NULL,
    hrZone2Min INTEGER
  );`,
  `CREATE INDEX IF NOT EXISTS idx_quests_dateISO ON quests (dateISO);`,
  `CREATE INDEX IF NOT EXISTS idx_health_daily_dateISO ON health_daily (dateISO);`
];

const runMigrations = async (db: SQLite.SQLiteDatabase) => {
  await new Promise<void>((resolve, reject) => {
    db.transaction(
      (tx) => {
        migrationStatements.forEach((statement) => {
          tx.executeSql(statement);
        });
      },
      (error) => reject(error),
      () => resolve()
    );
  });
};

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!database) {
    database = SQLite.openDatabase('healthquest.db');
    await runMigrations(database);
  }
  return database;
};

export const executeSql = async <T = any>(
  query: string,
  params: (string | number | null)[] = []
): Promise<T[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        query,
        params,
        (_, result) => {
          const rows: T[] = [];
          for (let i = 0; i < result.rows.length; i += 1) {
            rows.push(result.rows.item(i));
          }
          resolve(rows);
        },
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};

export const executeSqlNonQuery = async (
  query: string,
  params: (string | number | null)[] = []
): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        query,
        params,
        () => resolve(),
        (_, error) => {
          reject(error);
          return false;
        }
      );
    });
  });
};
