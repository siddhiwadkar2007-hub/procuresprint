const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const config = require('./config/env');
const { query } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const challengeRoutes = require('./routes/challengeRoutes');
const startupRoutes = require('./routes/startupRoutes');
const matchingRoutes = require('./routes/matchingRoutes');
const proposalRoutes = require('./routes/proposalRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');
const pilotRoutes = require('./routes/pilotRoutes');
const kpiDecisionRoutes = require('./routes/kpiDecisionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const selectionRoutes = require('./routes/selectionRoutes');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  [
    config.frontendUrl,
    process.env.RENDER_EXTERNAL_URL,
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim()) : []),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5000',
  ].filter(Boolean)
);

app.use(
  cors((req, callback) => {
    const requestOrigin = req.header('Origin');
    const selfOrigin = `${req.protocol}://${req.get('host')}`;
    const allow = !requestOrigin || requestOrigin === selfOrigin || allowedOrigins.has(requestOrigin);
    callback(null, { origin: allow, credentials: true });
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/uploads/:filename', async (req, res, next) => {
  try {
    const { filename } = req.params;
    if (!filename || filename.includes('..') || filename.includes('/')) {
      return res.status(400).json({ message: 'Invalid file name.' });
    }
    const rows = await query(
      'SELECT original_name, mime_type, data FROM uploaded_files WHERE filename = ? LIMIT 1',
      [filename]
    );
    if (rows.length > 0) {
      res.setHeader('Content-Type', rows[0].mime_type || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${encodeURIComponent(rows[0].original_name || filename)}"`
      );
      return res.send(rows[0].data);
    }
    return next();
  } catch (err) {
    return next(err);
  }
});
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ProcureSprint API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/matching', matchingRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/pilots', pilotRoutes);
app.use('/api/kpi-decisions', kpiDecisionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/selections', selectionRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

const distPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  app.use((req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });
}

app.use(errorHandler);

module.exports = app;
