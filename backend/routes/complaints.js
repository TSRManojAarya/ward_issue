const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

// Multer setup
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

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

router.post('/', authenticateToken, upload.single('image'), async (req, res) => {
    const { address, description, category, wardId, providerName, phoneNumber } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const title = address;

    try {
        const complaint = new Complaint({
            title,
            description,
            category,
            imageUrl,
            wardId,
            citizenId: req.user.id,
            status: 'Pending',
            address,
            providerName,
            phoneNumber
        });
        await complaint.save();
        res.json({ id: complaint._id, message: 'Complaint submitted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/', authenticateToken, async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === 'citizen') {
            filter.citizenId = req.user.id;
        } else if (req.user.role === 'staff') {
            const staffUser = await User.findById(req.user.id);
            if (!staffUser) return res.status(401).json({ error: 'User not found, please re-login' });

            const orConditions = [{ assignedStaffId: staffUser._id }];
            if (staffUser.wardId) {
                orConditions.push({ wardId: staffUser.wardId });
            }
            filter.$or = orConditions;
        }

        const complaints = await Complaint.find(filter)
            .populate('wardId', 'name')
            .populate('citizenId', 'name')
            .populate('assignedStaffId', 'name')
            .sort({ createdAt: -1 });

        res.json(complaints.map(c => ({
            ...c._doc,
            id: c._id,
            wardName: c.wardId ? c.wardId.name : null,
            citizenName: c.citizenId ? c.citizenId.name : null,
            staffName: c.assignedStaffId ? c.assignedStaffId.name : null
        })));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id/assign', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const { staffId } = req.body;
    const { id } = req.params;

    try {
        await Complaint.findByIdAndUpdate(id, { assignedStaffId: staffId, status: 'Assigned' });
        res.json({ message: 'Staff assigned successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role === 'citizen') return res.sendStatus(403);
    const { status, resolutionNotes } = req.body;
    const { id } = req.params;

    try {
        await Complaint.findByIdAndUpdate(id, { status, resolutionNotes });
        res.json({ message: 'Status updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
