const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const axios = require('axios');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const { User, Item, Claim, Subscription } = require('./models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/slf';
const PESU_AUTH_URL = process.env.PESU_AUTH_URL || 'https://pesu-auth.onrender.com/authenticate';
const PORT = process.env.PORT || 4000;

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const FRONTEND_ORIGIN_ALT = process.env.FRONTEND_ORIGIN_ALT || 'http://localhost:5174';

// Connect to MongoDB
mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('[DB] Connected to MongoDB Atlas'))
  .catch(err => console.error('[DB] MongoDB connection error:', err));

const app = express();
app.use(express.json());
app.use(cors({ origin: [FRONTEND_ORIGIN, FRONTEND_ORIGIN_ALT] }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: [FRONTEND_ORIGIN, FRONTEND_ORIGIN_ALT] } });

// Socket.IO connection handling
io.on('connection', (socket) => {
  socket.data.subscriptions = [];

  socket.on('subscribe', async (data) => {
    const { srn, categories = [] } = data;
    socket.data.userSrn = srn;
    socket.data.subscriptions = Array.isArray(categories) ? categories : [];

    // Save subscriptions to database
    try {
      await Subscription.findOneAndUpdate(
        { srn },
        { categories, updatedAt: new Date() },
        { upsert: true, new: true }
      );
      console.log(`[SOCKET] ${srn} subscribed to: ${categories.join(', ')}`);
    } catch (err) {
      console.error('[SOCKET] Subscription error:', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[SOCKET] User ${socket.data.userSrn} disconnected`);
  });
});

// ==================== AUTHENTICATION ====================
// Enhanced auth endpoint with user auto-creation and role fetching
app.post('/auth/login', async (req, res) => {
  try {
    const { srn, password } = req.body;
    if (!srn || !password) {
      return res.status(400).json({ error: 'Missing srn or password' });
    }

    console.log(`[AUTH] Authenticating SRN: ${srn}`);

    // Authenticate with PESUAuth
    const authResp = await axios.post(
      PESU_AUTH_URL,
      { username: srn, password },
      { timeout: 10000 }
    );

    if (authResp.status !== 200) {
      return res.status(401).json({ error: 'Authentication failed' });
    }

    // Check if user exists, if not create them
    let user = await User.findOne({ srn });
    if (!user) {
      user = new User({
        srn,
        name: authResp.data.name || srn,
        email: authResp.data.email,
        branch: authResp.data.branch,
        campus: authResp.data.campus,
        role: 'user'
      });
      await user.save();
      console.log(`[AUTH] User created: ${srn}`);
    }

    console.log(`[AUTH] Authentication successful for ${srn}`);
    return res.status(200).json({
      srn: user.srn,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    console.error(`[AUTH] Error: ${err.message}`);
    if (err.response) {
      return res.status(err.response.status).json({ error: err.response.data?.error || 'Authentication failed' });
    }
    return res.status(502).json({ error: 'Authentication service unavailable' });
  }
});

// Get user info and role
app.get('/auth/user/:srn', async (req, res) => {
  try {
    let user = await User.findOne({ srn: req.params.srn });
    if (!user) {
      user = new User({ srn: req.params.srn, role: 'user' });
      await user.save();
    }
    return res.json({
      srn: user.srn,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ==================== ITEMS MODULE ====================
// Create a new item (lost or found)
app.post('/items/create', async (req, res) => {
  try {
    const { type, itemName, category, location, description, reportedBy } = req.body;

    if (!type || !itemName || !category || !location || !reportedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const item = new Item({
      type,
      itemName,
      category,
      location,
      description,
      reportedBy,
      status: 'open'
    });

    await item.save();
    console.log(`[ITEMS] ${type} item created: ${item._id}`);

    // Emit real-time notification
    io.emit('item-created', {
      type,
      item
    });

    // Notify subscribers of this category
    const subscribers = await Subscription.find({ categories: category });
    subscribers.forEach((sub) => {
      io.sockets.sockets.forEach((socket) => {
        if (socket.data.userSrn === sub.srn && type === 'found') {
          socket.emit('found-item-match', item);
        }
      });
    });

    return res.status(201).json({ ok: true, item });
  } catch (err) {
    console.error('[ITEMS] Error:', err.message);
    return res.status(400).json({ error: 'Failed to save item' });
  }
});

// Fetch all items with filters
app.get('/items', async (req, res) => {
  try {
    const { type, status, category } = req.query;
    const filter = {};

    if (type) filter.type = type;
    if (status) filter.status = status;
    if (category) filter.category = category;

    const items = await Item.find(filter).sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch items' });
  }
});

// Fetch items by type (lost or found)
app.get('/items/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { status } = req.query;

    const filter = { type };
    if (status) filter.status = status;

    const items = await Item.find(filter).sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch items' });
  }
});

// Fetch items reported by a specific user
app.get('/items/user/:srn', async (req, res) => {
  try {
    const items = await Item.find({ reportedBy: req.params.srn }).sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user items' });
  }
});

// ==================== CLAIMS MODULE ====================
// Create a claim for an item
app.post('/claims/create', async (req, res) => {
  try {
    const { itemId, claimedBy, itemType } = req.body;

    if (!itemId || !claimedBy || !itemType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify item exists
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    // Create claim
    const claim = new Claim({
      itemId,
      claimedBy,
      itemType,
      status: 'pending'
    });

    await claim.save();
    console.log(`[CLAIMS] Claim created: ${claim._id}`);

    // Emit real-time notification
    io.emit('claim-created', {
      itemId,
      claimedBy,
      claimId: claim._id
    });

    return res.status(201).json({ ok: true, claim });
  } catch (err) {
    console.error('[CLAIMS] Error:', err.message);
    return res.status(400).json({ error: 'Failed to create claim' });
  }
});

// Fetch claims (receptionist/admin can verify)
app.get('/claims', async (req, res) => {
  try {
    const { status, itemId } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (itemId) filter.itemId = itemId;

    const claims = await Claim.find(filter).sort({ claimedAt: -1 });
    return res.json(claims);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch claims' });
  }
});

// Approve/Reject a claim (admin/receptionist only)
app.put('/claims/:claimId/verify', async (req, res) => {
  try {
    const { claimId } = req.params;
    const { status, approvedBy } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const claim = await Claim.findByIdAndUpdate(
      claimId,
      {
        status,
        approvedAt: new Date(),
        approvedBy
      },
      { new: true }
    );

    if (!claim) {
      return res.status(404).json({ error: 'Claim not found' });
    }

    // Update item status if approved
    if (status === 'approved') {
      await Item.findByIdAndUpdate(claim.itemId, { status: 'claimed' });
    }

    console.log(`[CLAIMS] Claim ${claimId} ${status}`);

    // Emit real-time notification
    io.emit('claim-verified', {
      claimId,
      status,
      approvedBy
    });

    return res.json(claim);
  } catch (err) {
    return res.status(400).json({ error: 'Failed to verify claim' });
  }
});

// ==================== SUBSCRIPTIONS MODULE ====================
// Create or update subscription
app.post('/subscriptions', async (req, res) => {
  try {
    const { srn, categories } = req.body;

    if (!srn) {
      return res.status(400).json({ error: 'Missing srn' });
    }

    const subscription = await Subscription.findOneAndUpdate(
      { srn },
      { categories, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    console.log(`[SUBSCRIPTIONS] Updated for ${srn}`);
    return res.json(subscription);
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update subscription' });
  }
});

// Fetch user subscriptions
app.get('/subscriptions/:srn', async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ srn: req.params.srn });
    return res.json(subscription || { srn: req.params.srn, categories: [] });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

// ==================== ADMIN DASHBOARD ====================
// Get system statistics
app.get('/stats', async (req, res) => {
  try {
    const lostTotal = await Item.countDocuments({ type: 'lost' });
    const lostOpen = await Item.countDocuments({ type: 'lost', status: 'open' });
    const lostClaimed = await Item.countDocuments({ type: 'lost', status: 'claimed' });

    const foundTotal = await Item.countDocuments({ type: 'found' });
    const foundOpen = await Item.countDocuments({ type: 'found', status: 'open' });
    const foundClaimed = await Item.countDocuments({ type: 'found', status: 'claimed' });

    const totalUsers = await User.countDocuments();
    const totalClaims = await Claim.countDocuments();
    const pendingClaims = await Claim.countDocuments({ status: 'pending' });

    return res.json({
      lost: { total: lostTotal, open: lostOpen, claimed: lostClaimed },
      found: { total: foundTotal, open: foundOpen, claimed: foundClaimed },
      totalUsers,
      totalClaims,
      pendingClaims
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Update user role (admin only)
app.put('/admin/user/:srn/role', async (req, res) => {
  try {
    const { role } = req.body;

    if (!['user', 'receptionist', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const user = await User.findOneAndUpdate(
      { srn: req.params.srn },
      { role },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`[ADMIN] User ${req.params.srn} role updated to ${role}`);
    return res.json(user);
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update user role' });
  }
});

// Get all users (admin only)
app.get('/admin/users', async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Start server
server.listen(PORT, () => {
  console.log(`[SERVER] SLF backend listening on http://localhost:${PORT}`);
  console.log(`[SERVER] Environment: ${process.env.NODE_ENV || 'development'}`);
});
