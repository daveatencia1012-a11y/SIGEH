import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { query } from './db.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email y contraseña son requeridos' });
    }

    const users = await query('SELECT * FROM usuarios WHERE email = ?', [email]);

    if (users.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Credenciales inválidas' });
    }

    const user = users[0];

    if (user.estado === 'Inactivo') {
      return res.status(403).json({ status: 'error', message: 'Usuario inactivo' });
    }

    const passEncoded = Buffer.from(password).toString('base64');

    if (user.pass !== passEncoded) {
      return res.status(401).json({ status: 'error', message: 'Credenciales inválidas' });
    }

    const { pass, ...safeUser } = user;

    res.json({ status: 'ok', user: safeUser });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({
      status: 'ok',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      db: 'disconnected',
      message: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

app.listen(PORT, () => {
  console.log(`SIGEH API running → http://localhost:${PORT}`);
});
