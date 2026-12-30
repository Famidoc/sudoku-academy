import type { TechniqueId } from '../engine/types';

export interface BuiltInPuzzleEntry {
  id: string;
  techniqueId: TechniqueId;
  title: string;
  puzzle81: string;
  notes: string;
}

// 所有 27 道內建例題皆通過 verifyForTechnique 嚴格必要性驗證：
// 1) 唯一解 2) 僅用低階技巧必卡關 3) 卡關盤面精確觸發目標技巧 4) 結果與唯一解完全一致
export const BUILT_IN_PUZZLES: Record<TechniqueId, BuiltInPuzzleEntry[]> = {
  'full-house': [
    {
      id: 'builtin-full-house-1',
      techniqueId: 'full-house',
      title: '經典例題：迷宮(28格)11秒',
      puzzle81: '800000002060108040005000600020871060000905000080362050004000100090204030600000009',
      notes: '前置 0 步後觸發｜第 5 宮 (B5) 只剩最後一格 R5C5，可直接填入 4',
    },
  ],
  'hidden-single': [
    {
      id: 'builtin-hidden-single-1',
      techniqueId: 'hidden-single',
      title: '經典例題：經典愛心(20格)',
      puzzle81: '000000000086000290400105008700090004100000009050000010008000300000509000000020000',
      notes: '前置 0 步後觸發｜第 2 宮 (B2) 中數字 9 只能放在 R1C4',
    },
  ],
  'naked-single': [
    {
      id: 'builtin-naked-single-1',
      techniqueId: 'naked-single',
      title: '經典例題：十字(29格)0.31秒',
      puzzle81: '000684000006000300010070060900030007607948103400050008090010020005000700000763000',
      notes: '前置 22 步後觸發｜R1C2 的候選數只剩下 7',
    },
  ],
  'pointing': [
    {
      id: 'builtin-pointing-1',
      techniqueId: 'pointing',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 19 步後觸發｜第 1 宮的 6 集中在第 1 行，刪除宮外 2 個候選數',
    },
  ],
  'box-line-reduction': [
    {
      id: 'builtin-box-line-reduction-1',
      techniqueId: 'box-line-reduction',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 21 步後觸發｜第 9 列的 6 全落在第 6 宮，刪除該宮其餘格的 6',
    },
  ],
  'naked-pair': [
    {
      id: 'builtin-naked-pair-1',
      techniqueId: 'naked-pair',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 25 步後觸發｜第 7 宮 (B7) 中 R7C1、R9C3 鎖定顯性數對 {2,9}，刪除 2 個候選數',
    },
  ],
  'hidden-pair': [
    {
      id: 'builtin-hidden-pair-1',
      techniqueId: 'hidden-pair',
      title: '經典例題：同心幾何(29格)0.1秒',
      puzzle81: '100306002000000000004219700701000405009030600302000907003891200000000000600405003',
      notes: '前置 10 步後觸發｜第 1 列 (C1) 中數字 {2,9} 只出現在 R2C1、R8C1，清除其餘雜質候選數',
    },
  ],
  'naked-triple': [
    {
      id: 'builtin-naked-triple-1',
      techniqueId: 'naked-triple',
      title: '經典例題：同心幾何(29格)0.1秒',
      puzzle81: '100306002000000000004219700701000405009030600302000907003891200000000000600405003',
      notes: '前置 11 步後觸發｜第 3 宮 (B3) 中 R1C7、R3C8、R3C9 鎖定顯性三元數組 {5,6,8}，刪除 5 個候選數',
    },
  ],
  'hidden-triple': [
    {
      id: 'builtin-hidden-triple-1',
      techniqueId: 'hidden-triple',
      title: '經典例題：同心幾何(29格)0.1秒',
      puzzle81: '100306002000000000004219700701000405009030600302000907003891200000000000600405003',
      notes: '前置 12 步後觸發｜第 7 宮 (B7) 中數字 {1,2,9} 只出現在 R8C1、R8C2、R9C2，清除其餘雜質候選數',
    },
  ],
  'naked-quad': [
    {
      id: 'builtin-naked-quad-1',
      techniqueId: 'naked-quad',
      title: '經典例題：高腳杯(36格)2.18秒',
      puzzle81: '031475920900000001052891760007284500005936100000157000000020000000040000004519800',
      notes: '前置 11 步後觸發｜第 9 宮 (B9) 中 R7C7、R8C7、R9C8、R9C9 鎖定顯性四元數組 {2,3,6,7}，刪除 9 個候選數',
    },
  ],
  'hidden-quad': [
    {
      id: 'builtin-hidden-quad-1',
      techniqueId: 'hidden-quad',
      title: '經典例題：HoDoKu 經典隱性四元數組',
      puzzle81: '816573294392000000457209006941000568785496123623800040279000001138000070564000082',
      notes: '前置 2 步後觸發｜第 8 宮 (B8) 中數字 {2,4,5,8} 只出現在 R7C5、R7C6、R8C5、R8C6，清除其餘雜質候選數',
    },
  ],
  'x-wing': [
    {
      id: 'builtin-x-wing-1',
      techniqueId: 'x-wing',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 26 步後觸發｜數字 2 在第 3, 9 行構成 X-Wing，刪除覆蓋列其餘 1 個 2',
    },
  ],
  'swordfish': [
    {
      id: 'builtin-swordfish-1',
      techniqueId: 'swordfish',
      title: '經典例題：沙漏(29格)0.97秒',
      puzzle81: '056409120010000040003000500600304002000060000300702001002000800030000070074508260',
      notes: '前置 27 步後觸發｜數字 8 在第 3, 4, 6 行構成 劍魚 (Swordfish)，刪除覆蓋列其餘 2 個 8',
    },
  ],
  'jellyfish': [
    {
      id: 'builtin-jellyfish-1',
      techniqueId: 'jellyfish',
      title: '經典例題：SudokuWiki 經典水母 #4',
      puzzle81: '000000000017020803003000204084053706000000000072010005048071502035040601000000000',
      notes: '前置 0 步後觸發｜數字 9 在第 2, 4, 7, 8 行構成 水母 (Jellyfish)，刪除覆蓋列其餘 20 個 9',
    },
  ],
  'finned-x-wing': [
    {
      id: 'builtin-finned-x-wing-1',
      techniqueId: 'finned-x-wing',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 27 步後觸發｜數字 3 在第 6、1 行構成鰭狀 X-Wing（鰭格：R1C8），刪除 1 個 3',
    },
  ],
  'xy-wing': [
    {
      id: 'builtin-xy-wing-1',
      techniqueId: 'xy-wing',
      title: '經典例題：KO(27格)4453秒',
      puzzle81: '000000000800400790602005001580001004200003005740006009306008007100700230000000000',
      notes: '前置 35 步後觸發｜樞紐 R6C8{1,2} 連接翼格 R5C7{1,8} 與 R6C5{2,8}，刪除共見格的 8',
    },
    {
      id: 'builtin-xy-wing-2',
      techniqueId: 'xy-wing',
      title: '雙解點實戰：#0565 困難 (50洞)',
      puzzle81: '000070000040513090500090004600040009083657410000020000000165000050080030100932007',
      notes: '實戰雙解點例題：第 28 步先以 XY-Wing 突破（R4C4=3、R6C4=8），第 31 步再度卡關，可接續用第二組 XY-Wing 或展開「同盤面其他解法」觀察 W-Wing 破關',
    },
  ],
  'xyz-wing': [
    {
      id: 'builtin-xyz-wing-1',
      techniqueId: 'xyz-wing',
      title: '經典例題：無題001(24格)630.05秒',
      puzzle81: '010000020900020004000607000009050700050203040001060300000105000600080005030000070',
      notes: '前置 14 步後觸發｜三值樞紐 R4C6{1,4,8} 搭配翼格 R2C6{1,8}、R4C4{4,8}，刪除三格共見處的 8',
    },
  ],
  'w-wing': [
    {
      id: 'builtin-w-wing-1',
      techniqueId: 'w-wing',
      title: '經典例題：鑰匙孔(28格)1.67秒',
      puzzle81: '000281000002000400030000080020000060003000100000402000001807900004905700097624830',
      notes: '前置 34 步後觸發｜雙值格 R1C1、R4C9{4,7} 透過 第 3 宮 (B3) 的 7 強鏈相連，刪除共見格的 4',
    },
  ],
  'ur-type-1': [
    {
      id: 'builtin-ur-type-1-1',
      techniqueId: 'ur-type-1',
      title: '經典例題：花燈(32格)1.43秒',
      puzzle81: '700584003000902000005137900060403010010090070030271080006825400000010000300000002',
      notes: '前置 24 步後觸發｜矩形 R8C6、R8C8、R9C6、R9C8 三角皆為 {6,9}，刪除屋頂格 R8C8 的 {6,9} 以避免多解',
    },
  ],
  'ur-type-2-4': [
    {
      id: 'builtin-ur-type-2-4-1',
      techniqueId: 'ur-type-2-4',
      title: '經典例題：無題(26格)1.24秒',
      puzzle81: '010050090600000003000681000008010200500060007060030050002040800000795000700020005',
      notes: '前置 12 步後觸發｜唯一矩形 Type 4：第 8 行 (R8) 的 2 被鎖定在屋頂格 R8C8、R8C9，刪除兩格的 4',
    },
  ],
  'bug-plus-1': [
    {
      id: 'builtin-bug-plus-1-1',
      techniqueId: 'bug-plus-1',
      title: '經典例題：Generated #391',
      puzzle81: '000070000021800600006100005017000500063090070000400003080004000009000260000080004',
      notes: '前置 39 步後觸發｜全盤僅剩 R1C6{2,5,6} 為三值格，其餘皆為雙值格，依唯一解原則必填 2',
    },
  ],
  'skyscraper': [
    {
      id: 'builtin-skyscraper-1',
      techniqueId: 'skyscraper',
      title: '經典例題：Generated #57',
      puzzle81: '096000000400870090000100000000008030070013008000060002035000400780032005000005080',
      notes: '前置 33 步後觸發｜數字 9 在第 6、7 行構成摩天樓，樓頂 R6C7、R7C9 共見處刪除 9',
    },
  ],
  'two-string-kite': [
    {
      id: 'builtin-two-string-kite-1',
      techniqueId: 'two-string-kite',
      title: '經典例題：大風車(28格)13.05秒',
      puzzle81: '800000002020010090009080400000648000064305170000721000006050200080070040700000006',
      notes: '前置 24 步後觸發｜數字 1 以第 1 行與第 9 列於第 3 宮結成雙線風箏，刪除 R1C3、R8C9 共見處的 1',
    },
  ],
  'simple-coloring': [
    {
      id: 'builtin-simple-coloring-1',
      techniqueId: 'simple-coloring',
      title: '經典例題：HoDoKu 經典簡易著色',
      puzzle81: '659000130001030625203165049020096310360700590910304062790600253506000981102000476',
      notes: '前置 7 步後觸發｜簡易著色（同色矛盾）：數字 8 著色鏈中 R7C6、R9C5 同色互見，刪除該色全部 10 格的 8',
    },
  ],
  'x-chain': [
    {
      id: 'builtin-x-chain-1',
      techniqueId: 'x-chain',
      title: '經典例題：HoDoKu 經典單數鏈',
      puzzle81: '304520080006090000050070300000689023000734000063152700010960000009040060608217005',
      notes: '前置 0 步後觸發｜單數鏈 (7)：R1C2 — R1C9 — R2C8 — R7C8 — R7C3 — R4C3，刪除首尾共見格的 7',
    },
  ],
  'xy-chain': [
    {
      id: 'builtin-xy-chain-1',
      techniqueId: 'xy-chain',
      title: '經典例題：波浪(27格)23秒',
      puzzle81: '000020000091005007500600190000040000024008005800500420000010000073002001600800350',
      notes: '前置 32 步後觸發｜雙值鏈（8 格）：R1C3 → R1C8 → R7C8 → R7C7 → R7C1 → R4C1 → R5C1 → R6C2，刪除首尾共見格的 6',
    },
  ],
  'als-xz': [
    {
      id: 'builtin-als-xz-1',
      techniqueId: 'als-xz',
      title: '經典例題：太陽(28格)62.13秒',
      puzzle81: '900020008030060010006000200000532000640108032000746000007000100010080040300010005',
      notes: '前置 7 步後觸發｜ALS-XZ：集合 A{1,3,4,5} 與 B{3,4,5,7,9} 透過受限數 X=5 牽制，刪除 Z=3 共 1 格',
    },
  ],
};
