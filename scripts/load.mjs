// Load test of the public endpoints: npm run load [-- http://host:port]
// Run it only against your own server.
import autocannon from 'autocannon';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const targets = ['/api/v1/health', '/api/v1/news?limit=20', '/api/v1/news?source=tass&limit=20', '/api/v1/game/leaderboard', '/api/v1/analytics', '/'];
let failed = false;

console.log('path | requests | errors | non-2xx | median ms | 99th ms');
for (const path of targets) {
  const r = await autocannon({ url: base + path, connections: 10, amount: 500 });
  console.log([path, r.requests.total, r.errors, r.non2xx, r.latency.p50, r.latency.p99].join(' | '));
  failed ||= r.errors > 0 || r.non2xx > 0;
}
process.exit(failed ? 1 : 0);
