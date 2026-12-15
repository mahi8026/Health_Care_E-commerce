#!/usr/bin/env node
/**
 * Clear product-related Redis cache entries (product detail/list, home, categories).
 * Uses the shared redisCache service (SCAN + DEL, non-blocking).
 *
 * Usage: node clear-product-cache.js
 */
require('dotenv').config();
const rc = require('./src/services/redisCache');

async function main() {
  const client = rc.initRedis();

  if (!rc.isRedisConnected()) {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Redis connection timeout')), 8000);
      const done = () => { clearTimeout(timeout); resolve(); };
      if (rc.isRedisConnected()) return done();
      client.once('ready', done);
      client.once('error', () => {});
    });
  }

  const patterns = ['products:detail*', 'products:list*', 'homepage*', 'categories*'];
  let total = 0;
  for (const pattern of patterns) {
    const deleted = await rc.delPattern(pattern);
    const count = typeof deleted === 'number' ? deleted : 0;
    total += count;
    console.log(`Cleared ${count} keys matching: ${pattern}`);
  }
  console.log(`Total cache entries cleared: ${total}`);

  try { await rc.close(); } catch {}
  process.exit(0);
}

main().catch((err) => {
  console.error('Cache clear failed:', err.message);
  process.exit(1);
});
