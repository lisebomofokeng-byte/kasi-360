import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 4000;

const app = createApp({
  dataFile: process.env.DATA_FILE || path.join(here, '..', 'data.json'),
  adminKey: process.env.ADMIN_KEY || 'kasi-admin-demo',
  simMs: process.env.SIM_MS !== undefined ? Number(process.env.SIM_MS) : 15000,
  webDir: process.env.WEB_DIR || path.join(here, '..', '..', 'app', 'dist'),
});

app.listen(port, () => console.log(`Kasi360 API on http://localhost:${port}/api`));
