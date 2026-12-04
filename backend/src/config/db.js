const mysql = require('mysql2/promise');
const config = require('./env');

/**
 * Resolve MySQL connection options from DATABASE_URL/MYSQL_URL or individual DB_* env vars,
 * enabling TLS automatically when DB_SSL=true or requested in the connection URI.
 */
function getDbConnectionOptions() {
  const dbUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  let host = config.db.host;
  let port = config.db.port;
  let user = config.db.user;
  let password = config.db.password;
  let database = config.db.database;
  let sslRequired = ['true', '1', 'yes', 'required'].includes(
    String(process.env.DB_SSL || '').toLowerCase()
  );

  if (dbUrl) {
    const parsed = new URL(dbUrl);
    host = parsed.hostname || host;
    port = parsed.port ? Number(parsed.port) : port;
    user = decodeURIComponent(parsed.username || user);
    password = decodeURIComponent(parsed.password || password);
    const dbFromPath = (parsed.pathname || '').replace(/^\//, '');
    if (dbFromPath) database = dbFromPath;
    const sslParam = (
      parsed.searchParams.get('ssl-mode') ||
      parsed.searchParams.get('ssl') ||
      ''
    ).toLowerCase();
    if (sslParam === 'required' || sslParam === 'true' || sslParam === '1') {
      sslRequired = true;
    }
  }

  const options = {
    host,
    port,
    user,
    password,
    database,
    dateStrings: ['DATE'],
  };

  if (sslRequired) {
    const ca = process.env.DB_SSL_CA
      ? process.env.DB_SSL_CA.replace(/\\n/g, '\n')
      : undefined;
    options.ssl = ca
      ? { minVersion: 'TLSv1.2', ca, rejectUnauthorized: true }
      : {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
        };
  }

  return options;
}

const pool = mysql.createPool({
  ...getDbConnectionOptions(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = {
  pool,
  query,
  getDbConnectionOptions,
};
