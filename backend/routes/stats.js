const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Ward = require('../models/Ward');
const { authenticateToken, isAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, isAdmin, async (req, res) => {
    try {
        const totalComplaints = await Complaint.countDocuments();
        const pendingComplaints = await Complaint.countDocuments({ status: 'Pending' });
        const resolvedComplaints = await Complaint.countDocuments({ status: 'Resolved' });

        // Complaints by ward
        const wards = await Ward.find();
        const byWard = await Promise.all(wards.map(async (w) => {
            const count = await Complaint.countDocuments({ wardId: w._id });
            return { name: w.name, count };
        }));

        const staffCount = await User.countDocuments({ role: 'staff' });
        const citizenCount = await User.countDocuments({ role: 'citizen' });

        res.json({
            total: totalComplaints,
            pending: pendingComplaints,
            resolved: resolvedComplaints,
            staffCount: staffCount,
            citizenCount: citizenCount,
            byWard: byWard.sort((a, b) => b.count - a.count)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
