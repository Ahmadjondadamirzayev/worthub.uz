const cors = require('cors');

const allowedOrigins = [
  'https://worthub-uz.onrender.com',
  'https://worthub-uz.ahmadjondadamirzayev6.workers.dev',
  'http://localhost:5173',
  'http://localhost:3000',
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
