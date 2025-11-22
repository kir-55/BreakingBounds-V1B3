require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_PATH = process.env.BASE_PATH || '/nolimits';

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());

app.use((req, res, next) => {
  res.locals.basePath = BASE_PATH;
  next();
});

app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.originalUrl} | Path: ${req.path} | Base: ${BASE_PATH}`);
  next();
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');
const statsRoutes = require('./routes/statsRoutes');
const friendshipRoutes = require('./routes/friendshipRoutes');

app.use(`${BASE_PATH}/api/users`, userRoutes);
app.use(`${BASE_PATH}/api/tasks`, taskRoutes);
app.use(`${BASE_PATH}/api/stats`, statsRoutes);
app.use(`${BASE_PATH}/api/friendships`, friendshipRoutes);

if (BASE_PATH !== '/') {
  app.get('/', (req, res) => {
    console.log(`[ROUTE] Root path accessed, redirecting to ${BASE_PATH}/`);
    res.redirect(`${BASE_PATH}/`);
  });
}

app.get(`${BASE_PATH}`, (req, res) => {
  console.log(`[ROUTE] Serving start page for ${BASE_PATH} (no trailing slash)`);
  res.render('start', { basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/`, (req, res) => {
  console.log(`[ROUTE] Serving start page for ${BASE_PATH}/`);
  res.render('start', { basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/onboarding`, (req, res) => {
  res.render('onboarding', { basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/login`, (req, res) => {
  res.render('login', { basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/dashboard`, async (req, res) => {
  const userId = req.cookies.userId;
  if (!userId) {
    return res.redirect(`${BASE_PATH}/login`);
  }
  res.render('dashboard', { userId, basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/settings`, async (req, res) => {
  const userId = req.cookies.userId;
  if (!userId) {
    return res.redirect(`${BASE_PATH}/login`);
  }
  res.render('settings', { userId, basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/about`, (req, res) => {
  res.render('about', { basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/statistics`, async (req, res) => {
  const userId = req.cookies.userId;
  if (!userId) {
    return res.redirect(`${BASE_PATH}/login`);
  }
  res.render('statistics', { userId, basePath: BASE_PATH });
});

app.get(`${BASE_PATH}/friendship`, async (req, res) => {
  const userId = req.cookies.userId;
  if (!userId) {
    return res.redirect(`${BASE_PATH}/login`);
  }
  res.render('friendship', { userId, basePath: BASE_PATH });
});

app.use(`${BASE_PATH}/css`, express.static(path.join(__dirname, '../public/css')));
app.use(`${BASE_PATH}/js`, express.static(path.join(__dirname, '../public/js')));
app.use(`${BASE_PATH}/images`, express.static(path.join(__dirname, '../public/images')));
app.use(BASE_PATH, express.static(path.join(__dirname, '../public')));

app.get(`${BASE_PATH}/*`, (req, res) => {
  console.log(`[404] Route not found: ${req.originalUrl}`);
  res.redirect(`${BASE_PATH}/`);
});
db.init().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`BASE_PATH: ${BASE_PATH}`);
    console.log(`Main page available at: http://localhost:${PORT}${BASE_PATH}/`);
  });
  
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please:`);
      console.error(`1. Stop the other process using port ${PORT}`);
      console.error(`2. Or set a different PORT in .env file`);
      console.error(`3. Or kill the process: lsof -ti:${PORT} | xargs kill -9`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}).catch(err => {
  console.error('Database initialization error:', err);
  process.exit(1);
});

