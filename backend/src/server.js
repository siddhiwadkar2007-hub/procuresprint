const app = require('./app');
const config = require('./config/env');
const { ensureDatabaseReady } = require('./database/initDb');

async function startServer() {
  try {
    await ensureDatabaseReady();
    app.listen(config.port, '0.0.0.0', () => {
      const publicUrl = process.env.RENDER_EXTERNAL_URL || config.frontendUrl || `http://localhost:${config.port}`;
      console.log(`ProcureSprint server listening on port ${config.port} (${publicUrl})`);
    });
  } catch (err) {
    console.error('Failed to start ProcureSprint backend:', err.message);
    process.exit(1);
  }
}

startServer();
