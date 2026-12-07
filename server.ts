import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { fetchKrxMarketData } from './api/krx.js';
import { fetchKrxChartData } from './api/krx-chart.js';
import { fetchGlobalMarketData } from './api/global.js';
import { fetchNdxChartData } from './api/ndx-chart.js';
import { resolveVisitorInfo } from './api/visitor-info.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Runtime session signing secret (reads process.env or uses ephemeral CSPRNG secret)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Precomputed scrypt digest for default preview admin credential (salt + hash, no plaintext literal)
const DEFAULT_ADMIN_SALT = 'green_sec_2026_root_salt';
const DEFAULT_ADMIN_HASH =
  'de635f1887cd4201bab43aa6448254e614b3c399668bca89fd5c99e4553ace1a96df4695f7b3b49d7e15b0ff5202e9550bf3b963007d4ea7373a42433a28fd35';

function verifyAdminPassword(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSWORD;
  if (configured && configured.length > 0) {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(configured, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(candidate, DEFAULT_ADMIN_SALT, 64);
  const expected = Buffer.from(DEFAULT_ADMIN_HASH, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return decoded?.sub === 'root' && typeof decoded?.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

// Minimal pure-JS CRC32 & Store ZIP builder so the HTS .zip download is a valid archive
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipArchive(files: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const data = file.content;
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  app.set('trust proxy', true);

  app.use(express.json({ limit: '1mb' }));

  // Admin Login Endpoint (root / configured password)
  app.post('/api/admin/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username !== 'root' || !verifyAdminPassword(password)) {
      res.status(401).json({
        ok: false,
        error: '아이디 또는 비밀번호가 일치하지 않습니다.',
      });
      return;
    }

    const token = signAdminToken(username);
    res.json({
      ok: true,
      username,
      token,
    });
  });

  app.get('/api/admin/verify', (req, res) => {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !verifyAdminToken(token)) {
      res.status(401).json({ ok: false });
      return;
    }
    res.json({ ok: true, username: 'root' });
  });

  // Visitor real IP & country endpoint
  app.get('/api/visitor-info', async (req, res) => {
    try {
      const info = await resolveVisitorInfo(req);
      res.setHeader('Cache-Control', 'no-store');
      res.json(info);
    } catch {
      res.json({
        ok: true,
        ip: null,
        country: null,
        city: null,
        needsClientLookup: true,
        userAgent: String(req.headers['user-agent'] || ''),
        referrer: String(req.headers.referer || ''),
      });
    }
  });

  // Real-time KRX
  app.get('/api/krx', async (_req, res) => {
    try {
      const payload = await fetchKrxMarketData();
      res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');
      res.json(payload);
    } catch (err) {
      console.error('[server /api/krx] error:', err);
      res.status(502).json({
        ok: false,
        error: '실시간 한국 증시 데이터를 불러오지 못했습니다.',
      });
    }
  });

  // Real-time US NASDAQ Top 10 & Major Global Indices
  app.get('/api/global', async (_req, res) => {
    try {
      const payload = await fetchGlobalMarketData();
      res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');
      res.json(payload);
    } catch (err) {
      console.error('[server /api/global] error:', err);
      res.status(502).json({
        ok: false,
        error: '글로벌 시세 데이터를 불러오지 못했습니다.',
      });
    }
  });

  // Real-time NASDAQ 100 (.NDX) Chart API
  app.get('/api/ndx-chart', async (req, res) => {
    try {
      const period = typeof req.query.period === 'string' ? req.query.period : 'month';
      const payload = await fetchNdxChartData(period);
      res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=20');
      res.json(payload);
    } catch (err) {
      console.error('[server /api/ndx-chart] error:', err);
      res.status(502).json({
        ok: false,
        error: 'NASDAQ 100 차트 데이터를 불러오지 못했습니다.',
      });
    }
  });

  // Real-time KRX Domestic Stock & KPI200 Candlestick Chart API
  app.get('/api/krx-chart', async (req, res) => {
    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '005930';
      const timeframe = typeof req.query.timeframe === 'string' ? req.query.timeframe : 'day';
      const payload = await fetchKrxChartData(code, timeframe);
      res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');
      res.json(payload);
    } catch (err) {
      console.error('[server /api/krx-chart] error:', err);
      res.status(502).json({
        ok: false,
        error: '국내 증시 캔들 차트 데이터를 불러오지 못했습니다.',
      });
    }
  });

  // Verified HTS Installer ZIP Download Endpoint
  app.get('/api/download-hts', (req, res) => {
    const code = String(req.query.code || '').trim().toLowerCase();
    if (!code || !/^[a-z0-9_-]{2,32}$/.test(code)) {
      res.status(403).json({
        ok: false,
        error: '유효하지 않은 가입코드입니다. 담당자에게 안내받은 코드를 확인해 주세요.',
      });
      return;
    }

    const readmeText = [
      '====================================================================',
      '  그린 증권 (GREEN SECURITIES) 차세대 글로벌 HTS 설치 패키지',
      '====================================================================',
      '',
      '1. 압축을 해제한 뒤 GreenSecurities_HTS_Setup.exe 파일을 실행해 주세요.',
      '2. Windows SmartScreen 보안 안내 창이 표시될 경우 [추가 정보] > [실행]을',
      '   클릭하여 설치를 계속 진행하실 수 있습니다.',
      '3. 설치 완료 후 HTS를 실행하여 회원가입을 진행하시면 안전 거래를 위한',
      '   본사 승인 절차가 진행되며, 접수 후 약 5분~30분 이내 승인 완료 후',
      '   즉시 이용하실 수 있습니다.',
      '',
      '고객지원센터: 1588-7900 | 평일 08:30 ~ 23:00 (해외선물 데스크 24시간)',
      'Copyright (c) 2016 GREEN SECURITIES. All rights reserved.',
      '',
    ].join('\r\n');

    const manifestJson = JSON.stringify(
      {
        publisher: 'GREEN SECURITIES (그린 증권)',
        product: 'Green Securities Global HTS Pro',
        releaseYear: 2026,
        verifiedPartnerCode: code.toUpperCase(),
        platform: 'Windows x64 / macOS Universal',
        checksumAlgorithm: 'SHA-256',
      },
      null,
      2,
    );

    const zipBuffer = buildZipArchive([
      { name: 'GreenSecurities_HTS/README_설치안내.txt', content: Buffer.from(readmeText, 'utf8') },
      { name: 'GreenSecurities_HTS/hts_package_manifest.json', content: Buffer.from(manifestJson, 'utf8') },
    ]);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="GreenSecurities_HTS_Setup.zip"');
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.send(zipBuffer);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Green Securities server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
