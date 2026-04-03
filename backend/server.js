const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const passport = require('passport');
require('dotenv').config();

const { setupWSConnection } = require('./utils/yjs-utils');
require('./config/passport');

const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const userRoutes = require('./routes/userRoutes'); 
const folderRoutes = require('./routes/folderRoutes');
const documentController = require('./controllers/documentController');

const app = express();

app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000", "http://localhost:4173"],
  credentials: true
}));

app.use(express.json());
app.use(passport.initialize());

app.use('/api/auth', authRoutes);

app.get('/api/documents/share/:shareToken', documentController.getDocumentByShareToken);

app.get('/api/documents/:id', (req, res, next) => {
  if (req.query.shared === 'true') {
    return documentController.getDocumentById(req, res);
  }
  next();
});

app.use('/api/documents', documentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/folders', folderRoutes);

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = url.pathname;
  
  if (pathname.includes('document')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (conn, req) => {
  setupWSConnection(conn, req);
  console.log(`Real-time sync connected: ${req.url}`);
});

const DEFAULT_PORT = Number(process.env.PORT) || 5000;
let currentPort = DEFAULT_PORT;
const MAX_PORT = DEFAULT_PORT + 10;

const startServer = () => {
  server.listen(currentPort, () => {
    console.log(`Server is running on port ${currentPort}`);
    if (currentPort !== DEFAULT_PORT) {
      console.warn(`Default port ${DEFAULT_PORT} was in use; server started on ${currentPort}.`);
    }
  });
};

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`Port ${currentPort} already in use. Trying ${currentPort + 1}...`);
    if (currentPort < MAX_PORT) {
      currentPort += 1;
      setTimeout(startServer, 100);
      return;
    }

    console.error(`Could not bind to a free port between ${DEFAULT_PORT} and ${MAX_PORT}. Please free one of these ports or set PORT in .env to another value.`);
    process.exit(1);
  }

  console.error('Server error:', err);
  process.exit(1);
});

startServer();