require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { notFound, errorHandler } = require('./middleware/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Refusing to start.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1); // behind Render's proxy

// CORS is only needed when the browser calls the API cross-origin (e.g. direct access in dev).
// Through the nginx proxy / CRA proxy the requests are same-origin.
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',') }));
app.disable('x-powered-by');
app.use((req, res, next) => { // baseline security headers (no extra dependency)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'DocBook API is running' : 'Database not connected', db: dbUp });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/admin', require('./routes/admin'));

// Single-service deploy (Render): serve the React build from Express.
// Present only in the root Dockerfile image; absent in docker-compose/dev, where nginx / CRA serve the UI.
const clientDir = path.join(__dirname, 'public');
if (fs.existsSync(path.join(clientDir, 'index.html'))) {
  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    next();
  });
  app.use(express.static(clientDir, { index: false, maxAge: '1y', setHeaders: (res, f) => {
    if (f.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  } }));
  // React Router fallback for non-API GET requests
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/docbook';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB Connected');
    await mongoose.model('Appointment').syncIndexes(); // make sure the unique booking index exists
    const server = app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));

    // Graceful shutdown (docker stop / Render deploys send SIGTERM)
    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down`);
      server.close(() => mongoose.connection.close(false).then(() => process.exit(0)));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    ['SIGTERM', 'SIGINT'].forEach((s) => process.on(s, () => shutdown(s)));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
