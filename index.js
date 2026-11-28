const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

let getByEiin, search;

// প্যাকেজটি নিরাপদভাবে লোড করা হচ্ছে
try {
  const data = require('@abdurrahmanbd/bd-institution-list');
  getByEiin = data.getByEiin;
  search = data.search;
  console.log('Institution data loaded successfully');
} catch (err) {
  console.error('Failed to load institution data:', err.message);
}

// হোম রুট
app.get('/', (req, res) => {
  res.json({
    message: "EIIN Lookup API",
    status: getByEiin ? "ready" : "data not loaded",
    endpoints: {
      "EIIN Search": "/eiin/:eiin",
      "Name Search": "/search?q=keyword"
    }
  });
});

// EIIN নম্বর দিয়ে খোঁজা
app.get('/eiin/:eiin', (req, res) => {
  if (!getByEiin) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }

  const result = getByEiin(req.params.eiin);

  if (!result) {
    return res.status(404).json({ success: false, message: "Institute not found" });
  }

  res.json({ success: true, data: result });
});

// নাম বা জেলা দিয়ে সার্চ
app.get('/search', (req, res) => {
  if (!search) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }

  const q = req.query.q;
  if (!q) {
    return res.status(400).json({ success: false, message: "Query parameter 'q' is required" });
  }

  const results = search(q, { limit: 15 });
  res.json({ success: true, count: results.length, data: results });
});

// লোকাল এবং Render-এর জন্য সার্ভার চালু রাখা
const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`API running on port ${PORT}`);
  });
}

// Vercel-এর জন্য এক্সপোর্ট
module.exports = app;
