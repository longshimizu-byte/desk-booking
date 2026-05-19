// ====================================================================
// デスク予約システム サーバー
// ・index.html を配信
// ・/api/state で全データの取得・保存
// ・PostgreSQL に1行のJSONとして保存（シンプル構成）
// ====================================================================

const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// JSONボディの解析（大きめのデータも許容）
app.use(express.json({ limit: '5mb' }));

// 静的ファイル（index.html）を配信
app.use(express.static(path.join(__dirname)));

// ----------------------------------------------------------------
// PostgreSQL 接続
// ----------------------------------------------------------------
// RenderのPostgreSQLはSSL必須
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

// テーブル初期化（起動時に1回だけ実行）
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INTEGER PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  // 初期データを登録（既にあれば何もしない）
  const initial = {
    seats: [
      { id: 'D-01', type: 'デスク', location: '学舎', status: 'active', unavailStart: '', unavailEnd: '', note: '' },
      { id: 'D-02', type: 'デスク', location: '学舎', status: 'active', unavailStart: '', unavailEnd: '', note: '' },
      { id: 'M-01', type: '会議室', location: '学舎', status: 'active', unavailStart: '', unavailEnd: '', note: '' },
      { id: 'P-01', type: '個室', location: '研究所', status: 'active', unavailStart: '', unavailEnd: '', note: '' },
      { id: 'L-01', type: '実験室', location: '研究所', status: 'active', unavailStart: '', unavailEnd: '', note: '' }
    ],
    bookings: [],
    recurring: []
  };
  await pool.query(
    `INSERT INTO app_state (id, data) VALUES (1, $1) ON CONFLICT (id) DO NOTHING;`,
    [JSON.stringify(initial)]
  );
  console.log('DB initialized');
}

// ----------------------------------------------------------------
// API: 全データを取得
// ----------------------------------------------------------------
app.get('/api/state', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT data, updated_at FROM app_state WHERE id = 1;');
    if (rows.length === 0) {
      return res.json({ seats: [], bookings: [], recurring: [] });
    }
    res.json({ ...rows[0].data, _updatedAt: rows[0].updated_at });
  } catch (err) {
    console.error('GET /api/state error:', err);
    res.status(500).json({ error: 'DB read failed' });
  }
});

// ----------------------------------------------------------------
// API: 全データを保存（クライアントがstateを丸ごと送ってくる）
// ----------------------------------------------------------------
app.put('/api/state', async (req, res) => {
  try {
    const data = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    // 必要なキーが揃っているかだけ軽く確認
    if (!Array.isArray(data.seats) || !Array.isArray(data.bookings)) {
      return res.status(400).json({ error: 'Invalid shape' });
    }
    if (!Array.isArray(data.recurring)) data.recurring = [];

    await pool.query(
      `UPDATE app_state SET data = $1, updated_at = NOW() WHERE id = 1;`,
      [JSON.stringify({ seats: data.seats, bookings: data.bookings, recurring: data.recurring })]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('PUT /api/state error:', err);
    res.status(500).json({ error: 'DB write failed' });
  }
});

// ヘルスチェック（Renderが起動確認に使う）
app.get('/healthz', (req, res) => res.send('ok'));

// ----------------------------------------------------------------
// 起動
// ----------------------------------------------------------------
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to init DB:', err);
    process.exit(1);
  });
