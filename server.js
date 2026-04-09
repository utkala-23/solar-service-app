const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// ─── MongoDB Schema ───────────────────────────────────────────
const serviceSchema = new mongoose.Schema({
  serviceRequestId: { type: String, required: true, unique: true },
  customerId:       { type: String, required: true },
  customerName:     { type: String },
  address:          { type: String },
  status:           { type: String, enum: ['pending', 'in-progress', 'resolved', 'closed'], default: 'pending' },
  serviceSlot:      { type: String },
  issueCategory:    { type: String },
  panelCount:       { type: Number },
  registeredDate:   { type: String }
});

const ServiceRequest = mongoose.model('ServiceRequest', serviceSchema);

// ─── Seed Sample Data ─────────────────────────────────────────
async function seedData() {
  const count = await ServiceRequest.countDocuments();
  if (count > 0) return;
  await ServiceRequest.insertMany([
    {
      serviceRequestId: 'SR1001',
      customerId: 'CU201',
      customerName: 'Arun Kumar',
      address: '12, Gandhi Nagar, Chennai',
      status: 'pending',
      serviceSlot: 'Morning (9AM-12PM)',
      issueCategory: 'Panel Cleaning',
      panelCount: 6,
      registeredDate: '2025-03-10'
    },
    {
      serviceRequestId: 'SR1002',
      customerId: 'CU202',
      customerName: 'Priya Sharma',
      address: '45, Anna Salai, Coimbatore',
      status: 'resolved',
      serviceSlot: 'Afternoon (2PM-5PM)',
      issueCategory: 'Inverter Fault',
      panelCount: 10,
      registeredDate: '2025-02-20'
    },
    {
      serviceRequestId: 'SR1003',
      customerId: 'CU203',
      customerName: 'Ravi Naidu',
      address: '8, MG Road, Madurai',
      status: 'pending',
      serviceSlot: 'Evening (5PM-7PM)',
      issueCategory: 'Wiring Issue',
      panelCount: 4,
      registeredDate: '2025-04-01'
    }
  ]);
  console.log('✅ Sample data seeded');
}

// ─── Routes ───────────────────────────────────────────────────

// GET: Search record by serviceRequestId + customerId
app.get('/api/service/:srId/:custId', async (req, res) => {
  try {
    const { srId, custId } = req.params;

    // Server-side validation
    if (!srId || !custId) {
      return res.status(400).json({ error: 'Both IDs are required' });
    }

    const record = await ServiceRequest.findOne({
      serviceRequestId: srId.trim().toUpperCase(),
      customerId: custId.trim().toUpperCase()
    });

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json(record);
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// PUT: Update serviceSlot and issueCategory (only if status is 'pending')
app.put('/api/service/:srId', async (req, res) => {
  try {
    const { srId } = req.params;
    const { serviceSlot, issueCategory } = req.body;

    // Server-side validation
    if (!serviceSlot || !issueCategory) {
      return res.status(400).json({ error: 'Service slot and issue category are required' });
    }

    const record = await ServiceRequest.findOne({
      serviceRequestId: srId.trim().toUpperCase()
    });

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Business rule: update only if pending
    if (record.status !== 'pending') {
      return res.status(403).json({
        error: `Update not allowed. Current status is "${record.status}". Only pending records can be updated.`
      });
    }

    record.serviceSlot = serviceSlot;
    record.issueCategory = issueCategory;
    await record.save();

    res.json({ message: 'Record updated successfully', record });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// ─── Connect & Start ─────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB connected');
    await seedData();
    app.listen(process.env.PORT, () => {
      console.log(`🚀 Server running at http://localhost:${process.env.PORT}`);
    });
  })
  .catch(err => console.error('MongoDB connection error:', err));