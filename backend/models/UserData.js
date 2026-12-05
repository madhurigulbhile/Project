const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  email: { type: String, required: true },
  key:   { type: String, required: true },
  value: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

schema.index({ email: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("UserData", schema);