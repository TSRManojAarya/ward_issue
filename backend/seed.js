require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Ward = require('./models/Ward');
const Complaint = require('./models/Complaint');

async function seed() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB for seeding...');

        // Clear existing data
        await User.deleteMany({});
        await Ward.deleteMany({});
        await Complaint.deleteMany({});
        console.log('Cleared existing data.');

        // Create Wards
        const wards = await Ward.insertMany([
            { name: 'Ward 1 - North', location: 'North District' },
            { name: 'Ward 2 - South', location: 'South District' },
            { name: 'Ward 3 - East', location: 'East District' },
            { name: 'Ward 4 - West', location: 'West District' }
        ]);
        console.log('Wards seeded.');

        const hashedPassword = await bcrypt.hash('password123', 10);

        // Create Users
        const users = [
            { name: 'Admin User', email: 'admin@example.com', password: hashedPassword, role: 'admin' },
            { name: 'Staff North', email: 'staff1@example.com', password: hashedPassword, role: 'staff', wardId: wards[0]._id },
            { name: 'Staff South', email: 'staff2@example.com', password: hashedPassword, role: 'staff', wardId: wards[1]._id },
            { name: 'John Citizen', email: 'citizen@example.com', password: hashedPassword, role: 'citizen', wardId: wards[0]._id }
        ];

        await User.insertMany(users);
        console.log('Users seeded.');

        console.log('Database seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
}

seed();
