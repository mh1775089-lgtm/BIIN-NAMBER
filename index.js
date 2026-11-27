const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

let getByEiin, search;

// প্যাকেজ একবারই লোড হবে
try {
  const data = require('@abdurrahmanbd/bd-institution-list');
  getByEiin = data.getByEiin;
  search = data.search;
  console.log('Data loaded successfully');
} catch (err) {
  console.error('Failed to load data:', err.message);
}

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

app.get('/search', (req, res) => {
  if (!search) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }

  const q = req.query.q;
  if (!q) return res.status(400).json({ success: false, message: "Query required" });

  const results = search(q, { limit: 15 });
  res.json({ success: true, count: results.length, data: results });
});

module.exports = app;   // Vercel-এর জন্য জরুরি
