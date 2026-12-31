import {
  applyStepInPlace,
  boardToString,
  cloneState,
  createState,
  isSolved,
  isValidState,
  parsePuzzle81,
} from './board';
import { solveUnique } from './solver';
import { detectAIC, detectAICLoop, detectGroupedAIC } from './techniques/aic';
import { detectFullHouse, detectHiddenSingle, detectNakedSingle } from './techniques/basic';
import {
  detectALSXZ,
  detectSimpleColoring,
  detectSkyscraper,
  detectTwoStringKite,
  detectXChain,
  detectXYChain,
} from './techniques/chains';
import {
  detectFinnedXWing,
  detectJellyfish,
  detectSwordfish,
  detectXWing,
} from './techniques/fishes';
import { detectBoxLineReduction, detectPointing } from './techniques/intersections';
import {
  detectHiddenPair,
  detectHiddenQuad,
  detectHiddenTriple,
  detectNakedPair,
  detectNakedQuad,
  detectNakedTriple,
} from './techniques/subsets';
import { detectBUGPlus1, detectURType1, detectURType2And4 } from './techniques/uniqueness';
import {
  detectAllWWings,
  detectAllXYWings,
  detectWWing,
  detectXYWing,
  detectXYZWing,
} from './techniques/wings';
import {
  TECHNIQUE_IDS,
  TECHNIQUE_RANK,
  TECHNIQUE_SHORT_NAMES,
  type BoardState,
  type MilestoneStep,
  type SolveStep,
  type TechniqueId,
  type VerificationResult,
} from './types';

export type Detector = (state: BoardState) => SolveStep | null;

export const DETECTORS: Record<TechniqueId, Detector> = {
  'full-house': detectFullHouse,
  'hidden-single': detectHiddenSingle,
  'naked-single': detectNakedSingle,
  pointing: detectPointing,
  'box-line-reduction': detectBoxLineReduction,
  'naked-pair': detectNakedPair,
  'hidden-pair': detectHiddenPair,
  'naked-triple': detectNakedTriple,
  'hidden-triple': detectHiddenTriple,
  'naked-quad': detectNakedQuad,
  'hidden-quad': detectHiddenQuad,
  'x-wing': detectXWing,
  swordfish: detectSwordfish,
  jellyfish: detectJellyfish,
  'finned-x-wing': detectFinnedXWing,
  'xy-wing': detectXYWing,
  'xyz-wing': detectXYZWing,
  'w-wing': detectWWing,
  'ur-type-1': detectURType1,
  'ur-type-2-4': detectURType2And4,
  'bug-plus-1': detectBUGPlus1,
  skyscraper: detectSkyscraper,
  'two-string-kite': detectTwoStringKite,
  'simple-coloring': detectSimpleColoring,
  'x-chain': detectXChain,
  'xy-chain': detectXYChain,
  aic: detectAIC,
  'aic-loop': detectAICLoop,
  'grouped-aic': detectGroupedAIC,
  'als-xz': detectALSXZ,
};

export function detectTechnique(id: TechniqueId, state: BoardState): SolveStep | null {
  return DETECTORS[id](state);
}

export function checkStepSoundness(step: SolveStep, solution: number[]): boolean {
  if (step.placements.length === 0 && step.eliminations.length === 0) return false;
  for (const p of step.placements) {
    if (solution[p.cell] !== p.digit) return false;
  }
  for (const e of step.eliminations) {
    if (solution[e.cell] === e.digit) return false;
  }
  return true;
}

export interface PuzzleAnalysis {
  validFormat: boolean;
  unique: boolean;
  solution?: number[];
  solved: boolean;
  steps: SolveStep[];
  maxTechniqueId?: TechniqueId;
  firstOccurrence: Partial<Record<TechniqueId, SolveStep>>;
}

export function analyzePuzzle(rawPuzzle: string, maxRank: number = TECHNIQUE_IDS.length): PuzzleAnalysis {
  const board = parsePuzzle81(rawPuzzle);
  if (!board) {
    return { validFormat: false, unique: false, solved: false, steps: [], firstOccurrence: {} };
  }
  const uniqueRes = solveUnique(board);
  if (uniqueRes.status !== 'unique' || !uniqueRes.solution) {
    return { validFormat: true, unique: false, solved: false, steps: [], firstOccurrence: {} };
  }

  const state = createState(board);
  const steps: SolveStep[] = [];
  const firstOccurrence: Partial<Record<TechniqueId, SolveStep>> = {};
  let maxRankSeen = 0;
  let maxTechniqueId: TechniqueId | undefined;

  const MAX_STEPS = 400;
  for (let iter = 0; iter < MAX_STEPS; iter++) {
    if (isSolved(state.board)) break;
    let found: SolveStep | null = null;
    for (const id of TECHNIQUE_IDS) {
      if (TECHNIQUE_RANK[id] > maxRank) break;
      const step = DETECTORS[id](state);
      if (step) {
        found = step;
        break;
      }
    }
    if (!found) break;
    steps.push(found);
    if (!firstOccurrence[found.techniqueId]) {
      firstOccurrence[found.techniqueId] = found;
    }
    const r = TECHNIQUE_RANK[found.techniqueId];
    if (r > maxRankSeen) {
      maxRankSeen = r;
      maxTechniqueId = found.techniqueId;
    }
    applyStepInPlace(state, found);
    if (!isValidState(state)) break;
  }

  return {
    validFormat: true,
    unique: true,
    solution: uniqueRes.solution,
    solved: isSolved(state.board),
    steps,
    maxTechniqueId,
    firstOccurrence,
  };
}

function summarizePriorSteps(priorSteps: SolveStep[]): string {
  if (priorSteps.length === 0) return '開局盤面即可直接觀察此技巧。';
  const counts = new Map<TechniqueId, number>();
  for (const s of priorSteps) {
    counts.set(s.techniqueId, (counts.get(s.techniqueId) ?? 0) + 1);
  }
  const parts = Array.from(counts.entries())
    .sort((a, b) => TECHNIQUE_RANK[a[0]] - TECHNIQUE_RANK[b[0]])
    .map(([id, cnt]) => `${TECHNIQUE_SHORT_NAMES[id].split(' (')[0]} ×${cnt}`);
  return `前置共執行 ${priorSteps.length} 步（${parts.join('、')}）後進入卡關盤面。`;
}

function stepDedupKey(step: SolveStep): string {
  const focus = step.focusCells
    .map((f) => `${f.role}:${f.cell}`)
    .sort()
    .join(',');
  const placements = step.placements
    .map((p) => `${p.cell}=${p.digit}`)
    .sort()
    .join(',');
  const elims = step.eliminations
    .map((e) => `${e.cell}!=${e.digit}`)
    .sort()
    .join(',');
  return `${step.techniqueId}|${focus}|${placements}|${elims}`;
}

export function findAlternativeSteps(
  board: number[],
  candidates: number[],
  primaryStep: SolveStep,
  solution: number[]
): SolveStep[] {
  const baseState: BoardState = {
    board: board.slice(),
    candidates: candidates.slice(),
  };
  const seenKeys = new Set<string>([stepDedupKey(primaryStep)]);
  const seenSummaries = new Set<string>([primaryStep.summary]);
  const results: SolveStep[] = [];
  const MAX_ALTERNATIVES = 12;

  for (const id of TECHNIQUE_IDS) {
    if (results.length >= MAX_ALTERNATIVES) break;
    if (TECHNIQUE_RANK[id] < 4) continue;

    let candidatesSteps: SolveStep[] = [];
    if (id === 'xy-wing') {
      candidatesSteps = detectAllXYWings(cloneState(baseState), 4);
    } else if (id === 'w-wing') {
      candidatesSteps = detectAllWWings(cloneState(baseState), 4);
    } else {
      const found = DETECTORS[id](cloneState(baseState));
      if (found) candidatesSteps = [found];
    }

    for (const step of candidatesSteps) {
      if (results.length >= MAX_ALTERNATIVES) break;
      const key = stepDedupKey(step);
      if (seenKeys.has(key) || seenSummaries.has(step.summary)) continue;
      if (!checkStepSoundness(step, solution)) continue;
      seenKeys.add(key);
      seenSummaries.add(step.summary);
      results.push(step);
    }
  }

  return results;
}

export function verifyForTechnique(rawPuzzle: string, targetId: TechniqueId): VerificationResult {
  const board = parsePuzzle81(rawPuzzle);
  if (!board) {
    return {
      ok: false,
      reason: 'invalid-format',
      message: '題目格式不正確：請輸入 81 碼數字（0 或 . 代表空格），且不可有重複衝突的已知數。',
    };
  }
  const puzzle81 = boardToString(board);
  const uniqueRes = solveUnique(board);
  if (uniqueRes.status === 'none') {
    return {
      ok: false,
      reason: 'no-solution',
      message: '此題目無解，請檢查輸入數字是否正確。',
    };
  }
  if (uniqueRes.status === 'multiple' || !uniqueRes.solution) {
    return {
      ok: false,
      reason: 'multiple-solutions',
      message: '此題目有多組解，不符合標準唯一解數獨規範。',
    };
  }

  const solution = uniqueRes.solution;
  const solution81 = boardToString(solution);
  const targetRank = TECHNIQUE_RANK[targetId];
  const state = createState(board);
  const priorSteps: SolveStep[] = [];
  let maxRankSeen = 0;
  let maxTechId: TechniqueId = 'full-house';

  // Special case: rank 1 (full-house) must trigger directly at the opening board or during solving
  if (targetId === 'full-house') {
    const step = detectFullHouse(state);
    if (!step) {
      // Check if it triggers later using only hidden/naked singles
      const analysis = analyzePuzzle(puzzle81, 3);
      if (analysis.firstOccurrence['full-house']) {
        const fh = analysis.firstOccurrence['full-house'];
        if (!checkStepSoundness(fh, solution)) {
          return { ok: false, reason: 'soundness-failed', message: '驗證失敗：推導結果與唯一解不符。' };
        }
        const idx = analysis.steps.indexOf(fh);
        return {
          ok: true,
          message: '驗證通過！此題包含標準最後一格 (Full House) 示範步驟。',
          solution81,
          data: {
            puzzle81,
            solution81,
            triggerStep: fh,
            priorStepsCount: idx,
            priorSummary: summarizePriorSteps(analysis.steps.slice(0, idx)),
            maxTechniqueId: analysis.maxTechniqueId ?? 'full-house',
            solvedCompletely: analysis.solved,
            keyMilestones: [
              {
                index: 0,
                stepNumber: idx + 1,
                priorStepsFromPrev: idx,
                step: fh,
                isPrimary: true,
              },
            ],
          },
        };
      }
      return {
        ok: false,
        reason: 'target-not-triggered',
        message: '此題在開局與基礎推演過程中未出現「最後一格 (Full House)」。',
        solution81,
      };
    }
    if (!checkStepSoundness(step, solution)) {
      return { ok: false, reason: 'soundness-failed', message: '驗證失敗：推導結果與唯一解不符。' };
    }
    const after = analyzePuzzle(puzzle81);
    return {
      ok: true,
      message: '驗證通過！開局即可直接觀察並填入最後一格 (Full House)。',
      solution81,
      data: {
        puzzle81,
        solution81,
        triggerStep: step,
        priorStepsCount: 0,
        priorSummary: '開局盤面即有填滿 8 格的區域，可直接觀察最後一格。',
        maxTechniqueId: after.maxTechniqueId ?? 'full-house',
        solvedCompletely: after.solved,
        keyMilestones: [
          {
            index: 0,
            stepNumber: 1,
            priorStepsFromPrev: 0,
            step,
            isPrimary: true,
          },
        ],
      },
    };
  }

  // General case: exhaust all techniques with rank < exhaustLimitRank.
  // Master-tier tools (#27–#30: aic, aic-loop, grouped-aic, als-xz) share the same stall threshold
  // (after exhausting #01–#26), because open AIC mathematically subsumes continuous loops and
  // overlaps with grouped AIC / ALS-XZ on hard boards.
  const masterBaseRank = TECHNIQUE_RANK['aic'];
  const exhaustLimitRank = targetRank >= masterBaseRank ? masterBaseRank : targetRank;
  const MAX_STEPS = 400;
  for (let iter = 0; iter < MAX_STEPS; iter++) {
    if (isSolved(state.board)) break;
    let found: SolveStep | null = null;
    for (const id of TECHNIQUE_IDS) {
      if (TECHNIQUE_RANK[id] >= exhaustLimitRank) break;
      const step = DETECTORS[id](state);
      if (step) {
        found = step;
        break;
      }
    }
    if (!found) break;
    priorSteps.push(found);
    const r = TECHNIQUE_RANK[found.techniqueId];
    if (r > maxRankSeen) {
      maxRankSeen = r;
      maxTechId = found.techniqueId;
    }
    applyStepInPlace(state, found);
    if (!isValidState(state)) {
      return { ok: false, reason: 'soundness-failed', message: '前置推演出現矛盾盤面，請檢查題目。', solution81 };
    }
  }

  if (isSolved(state.board)) {
    return {
      ok: false,
      reason: 'solvable-without-target',
      message: `此題只需用到「${TECHNIQUE_SHORT_NAMES[maxTechId]}」即可全部解完，不需要動用「${TECHNIQUE_SHORT_NAMES[targetId]}」。`,
      solution81,
      actualMaxTechniqueId: maxTechId,
      suggestedTechniqueId: maxTechId,
    };
  }

  // Now test the target technique on the stalled board!
  const trigger = DETECTORS[targetId](cloneState(state));
  if (!trigger) {
    // Find which technique actually breaks this stall
    let nextTech: TechniqueId | undefined;
    for (const id of TECHNIQUE_IDS) {
      if (targetRank >= masterBaseRank) {
        if (TECHNIQUE_RANK[id] < masterBaseRank || id === targetId) continue;
      } else {
        if (TECHNIQUE_RANK[id] <= targetRank) continue;
      }
      if (DETECTORS[id](cloneState(state))) {
        nextTech = id;
        break;
      }
    }
    if (nextTech) {
      return {
        ok: false,
        reason: 'target-not-triggered',
        message: `此題在較低階技巧卡關後，實際需要的是「${TECHNIQUE_SHORT_NAMES[nextTech]}」而非「${TECHNIQUE_SHORT_NAMES[targetId]}」。`,
        solution81,
        actualNextTechniqueId: nextTech,
        suggestedTechniqueId: nextTech,
      };
    }
    return {
      ok: false,
      reason: 'target-not-triggered',
      message: `此題在較低階技巧卡關後，未觸發「${TECHNIQUE_SHORT_NAMES[targetId]}」（可能需要更高階的鏈結／強制鏈技巧）。`,
      solution81,
    };
  }

  if (!checkStepSoundness(trigger, solution)) {
    return {
      ok: false,
      reason: 'soundness-failed',
      message: '安全驗證失敗：偵測出的推導與唯一解不一致，已阻擋寫入。',
      solution81,
    };
  }

  if (targetRank > maxRankSeen) {
    maxRankSeen = targetRank;
    maxTechId = targetId;
  }

  let globalStepNum = priorSteps.length + 1;
  const keyMilestones: MilestoneStep[] = [
    {
      index: 0,
      stepNumber: globalStepNum,
      priorStepsFromPrev: priorSteps.length,
      step: trigger,
      isPrimary: true,
    },
  ];

  // Continue solving from triggerStep so we capture multi-milestone paths accurately
  const simState = cloneState(state);
  applyStepInPlace(simState, trigger);
  const milestoneMinRank =
    targetRank <= 3 ? Infinity : Math.min(targetRank, TECHNIQUE_RANK['x-wing']);
  let stepsSinceLastMilestone = 0;

  if (isValidState(simState)) {
    for (let iter = 0; iter < MAX_STEPS; iter++) {
      if (isSolved(simState.board)) break;
      let nextStep: SolveStep | null = null;
      for (const id of TECHNIQUE_IDS) {
        const s = DETECTORS[id](simState);
        if (s) {
          nextStep = s;
          break;
        }
      }
      if (!nextStep) break;
      if (!checkStepSoundness(nextStep, solution)) break;

      const r = TECHNIQUE_RANK[nextStep.techniqueId];
      if (r > maxRankSeen) {
        maxRankSeen = r;
        maxTechId = nextStep.techniqueId;
      }
      globalStepNum += 1;

      if (r >= milestoneMinRank) {
        keyMilestones.push({
          index: keyMilestones.length,
          stepNumber: globalStepNum,
          priorStepsFromPrev: stepsSinceLastMilestone,
          step: nextStep,
          isPrimary: false,
        });
        stepsSinceLastMilestone = 0;
      } else {
        stepsSinceLastMilestone += 1;
      }

      applyStepInPlace(simState, nextStep);
      if (!isValidState(simState)) break;
    }
  }

  return {
    ok: true,
    message: `嚴格驗證通過！前置 ${priorSteps.length} 步後必定卡關，並成功觸發「${TECHNIQUE_SHORT_NAMES[targetId]}」。`,
    solution81,
    data: {
      puzzle81,
      solution81,
      triggerStep: trigger,
      priorStepsCount: priorSteps.length,
      priorSummary: summarizePriorSteps(priorSteps),
      maxTechniqueId: maxTechId,
      solvedCompletely: isSolved(simState.board),
      keyMilestones,
    },
  };
}
