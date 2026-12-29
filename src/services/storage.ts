import { DEFAULT_GAS_WEBAPP_URL } from '../config/cloud';
import type { CustomPuzzleItem, TechniqueId } from '../engine/types';

const LS_CUSTOM_KEY = 'sudoku-academy-custom-puzzles-v1';
const LS_LINKS_KEY = 'sudoku-academy-puzzle-links-v1';
const LS_MASTERED_KEY = 'sudoku-academy-mastered-v1';
const LS_GAS_URL_KEY = 'sudoku-academy-gas-url';
const LS_ADMIN_PIN_KEY = 'sudoku-academy-admin-pin';
const LS_LAST_SYNC_KEY = 'sudoku-academy-last-sync';

export function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function loadLocalPuzzleLinks(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LS_LINKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') {
        const normalized = normalizeExternalUrl(v);
        if (normalized) result[k] = normalized;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveLocalPuzzleLinks(links: Record<string, string>): void {
  try {
    localStorage.setItem(LS_LINKS_KEY, JSON.stringify(links));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalCustomPuzzles(): CustomPuzzleItem[] {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomPuzzles(items: CustomPuzzleItem[]): void {
  try {
    localStorage.setItem(LS_CUSTOM_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMastered(): Set<TechniqueId> {
  try {
    const raw = localStorage.getItem(LS_MASTERED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveMastered(set: Set<TechniqueId>): void {
  try {
    localStorage.setItem(LS_MASTERED_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

export function getGasUrl(): string {
  try {
    return localStorage.getItem(LS_GAS_URL_KEY) || DEFAULT_GAS_WEBAPP_URL;
  } catch {
    return DEFAULT_GAS_WEBAPP_URL;
  }
}

export function setGasUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (!trimmed) localStorage.removeItem(LS_GAS_URL_KEY);
    else localStorage.setItem(LS_GAS_URL_KEY, trimmed);
  } catch {
    // ignore
  }
}

export function getAdminPin(): string {
  try {
    return localStorage.getItem(LS_ADMIN_PIN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminPin(pin: string): void {
  try {
    if (!pin) localStorage.removeItem(LS_ADMIN_PIN_KEY);
    else localStorage.setItem(LS_ADMIN_PIN_KEY, pin);
  } catch {
    // ignore
  }
}

export function getLastSync(): string {
  try {
    return localStorage.getItem(LS_LAST_SYNC_KEY) || '';
  } catch {
    return '';
  }
}

export function setLastSync(iso: string): void {
  try {
    localStorage.setItem(LS_LAST_SYNC_KEY, iso);
  } catch {
    // ignore
  }
}

export async function fetchCloudPuzzles(gasUrl = getGasUrl()): Promise<{
  ok: boolean;
  items?: CustomPuzzleItem[];
  links?: Record<string, string>;
  message?: string;
}> {
  if (!gasUrl) return { ok: false, message: '尚未設定 GAS 雲端網址。' };
  try {
    const res = await fetch(gasUrl, { method: 'GET' });
    if (!res.ok) return { ok: false, message: `雲端讀取失敗 (HTTP ${res.status})` };
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.items)) {
      return { ok: false, message: data.message || '雲端回傳格式不正確。' };
    }
    const items: CustomPuzzleItem[] = data.items.map((it: Record<string, string>) => ({
      id: String(it.id || ''),
      techniqueId: it.techniqueId as TechniqueId,
      title: String(it.title || '未命名例題'),
      puzzle81: String(it.puzzle81 || ''),
      solution81: String(it.solution81 || ''),
      notes: String(it.notes || ''),
      createdAt: String(it.createdAt || ''),
      updatedAt: String(it.updatedAt || ''),
      source: 'cloud' as const,
    }));
    const links: Record<string, string> = {};
    if (data.links && typeof data.links === 'object' && !Array.isArray(data.links)) {
      for (const [k, v] of Object.entries(data.links)) {
        if (typeof v === 'string') {
          const normalized = normalizeExternalUrl(v);
          if (normalized) links[k] = normalized;
        }
      }
    }
    setLastSync(new Date().toISOString());
    return { ok: true, items, links };
  } catch (e) {
    return { ok: false, message: `無法連線雲端：${e instanceof Error ? e.message : String(e)}` };
  }
}

async function postGas(
  payload: Record<string, unknown>,
  gasUrl = getGasUrl()
): Promise<{ ok: boolean; message?: string; item?: Record<string, string> }> {
  if (!gasUrl) return { ok: false, message: '尚未設定 GAS 雲端網址。' };
  try {
    // Send as text/plain to bypass CORS OPTIONS preflight on GAS Web App
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, message: `雲端請求失敗 (HTTP ${res.status})` };
    const data = await res.json();
    return data;
  } catch (e) {
    return { ok: false, message: `雲端寫入失敗：${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function verifyCloudPin(pin: string, gasUrl = getGasUrl()) {
  return postGas({ action: 'verifyPin', pin }, gasUrl);
}

export async function addCloudPuzzle(
  item: Omit<CustomPuzzleItem, 'source'>,
  pin: string,
  gasUrl = getGasUrl()
) {
  return postGas({ action: 'add', pin, item }, gasUrl);
}

export async function deleteCloudPuzzle(id: string, pin: string, gasUrl = getGasUrl()) {
  return postGas({ action: 'delete', pin, id }, gasUrl);
}

export async function setCloudPuzzleLink(
  puzzleId: string,
  sudokuUrl: string,
  pin: string,
  gasUrl = getGasUrl()
) {
  return postGas({ action: 'setLink', pin, puzzleId, sudokuUrl }, gasUrl);
}

export function mergePuzzles(
  localItems: CustomPuzzleItem[],
  cloudItems: CustomPuzzleItem[]
): CustomPuzzleItem[] {
  const byId = new Map<string, CustomPuzzleItem>();
  for (const item of cloudItems) byId.set(item.id, item);
  for (const item of localItems) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}
