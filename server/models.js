const mongoose = require('mongoose');

// User schema
const userSchema = new mongoose.Schema({
  srn: { type: String, required: true, unique: true },
  name: { type: String },
  email: { type: String },
  branch: { type: String },
  campus: { type: String },
  role: { type: String, enum: ['user', 'receptionist', 'admin'], default: 'user' },
  createdAt: { type: Date, default: Date.now }
});

// Unified Item schema (both lost and found items)
const itemSchema = new mongoose.Schema({
  type: { type: String, enum: ['lost', 'found'], required: true },
  itemName: { type: String, required: true },
  category: { type: String, required: true },
  location: { type: String, required: true },
  description: { type: String },
  photoUrl: { type: String }, // Base64 encoded image or image URL
  reportedBy: { type: String, required: true },
  status: { type: String, enum: ['open', 'claimed'], default: 'open' },
  createdAt: { type: Date, default: Date.now }
});

// Claims schema (tracks who claimed what item)
const claimSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  claimedBy: { type: String, required: true },
  itemType: { type: String, enum: ['lost', 'found'], required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  claimedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
  approvedBy: { type: String } // SRN of receptionist/admin who approved
});

// Subscription schema (user subscriptions to categories)
const subscriptionSchema = new mongoose.Schema({
  srn: { type: String, required: true, unique: true },
  categories: { type: [String], default: [] },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);
const Claim = mongoose.model('Claim', claimSchema);
const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = { User, Item, Claim, Subscription };
