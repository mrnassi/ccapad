import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface UploadedFileMeta {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  resourceType: 'PDF' | 'DOCX' | 'XLSX' | 'Guide';
  uploadedBy: string;
  uploadedAt: string;
}

const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const INDEX_FILE = path.join(UPLOAD_DIR, 'index.json');
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS: Record<
  string,
  { mime: string; resourceType: 'PDF' | 'DOCX' | 'XLSX' | 'Guide'; inline: boolean }
> = {
  '.pdf': { mime: 'application/pdf', resourceType: 'PDF', inline: false },
  '.doc': { mime: 'application/msword', resourceType: 'DOCX', inline: false },
  '.docx': {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    resourceType: 'DOCX',
    inline: false,
  },
  '.xls': { mime: 'application/vnd.ms-excel', resourceType: 'XLSX', inline: false },
  '.xlsx': {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    resourceType: 'XLSX',
    inline: false,
  },
  '.ppt': { mime: 'application/vnd.ms-powerpoint', resourceType: 'Guide', inline: false },
  '.pptx': {
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    resourceType: 'Guide',
    inline: false,
  },
  '.csv': { mime: 'text/csv; charset=utf-8', resourceType: 'XLSX', inline: false },
  '.txt': { mime: 'text/plain; charset=utf-8', resourceType: 'Guide', inline: false },
  '.md': { mime: 'text/markdown; charset=utf-8', resourceType: 'Guide', inline: false },
  '.png': { mime: 'image/png', resourceType: 'Guide', inline: true },
  '.jpg': { mime: 'image/jpeg', resourceType: 'Guide', inline: true },
  '.jpeg': { mime: 'image/jpeg', resourceType: 'Guide', inline: true },
  '.webp': { mime: 'image/webp', resourceType: 'Guide', inline: true },
};

function ensureUploadDir(): void {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function readIndex(): UploadedFileMeta[] {
  ensureUploadDir();
  if (!fs.existsSync(INDEX_FILE)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeIndex(items: UploadedFileMeta[]): void {
  ensureUploadDir();
  fs.writeFileSync(INDEX_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function sanitizeOriginalName(name: string): string {
  const base = path.basename(name || 'document').replace(/[^\w.\- ()]/g, '_');
  return base.slice(0, 140) || 'document';
}

export function isValidStoredFilename(name: string): boolean {
  return /^[a-z0-9\-]+\.[a-z0-9]+$/.test(name) && !name.includes('..');
}

export function getAllowedUploadMeta(ext: string) {
  return ALLOWED_EXTENSIONS[ext.toLowerCase()] || null;
}

export function saveUploadedFile(params: {
  originalName: string;
  base64Data: string;
  uploadedBy: string;
}): UploadedFileMeta {
  ensureUploadDir();
  const cleanName = sanitizeOriginalName(params.originalName);
  const ext = path.extname(cleanName).toLowerCase();
  const spec = getAllowedUploadMeta(ext);
  if (!spec) {
    throw new Error(
      `Unsupported file type (${ext || 'unknown'}). Allowed: PDF, Word, Excel, PowerPoint, CSV, TXT, MD, PNG, JPG, WEBP.`
    );
  }

  // Strip optional data URL prefix safely
  const rawBase64 = params.base64Data.includes(',')
    ? params.base64Data.slice(params.base64Data.indexOf(',') + 1)
    : params.base64Data;

  const buffer = Buffer.from(rawBase64.replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0) {
    throw new Error('The uploaded file appears to be empty.');
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB upload limit.');
  }

  // Lightweight magic-byte sanity check for PDF
  if (ext === '.pdf' && !buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
    throw new Error('The selected file does not look like a valid PDF document.');
  }

  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.resolve(UPLOAD_DIR, filename);
  if (!fullPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }

  fs.writeFileSync(fullPath, buffer);

  const meta: UploadedFileMeta = {
    filename,
    originalName: cleanName,
    mimeType: spec.mime,
    size: buffer.length,
    resourceType: spec.resourceType,
    uploadedBy: params.uploadedBy,
    uploadedAt: new Date().toISOString(),
  };

  const current = readIndex();
  current.unshift(meta);
  writeIndex(current.slice(0, 500));
  return meta;
}

export function listUploadedFiles(): UploadedFileMeta[] {
  return readIndex();
}

export function resolveUploadedFile(filename: string): {
  fullPath: string;
  meta: UploadedFileMeta | undefined;
  inline: boolean;
  mimeType: string;
} | null {
  if (!isValidStoredFilename(filename)) return null;
  const fullPath = path.resolve(UPLOAD_DIR, filename);
  if (!fullPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(fullPath)) {
    return null;
  }
  const ext = path.extname(filename).toLowerCase();
  const spec = getAllowedUploadMeta(ext);
  if (!spec) return null;
  const meta = readIndex().find((i) => i.filename === filename);
  return {
    fullPath,
    meta,
    inline: spec.inline,
    mimeType: spec.mime,
  };
}

export function deleteUploadedFile(filename: string): boolean {
  if (!isValidStoredFilename(filename)) return false;
  const fullPath = path.resolve(UPLOAD_DIR, filename);
  if (!fullPath.startsWith(UPLOAD_DIR + path.sep)) return false;
  let existed = false;
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    existed = true;
  }
  const next = readIndex().filter((i) => i.filename !== filename);
  writeIndex(next);
  return existed;
}

interface FirebaseConfigLite {
  apiKey: string;
  projectId: string;
  firestoreDatabaseId: string;
}

let cachedConfig: FirebaseConfigLite | null = null;
function loadFirebaseConfig(): FirebaseConfigLite | null {
  if (cachedConfig) return cachedConfig;
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) return null;
  try {
    cachedConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseConfigLite;
    return cachedConfig;
  } catch {
    return null;
  }
}

export async function verifyAdminBearerToken(
  authHeader?: string
): Promise<{ uid: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  const cfg = loadFirebaseConfig();
  if (!cfg?.apiKey || !cfg?.projectId) return null;

  try {
    // 1. Verify Firebase ID token via Identity Toolkit
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) return null;
    const lookupData = (await lookupRes.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const u = lookupData.users?.[0];
    if (!u?.localId || !u.email || u.emailVerified !== true) return null;

    // 2. Bootstrapped super admin check
    if (u.email.toLowerCase() === 'dejosmayor@gmail.com') {
      return { uid: u.localId, email: u.email };
    }

    // 3. Verify admin role document in Firestore using the user's own token
    const dbId = cfg.firestoreDatabaseId || '(default)';
    const adminDocRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(u.localId)}`,
      { headers: { Authorization: `Bearer ${idToken}` } }
    );
    if (!adminDocRes.ok) return null;
    return { uid: u.localId, email: u.email };
  } catch {
    return null;
  }
}
