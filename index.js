const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

let pkg = null;
let getInstituteByEiin = null;
let searchInstitutes = null;
let countInstitutes = null;
let getAllInstitutes = null;

try {
  pkg = require('@abdurrahmanbd/bd-institution-list');
  getInstituteByEiin = pkg.getInstituteByEiin;
  searchInstitutes = pkg.searchInstitutes;
  countInstitutes = pkg.countInstitutes;
  getAllInstitutes = pkg.getAllInstitutes;
  console.log('Institution data loaded successfully');
} catch (err) {
  console.error('Failed to load institution data:', err.message);
}

const isReady = typeof getInstituteByEiin === 'function' || typeof getAllInstitutes === 'function';

// হোম রুট
app.get('/', (req, res) => {
  res.json({
    message: "EIIN Lookup API",
    status: isReady ? "ready" : "data not loaded",
    totalInstitutes: typeof countInstitutes === 'function' ? countInstitutes() : undefined,
    endpoints: {
      "EIIN Search": "/eiin/:eiin",
      "Name Search": "/search?q=keyword"
    }
  });
});

// EIIN নম্বর দিয়ে খোঁজা (Number এবং String দুইভাবেই কাজ করবে)
app.get('/eiin/:eiin', (req, res) => {
  if (!isReady) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }

  const eiinStr = String(req.params.eiin).trim();
  const eiinNum = Number(eiinStr);
  let result = null;

  // ১. প্রথমে Number দিয়ে চেষ্টা করবে, না পেলে String দিয়ে
  if (typeof getInstituteByEiin === 'function') {
    if (!isNaN(eiinNum)) {
      result = getInstituteByEiin(eiinNum);
    }
    if (!result) {
      result = getInstituteByEiin(eiinStr);
    }
  }

  // ২. তবুও না পেলে getAllInstitutes থেকে সরাসরি খুঁজবে
  if (!result && typeof getAllInstitutes === 'function') {
    const all = getAllInstitutes();
    if (Array.isArray(all)) {
      result = all.find(item => String(item.eiin || item.EIIN).trim() === eiinStr);
    }
  }

  if (!result) {
    return res.status(404).json({ success: false, message: "Institute not found" });
  }

  res.json({ success: true, data: result });
});

// নাম বা জেলা দিয়ে সার্চ
app.get('/search', (req, res) => {
  if (!isReady) {
    return res.status(503).json({ success: false, message: "Service temporarily unavailable" });
  }

  const q = (req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ success: false, message: "Query parameter 'q' is required" });
  }

  let rawResults = [];
  if (typeof searchInstitutes === 'function') {
    rawResults = searchInstitutes(q);
  } else if (typeof getAllInstitutes === 'function') {
    const all = getAllInstitutes();
    rawResults = all.filter(item => JSON.stringify(item).toLowerCase().includes(q.toLowerCase()));
  }

  const results = Array.isArray(rawResults) ? rawResults.slice(0, 15) : rawResults;

  res.json({
    success: true,
    count: Array.isArray(results) ? results.length : 0,
    data: results
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});

module.exports = app;
