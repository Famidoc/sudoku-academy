import fs from 'node:fs';
import path from 'node:path';
import {
  TECHNIQUE_IDS,
  TECHNIQUE_RANK,
  analyzePuzzle,
  verifyForTechnique,
  type TechniqueId,
} from '../src/engine/index';

const CACHE_FILE = path.resolve('scripts/verified-cache.json');

interface FoundEntry {
  puzzle81: string;
  source: string;
  priorStepsCount: number;
  summary: string;
}

function loadExisting(): Partial<Record<TechniqueId, FoundEntry>> {
  if (fs.existsSync(CACHE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    } catch {
      return {};
    }
  }
  return {};
}

function saveCache(found: Partial<Record<TechniqueId, FoundEntry>>) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(found, null, 2), 'utf8');
}

function loadMinerPuzzles(): Array<{ name: string; seed: string }> {
  const minerPath = 'D:/antigravity/Sudoku miner/puzzles.js';
  if (!fs.existsSync(minerPath)) return [];
  const raw = fs.readFileSync(minerPath, 'utf8');
  const out: Array<{ name: string; seed: string }> = [];
  const re = /name:\s*'([^']*)'[\s\S]*?seed:\s*'([0-9.]{81})'/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    out.push({ name: m[1], seed: m[2].replace(/\./g, '0') });
  }
  return out;
}

// Check if a puzzle string is in extra-candidates.txt (one per line: seed or label|seed)
function loadExtraCandidates(): Array<{ name: string; seed: string }> {
  const extraPath = path.resolve('scripts/extra-candidates.txt');
  if (!fs.existsSync(extraPath)) return [];
  const lines = fs.readFileSync(extraPath, 'utf8').split(/\r?\n/);
  const out: Array<{ name: string; seed: string }> = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const parts = trimmed.split('|');
    const name = parts.length > 1 ? parts[0].trim() : '精選教學題';
    const seedRaw = (parts.length > 1 ? parts[1] : parts[0]).replace(/[\s]/g, '').replace(/\./g, '0');
    if (/^[0-9]{81}$/.test(seedRaw)) {
      out.push({ name, seed: seedRaw });
    }
  }
  return out;
}

// Also build a clean Full House puzzle from a solved board if missing
function ensureBasicFromEasy(found: Partial<Record<TechniqueId, FoundEntry>>, pool: Array<{ name: string; seed: string }>) {
  if (!found['full-house']) {
    for (const p of pool) {
      const res = verifyForTechnique(p.seed, 'full-house');
      if (res.ok && res.data) {
        // Prefer one with priorStepsCount === 0 if possible, otherwise keep first
        found['full-house'] = {
          puzzle81: res.data.puzzle81,
          source: p.name,
          priorStepsCount: res.data.priorStepsCount,
          summary: res.data.triggerStep.summary,
        };
        if (res.data.priorStepsCount === 0) break;
      }
    }
  }
}

async function main() {
  const found = loadExisting();
  const minerPool = loadMinerPuzzles();
  const extraPool = loadExtraCandidates();
  const allPool = [...extraPool, ...minerPool];
  console.log(`Loaded ${extraPool.length} extra candidates + ${minerPool.length} miner puzzles.`);

  // Fast pass: re-verify cached entries
  for (const id of TECHNIQUE_IDS) {
    const entry = found[id];
    if (entry) {
      const v = verifyForTechnique(entry.puzzle81, id);
      if (!v.ok) {
        console.log(`Cache invalid for ${id}, removing.`);
        delete found[id];
      }
    }
  }

  ensureBasicFromEasy(found, allPool);

  // Scan all puzzles and record exact stall-point hits
  const hitCounts: Partial<Record<TechniqueId, number>> = {};
  const maxCounts: Partial<Record<TechniqueId, number>> = {};

  for (let i = 0; i < allPool.length; i++) {
    const { name, seed } = allPool[i];
    const analysis = analyzePuzzle(seed);
    if (!analysis.unique) continue;

    if (analysis.maxTechniqueId) {
      maxCounts[analysis.maxTechniqueId] = (maxCounts[analysis.maxTechniqueId] ?? 0) + 1;
    }

    // For every technique triggered in this puzzle, test if verifyForTechnique strictly passes!
    // Also test if it's the max technique (very likely to pass!)
    const candidateIds = new Set<TechniqueId>(Object.keys(analysis.firstOccurrence) as TechniqueId[]);
    if (analysis.maxTechniqueId) candidateIds.add(analysis.maxTechniqueId);

    for (const id of candidateIds) {
      hitCounts[id] = (hitCounts[id] ?? 0) + 1;
      // Only spend time testing if we don't have one yet, or if this one has fewer prior steps (nicer for teaching)
      const existing = found[id];
      const shouldTry =
        !existing || (id !== 'full-house' && existing.priorStepsCount > 55 && i < extraPool.length + 80);
      if (!shouldTry) continue;

      const v = verifyForTechnique(seed, id);
      if (v.ok && v.data) {
        if (!existing || v.data.priorStepsCount < existing.priorStepsCount) {
          found[id] = {
            puzzle81: v.data.puzzle81,
            source: name,
            priorStepsCount: v.data.priorStepsCount,
            summary: v.data.triggerStep.summary,
          };
          console.log(`✅ [${String(TECHNIQUE_RANK[id]).padStart(2, '0')}] ${id} <- ${name} (prior=${v.data.priorStepsCount})`);
        }
      }
    }
  }

  saveCache(found);

  console.log('\n=== VERIFICATION SUMMARY ===');
  const missing: TechniqueId[] = [];
  for (const id of TECHNIQUE_IDS) {
    const rank = String(TECHNIQUE_RANK[id]).padStart(2, '0');
    if (found[id]) {
      console.log(`OK   [${rank}] ${id.padEnd(20)} prior=${String(found[id]!.priorStepsCount).padStart(3)}  ${found[id]!.summary.slice(0, 50)}`);
    } else {
      console.log(`MISS [${rank}] ${id.padEnd(20)} (seen during solve: ${hitCounts[id] ?? 0}, as max: ${maxCounts[id] ?? 0})`);
      missing.push(id);
    }
  }
  console.log(`\nTotal verified: ${TECHNIQUE_IDS.length - missing.length} / ${TECHNIQUE_IDS.length}`);
  if (missing.length > 0) {
    console.log(`Missing (${missing.length}): ${missing.join(', ')}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
