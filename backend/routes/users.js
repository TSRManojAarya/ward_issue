const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const { authenticateToken, isAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const { role } = req.query;
        let filter = {};
        if (role) filter.role = role;

        const users = await User.find(filter).select('-password');
        res.json(users.map(u => ({
            id: u._id,
            name: u.name,
            email: u.email,
            role: u.role,
            wardId: u.wardId
        })));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', authenticateToken, isAdmin, async (req, res) => {
    const { name, email, password, role, wardId } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            name,
            email,
            password: hashedPassword,
            role,
            wardId: wardId || null
        });
        await user.save();
        res.json({ id: user._id, message: 'User created successfully' });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', authenticateToken, isAdmin, async (req, res) => {
    const { name, email, role, wardId } = req.body;
    const { id } = req.params;

    try {
        await User.findByIdAndUpdate(id, { name, email, role, wardId: wardId || null });
        res.json({ message: 'User updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        if (id === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        // Unassign tasks if staff
        await Complaint.updateMany({ assignedStaffId: id }, { assignedStaffId: null });

        // Delete complaints if citizen
        await Complaint.deleteMany({ citizenId: id });

        const result = await User.findByIdAndDelete(id);

        if (!result) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
