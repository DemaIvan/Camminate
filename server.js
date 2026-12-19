const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const pool = new Pool();
const app = express();
app.use(express.json({ limit: '5mb' })); // le tracce GPX possono essere pesanti

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(500).json({ error: 'database error' });
  });

app.get('/api/camminate', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id, data FROM camminate ORDER BY id');
  res.json(rows.map((r) => ({ id: String(r.id), ...r.data })));
}));

app.post('/api/camminate', wrap(async (req, res) => {
  const { rows } = await pool.query(
    'INSERT INTO camminate (data) VALUES ($1) RETURNING id', [req.body]);
  res.status(201).json({ id: String(rows[0].id) });
}));

app.patch('/api/camminate/:id', wrap(async (req, res) => {
  await pool.query(
    'UPDATE camminate SET data = data || $2::jsonb WHERE id = $1::int',
    [req.params.id, req.body]);
  res.sendStatus(204);
}));

app.delete('/api/camminate/:id', wrap(async (req, res) => {
  await pool.query('DELETE FROM camminate WHERE id = $1::int', [req.params.id]);
  res.sendStatus(204);
}));

app.use(express.static(path.join(__dirname, 'public')));

(async () => {
  await pool.query(`CREATE TABLE IF NOT EXISTS camminate (
    id SERIAL PRIMARY KEY,
    data JSONB NOT NULL DEFAULT '{}'
  )`);
  app.listen(process.env.PORT || 3000, () => console.log('in ascolto'));
})();