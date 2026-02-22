require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const wardRoutes = require('./routes/wards');
const userRoutes = require('./routes/users');
const complaintRoutes = require('./routes/complaints');
const statRoutes = require('./routes/stats');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/wards', wardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/stats', statRoutes);

// Database Connection
mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log('Connected to MongoDB');
        await seedDatabase();
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
    });

// Seed Database Function
async function seedDatabase() {
    const User = require('./models/User');
    const Ward = require('./models/Ward');
    const bcrypt = require('bcryptjs');

    const userCount = await User.countDocuments();
    if (userCount === 0) {
        console.log('Seeding database...');

        // Create Wards
        const wards = await Ward.insertMany([
            { name: 'Ward 1 - North', location: 'North District' },
            { name: 'Ward 2 - South', location: 'South District' },
            { name: 'Ward 3 - East', location: 'East District' },
            { name: 'Ward 4 - West', location: 'West District' }
        ]);

        const hashedPassword = await bcrypt.hash('password123', 10);

        // Admin
        await User.create({ name: 'Admin User', email: 'admin@example.com', password: hashedPassword, role: 'admin' });

        // Staff
        await User.create({ name: 'Staff North', email: 'staff1@example.com', password: hashedPassword, role: 'staff', wardId: wards[0]._id });
        await User.create({ name: 'Staff South', email: 'staff2@example.com', password: hashedPassword, role: 'staff', wardId: wards[1]._id });

        // Citizen
        await User.create({ name: 'John Citizen', email: 'citizen@example.com', password: hashedPassword, role: 'citizen', wardId: wards[0]._id });

        console.log('Database seeded!');
    }
}
