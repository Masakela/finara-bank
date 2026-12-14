'use strict';
/*
 * Loads the accounts dataset (data/accounts.csv — exported from the Finara accounts spreadsheet)
 * into whatever store is running, on every server boot. Zero dependencies: a tiny CSV reader plus
 * a grouping step that turns the flat account rows into 14 customers + 35 accounts.
 *
 * The data has no embedded commas or quotes, so a simple split is sufficient; we still trim.
 * Each backend calls parseAccounts() in its init() and inserts idempotently (skips if the first
 * account id already exists), so an in-memory SQLite reseeds every run while a persistent Postgres
 * loads it once. The default password for every seeded customer is "finara123".
 */
const fs = require('fs');
const path = require('path');

const CSV_PATH = path.join(__dirname, 'data', 'accounts.csv');
const DEFAULT_PASSWORD = 'finara123';

function parseAccounts() {
  if (!fs.existsSync(CSV_PATH)) return null;
  const text = fs.readFileSync(CSV_PATH, 'utf8').trim();
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  const head = lines.shift().split(',').map((h) => h.trim());
  const col = (name) => head.indexOf(name);
  const iAcct = col('account_id'), iCid = col('customer_id'), iOwner = col('owner_name'),
    iSsn = col('ssn'), iType = col('type_code'), iStatus = col('status'),
    iOpened = col('opened_at'), iCents = col('balance_cents');

  const accounts = [];
  const custById = new Map();
  for (const line of lines) {
    if (!line.trim()) continue;
    const c = line.split(',').map((x) => x.trim());
    const cid = c[iCid];
    accounts.push({
      account_id: c[iAcct], customer_id: cid, type_code: c[iType],
      status: c[iStatus] || 'ACTIVE', opened_at: c[iOpened],
      balance_cents: parseInt(c[iCents], 10) || 0,
    });
    if (!custById.has(cid)) {
      const parts = (c[iOwner] || '').split(/\s+/);
      const first = parts[0] || 'User';
      const last = parts.slice(1).join(' ') || first;
      const base = (first[0] + last).toLowerCase().replace(/[^a-z0-9]/g, '');
      custById.set(cid, {
        cid, first, last,
        ssn: (c[iSsn] || '').replace(/\D/g, '') || null,
        username: base, email: base + '@finara.test',
      });
    }
  }
  return { customers: [...custById.values()], accounts, password: DEFAULT_PASSWORD };
}

module.exports = { parseAccounts, CSV_PATH, DEFAULT_PASSWORD };
