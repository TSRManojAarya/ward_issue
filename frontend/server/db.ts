import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const db = new Database('ward_system.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('citizen', 'admin', 'staff')) NOT NULL,
    wardId INTEGER,
    FOREIGN KEY(wardId) REFERENCES wards(id)
  );

  CREATE TABLE IF NOT EXISTS wards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    imageUrl TEXT,
    wardId INTEGER NOT NULL,
    citizenId INTEGER NOT NULL,
    assignedStaffId INTEGER,
    status TEXT CHECK(status IN ('Pending', 'Assigned', 'In Progress', 'Resolved')) DEFAULT 'Pending',
    resolutionNotes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(wardId) REFERENCES wards(id),
    FOREIGN KEY(citizenId) REFERENCES users(id),
    FOREIGN KEY(assignedStaffId) REFERENCES users(id)
  );
`);

// Seed initial data if empty
const userCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };

// Migration for new columns
try { db.prepare('ALTER TABLE complaints ADD COLUMN address TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE complaints ADD COLUMN providerName TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE complaints ADD COLUMN phoneNumber TEXT').run(); } catch (e) {}

if (userCount.count === 0) {
  console.log('Seeding database...');
  
  // Create Wards
  const insertWard = db.prepare('INSERT INTO wards (name, location) VALUES (?, ?)');
  insertWard.run('Ward 1 - North', 'North District');
  insertWard.run('Ward 2 - South', 'South District');
  insertWard.run('Ward 3 - East', 'East District');
  insertWard.run('Ward 4 - West', 'West District');

  // Create Users
  const insertUser = db.prepare('INSERT INTO users (name, email, password, role, wardId) VALUES (?, ?, ?, ?, ?)');
  const hashedPassword = bcrypt.hashSync('password123', 10);

  // Admin
  insertUser.run('Admin User', 'admin@example.com', hashedPassword, 'admin', null);

  // Staff
  insertUser.run('Staff North', 'staff1@example.com', hashedPassword, 'staff', 1);
  insertUser.run('Staff South', 'staff2@example.com', hashedPassword, 'staff', 2);

  // Citizen
  insertUser.run('John Citizen', 'citizen@example.com', hashedPassword, 'citizen', 1);
  
  console.log('Database seeded!');
}

export default db;
