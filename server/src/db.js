
import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing in server/.env');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5, // Keeps RAM low on Render's 512 MB free tier
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Prevent idle disconnects (when Neon scales to zero) from crashing Node
pool.on('error', (err) => {
  console.error('Unexpected Postgres pool error:', err.message);
});