const mongoose = require('mongoose');

const wardSchema = new mongoose.Schema({
  name: { type: String, required: true },
  location: { type: String }
});

module.exports = mongoose.model('Ward', wardSchema);
