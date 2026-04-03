const { WebSocketServer } = require('ws');
const http = require('http');
const { setupWSConnection } = require('y-websocket/bin/utils');

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Yjs WebSocket Server Running');
  } else {
    res.writeHead(200);
    res.end('Yjs WebSocket Server');
  }
});

const wss = new WebSocketServer({ server });

wss.on('connection', (conn, req) => {
  console.log(' New Yjs client connected');
  
  conn.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
  
  conn.on('close', () => {
    console.log(' Yjs client disconnected');
  });
  
  setupWSConnection(conn, req);
});

const PORT = process.env.YJS_PORT || 1234;
server.listen(PORT, () => {
  console.log(`Yjs WebSocket server running on ws://localhost:${PORT}`);
});