const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Transaction = require('../models/Transaction');

// ── MIDDLEWARE: CHECK LOGIN ────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token, access denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
}

// ── GET ALL TRANSACTIONS ───────────────────────────────
router.get('/', authMiddleware, async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.userId })
      .sort({ date: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── ADD TRANSACTION ────────────────────────────────────
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, amount, category, type, notes } = req.body;

    const transaction = new Transaction({
      userId: req.userId,
      name,
      amount,
      category,
      type,
      notes,
      date: new Date()
    });

    await transaction.save();
    res.status(201).json(transaction);

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── DELETE TRANSACTION ─────────────────────────────────
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Make sure user owns this transaction
    if (transaction.userId.toString() !== req.userId) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ message: 'Transaction deleted' });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;