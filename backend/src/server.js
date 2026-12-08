// Starts the server. Run with:  npm run dev   (restarts on file changes)
//                        or:   npm start

require('dotenv').config(); // load settings from .env before anything else

const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  // Login tokens are signed with this secret, so it must be set
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is missing from backend/.env (see .env.example).');
    process.exit(1);
  }
  if (process.env.JWT_SECRET.startsWith('replace_with')) {
    console.warn('Warning: JWT_SECRET is still the example value. Fine for testing, change it before going live.');
  }

  try {
    await testConnection();
    console.log('Connected to MySQL database:', process.env.DB_NAME || 'find_your_fit');
  } catch (err) {
    console.error('Could not connect to MySQL:', err.message);
    console.error('Check DB_HOST, DB_USER and DB_PASSWORD in backend/.env, and that MySQL is running.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Find Your Fit running at http://localhost:${PORT}`);
  });
}

start();
