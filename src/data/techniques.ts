import type { TechniqueCategoryId, TechniqueId } from '../engine/types';

export interface TechniqueCategoryMeta {
  id: TechniqueCategoryId;
  order: number;
  title: string;
  subtitle: string;
  description: string;
}

export interface LegendItem {
  color: string;
  label: string;
  style?: 'solid' | 'dashed' | 'circle' | 'box';
}

export interface AicPerspectiveMeta {
  roleBadge: string;
  pattern: string;
  summary: string;
}

export interface TechniqueDoc {
  id: TechniqueId;
  number: string; // '01'..'30'
  categoryId: TechniqueCategoryId;
  nameZh: string;
  nameEn: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tagline: string;
  howToUse: string[];
  pitfalls: string[];
  howToSpot: string[];
  steps: string[];
  legend: LegendItem[];
  aicPerspective?: AicPerspectiveMeta;
}

export const TECHNIQUE_CATEGORIES: TechniqueCategoryMeta[] = [
  {
    id: 'basic',
    order: 1,
    title: '基礎入門',
    subtitle: 'Basic Techniques',
    description: '不用任何候選數筆記，僅靠行列宮規則即可直接填入確定數字的核心基本功。',
  },
  {
    id: 'intersections',
    order: 2,
    title: '區塊交集',
    subtitle: 'Intersections',
    description: '利用「宮與行／列」重疊的 3 格交集區互相牽制，開啟候選數刪減的大門。',
  },
  {
    id: 'subsets',
    order: 3,
    title: '顯性與隱性數組',
    subtitle: 'Subsets (Pairs / Triples / Quads)',
    description: '掌握「N 格鎖定 N 數」的雙向思維，依二元 → 三元 → 四元由淺至深交替突破。',
  },
  {
    id: 'fishes',
    order: 4,
    title: '魚形技巧',
    subtitle: 'Basic & Finned Fish',
    description: '跨行跨列追蹤單一數字的對稱網格，從二階 X-Wing 一路進階至帶鰭魚形。',
  },
  {
    id: 'wings',
    order: 5,
    title: '翼形技巧',
    subtitle: 'Wings (XY / XYZ / W)',
    description: '結合雙值格與三值格構成的「樞紐—兩翼」鉗形邏輯，精準刪除共見格候選數。',
  },
  {
    id: 'uniqueness',
    order: 6,
    title: '唯一性技巧',
    subtitle: 'Uniqueness (UR / BUG+1)',
    description: '活用標準數獨「有且僅有一組解」的鐵律，避開致命互換矩形與雙值致死結構。',
  },
  {
    id: 'chains',
    order: 7,
    title: '鏈結、著色與高階集合',
    subtitle: 'Chains, Coloring & ALS',
    description: '大師級核心武器：透過強弱鏈交替傳導、雙色著色與近鎖定集合，攻克極難題型。',
  },
];

export const TECHNIQUE_DOCS: TechniqueDoc[] = [
  // === 1. 基礎入門 ===
  {
    id: 'full-house',
    number: '01',
    categoryId: 'basic',
    nameZh: '最後一格',
    nameEn: 'Full House',
    difficulty: 1,
    tagline: '哪一行、列或宮只差最後一個空位？補上唯一缺席的數字就對了。',
    howToUse: [
      '「最後一格」是最直接的數獨規則應用：每一個完整的行、列、宮都必須恰好包含 1 到 9 這九個數字各一次。',
      '當某個區域已經填滿 8 個不同的數字，僅剩最後 1 個空格時，那個空格的答案就是 1～9 中唯一還沒出現的數字。',
    ],
    pitfalls: [
      '匆忙核對時容易看漏某個數字而填錯，建議心裡依序默數 1、2、3…9 確認。',
      '填入後別忘了立即掃視它所在的其他兩個區域（行／列／宮），往往會引發連鎖的最後一格！',
    ],
    howToSpot: [
      '優先掃視看起來「最擁擠」、只剩 1～2 個空格的宮、行或列。',
      '每次剛填完一個新數字，立刻順手檢查該格所在的橫行、直列與九宮格是否變成 8 缺 1。',
    ],
    steps: [
      '找出已經填滿 8 個數字的區域（行、列或宮）。',
      '定位該區域內唯一空著的那一格。',
      '從 1 到 9 逐一核對，找出缺席的數字。',
      '填入該數字並更新相鄰區域。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '8 缺 1 目標區域', style: 'box' },
      { color: 'var(--accent-success)', label: '唯一可填入答案', style: 'circle' },
    ],
  },
  {
    id: 'hidden-single',
    number: '02',
    categoryId: 'basic',
    nameZh: '排除法／隱性唯一',
    nameEn: 'Hidden Single',
    difficulty: 1,
    tagline: '在某個宮、行或列裡，某個數字「只剩下唯一一個地方能去」。',
    howToUse: [
      '隱性唯一是從「數字」出發的思維：挑定一個尚未在某區域出現的數字 D，用盤面上其他已知的 D 沿著行、列、宮劃線排除。',
      '當該區域內所有其他空格都被擋住、只剩下 1 格能容納 D 時，就算那一格還有其他候選數，也必須毫不猶豫填入 D。',
    ],
    pitfalls: [
      '初學者常只盯着「宮」找排除法，卻忽略了「行」與「列」裡的隱性唯一（尤其是中高難度題）。',
      '別把「格子裡還有很多候選數」誤以為不能填——隱性唯一保證的是這個「區域」非它莫屬。',
    ],
    howToSpot: [
      '盤面哪個數字出現次數最多（例如已經出現 6～7 次）？從這些數字開始做全盤十字掃描，效率最高。',
      '若某一宮／行／列剛填入多個數字，重新針對缺席的數字檢查唯一落點。',
    ],
    steps: [
      '選定一個目標區域（先宮後行再列）與缺少的數字 D。',
      '利用其他區域已存在的 D，沿同行、同列、同宮劃除不可行空格。',
      '確認該區域中數字 D 是否只剩下 1 個合法空格。',
      '將 D 填入該格，並同步排除周圍候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '目標區域與阻擋的已知數', style: 'box' },
      { color: 'var(--accent-amber)', label: '排除射線', style: 'dashed' },
      { color: 'var(--accent-success)', label: '唯一落點解答', style: 'circle' },
    ],
  },
  {
    id: 'naked-single',
    number: '03',
    categoryId: 'basic',
    nameZh: '唯餘法／顯性唯一',
    nameEn: 'Naked Single',
    difficulty: 1,
    tagline: '一格周圍的同行、同列、同宮已湊齊 8 個不同數字，只留唯一活路。',
    howToUse: [
      '唯餘法是從「格子」出發的思維：把某個空格所在的行、列、宮所有已知數收集起來，剩下的未出現數字就是它的候選數。',
      '如果周圍 20 個可視格裡已經出現了 8 種不同數字，那麼這格就只剩下 1 個候選數，必為該格答案。',
    ],
    pitfalls: [
      '在沒標候選數的情況下直接心算唯餘容易漏看某一列或同一宮的角落，建議不確定時補寫小字候選數。',
      '如果一格算出 0 個候選數，代表前面某一步填錯了，應立即回溯檢查。',
    ],
    howToSpot: [
      '尋找「十字路口」——即某一行、某一列與某一宮都填得很滿的交叉空格。',
      '一旦開啟候選數筆記，只需掃描盤面上只寫了一個小數字的格子即可秒殺。',
    ],
    steps: [
      '鎖定一個位於高密度行、列、宮交會處的空格。',
      '盤點同行、同列、同宮已出現的所有已知數。',
      '確認 1～9 當中只剩下 1 個未被佔用的數字。',
      '直接填入該唯一餘數。',
    ],
    legend: [
      { color: 'var(--accent-amber)', label: '影響該格的行／列／宮', style: 'box' },
      { color: 'var(--accent-success)', label: '唯一剩餘候選數', style: 'circle' },
    ],
  },

  // === 2. 區塊交集 ===
  {
    id: 'pointing',
    number: '04',
    categoryId: 'intersections',
    nameZh: '區塊指向法',
    nameEn: 'Pointing Pair / Triple',
    difficulty: 2,
    tagline: '某宮裡的某數字全排成一直線，這條線在宮外的地方就不能再出現它！',
    howToUse: [
      '觀察單一「宮」內數字 D 的所有候選位置：如果它們只有 2 或 3 格，且剛好全落在同一行（或同一列）上，就形成區塊指向。',
      '因為這個宮裡終究要有一個 D，且必落在這條線上的交集區裡，所以同一行（或列）位於「宮外」的格位都不再可能是 D。',
    ],
    pitfalls: [
      '刪減方向是「由宮向外射向行／列」，不要誤刪同一宮內其他格（那邊本來就沒有 D）。',
      '區塊指向本身不會立刻填數，但常在刪掉宮外候選數後，讓隔壁宮立刻出現隱性唯一！',
    ],
    howToSpot: [
      '逐宮快速掃描每個尚未填入的數字：凡是候選數只剩 2～3 格且看起來排成橫排或直排，立刻往宮外延伸檢視。',
    ],
    steps: [
      '選定一個宮與尚未填入的數字 D。',
      '標記該宮內所有能放 D 的空格（須為 2～3 格）。',
      '確認這些空格是否全位於同一條行（或列）。',
      '沿著該行（或列）往宮外延伸，刪除所有宮外格的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '基底宮與鎖定格', style: 'box' },
      { color: 'var(--accent-amber)', label: '向外延伸的覆蓋行／列', style: 'box' },
      { color: 'var(--accent-danger)', label: '可刪除的宮外候選數', style: 'circle' },
    ],
  },
  {
    id: 'box-line-reduction',
    number: '05',
    categoryId: 'intersections',
    nameZh: '行列區塊排除',
    nameEn: 'Box / Line Reduction (Claiming)',
    difficulty: 2,
    tagline: '某行（列）的某數字全擠進同一宮，該宮的其他格子就不能再放它！',
    howToUse: [
      '這是「區塊指向法」的反向操作，出發點改為單一「行」或「列」。',
      '若這條行（或列）上數字 D 的所有候選格（2～3 格）全部集中在同一個九宮格內，那麼該宮的 D 必然會被這條線「預定」，宮內其他格就可安全剔除候選數 D。',
    ],
    pitfalls: [
      '務必確認「整條行／列」上沒有任何漏掉的 D 落在別的宮裡，只要宮外多出 1 個 D，就不能刪減！',
      '注意方向是由「行／列」收束到「宮內其餘格」，與指向法剛好相反。',
    ],
    howToSpot: [
      '開啟候選數後逐行、逐列掃視各數字：若某數字在該行／列只出現在同一組 3 格交集框內，立刻檢查同一宮其餘 6 格是否還留著它。',
    ],
    steps: [
      '選定一條行（或列）與尚未出現的數字 D。',
      '找出該行（或列）上包含候選數 D 的所有空格（須為 2～3 格）。',
      '驗證這幾個空格是否全部位於同一個宮內。',
      '刪除該宮內位於這條線以外的其他格中的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '發起認領的行／列與鎖定格', style: 'box' },
      { color: 'var(--accent-amber)', label: '被鎖定的目標宮', style: 'box' },
      { color: 'var(--accent-danger)', label: '宮內其餘可刪候選數', style: 'circle' },
    ],
  },

  // === 3. 顯性與隱性數組 ===
  {
    id: 'naked-pair',
    number: '06',
    categoryId: 'subsets',
    nameZh: '顯性數對',
    nameEn: 'Naked Pair',
    difficulty: 2,
    tagline: '同區兩格都只剩完全相同的兩個候選數 {a,b}，這兩數就已被它倆包場。',
    howToUse: [
      '當某個行、列或宮內有兩格都只剩相同的 2 個候選數 {a, b}，無論哪一格填 a、哪一格填 b，這兩格必然獨佔 a 與 b。',
      '因此同區域的其他 7 格都不能再出現 a 或 b，可以將其候選數一次刪除。',
    ],
    pitfalls: [
      '兩格必須位於「同一個區域」（同行、同列或同宮）內！分處不同區域的兩個 {a,b} 沒有數對效果。',
      '不要誤刪那兩格「自己」裡面的候選數——要刪的是「同區其餘格」。',
    ],
    howToSpot: [
      '標完候選數後，第一眼先找只寫了兩個小數字的「雙值格」，看看同行、同列、同宮內有沒有長得一模一樣的夥伴。',
    ],
    steps: [
      '掃描各行、列、宮內的雙值格（僅含 2 個候選數）。',
      '確認是否有兩格的候選數集合完全相同 {a, b}。',
      '將視線移到該區域的其他所有空格。',
      '刪除其他格中出現的候選數 a 與 b。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '顯性數對核心兩格', style: 'box' },
      { color: 'var(--accent-danger)', label: '同區其他格被刪除之候選數', style: 'circle' },
    ],
  },
  {
    id: 'hidden-pair',
    number: '07',
    categoryId: 'subsets',
    nameZh: '隱性數對',
    nameEn: 'Hidden Pair',
    difficulty: 2,
    tagline: '兩個數字在同區裡都只剩同樣那兩格能放，格內其他雜質候選數全數出局。',
    howToUse: [
      '與顯性數對互為補集：這次我們觀察「數字」的出現位置。若某區域內數字 a 與 b 都只出現在相同的兩個空格裡，這兩格就必須由 a、b 獨佔。',
      '就算那兩格原本各塞了 4～5 個候選數，除了 {a, b} 之外的多餘候選數都能立即清除，讓隱性數對瞬間變成顯性數對！',
    ],
    pitfalls: [
      '必須確認 a 與 b 在該區域的「其他所有空格」裡真的完全沒有出現。',
      '刪減位置是在數對「自己這兩格內」剔除非 {a,b} 的雜質，別跑到別格刪 a、b。',
    ],
    howToSpot: [
      '在候選數密密麻麻的區域中，特別留意「整區只出現 2 次」的數字；若找到兩個數字恰好都指向同一對格子，就是隱性數對。',
    ],
    steps: [
      '在某行、列或宮內統計每個未定數字的出現次數。',
      '挑出恰好只出現 2 次的數字。',
      '檢查其中是否有兩個數字 {a, b} 佔據完全相同的兩格。',
      '清除這兩格內所有不屬於 {a, b} 的其餘候選數。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '隱性數對鎖定兩格', style: 'box' },
      { color: 'var(--accent-danger)', label: '格內被剔除的雜質候選數', style: 'circle' },
    ],
  },
  {
    id: 'naked-triple',
    number: '08',
    categoryId: 'subsets',
    nameZh: '顯性三元數組',
    nameEn: 'Naked Triple',
    difficulty: 3,
    tagline: '三格的候選數聯集恰好只有 3 個數字，不必每格都填滿這三個數！',
    howToUse: [
      '只要某行、列或宮中有 3 個空格，它們各自只含 2 或 3 個候選數，且三格候選數的「聯集」總數恰好等於 3（例如 {1,2}、{2,3}、{1,3}，不一定都要 {1,2,3}），就構成顯性三元數組。',
      '這 3 格必然把這 3 個數字用完，故同區域其他格中的這 3 個候選數全數刪除。',
    ],
    pitfalls: [
      '最常見的誤區是以為三格都要包含全部 3 個數字——其實像 {1,2}、{2,3}、{1,3} 這種「各缺一個」的組合才是最常出現的實戰形態！',
      '聯集若是 4 個數字就不算三元數組。',
    ],
    howToSpot: [
      '在剩餘空格較多的區域裡，收集所有候選數個數 ≤ 3 的格子，試著組合其中三格看聯集是否剛好只有 3 種數字。',
    ],
    steps: [
      '選出同一區域內候選數數量為 2 或 3 的空格。',
      '嘗試找出 3 格組合，計算它們候選數的聯集大小。',
      '若聯集剛好包含 3 個數字 {a, b, c}，即成功鎖定。',
      '刪除該區域其他所有空格內的候選數 a、b、c。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '三元數組核心三格', style: 'box' },
      { color: 'var(--accent-danger)', label: '同區其他格被刪除候選數', style: 'circle' },
    ],
  },
  {
    id: 'hidden-triple',
    number: '09',
    categoryId: 'subsets',
    nameZh: '隱性三元數組',
    nameEn: 'Hidden Triple',
    difficulty: 3,
    tagline: '三個數字聯手只出現在同一區域的同樣三格內，清除那三格裡的其餘候選數。',
    howToUse: [
      '如果在某個行、列或宮中，三個數字 {a, b, c} 各自出現的位置聯集恰好只有 3 個空格，那這三個數字必定全數落入這三格。',
      '不必每個數字都在這三格全出現（只要各有 2～3 個且總格數恰好為 3），就可以清除這三格內除了 {a, b, c} 以外的所有雜質候選數。',
    ],
    pitfalls: [
      '如果其中一個數字只出現 1 次，那是隱性唯一，不是隱性三元數組。',
      '如果三個數字的格位聯集有 4 格，代表還不夠緊密，不能刪減。',
    ],
    howToSpot: [
      '統計區域內出現次數為 2 或 3 次的候選數，尋找它們是否彼此共用同一組 3 個空格。',
    ],
    steps: [
      '在單一行、列或宮內篩選出出現 2～3 次的候選數。',
      '取任意 3 個此類數字，求出它們出現格位的聯集。',
      '確認聯集恰好只包含 3 個空格。',
      '刪除這 3 格內除這 3 個目標數外的所有其他候選數。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '隱性三元數組核心三格', style: 'box' },
      { color: 'var(--accent-danger)', label: '三格內剔除的雜質候選數', style: 'circle' },
    ],
  },
  {
    id: 'naked-quad',
    number: '10',
    categoryId: 'subsets',
    nameZh: '顯性四元數組',
    nameEn: 'Naked Quad',
    difficulty: 3,
    tagline: '四格聯集恰好四數：在偏滿的區域往往等同於把剩下的小數組襯托出來。',
    howToUse: [
      '概念與顯性數對／三元完全一致：同區 4 格各自只有 2～4 個候選數，且 4 格候選數的聯集剛好只有 4 種數字 {a, b, c, d}。',
      '這 4 個數字必然全在這 4 格內分配完畢，因此同區其他格的 a、b、c、d 皆可刪除。',
    ],
    pitfalls: [
      '在實戰中，如果一區有 6 個空格且存在顯性四元數組，通常剩下 2 格會直接形成更簡單好找的「隱性數對」！但在本教學嚴格排序中會獨立示範必須以四元數組突破的經典局面。',
    ],
    howToSpot: [
      '當區域剩下 5～7 個空格且都卡住時，檢視候選數個數 ≤ 4 的格子，特別是候選數互相重疊的緊密區塊。',
    ],
    steps: [
      '在目標區域列出所有候選數個數為 2～4 的空格。',
      '挑出 4 格組合並檢查它們候選數的聯集大小。',
      '確認聯集恰好為 4 個數字 {a, b, c, d}。',
      '從該區域其餘空格移除 a、b、c、d。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '四元數組核心四格', style: 'box' },
      { color: 'var(--accent-danger)', label: '同區其他格被刪除候選數', style: 'circle' },
    ],
  },
  {
    id: 'hidden-quad',
    number: '11',
    categoryId: 'subsets',
    nameZh: '隱性四元數組',
    nameEn: 'Hidden Quad',
    difficulty: 4,
    tagline: '四個數字只被限制在同一區的同樣四格中，為盤面掃除大量候選數雜訊。',
    howToUse: [
      '當某區域內 4 個數字各自出現次數都在 2～4 次之間，且它們的落點聯集恰好只覆蓋 4 個空格時，這 4 格就成為隱性四元數組。',
      '將這 4 格內不屬於這 4 個目標數字的其餘候選數一併刪除，往往會立刻打開突破口。',
    ],
    pitfalls: [
      '人眼在空白區域直接找隱性四元數組相當不容易，建議先用數字濾鏡逐一高亮確認出現次數 ≤ 4 的數字。',
    ],
    howToSpot: [
      '先數區域裡「還沒填入」且空格數 > 5 的區域，反查出現次數為 2～4 的候選數是否剛好擠進同一組 4 格內。',
    ],
    steps: [
      '找出空格較多且陷入停滯的行、列或宮。',
      '篩選出出現次數介於 2～4 次的候選數。',
      '檢查其中 4 個數字的出現格位聯集是否恰好為 4 格。',
      '刪除這 4 格內不屬於這 4 個數字的所有候選數。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '隱性四元數組四格', style: 'box' },
      { color: 'var(--accent-danger)', label: '四格內被刪除的多餘候選數', style: 'circle' },
    ],
  },

  // === 4. 魚形技巧 ===
  {
    id: 'x-wing',
    number: '12',
    categoryId: 'fishes',
    nameZh: 'X-Wing（二階魚）',
    nameEn: 'X-Wing',
    difficulty: 3,
    tagline: '兩行裡某數字各自只剩 2 格且對齊同樣兩列，交叉點以外的該兩列全殺！',
    howToUse: [
      '「基底集」（例如 2 條行）中，某數字 D 都恰好只出現 2 次，且這 4 個位置恰好落在同樣的 2 條「覆蓋集」（列）上，形成一個矩形（四角像打叉的翅膀）。',
      '無論這兩行的 D 擺在主對角線還是副對角線，這 2 條覆蓋列都各會被分配到一個 D。因此這 2 條覆蓋列上的所有「其他行」都絕不能再放 D。（行列互換亦完全成立。）',
    ],
    pitfalls: [
      '刪減一定要發生在「垂直於基底的覆蓋線」上，切勿重複檢查基底線（基底線上本來就只有這 2 個 D）。',
      '如果在基底的某一行多出了第 3 個 D，就不能套用標準 X-Wing（請改查鰭狀 X-Wing）。',
    ],
    howToSpot: [
      '每次卡關時切換單一數字檢視：專門找「只出現 2 次」的行（或列），看有沒有另一行剛好也在同樣兩列對齊。',
    ],
    steps: [
      '挑選單一數字 D，先掃描所有「只含 2 個 D」的行（再掃描列）。',
      '檢查其中是否有兩行的 D 恰好對齊相同的兩列。',
      '確認這兩條覆蓋列上的其他行還有多餘的 D 可刪。',
      '刪除覆蓋列上不在基底行內的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '基底線（Base）與魚體四角', style: 'box' },
      { color: 'var(--accent-amber)', label: '覆蓋線（Cover）刪除區', style: 'box' },
      { color: 'var(--accent-danger)', label: '覆蓋線上被刪除之候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '彩蛋視角：4 節點同數連續環',
      pattern: '-(d)A = (d)B - (d)C = (d)D-',
      summary: 'X-Wing 其實是全世界最迷你的 AIC 連續環！兩條基底強鏈加上兩條覆蓋弱鏈首尾閉合，讓覆蓋線上的其他候選數一次清空。',
    },
  },
  {
    id: 'swordfish',
    number: '13',
    categoryId: 'fishes',
    nameZh: '劍魚',
    nameEn: 'Swordfish',
    difficulty: 4,
    tagline: 'X-Wing 的 3×3 升級版：三條基底線的候選格全落在相同的三條覆蓋線上。',
    howToUse: [
      '選取單一數字 D：如果有 3 行（基底），每行內 D 的候選數都只有 2～3 格，且這 3 行所有 D 的列位置聯集恰好只有 3 列（覆蓋），就形成劍魚。',
      '這 3 個 D 必然會佔滿那 3 條覆蓋列，所以覆蓋列上位於其他 6 行的 D 全數可刪！（同樣支持列基底→行覆蓋。）',
    ],
    pitfalls: [
      '不需要每個基底行都滿 3 格（例如三行各自只有 2 格形成對稱三角鏈也算標準劍魚！）。',
      '若其中某兩行本身就只佔 2 列，那其實已經是更簡單的 X-Wing。',
    ],
    howToSpot: [
      '逐一過濾各數字，重點圈出候選數只有 2～3 格的行（或列），看能否湊出 3 條線的覆蓋聯集剛好等於 3。',
    ],
    steps: [
      '針對數字 D 找出所有含 2～3 個 D 的行（或列）。',
      '挑出 3 條基底線，確認它們覆蓋的列（或行）總數恰好為 3。',
      '鎖定這 3 條覆蓋線。',
      '刪除覆蓋線上不在 3 條基底線中的所有候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '3 條基底線與魚體格', style: 'box' },
      { color: 'var(--accent-amber)', label: '3 條覆蓋線刪除區', style: 'box' },
      { color: 'var(--accent-danger)', label: '覆蓋線上被刪除之候選數', style: 'circle' },
    ],
  },
  {
    id: 'jellyfish',
    number: '14',
    categoryId: 'fishes',
    nameZh: '水母',
    nameEn: 'Jellyfish',
    difficulty: 4,
    tagline: '四階基本魚：四條基底線的某數字恰好全被包在相同的四條覆蓋線內。',
    howToUse: [
      '原理與 X-Wing、劍魚完全一致，規模擴大到 4×4：若數字 D 在 4 條行（各含 2～4 格）中的列聯集恰好只有 4 條列，就構成水母。',
      '覆蓋列上其餘 5 行中的候選數 D 均可一次刪除。',
    ],
    pitfalls: [
      '水母在實戰中非常罕見，因為多半會先出現對稱互補的 X-Wing 或劍魚（在另一組方向），但遇到純 4×4 結構時它極具破壞力。',
      '不要硬湊——務必核對聯集剛好等於 4。',
    ],
    howToSpot: [
      '當盤面數字 D 在多個行／列剩 2～4 格，卻找不到 X-Wing 與劍魚時，試著數看看剩餘未確定行數是不是剛好構成 4×4 封閉群。',
    ],
    steps: [
      '鎖定單一數字 D，列出所有含 2～4 個 D 的行（或列）。',
      '嘗試組出 4 條基底線，確認覆蓋線聯集恰好等於 4。',
      '檢查 4 條覆蓋線上是否存在基底外的候選數 D。',
      '全數刪除這些覆蓋線上的外部候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '4 條基底線與魚體格', style: 'box' },
      { color: 'var(--accent-amber)', label: '4 條覆蓋線刪除區', style: 'box' },
      { color: 'var(--accent-danger)', label: '覆蓋線上被刪除之候選數', style: 'circle' },
    ],
  },
  {
    id: 'finned-x-wing',
    number: '15',
    categoryId: 'fishes',
    nameZh: '鰭狀 X-Wing',
    nameEn: 'Finned X-Wing',
    difficulty: 4,
    tagline: '差一點就成形的 X-Wing！多出來的「魚鰭」全在同一宮，照樣能殺交集！',
    howToUse: [
      '想像一個幾乎完美的 X-Wing：第一基底行剛好只有 2 個 D（位於覆蓋列 c1, c2）；第二基底行除了這兩列外，還多出 1～2 個「鰭格（Fin）」，且所有鰭格都在同一個宮內。',
      '用二選一邏輯思考：① 若某個鰭格是真的 D，那麼「鰭所在宮」的其餘格不能是 D；② 若所有鰭格都是假的，則退回標準 X-Wing，覆蓋列 c1, c2 的其他行不能是 D。綜合兩者：位於「覆蓋列 ∩ 鰭宮」且不在基底行內的格子必不能是 D！',
    ],
    pitfalls: [
      '刪除範圍比標準 X-Wing 小得多——只能刪「同時屬於覆蓋線、又位於鰭格所在那一宮」的格子！',
      '若 2 個鰭格分處不同宮，無法直接做交集刪減。',
    ],
    howToSpot: [
      '尋找 X-Wing 時若某一行只差「同宮多出來 1～2 格」就對齊，別急著放棄，立刻檢查那宮與另一條覆蓋線的交界處有沒有可刪的 D！',
    ],
    steps: [
      '找出數字 D 只有 2 格的乾淨基底線，記下其覆蓋列 c1、c2。',
      '尋找另一條平行基底線，確認除了 c1、c2 外多出的鰭格（1～2 格）全在同一個宮内。',
      '鎖定「c1、c2」與「鰭宮」重疊的交集格（排除基底行本身）。',
      '刪除這些交集格上的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '魚體四角格', style: 'box' },
      { color: 'var(--accent-amber)', label: '魚鰭格（Fin）與鰭宮', style: 'box' },
      { color: 'var(--accent-danger)', label: '交集處被刪除之候選數', style: 'circle' },
    ],
  },

  // === 5. 翼形技巧 ===
  {
    id: 'xy-wing',
    number: '16',
    categoryId: 'wings',
    nameZh: 'XY-Wing（Y-Wing）',
    nameEn: 'XY-Wing',
    difficulty: 3,
    tagline: '三格雙值格構成 Y 型鉗子：{x,y} 連著 {x,z} 與 {y,z}，共見處必殺 z！',
    howToUse: [
      '尋找三格「雙值格」：一格樞紐（Pivot）含 {x, y}，同時看得到兩個翼格（Wings），分別含 {x, z} 與 {y, z}。注意兩個翼格之間不需要互相看見。',
      '無論樞紐填 x 還是 y，都會強迫其中一個翼格填入 z（填 x → {x,z} 變 z；填 y → {y,z} 變 z）。因此，同時看得到這兩個翼格的所有空格，都不可能填 z！',
    ],
    pitfalls: [
      '最常犯的錯是刪到「只看到樞紐」的格子——正確刪除對象必須同時看到「兩個翼格（{x,z} 與 {y,z}）」！',
      '若兩個翼格剛好也在同一宮，樞紐＋翼格常會讓共見處一整排 z 消失。',
    ],
    howToSpot: [
      '盤面出現大量雙值格時，逐一選一個雙值格當樞紐 {x,y}，檢視它所在的行、列、宮內是否有分別含 x 與 y 的雙值格，且它們的另一個數字恰好相同（z）。',
    ],
    steps: [
      '挑選一格雙值樞紐 {x, y}。',
      '在樞紐的可視範圍內，找出翼格 1 {x, z} 與翼格 2 {y, z}（共用第三個數字 z）。',
      '求出同時能看見翼格 1 與翼格 2 的所有共見格。',
      '刪除這些共見格中的候選數 z。',
    ],
    legend: [
      { color: 'var(--accent-amber)', label: '樞紐格 Pivot {x,y}', style: 'box' },
      { color: 'var(--accent-primary)', label: '兩翼格 Wings {x,z} / {y,z}', style: 'box' },
      { color: 'var(--accent-danger)', label: '兩翼共見處被刪除的 z', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '最短雙值 AIC（3 格 6 節點）',
      pattern: '(z=x)翼1 - (x=y)樞紐 - (y=z)翼2',
      summary: 'XY-Wing 就是只用 3 個雙值格串起來的最短開放式 AIC Type 1：三個格內雙值強鏈用兩條弱鏈連接，首尾都是 z，故共見處必殺 z！',
    },
  },
  {
    id: 'xyz-wing',
    number: '17',
    categoryId: 'wings',
    nameZh: 'XYZ-Wing',
    nameEn: 'XYZ-Wing',
    difficulty: 4,
    tagline: '樞紐多帶一個共同數 {x,y,z}，兩翼為 {x,z} 與 {y,z}，三格共見處必殺 z！',
    howToUse: [
      'XYZ-Wing 是 XY-Wing 的三值樞紐版：樞紐格本身含 3 個候選數 {x, y, z}，它同時看得到的兩個雙值翼格分別是 {x, z} 與 {y, z}。',
      '窮舉樞紐三種可能：填 z → 樞紐是 z；填 x → 翼格 1 是 z；填 y → 翼格 2 是 z。也就是說這三格之中必然有 z！故同時看見「樞紐＋兩翼」三格的格位皆可刪 z。',
    ],
    pitfalls: [
      '刪除條件比 XY-Wing 更嚴格：目標格必須同時看到「樞紐＋翼格 1＋翼格 2」全部三格！（實際上必然需要其中一翼與樞紐同宮、另一翼在同行或同列。）',
    ],
    howToSpot: [
      '專挑「只剩 3 個候選數」的格子當樞紐，看看同一宮裡有沒有一個含其中 2 數的雙值格，且同行／同列還有另一個搭配的雙值格。',
    ],
    steps: [
      '找到一個三值樞紐格 {x, y, z}。',
      '在其可視範圍內找兩格雙值格，使其分別為 {x, z} 與 {y, z}（聯集等於樞紐、交集為 z）。',
      '定位同時可見樞紐與兩個翼格的所有空格（通常在樞紐同宮的同線格）。',
      '刪除這些格位中的候選數 z。',
    ],
    legend: [
      { color: 'var(--accent-amber)', label: '三值樞紐 {x,y,z}', style: 'box' },
      { color: 'var(--accent-primary)', label: '雙值兩翼 {x,z} / {y,z}', style: 'box' },
      { color: 'var(--accent-danger)', label: '三格共見處刪除的 z', style: 'circle' },
    ],
  },
  {
    id: 'w-wing',
    number: '18',
    categoryId: 'wings',
    nameZh: 'W-Wing',
    nameEn: 'W-Wing',
    difficulty: 4,
    tagline: '兩個相同的雙值格 {a,b} 隔空相望，靠一條「強鏈」牽線就能殺共見處！',
    howToUse: [
      '找到盤面上兩個內容完全相同、且彼此「看不見對方」的雙值格 {a, b}。',
      '接著尋找某個行／列／宮裡數字 a 的強鏈（只出現 2 次），而且強鏈的一端能看到第一個 {a,b}、另一端能看到第二個 {a,b}。',
      '因為強鏈兩端必有一端是 a，對應那側的雙值格就不能是 a，只能被迫填 b！所以同時看見兩個 {a,b} 的共見格必不能填 b。',
    ],
    pitfalls: [
      '橋接的兩格必須是真正的「強鏈」（在某一行、列或宮裡，該數字真的只剩下這 2 個落點）！',
      '刪除的是「與強鏈數字相反的另一個數字」（用 a 強鏈搭橋，刪的是 b）。',
    ],
    howToSpot: [
      '把盤面上出現 2 次以上的相同雙值格配對標記，尤其留意兩者交叉點有沒有機會殺候選數；然後掃描這兩個數字在全盤的強鏈。',
    ],
    steps: [
      '配對兩格相同但不互見的雙值格 C1、C2，皆為 {a, b}。',
      '針對其中一數（例如 a）尋找某區域內的強鏈 S1—S2，使 C1 見 S1 且 C2 見 S2。',
      '確認同時能看到 C1 與 C2 的空格內是否含有另一數 b。',
      '刪除這些共見格中的候選數 b。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '相同雙值格 {a,b} 與強鏈', style: 'solid' },
      { color: 'var(--accent-amber)', label: '弱鏈連接線', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '共見處被刪除的另一數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '最迷你的「混搭型」標準 AIC',
      pattern: '(b=a)C1 - (a)S1 = (a)S2 - (a=b)C2',
      summary: 'W-Wing 已經具備通用 AIC 的精髓：兩端用「雙值格強鏈」，中間用「區域共軛強鏈」，兩者透過弱鏈自由混搭串連！',
    },
  },

  // === 6. 唯一性技巧 ===
  {
    id: 'ur-type-1',
    number: '19',
    categoryId: 'uniqueness',
    nameZh: '唯一矩形 Type 1',
    nameEn: 'Unique Rectangle Type 1',
    difficulty: 3,
    tagline: '橫跨兩宮的四角矩形已有三角全為 {a,b}，第四角敢填 {a,b} 就會多解爆炸！',
    howToUse: [
      '標準數獨保證「只有唯一一組解答」。如果在跨 2 行、2 列、且**只跨 2 宮**的矩形四格裡，全部只剩 {a, b}，那麼將 a、b 互換也能得到另一個合法解（致命矩形 Deadly Pattern）。',
      'Type 1 是最實用的形態：其中 3 格都只剩 {a, b}，只有第 4 格（屋頂格）多出其他候選數。為了避免致命雙解，第 4 格中的 a 與 b 都必須刪除！',
    ],
    pitfalls: [
      '務必確認四格「只橫跨 2 個宮」！（若橫跨 4 個宮，互換會破壞宮規則，不會構成多解，完全不能刪！）',
      '所有四格都必須是尚未填入的空格，已知題目格不可能被互換。',
    ],
    howToSpot: [
      '掃描同一行、列或宮出現的雙值格 {a,b}，若在同一個 band／stack 的另一行或列找到第三個 {a,b} 組成矩形缺一角，立刻檢查第四角！',
    ],
    steps: [
      '找出 3 個候選數皆恰為 {a, b} 的空格，其位置組成矩形的三個角。',
      '確認這個矩形「恰好只橫跨 2 個九宮格」。',
      '定位第四角（屋頂格），確認它含 {a, b} 且還有其他額外候選數。',
      '直接刪除第四角內的候選數 a 與 b。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '地板三格 {a,b} 與矩形框', style: 'box' },
      { color: 'var(--accent-amber)', label: '屋頂格（需刪除 a、b）', style: 'box' },
      { color: 'var(--accent-danger)', label: '屋頂格被刪除之 {a,b}', style: 'circle' },
    ],
  },
  {
    id: 'ur-type-2-4',
    number: '20',
    categoryId: 'uniqueness',
    nameZh: '唯一矩形 Type 2 / 4',
    nameEn: 'Unique Rectangle Type 2 & 4',
    difficulty: 4,
    tagline: '兩個屋頂格聯手防守唯一解：共享單一額外數 (Type 2) 或獨佔強鏈數 (Type 4)。',
    howToUse: [
      '地板 2 格都是純 {a, b}，屋頂 2 格位於同一行／列（或同宮），同樣橫跨兩宮：',
      '• Type 2：兩格屋頂恰好都是 {a, b, x}（多出同一個數 x）。若都不填 x 就會變致命矩形，故屋頂必有一格是 x → 刪除兩格共見處的 x。',
      '• Type 4：若在屋頂兩格共處的某行／列／宮中，a 被強鏈鎖定「只能放這兩格屋頂」，那麼其中一格必填 a；另一格就不能填 b（否則形成致命矩形）→ 刪除兩格屋頂的 b！',
    ],
    pitfalls: [
      '一樣切記鐵律：四格必須恰好橫跨 2 宮，且全為空格！',
      'Type 4 一定要確認強鏈確實是「只有這兩格」，若同區域別格還有 a 就無效。',
    ],
    howToSpot: [
      '在兩格相同雙值格 {a,b} 的對面同排／同列，觀察對應的兩格是否都含 {a,b} 且長得很相似（Type 2），或其中一個數字在該行／列／宮被鎖死（Type 4）。',
    ],
    steps: [
      '確認跨 2 宮的矩形中有 2 格純 {a,b} 地板格與 2 格同區屋頂格。',
      '判斷 Type 2：屋頂是否皆恰為 {a,b,x}？若是，刪除兩屋頂共見格的 x。',
      '判斷 Type 4：a 或 b 是否在屋頂共處區域內形成強鏈（僅出現在兩屋頂）？若是，刪除兩屋頂的另一數。',
      '完成刪減後檢查是否出現新的單值格。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '地板雙值格與強鏈', style: 'solid' },
      { color: 'var(--accent-amber)', label: '兩格屋頂格', style: 'box' },
      { color: 'var(--accent-danger)', label: '被刪除之候選數', style: 'circle' },
    ],
  },
  {
    id: 'bug-plus-1',
    number: '21',
    categoryId: 'uniqueness',
    nameZh: '全雙值格致死',
    nameEn: 'BUG+1 (Bi-Value Universal Grave + 1)',
    difficulty: 4,
    tagline: '全盤只剩一格有 3 個候選數，其餘全剩 2 個！找出出現 3 次的那個數直接填。',
    howToUse: [
      '在解題尾聲，如果「所有空格」都恰好只剩下 2 個候選數（且每個數字在各行、列、宮都出現 2 次），就構成全雙值致死態（BUG），一定有多解。',
      'BUG+1 是只差臨門一腳的局面：全盤恰好只有「1 格」擁有 3 個候選數，其餘空格全為雙值格。該三值格所在的行、列、宮裡會有唯一一個數字出現了 3 次——直接填入這個數字，即可徹底避開致死結構！',
    ],
    pitfalls: [
      '只要盤面上還有哪怕「另一格」有 3 個候選數，就不能使用 BUG+1！',
      '必須核對所有其他區域中每個未出現數字的次數都是 2（偶數），確保盤面無漏刪候選數。',
    ],
    howToSpot: [
      '收尾階段看著整盤滿滿都是「雙值格」時，快速掃視是否只有孤零零一格寫著 3 個小數字。',
    ],
    steps: [
      '逐格掃描剩餘空格，確認除 1 格為三值格外，其餘全部都是雙值格。',
      '觀察該三值格所在的行、列、宮。',
      '統計三個候選數各自在該行、列、宮出現的次數，找出出現 3 次的唯一數字。',
      '直接將該數字填入這個三值格。',
    ],
    legend: [
      { color: 'var(--accent-amber)', label: '三值格所在的行／列／宮', style: 'box' },
      { color: 'var(--accent-success)', label: '打破致死態的唯一答案', style: 'circle' },
    ],
  },

  // === 7. 鏈結、著色與高階集合 ===
  {
    id: 'skyscraper',
    number: '22',
    categoryId: 'chains',
    nameZh: '摩天樓',
    nameEn: 'Skyscraper',
    difficulty: 4,
    tagline: '兩棟一高一低的強鏈大樓共用同排地基，兩座樓頂同時見到的格子必殺！',
    howToUse: [
      '鎖定單一數字 D：在兩條平行的行（或列）中，D 都只剩下 2 個落點。其中一端的兩個落點剛好對齊在同一列（或行），形成「地基（弱鏈）」；另一端則高低錯開，像兩棟並排的摩天樓。',
      '因為地基兩格不能同時填 D，兩棟樓之中至少有一棟會把 D 逼上「樓頂」！因此同時看得到兩個樓頂的空格絕不可填 D。',
    ],
    pitfalls: [
      '若兩個樓頂也對齊，那就是更強的標準 X-Wing（可刪整兩列）。摩天樓刪減的對象是「同時看見兩個錯開樓頂」的共見格。',
      '確認那兩條平行線各自「真的只有 2 個 D」。',
    ],
    howToSpot: [
      '切換單一數字濾鏡，圈出所有只出現 2 次的行（以及列），配對觀察其中一端是否剛好對齊在同一線上。',
    ],
    steps: [
      '針對數字 D 找出兩條各自僅含 2 個 D 的行（或列）。',
      '確認這兩對格中有一組落在同一覆蓋線（地基），另一組錯開（兩座樓頂）。',
      '找出同時看得到這兩個樓頂格的空格。',
      '刪除這些共見格內的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '強鏈大樓（實線）與地基格', style: 'solid' },
      { color: 'var(--accent-amber)', label: '地基弱鏈（虛線）與兩座樓頂', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '兩樓頂共見處刪除的候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '4 節點單數 AIC（強－弱－強）',
      pattern: '(d)頂1 = (d)基1 - (d)基2 = (d)頂2',
      summary: '摩天樓是最容易肉眼辨識的 4 節點 X-Chain / AIC：兩根平行的區域強鏈以地基弱鏈相連，讓兩座樓頂必有一真。',
    },
  },
  {
    id: 'two-string-kite',
    number: '23',
    categoryId: 'chains',
    nameZh: '雙線風箏',
    nameEn: '2-String Kite',
    difficulty: 4,
    tagline: '一條行強鏈與一條列強鏈在某一宮相會，兩條風箏尾端共見之處必殺！',
    howToUse: [
      '鎖定單一數字 D：找出一條只有 2 個 D 的「行」與一條只有 2 個 D 的「列」。這兩條線各自有一端落在「同一個宮」內（兩格不同格），就像風箏十字骨架的交點。',
      '既然同宮的那兩格不能同時填 D，至少有一條線會被強迫填入另一端的「風箏尾」。因此，同時看得到兩條風箏尾的格位（通常是另外那條行／列的交界格）必不能填 D！',
    ],
    pitfalls: [
      '宮內相連的那兩端必須是「不同格子」（若重疊在交叉點上就不構成風箏）。',
      '刪除對象看的是「兩條尾端」的共見格，別誤刪宮內橋接的兩端。',
    ],
    howToSpot: [
      '開數字濾鏡時，先記住哪些行、列只有 2 個 D，然後檢查「行與列交會的宮」裡是否各進了這兩組強鏈的一隻腳。',
    ],
    steps: [
      '找出同一數字 D 的一組行強鏈與一組列強鏈。',
      '確認其中各有一端（不同格）同處一個九宮格內，作為弱鏈連接。',
      '鎖定這兩條強鏈位於宮外的兩個尾端格。',
      '刪除同時看到兩個尾端格的空格中的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '行／列強鏈（實線）與橋接格', style: 'solid' },
      { color: 'var(--accent-amber)', label: '宮內弱鏈（虛線）與兩尾端', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '兩尾端共見處刪除的候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '4 節點單數 AIC（行＋宮＋列）',
      pattern: '(d)行尾 = (d)行橋 - (d)列橋 = (d)列尾',
      summary: '與摩天樓同屬 4 節點最短同數 AIC，只是把平行地基弱鏈換成「同宮弱鏈」，用十字交叉橋接兩條風箏線。',
    },
  },
  {
    id: 'simple-coloring',
    number: '24',
    categoryId: 'chains',
    nameZh: '簡易著色',
    nameEn: 'Simple Coloring',
    difficulty: 4,
    tagline: '沿單一數字的強鏈交替塗上 A、B 兩色：同色相撞全滅，雙色皆見亦殺！',
    howToUse: [
      '鎖定單一數字 D，把全盤的強鏈（某行、列、宮裡僅出現 2 次的 D）連成網狀結構，從任意一格出發，交替塗上 A 色（墨青）與 B 色（琥珀）。',
      '這個連通網只會有兩種真相：「全 A 為真」或「全 B 為真」。因此有兩大殺招：',
      '• 規則 2（同色矛盾 Color Wrap）：若發現有兩格塗了相同顏色卻彼此互見（同行／列／宮），代表該色不可能為真 → 直接刪光該色全部格位的 D！',
      '• 規則 4（異色陷阱 Color Trap）：若某個未著色格同時看到至少一個 A 色格與一個 B 色格，無論誰真它都必死 → 刪除該格的 D！',
    ],
    pitfalls: [
      '著色只能沿著「強鏈」（僅 2 格的區域）傳導！一旦混入 3 格以上的弱鏈，非此即彼的二元保證就失效了。',
      '不同連通網之間各自獨立，不要把沒用強鏈連起來的格子混用同一套 A/B 顏色。',
    ],
    howToSpot: [
      '當某個數字在全盤出現大量「兩兩成對」的強鏈、但單看摩天樓或雙線風箏還不夠時，打開著色思維一口氣串連整個網絡！',
    ],
    steps: [
      '選定數字 D，找出所有只含 2 個 D 的區域（強鏈）。',
      '從某格起手交替塗上 A、B 兩色，並延伸至所有強鏈鄰居（至少 4 格）。',
      '先檢查是否有兩格同色互見（有則刪光該色全部候選數 D）。',
      '再檢查是否有未著色格同時看到 A 與 B（有則刪除該格的 D）。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: 'A 色節點（墨青）與強鏈', style: 'circle' },
      { color: 'var(--accent-amber)', label: 'B 色節點（琥珀）', style: 'circle' },
      { color: 'var(--accent-danger)', label: '矛盾色或異色陷阱刪除格', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '全強鏈構成的單數 AIC 網',
      pattern: '(d)A = (d)B = (d)A = (d)B',
      summary: '簡易著色的每條連線其實都同時是「強鏈」也是「弱鏈」（強可代弱！），因此任取一紅一藍兩格之間都是一條合法的同數 AIC。',
    },
  },
  {
    id: 'x-chain',
    number: '25',
    categoryId: 'chains',
    nameZh: '單數鏈',
    nameEn: 'X-Chain',
    difficulty: 5,
    tagline: '單一數字的「強鏈—弱鏈—強鏈」交替長鏈，首尾共見之處必不能填它！',
    howToUse: [
      'X-Chain 是摩天樓、雙線風箏的終極泛化版：針對單一數字 D，以「強鏈（實線）起頭、弱鏈（虛線）銜接、強鏈收尾」交替串連出奇數條邊（偶數個節點，如 6、8、10 格）。',
      '推演邏輯極為優雅：假設鏈頭「不是 D」，經由強鏈推出下一格「是 D」，再經由弱鏈推出再下一格「不是 D」……如此一路推導，終點被迫「是 D」！因此鏈頭與鏈尾必有一端為 D，兩端共見格必不能填 D。',
    ],
    pitfalls: [
      '切記每一步的鏈型一定要嚴格交替：強 → 弱 → 強 → 弱 → 強（允許強鏈兼作弱鏈使用，但需要強鏈的地方絕不能拿弱鏈充數）。',
      '鏈不可重複走回已造訪的節點，且結尾必須是強鏈。',
    ],
    howToSpot: [
      '當簡易著色沒有出現直接矛盾時，檢視原本斷開的兩個強鏈集群之間，能否用一條「弱鏈（同行／列／宮互見）」橋接起來！',
    ],
    steps: [
      '鎖定數字 D，從任一強鏈端點出發（假設它為假）。',
      '沿「強 → 弱 → 強…」交替推進，尋找長度為奇數邊（≥3）的簡單路徑。',
      '確認鏈尾以「強鏈」收尾，並找出同時能看見鏈頭與鏈尾的空格。',
      '刪除首尾共見格中的候選數 D。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '強鏈（實線）與鏈上節點', style: 'solid' },
      { color: 'var(--accent-amber)', label: '弱鏈（虛線）與首尾端點', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '首尾共見處刪除的候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '純單數版標準 AIC（Turbot Fish 家族）',
      pattern: '(d)A = (d)B - (d)C = (d)D - … = (d)Z',
      summary: 'X-Chain 就是「全線只追蹤單一數字」的 AIC Type 1。把 X-Chain 的區域強鏈與雙值格內的異數強鏈混搭，就是 #27 通用 AIC！',
    },
  },
  {
    id: 'xy-chain',
    number: '26',
    categoryId: 'chains',
    nameZh: '雙值鏈',
    nameEn: 'XY-Chain',
    difficulty: 5,
    tagline: '全由雙值格串起來的因果骨牌：首尾都帶著同一個數字 z，共見處必殺 z！',
    howToUse: [
      'XY-Chain 把 XY-Wing 延伸到 4 格甚至 8 格以上的任意長度！整條鏈完全由雙值格組成：起點格 {z, a} → {a, b} → {b, c} → … → 終點格 {k, z}。相鄰兩格必須互見並共享「傳遞數字」。',
      '如果起點「不是 z」，骨牌就會倒向 a → 迫使第二格變 b → … → 最終強迫終點「必須是 z」！因此起點與終點至少有一格為 z，同時看見首尾兩端的格位絕不可填 z。',
    ],
    pitfalls: [
      '注意傳遞順序：必須確保每一格進來的數字與出去的數字「不一樣」（二擇一翻轉），如果中間兩格剛好共享同樣兩數就要小心別空轉。',
      '只有首尾「共同目標數 z」能被刪除，中間節點的其他數字不能隨便亂刪。',
    ],
    howToSpot: [
      '在進入難題尾聲、盤面滿是雙值格卻卡關時，特別適合使用 XY-Chain！從想刪的目標格周圍的雙值格出發，像接龍一樣一路串下去。',
    ],
    steps: [
      '挑出一個雙值起點格 {z, a}（打算刪減其一的數字 z）。',
      '將「非 z 則 a」沿著互見的雙值格不斷傳遞翻轉（a→b→c…）。',
      '當鏈延伸至少 4 格且最後一格推出目標數字 z 時，檢查首尾兩格的共見格。',
      '刪除首尾共見格中的候選數 z。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '首尾端點（必有一格為 z）', style: 'box' },
      { color: 'var(--accent-amber)', label: '傳遞骨牌鏈（弱鏈）', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '首尾共見處刪除的 z', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '純雙值格版標準 AIC（XY-Wing 延伸版）',
      pattern: '(z=a)1 - (a=b)2 - (b=c)3 - … - (k=z)n',
      summary: 'XY-Chain 裡的每個雙值格都自帶一條「格內強鏈」。與單數鏈 #25 各走一邊，下一步 #27 AIC 正式將兩者合體！',
    },
  },
  {
    id: 'aic',
    number: '27',
    categoryId: 'chains',
    nameZh: '交替推理鏈',
    nameEn: 'AIC (Type 1 & Type 2)',
    difficulty: 5,
    tagline: '高階數獨的統一場論：自由混搭「格內雙值強鏈」與「區域共軛強鏈」，首尾必有一真！',
    howToUse: [
      'AIC（Alternating Inference Chain，交替推理鏈）把前面學過的 XY-Wing、W-Wing、摩天樓、雙線風箏、X-Chain 與 XY-Chain 全部收束為同一條心法：以「強鏈（=）」開頭、嚴格「強－弱－強－弱－強」交替推進、最後以「強鏈（=）」收尾。',
      '強鏈有兩種來源：① 同一區域（行／列／宮）某數字只剩 2 格；② 雙值格內只剩 2 個候選數。此外別忘了「強可代弱」鐵律——原本是強鏈的關係，在需要弱鏈的位置照樣合法使用！',
      '• Type 1（首尾同數）：鏈頭與鏈尾指向同一個數字 d（位於不同格）。因為兩端必有一端為 d，同時看見兩端的外部格即可刪除 d。',
      '• Type 2（首尾異數互見）：鏈頭是「格1 填 a」、鏈尾是「格2 填 b」（不同數字），且兩格互見。無論哪一端成真，格1 都不能是 b、格2 都不能是 a → 讓兩端直接互相刪掉對方的數字（格1 刪 b、格2 刪 a）；若首尾回到同一格，代表此格鎖定為 {a, b}，直接刪掉該格其餘候選數。',
    ],
    pitfalls: [
      '鏈頭與鏈尾都必須是「強鏈」（實線），只要其中一端用弱鏈起頭或收尾，就無法保證「首尾必有一真」。',
      '同一個格子的「不同候選數」可以同時出現在一條 AIC 裡（例如從 (3)r9c6 弱連到 (6)r9c6），只要別重複走回完全相同的 (格, 數字) 節點即可。',
    ],
    howToSpot: [
      '同時打開「雙值格」與「單一數字強鏈」兩張濾鏡：嘗試從某個強鏈端點出發，遇到雙值格就切換數字、遇到同數區域強鏈就跨格跳躍，尋找首尾同數共見或異數互見的短鏈！',
    ],
    steps: [
      '鎖定一條強鏈起點（雙值格內兩數，或區域內唯二格）作為鏈頭，假設它為假。',
      '沿著「強（=）→ 弱（-）→ 強（=）…」嚴格交替延伸（可自由混搭格內與區域強鏈）。',
      '於奇數條邊（偶數節點）以強鏈收尾，檢查 Type 1（首尾同數刪共見）或 Type 2（首尾異數互見反刪端點）。',
      '對照中文推演與下方彩色 Eureka 鏈式記法，確認刪減無誤後套用。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '強鏈（實線 =）／A 節點與首尾端點', style: 'solid' },
      { color: 'var(--accent-amber)', label: '弱鏈（虛線 -）／B 節點', style: 'dashed' },
      { color: 'var(--accent-danger)', label: 'Type 1 共見格或 Type 2 端點刪除', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '高階數獨核心心法（統一場論）',
      pattern: '(a)1 = (a)2 - (a=b)3 - (b)4 = (b)5',
      summary: '這就是串連 #16～#26 所有鏈翼招式的母體公式！掌握「雙值強鏈＋區域強鏈混搭」與 Eureka 記法後，往後的連續環、群組 AIC 與 ALS 都會自然貫通。',
    },
  },
  {
    id: 'aic-loop',
    number: '28',
    categoryId: 'chains',
    nameZh: 'AIC 連續環',
    nameEn: 'AIC Continuous Loop',
    difficulty: 5,
    tagline: '首尾以弱鏈閉合形成封閉環！環上所有弱鏈同步升格為強鏈，一擊掃蕩多處候選數！',
    howToUse: [
      '當一條標準開放式 AIC（起訖皆為強鏈）的鏈尾剛好能用一條「弱鏈」接回鏈頭，整條鏈就閉合成「AIC 連續環（Continuous Loop / Nice Loop）」，記法寫成 -(…)-。',
      '閉合環帶來驚人的威力：整圈只會有兩種互補真相（「所有偶數節點為真」或「所有奇數節點為真」），因此環上的**每一條弱鏈都強制升格成強鏈**！',
      '雙重殺傷法則：① 環上每一條「同數跨格弱鏈」所共見的所有外部格，都可刪除該數字；② 環上每一條「同格異數弱鏈」所在的格子，其餘非鏈上的候選數全數刪除！',
    ],
    pitfalls: [
      '閉合處一定要是合法的弱鏈（同格異數，或同行／列／宮同數），且整條環依然嚴格維持強弱交替（總節點數必須為偶數）。',
      '同一個連續環可能一次觸發 5～10 個刪除點，逐條檢查「每一個弱鏈段」才不會漏掉戰果！',
    ],
    howToSpot: [
      '畫出開放式 AIC 後，永遠多問一句：「鏈尾和鏈頭是不是剛好同格或同數互見？」只要接得起來，這條鏈瞬間從狙擊槍升級成散彈槍！',
    ],
    steps: [
      '尋找一條強弱嚴格交替、含偶數個節點的鏈路徑，確認最後一節能以弱鏈接回起點。',
      '驗證閉合環在「正向」與「反向」兩種狀態下皆滿足強弱交替且無矛盾。',
      '逐一巡檢環上的每一條弱鏈：同數跨格弱鏈刪共見處該數；同格異數弱鏈刪格內其餘數。',
      '批次確認並套用全部合法刪減，常直接引爆大量唯餘與連鎖解！',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '強鏈（實線 =）／A 色環上節點', style: 'solid' },
      { color: 'var(--accent-amber)', label: '升格弱鏈（虛線 -）／B 色環上節點', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '沿各弱鏈批次刪除之候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '封閉式進階 AIC（一擊多殺）',
      pattern: '-(a)1 = (a)2 - (a=b)3 - (b=a)4-',
      summary: '普通 X-Wing 是最迷你的 4 節點同數連續環；這裡則是混搭格內雙值強鏈與區域強鏈的大師版，讓環上每一條弱鏈都成為強鏈！',
    },
  },
  {
    id: 'grouped-aic',
    number: '29',
    categoryId: 'chains',
    nameZh: '群組交替推理鏈',
    nameEn: 'Grouped AIC',
    difficulty: 5,
    tagline: '把同宮同線的 2～3 格打包成「群組節點」，強鏈與弱鏈的聯結能力瞬間倍增！',
    howToUse: [
      '當某個宮裡的某數字出現 3 格以上，看起來似乎「沒有區域強鏈」可用時，只要其中 2 格（或 3 格）剛好排在同一條橫行或直列上，就可以把它們**打包成一個「群組節點」**（例如 r1c78，視為一個整體開關）！',
      '群組節點只要「至少有一格是該數字」就算整體為真；只要「全部都不是」就算整體為假。只要群組內每一格都同時看得到對面節點的所有格（例如全在同一行、列或宮），群組之間的強鏈與弱鏈就完全合法！',
      '如此一來，原先斷掉的鏈路立刻重新接通，能以極短的鏈長解開極難題目。',
    ],
    pitfalls: [
      '群組節點必須滿足「同時位於同一個九宮格，且排在同一條行或列上」（確保所有成員格共用相同宮視線與線視線）。',
      'Type 1 刪除目標必須同時看得到首尾「每一個格位」（含群組裡的全部 2～3 格），少看一格都不能刪！',
    ],
    howToSpot: [
      '當單一數字在某個區域裡出現 3～4 次卻全部擠成「1 格＋同宮 2 格」或「同宮 2 格＋同宮 2 格」時，立刻在腦海裡畫一個虛線膠囊把那 2 格框成一個群組強鏈端點！',
    ],
    steps: [
      '在各宮內尋找「同宮且同行／同列」含有相同候選數 D 的 2～3 格，標記為群組節點（虛線膠囊框）。',
      '確認區域內剩餘的 D 剛好全落在另一節點上，建立「群組強鏈（=）」。',
      '以「強（=）→ 弱（-）→ 強（=）」交替推進，確認群組弱鏈的兩側格位全數兩兩互見。',
      '套用 Type 1（首尾全部格位共見處刪同數）或 Type 2（單格端點見群組全部格刪異數）。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '強鏈（=）與 A 群組膠囊框', style: 'solid' },
      { color: 'var(--accent-amber)', label: '弱鏈（-）與 B 群組膠囊框', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '首尾共見處或端點刪除候選數', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '廣義群組版 AIC（突破單格限制）',
      pattern: '(a)1 = (a-b)2 - (b)34 = (b)5',
      summary: '將 AIC 裡的「單格點」升級成「同宮同線小區塊（2～3 格）」，是從標準 AIC 通往 #30 ALS 集合鏈的關鍵橋樑！',
    },
  },
  {
    id: 'als-xz',
    number: '30',
    categoryId: 'chains',
    nameZh: '近鎖定集合',
    nameEn: 'ALS-XZ (Almost Locked Sets)',
    difficulty: 5,
    tagline: '兩個「差一格就鎖死」的集合靠受限數 X 互相牽制，另一個共同數 Z 必殺！',
    howToUse: [
      '什麼是 ALS（近鎖定集合）？在同一個行、列或宮內，**N 個空格恰好只含 N+1 個候選數**（例如 2 格含 3 數、3 格含 4 數）。只要拿掉其中任何一個候選數，它就會瞬間變成「滿額鎖定集合」，強制包含其餘所有數字！',
      '找兩個互不重疊的集合 A 與 B，它們共享兩個以上的候選數。若其中一個共同數 X 滿足「A 內所有含 X 的格都看得到 B 內所有含 X 的格」，稱 X 為受限共同候選數（RCC）。',
      '既然 X 不可能同時真於 A 和 B，必有一方失去 X 而被迫成為鎖定集合——因此另一個共同數 Z 必落在 A 或 B 之中！所有同時看得到 A 與 B 全部 Z 格的外部格，即可刪除 Z。',
    ],
    pitfalls: [
      '集合 A 與集合 B 必須「完全不重疊」（標準無重疊 ALS-XZ 規則）。',
      'RCC（X）的條件極嚴格：是「全部」的 X 兩兩互見，少一條視線都不行；刪除目標則必須同時看見 A 與 B 中的「全部」Z 格。',
    ],
    howToSpot: [
      '在極難題中尋找「同宮內 2 格 3 數、3 格 4 數」的緊密小區塊（雙值格本身也是 1 格 2 數的最小 ALS！），然後尋找與它共享 2 個候選數且在交界處互見的另一個 ALS。',
    ],
    steps: [
      '在同一區域內辨識兩個互不重疊的近鎖定集合 A（k 格 k+1 數）與 B（m 格 m+1 數）。',
      '求出 A 與 B 的共同候選數集合（至少要有 2 個數字）。',
      '驗證其中某個共同數 X 為受限共同數（A 中所有 X 皆見 B 中所有 X）。',
      '取另一共同數 Z，刪除外部所有同時能看見 A 與 B 中全部 Z 格的候選數 Z。',
    ],
    legend: [
      { color: 'var(--accent-primary)', label: '近鎖定集合 A', style: 'box' },
      { color: 'var(--accent-amber)', label: '近鎖定集合 B 與 RCC (X) 橋接', style: 'dashed' },
      { color: 'var(--accent-danger)', label: '外部共見處刪除的 Z', style: 'circle' },
    ],
    aicPerspective: {
      roleBadge: '集合級廣義 AIC（最強終局兵器）',
      pattern: '(Z)ALS_A = (X)ALS_A - (X)ALS_B = (Z)ALS_B',
      summary: '把每個 ALS 集合視為「Z 與 X 之間至少一真」的超級強鏈節點，中間再用受限共同數 X 當弱鏈相接——本質上正是一條集合層級的短 AIC！',
    },
  },
];

export const TECHNIQUE_DOC_MAP: Record<TechniqueId, TechniqueDoc> = Object.fromEntries(
  TECHNIQUE_DOCS.map((doc) => [doc.id, doc])
) as Record<TechniqueId, TechniqueDoc>;
