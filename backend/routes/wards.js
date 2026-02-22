const express = require('express');
const router = express.Router();
const Ward = require('../models/Ward');

router.get('/', async (req, res) => {
    try {
        const wards = await Ward.find();
        res.json(wards);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
