import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = process.cwd();
const RELEASE_DIR = path.join(ROOT_DIR, 'release-artifacts');

// CRC32 lookup table for PKZIP archive generation
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.zipPath, 'utf8');
    const uncompressed = entry.content;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const crc = crc32(uncompressed);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0, 6); // flags
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localChunks.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0, 8); // flags
    centralHeader.writeUInt16LE(8, 10); // compression method: deflate
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5421, 14); // mod date
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDir, eocd]);
}

const EXCLUDED_EXACT = new Set([
  '.git',
  '.github',
  '.aistudio',
  'node_modules',
  'release-artifacts',
  'data',
  'tests',
  'scripts',
  'CNAME',
  '.env',
  '.env.local',
  'bun.lock',
  '.DS_Store',
]);

function isExcluded(relPath) {
  const parts = relPath.split('/');
  if (parts.some((p) => EXCLUDED_EXACT.has(p))) return true;
  if (relPath.startsWith('public/assets/aistudio') || relPath.startsWith('dist/assets/aistudio')) {
    return true;
  }
  if (relPath.endsWith('.map')) return true;
  if (relPath.endsWith('.pem') || relPath.endsWith('.key')) return true;
  if (/^\.env\..+/.test(path.basename(relPath)) && path.basename(relPath) !== '.env.example') {
    return true;
  }
  return false;
}

function collectFiles(absDir, relBase = '') {
  const results = [];
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const item of entries) {
    const relPath = relBase ? `${relBase}/${item.name}` : item.name;
    if (isExcluded(relPath)) continue;
    const fullPath = path.join(absDir, item.name);
    if (item.isDirectory()) {
      results.push(...collectFiles(fullPath, relPath));
    } else if (item.isFile()) {
      results.push({ relPath, fullPath });
    }
  }
  return results;
}

export function buildCustomerRelease() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  const version = pkg.version || '1.0.0';

  const requiredPaths = [
    'package.json',
    'server.ts',
    'server/store.ts',
    '.env.example',
    'dist/index.html',
    'docs/INSTALLATION.md',
    'docs/CONFIGURATION.md',
    'docs/DEPLOYMENT.md',
    'migrations/001_initial_schema.sql',
    'migrations/002_seed_catalog.sql',
  ];

  for (const reqPath of requiredPaths) {
    if (!fs.existsSync(path.join(ROOT_DIR, reqPath))) {
      throw new Error(`Missing required release file: ${reqPath}. Run npm run build first.`);
    }
  }

  const collected = collectFiles(ROOT_DIR);
  const rootPrefix = `E-Shop-Customer-v${version}`;

  const manifest = {
    name: 'E-Shop Customer Release',
    version,
    buildDate: new Date().toISOString(),
    nodeRequirement: '>=20.18.0',
    includedComponents: {
      runtime: ['server.ts', 'server/store.ts', 'dist/', 'package.json'],
      configuration: ['.env.example', 'vercel.json', 'tsconfig.json'],
      migrations: [
        'migrations/001_initial_schema.sql',
        'migrations/002_seed_catalog.sql',
      ],
      documentation: [
        'docs/INSTALLATION.md',
        'docs/CONFIGURATION.md',
        'docs/DEPLOYMENT.md',
      ],
    },
    fileCount: collected.length + 1,
  };

  const zipEntries = collected.map((f) => ({
    zipPath: `${rootPrefix}/${f.relPath}`,
    content: fs.readFileSync(f.fullPath),
  }));

  zipEntries.push({
    zipPath: `${rootPrefix}/MANIFEST.json`,
    content: Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'),
  });

  fs.mkdirSync(RELEASE_DIR, { recursive: true });
  const zipFilename = `E-Shop-Customer-v${version}.zip`;
  const zipPath = path.join(RELEASE_DIR, zipFilename);
  fs.writeFileSync(zipPath, createZipBuffer(zipEntries));

  // Verify archive integrity with unzip -t when available
  try {
    execSync(`unzip -t "${zipPath}"`, { stdio: 'pipe' });
  } catch (err) {
    throw new Error(`ZIP integrity verification failed: ${err.message}`);
  }

  return { zipPath, zipFilename, version, manifest, entryPaths: zipEntries.map((e) => e.zipPath) };
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isEntrypoint) {
  const result = buildCustomerRelease();
  console.log(`Built and verified ${result.zipPath} (${result.manifest.fileCount} files)`);
}
