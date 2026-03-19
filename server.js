import 'dotenv/config';
import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

// In-memory anchor store (for demo purposes)
const anchors = [];
const MAX_ANCHORS = 100;

const broadcast = (data) => {
  const payload = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === client.OPEN) {
      client.send(payload);
    }
  });
};

app.get('/api/anchors', (req, res) => {
  res.json({ anchors });
});

app.post('/api/anchors', (req, res) => {
  const record = req.body;
  if (!record || !record.id) {
    return res.status(400).json({ error: 'Invalid record' });
  }

  const exists = anchors.find((a) => a.id === record.id);
  if (!exists) {
    anchors.unshift(record);
    if (anchors.length > MAX_ANCHORS) anchors.pop();
    broadcast({ type: 'anchor', record });
  }

  res.json({ ok: true });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'init', anchors }));

  socket.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      if (data?.type === 'anchor' && data?.record) {
        const exists = anchors.find((a) => a.id === data.record.id);
        if (!exists) {
          anchors.unshift(data.record);
          if (anchors.length > MAX_ANCHORS) anchors.pop();
          broadcast({ type: 'anchor', record: data.record });
        }
      }

      // Witness mesh support: broadcast witness events to all connected clients
      if (data?.type === 'witness' && data?.sessionId) {
        broadcast(data);
      }
    } catch (err) {
      console.warn('Invalid WS message', err);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Reality Anchor Server running on http://localhost:${PORT}`);
});
