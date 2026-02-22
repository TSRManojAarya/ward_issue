import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db from './server/db';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_12345';

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
});
const upload = multer({ storage: storage });

// Serve uploaded files statically
app.use('/uploads', express.static(uploadDir));

// --- API Routes ---

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, wardId } = req.body;
  
  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO users (name, email, password, role, wardId) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(name, email, hashedPassword, role || 'citizen', wardId || null);
    
    const token = jwt.sign({ id: info.lastInsertRowid, email, role: role || 'citizen' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: info.lastInsertRowid, name, email, role: role || 'citizen', wardId } });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  try {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const user: any = stmt.get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, wardId: user.wardId } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  try {
    const stmt = db.prepare('SELECT id, name, email, role, wardId FROM users WHERE id = ?');
    const user = stmt.get(req.user.id);
    if (!user) return res.sendStatus(404);
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Ward Routes
app.get('/api/wards', (req, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM wards');
    const wards = stmt.all();
    res.json(wards);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// User Routes
app.get('/api/users', authenticateToken, (req: any, res) => {
  try {
    const { role } = req.query;
    let query = 'SELECT id, name, email, role, wardId FROM users';
    const params = [];
    
    if (role) {
      query += ' WHERE role = ?';
      params.push(role);
    }
    
    const stmt = db.prepare(query);
    const users = stmt.all(...params);
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/users/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { name, email, role, wardId } = req.body;
  const { id } = req.params;

  try {
    const stmt = db.prepare('UPDATE users SET name = ?, email = ?, role = ?, wardId = ? WHERE id = ?');
    stmt.run(name, email, role, wardId || null, id);
    res.json({ message: 'User updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/users/:id', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { id } = req.params;
  const userId = parseInt(id);

  try {
    // Prevent deleting self
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    // Use transaction to clean up related data first
    const deleteUser = db.transaction((targetId) => {
      // Unassign tasks if staff
      db.prepare('UPDATE complaints SET assignedStaffId = NULL WHERE assignedStaffId = ?').run(targetId);
      
      // Delete complaints if citizen (since citizenId is NOT NULL)
      db.prepare('DELETE FROM complaints WHERE citizenId = ?').run(targetId);

      // Delete the user
      return db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
    });

    const info = deleteUser(userId);

    if (info.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Complaint Routes
app.post('/api/complaints', authenticateToken, upload.single('image'), (req: any, res) => {
  const { address, description, category, wardId, providerName, phoneNumber } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  
  // Use address as title for backward compatibility
  const title = address;

  try {
    const stmt = db.prepare(`
      INSERT INTO complaints (title, description, category, imageUrl, wardId, citizenId, status, address, providerName, phoneNumber)
      VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)
    `);
    const info = stmt.run(title, description, category, imageUrl, wardId, req.user.id, address, providerName, phoneNumber);
    res.json({ id: info.lastInsertRowid, message: 'Complaint submitted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/complaints', authenticateToken, (req: any, res) => {
  try {
    let query = `
      SELECT c.*, w.name as wardName, u.name as citizenName, s.name as staffName
      FROM complaints c
      LEFT JOIN wards w ON c.wardId = w.id
      LEFT JOIN users u ON c.citizenId = u.id
      LEFT JOIN users s ON c.assignedStaffId = s.id
    `;
    const params = [];

    // Role-based filtering
    if (req.user.role === 'citizen') {
      query += ' WHERE c.citizenId = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'staff') {
      // Staff sees complaints in their ward OR assigned to them
      const staffUser = db.prepare('SELECT wardId FROM users WHERE id = ?').get(req.user.id) as any;
      if (staffUser && staffUser.wardId) {
         query += ' WHERE c.wardId = ?';
         params.push(staffUser.wardId);
      } else {
         query += ' WHERE c.assignedStaffId = ?';
         params.push(req.user.id);
      }
    }
    // Admin sees all

    query += ' ORDER BY c.createdAt DESC';

    const stmt = db.prepare(query);
    const complaints = stmt.all(...params);
    res.json(complaints);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/complaints/:id/assign', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { staffId } = req.body;
  const { id } = req.params;

  try {
    const stmt = db.prepare('UPDATE complaints SET assignedStaffId = ?, status = ? WHERE id = ?');
    stmt.run(staffId, 'Assigned', id);
    res.json({ message: 'Staff assigned successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/complaints/:id/status', authenticateToken, (req: any, res) => {
  if (req.user.role === 'citizen') return res.sendStatus(403);
  const { status, resolutionNotes } = req.body;
  const { id } = req.params;

  try {
    const stmt = db.prepare('UPDATE complaints SET status = ?, resolutionNotes = ? WHERE id = ?');
    stmt.run(status, resolutionNotes, id);
    res.json({ message: 'Status updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stats', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  
  try {
    const totalComplaints = db.prepare('SELECT count(*) as count FROM complaints').get() as any;
    const pendingComplaints = db.prepare("SELECT count(*) as count FROM complaints WHERE status = 'Pending'").get() as any;
    const resolvedComplaints = db.prepare("SELECT count(*) as count FROM complaints WHERE status = 'Resolved'").get() as any;
    
    // Complaints by ward
    const byWard = db.prepare(`
      SELECT w.name, count(c.id) as count 
      FROM wards w 
      LEFT JOIN complaints c ON w.id = c.wardId 
      GROUP BY w.id
      ORDER BY count DESC
    `).all();

    const staffCount = db.prepare("SELECT count(*) as count FROM users WHERE role = 'staff'").get() as any;
    const citizenCount = db.prepare("SELECT count(*) as count FROM users WHERE role = 'citizen'").get() as any;

    res.json({
      total: totalComplaints.count,
      pending: pendingComplaints.count,
      resolved: resolvedComplaints.count,
      staffCount: staffCount.count,
      citizenCount: citizenCount.count,
      byWard
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users', authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.sendStatus(403);
  const { name, email, password, role, wardId } = req.body;

  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO users (name, email, password, role, wardId) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(name, email, hashedPassword, role, wardId || null);
    res.json({ id: info.lastInsertRowid, message: 'User created successfully' });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});


// --- Vite Integration ---

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
