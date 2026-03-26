const mongoose = require("mongoose");

const TransactionSchema = new mongoose.Schema({
  amount: Number,
  merchant: String,
  reason: String,
  date: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Transaction", TransactionSchema);