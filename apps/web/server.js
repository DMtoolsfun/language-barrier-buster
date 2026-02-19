const path = require('path');
const express = require('express');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const port = Number(process.env.WEB_PORT || 5173);
const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:4000';

app.get('/config.js', (_req, res) => {
  res.type('application/javascript');
  res.send(`window.__LBB_CONFIG__ = ${JSON.stringify({ API_BASE_URL: apiBaseUrl })};`);
});

app.use(express.static(__dirname));

app.listen(port, () => {
  console.log(`Web listening on http://localhost:${port}`);
});