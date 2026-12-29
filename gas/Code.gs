// ======================================================
// 數獨解題學院 (Sudoku Academy) - 自訂題庫雲端同步後端
// 權限策略：公開讀取 (doGet) ＋ 管理口令寫入 (doPost)
// 無任何可識別個資欄位；管理口令僅以加鹽 SHA-256 雜湊比對，
// 亦可在 GAS「專案設定 → 指令碼屬性」新增 ADMIN_PIN 或 ADMIN_PIN_HASH 覆寫。
// ======================================================

const SHEET_NAME = 'CustomPuzzles';
const HEADERS = [
  'id',
  'techniqueId',
  'title',
  'puzzle81',
  'solution81',
  'notes',
  'createdAt',
  'updatedAt',
];

const PIN_SALT = 'sudoku-academy-v1:';
const DEFAULT_PIN_HASH = '78d798a29aa2b390cc3a5df21120a271249052c65936a8ab1fff7b6344ef5525';

const MAX_POST_BYTES = 8000;
const MAX_TITLE_LEN = 80;
const MAX_NOTES_LEN = 400;

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function cleanText_(val, maxLen) {
  return String(val || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sha256Hex_(input) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(input),
    Utilities.Charset.UTF_8
  );
  return bytes
    .map(function (b) {
      return ('0' + ((b + 256) % 256).toString(16)).slice(-2);
    })
    .join('');
}

function verifyPin_(inputPin) {
  const pin = String(inputPin || '');
  if (!pin) return false;
  const props = PropertiesService.getScriptProperties();
  const customPlain = props.getProperty('ADMIN_PIN');
  if (customPlain) {
    return pin === customPlain;
  }
  const customHash = props.getProperty('ADMIN_PIN_HASH');
  const expectedHash = customHash || DEFAULT_PIN_HASH;
  return sha256Hex_(PIN_SALT + pin) === expectedHash;
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold').setBackground('#e2eff3');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function rowToItem_(row) {
  const obj = {};
  for (let i = 0; i < HEADERS.length; i++) {
    obj[HEADERS[i]] = row[i] !== undefined && row[i] !== null ? String(row[i]) : '';
  }
  return obj;
}

function isValid81_(str) {
  return /^[0-9]{81}$/.test(String(str || ''));
}

function doGet() {
  try {
    const sheet = getOrCreateSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonOutput_({ ok: true, items: [] });
    }
    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const items = [];
    for (let i = 0; i < values.length; i++) {
      const item = rowToItem_(values[i]);
      if (item.id && isValid81_(item.puzzle81)) {
        items.push(item);
      }
    }
    return jsonOutput_({ ok: true, items: items });
  } catch (err) {
    return jsonOutput_({ ok: false, message: '讀取雲端題庫失敗：' + String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const raw = (e && e.postData && e.postData.contents) ? String(e.postData.contents) : '';
    if (!raw || raw.length > MAX_POST_BYTES) {
      return jsonOutput_({ ok: false, message: '請求內容為空或超出大小限制。' });
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch (parseErr) {
      return jsonOutput_({ ok: false, message: '無效的 JSON 格式。' });
    }

    const action = String(body.action || '');
    const pin = String(body.pin || '');
    if (!verifyPin_(pin)) {
      return jsonOutput_({ ok: false, message: '管理口令錯誤，無法執行雲端寫入。' });
    }

    if (action === 'verifyPin') {
      return jsonOutput_({ ok: true, message: '口令驗證成功。' });
    }

    if (!lock.tryLock(10000)) {
      return jsonOutput_({ ok: false, message: '系統忙碌中，請稍後再試。' });
    }

    const sheet = getOrCreateSheet_();

    if (action === 'add') {
      const item = body.item || {};
      const id = cleanText_(item.id, 64);
      const techniqueId = cleanText_(item.techniqueId, 40);
      const title = cleanText_(item.title, MAX_TITLE_LEN) || '自訂題例';
      const puzzle81 = cleanText_(item.puzzle81, 81);
      const solution81 = cleanText_(item.solution81, 81);
      const notes = cleanText_(item.notes, MAX_NOTES_LEN);
      const now = new Date().toISOString();
      const createdAt = cleanText_(item.createdAt, 40) || now;

      if (!id || !techniqueId || !isValid81_(puzzle81) || !isValid81_(solution81)) {
        return jsonOutput_({ ok: false, message: '欄位不完整或 81 碼格式不合法。' });
      }

      // Check duplicate id
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]) === id) {
            return jsonOutput_({ ok: true, message: '此題例已存在。' });
          }
        }
      }

      const row = [id, techniqueId, title, puzzle81, solution81, notes, createdAt, now];
      sheet.appendRow(row);
      return jsonOutput_({ ok: true, item: rowToItem_(row) });
    }

    if (action === 'update') {
      const item = body.item || {};
      const id = cleanText_(item.id, 64);
      const lastRow = sheet.getLastRow();
      if (!id || lastRow <= 1) {
        return jsonOutput_({ ok: false, message: '找不到欲更新的題例。' });
      }
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) {
          const rowNum = i + 2;
          const existing = rowToItem_(sheet.getRange(rowNum, 1, 1, HEADERS.length).getValues()[0]);
          const updated = [
            id,
            cleanText_(item.techniqueId || existing.techniqueId, 40),
            cleanText_(item.title || existing.title, MAX_TITLE_LEN),
            isValid81_(item.puzzle81) ? String(item.puzzle81) : existing.puzzle81,
            isValid81_(item.solution81) ? String(item.solution81) : existing.solution81,
            cleanText_(item.notes !== undefined ? item.notes : existing.notes, MAX_NOTES_LEN),
            existing.createdAt,
            new Date().toISOString(),
          ];
          sheet.getRange(rowNum, 1, 1, HEADERS.length).setValues([updated]);
          return jsonOutput_({ ok: true, item: rowToItem_(updated) });
        }
      }
      return jsonOutput_({ ok: false, message: '找不到欲更新的題例。' });
    }

    if (action === 'delete') {
      const id = cleanText_(body.id, 64);
      const lastRow = sheet.getLastRow();
      if (!id || lastRow <= 1) {
        return jsonOutput_({ ok: false, message: '找不到欲刪除的題例。' });
      }
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) {
          sheet.deleteRow(i + 2);
          return jsonOutput_({ ok: true, deletedId: id });
        }
      }
      return jsonOutput_({ ok: false, message: '找不到欲刪除的題例。' });
    }

    return jsonOutput_({ ok: false, message: '不支援的操作類型。' });
  } catch (err) {
    return jsonOutput_({ ok: false, message: '雲端寫入錯誤：' + String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}
