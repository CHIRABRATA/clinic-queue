
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool } from './src/db.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

// Lightweight ping route (NO DB query so Neon can still scale to zero)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'clinic-queue-api',
    time: new Date().toISOString(),
  });
});

// Database connectivity check
app.get('/api/health/db', async (req, res) => {
  const result = await pool.query('SELECT NOW() AS db_time');
  res.json({ ok: true, db_time: result.rows[0].db_time });
});

// Public clinic info endpoint
app.get('/api/clinics/:slug', async (req, res) => {
  const { slug } = req.params;
const result = await pool.query(
  `SELECT id, slug, name, doctor_name, avg_consult_seconds,
          is_doctor_active, session_started_at,
          is_on_break, break_started_at, break_frozen_remaining_seconds,
          break_message, break_ends_at
   FROM clinics
   WHERE slug = $1 AND is_active = true`,
  [slug]
);

  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Clinic not found' });
  }

  res.json(result.rows[0]);
});

// 404 handler (Express 5 safe — avoids '*' wildcard error)
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Central error handler (Express 5 forwards rejected async routes here automatically)
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});