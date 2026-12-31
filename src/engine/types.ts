export type TechniqueCategoryId =
  | 'basic'
  | 'intersections'
  | 'subsets'
  | 'fishes'
  | 'wings'
  | 'uniqueness'
  | 'chains';

export const TECHNIQUE_IDS = [
  // 1. 基礎入門
  'full-house',
  'hidden-single',
  'naked-single',
  // 2. 區塊交集
  'pointing',
  'box-line-reduction',
  // 3. 顯性與隱性數組（嚴格依階數 2→3→4 交替排序，避免補集互相遮蔽）
  'naked-pair',
  'hidden-pair',
  'naked-triple',
  'hidden-triple',
  'naked-quad',
  'hidden-quad',
  // 4. 魚形技巧
  'x-wing',
  'swordfish',
  'jellyfish',
  'finned-x-wing',
  // 5. 翼形技巧
  'xy-wing',
  'xyz-wing',
  'w-wing',
  // 6. 唯一性技巧
  'ur-type-1',
  'ur-type-2-4',
  'bug-plus-1',
  // 7. 鏈結、著色與高階集合
  'skyscraper',
  'two-string-kite',
  'simple-coloring',
  'x-chain',
  'xy-chain',
  'aic',
  'aic-loop',
  'grouped-aic',
  'als-xz',
] as const;

export type TechniqueId = (typeof TECHNIQUE_IDS)[number];

export const TECHNIQUE_RANK: Record<TechniqueId, number> = Object.fromEntries(
  TECHNIQUE_IDS.map((id, i) => [id, i + 1])
) as Record<TechniqueId, number>;

export const TECHNIQUE_SHORT_NAMES: Record<TechniqueId, string> = {
  'full-house': '最後一格 (Full House)',
  'hidden-single': '排除法／隱性唯一 (Hidden Single)',
  'naked-single': '唯餘法／顯性唯一 (Naked Single)',
  pointing: '區塊指向法 (Pointing Pair/Triple)',
  'box-line-reduction': '行列區塊排除 (Box/Line Reduction)',
  'naked-pair': '顯性數對 (Naked Pair)',
  'hidden-pair': '隱性數對 (Hidden Pair)',
  'naked-triple': '顯性三元數組 (Naked Triple)',
  'hidden-triple': '隱性三元數組 (Hidden Triple)',
  'naked-quad': '顯性四元數組 (Naked Quad)',
  'hidden-quad': '隱性四元數組 (Hidden Quad)',
  'x-wing': 'X-Wing（二階魚）',
  swordfish: '劍魚 (Swordfish)',
  jellyfish: '水母 (Jellyfish)',
  'finned-x-wing': '鰭狀 X-Wing (Finned X-Wing)',
  'xy-wing': 'XY-Wing (Y-Wing)',
  'xyz-wing': 'XYZ-Wing',
  'w-wing': 'W-Wing',
  'ur-type-1': '唯一矩形 Type 1',
  'ur-type-2-4': '唯一矩形 Type 2 / 4',
  'bug-plus-1': '全雙值格致死 (BUG+1)',
  skyscraper: '摩天樓 (Skyscraper)',
  'two-string-kite': '雙線風箏 (2-String Kite)',
  'simple-coloring': '簡易著色 (Simple Coloring)',
  'x-chain': '單數鏈 (X-Chain)',
  'xy-chain': '雙值鏈 (XY-Chain)',
  aic: '交替推理鏈 (AIC Type 1 & 2)',
  'aic-loop': 'AIC 連續環 (AIC Continuous Loop)',
  'grouped-aic': '群組交替推理鏈 (Grouped AIC)',
  'als-xz': '近鎖定集合 (ALS-XZ)',
};

export interface CellDigit {
  cell: number;
  digit: number;
}

export interface FocusRegion {
  type: 'row' | 'col' | 'box';
  index: number; // 0..8
  role: 'base' | 'cover' | 'primary' | 'secondary';
}

export type FocusCellRole =
  | 'pivot'
  | 'wing'
  | 'base'
  | 'fin'
  | 'ur'
  | 'alsA'
  | 'alsB'
  | 'colorA'
  | 'colorB'
  | 'target';

export interface FocusCell {
  cell: number;
  role: FocusCellRole;
  digits?: number[];
}

export interface GroupedNodeOverlay {
  cells: number[]; // 2..3 cells in same box & same row/col
  digit: number;
  role: 'colorA' | 'colorB' | 'wing';
}

export interface ChainLink {
  fromCell: number;
  fromDigit: number;
  toCell: number;
  toDigit: number;
  type: 'strong' | 'weak' | 'als';
  fromCells?: number[];
  toCells?: number[];
}

export interface StepPhase {
  title: string;
  description: string;
  highlightLevel: 1 | 2 | 3 | 4;
}

export interface SolveStep {
  techniqueId: TechniqueId;
  summary: string;
  board: number[]; // snapshot before applying
  candidates: number[]; // bitmask snapshot before applying
  placements: CellDigit[];
  eliminations: CellDigit[];
  focusRegions: FocusRegion[];
  focusCells: FocusCell[];
  links: ChainLink[];
  groupedNodes?: GroupedNodeOverlay[];
  eureka?: string;
  phases: StepPhase[];
}

export interface BoardState {
  board: number[];
  candidates: number[];
}

export interface MilestoneStep {
  index: number; // 0-based milestone index (0 = primary triggerStep)
  stepNumber: number; // 1-based step index along the continuous solve path
  priorStepsFromPrev: number; // steps before this milestone (priorStepsCount for index 0; intermediate steps for index > 0)
  step: SolveStep;
  isPrimary: boolean;
}

export interface VerifiedExampleData {
  puzzle81: string;
  solution81: string;
  triggerStep: SolveStep;
  priorStepsCount: number;
  priorSummary: string;
  maxTechniqueId: TechniqueId;
  solvedCompletely: boolean;
  keyMilestones: MilestoneStep[];
}

export interface VerificationResult {
  ok: boolean;
  reason?:
    | 'invalid-format'
    | 'no-solution'
    | 'multiple-solutions'
    | 'solvable-without-target'
    | 'target-not-triggered'
    | 'soundness-failed';
  message: string;
  solution81?: string;
  actualNextTechniqueId?: TechniqueId;
  actualMaxTechniqueId?: TechniqueId;
  suggestedTechniqueId?: TechniqueId;
  data?: VerifiedExampleData;
}

export interface CustomPuzzleItem {
  id: string;
  techniqueId: TechniqueId;
  title: string;
  puzzle81: string;
  solution81: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  source: 'cloud' | 'local';
}
