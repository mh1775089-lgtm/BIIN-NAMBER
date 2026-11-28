const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

let pkg = null;
let allInstitutions = [];

try {
  pkg = require('@abdurrahmanbd/bd-institution-list');
  
  // প্যাকেজটি সরাসরি অ্যারে নাকি অবজেক্ট তা চেক করে ডেটা বের করা হচ্ছে
  if (Array.isArray(pkg)) {
    allInstitutions = pkg;
  } else if (Array.isArray(pkg.default)) {
    allInstitutions = pkg.default;
  } else if (Array.isArray(pkg.institutions)) {
    allInstitutions = pkg.institutions;
  } else if (Array.isArray(pkg.data)) {
    allInstitutions = pkg.data;
  }
  console.log('Institution data loaded successfully');
} catch (err) {
  console.error('Failed to load institution data:', err.message);
}

// হোম রুট
app.get('/', (req, res) => {
  res.json({
    message: "EIIN Lookup API",
    status: (pkg && (typeof pkg.getByEiin === 'function' || allInstitutions.length > 0)) ? "ready" : "data not loaded",
    packageKeys: pkg && typeof pkg === 'object' && !Array.isArray(pkg) ? Object.keys(pkg) : "Array/Loaded",
    totalRecords: allInstitutions.length || "Handled by package",
    endpoints: {
      "EIIN Search": "/eiin/:eiin",
      "Name Search": "/search?q=keyword"
    }
  });
});

// EIIN নম্বর দিয়ে খোঁজা
app.get('/eiin/:eiin', (req, res) => {
  const eiin = String(req.params.eiin).trim();
  let result = null;

  if (pkg && typeof pkg.getByEiin === 'function') {
    result = pkg.getByEiin(eiin);
  } else if (allInstitutions.length > 0) {
    result = allInstitutions.find(item => String(item.eiin || item.EIIN) === eiin);
  }

  if (!result) {
    return res.status(404).json({ success: false, message: "Institute not found" });
  }

  res.json({ success: true, data: result });
});

// নাম বা জেলা দিয়ে সার্চ
app.get('/search', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) {
    return res.status(400).json({ success: false, message: "Query parameter 'q' is required" });
  }

  let results = [];

  if (pkg && typeof pkg.search === 'function') {
    results = pkg.search(q, { limit: 15 });
  } else if (allInstitutions.length > 0) {
    results = allInstitutions
      .filter(item => JSON.stringify(item).toLowerCase().includes(q))
      .slice(0, 15);
  }

  res.json({ success: true, count: results.length, data: results });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});

module.exports = app;
