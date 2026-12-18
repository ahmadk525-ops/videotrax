export const FREE_APPS_SCRIPT_CODE = `/**
 * VIDEOTRACK — 100% Free Google Sheets Backend (Google Apps Script)
 * Zero billing, zero Cloud Run, zero API keys required.
 *
 * Setup:
 * 1. Create a new Google Sheet in your free Google Drive.
 * 2. Open Extensions -> Apps Script, paste this code into Code.gs, and Save.
 * 3. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (or Anyone in your Google Workspace org)
 * 4. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into VIDEOTRACK -> Classrooms -> Free Google Sheets Bridge.
 */

const TABS = {
  SUPERVISORS: '_Supervisors',
  CLASSROOMS: '_Classrooms',
  MEMBERS: '_Members',
  SUGGESTIONS: '_Suggestions',
};

const HEADERS = {
  SUPERVISORS: ['Email', 'Name', 'Added By', 'Added At'],
  CLASSROOMS: ['Classroom ID', 'Classroom Name', 'Supervisor Email', 'Notes', 'Created At'],
  MEMBERS: ['Classroom ID', 'Username', 'Email', 'Added By', 'Added At'],
  SUGGESTIONS: [
    'Request ID', 'Classroom ID', 'Username', 'User Email', 'Video Title',
    'YouTube Video Link', 'Video ID', 'AI Category', 'Video Duration',
    'Calculated 3x Credit Time', 'Notes', 'Status', 'Submitted At', 'Reviewed By', 'Reviewed At'
  ],
  USER_LOG: [
    'Classroom ID', 'Username', 'Video Title', 'Link', 'AI Category',
    'Video Duration', 'Training Time', 'Date and Time', 'Total Training Time'
  ],
};

function getOrCreateTab(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function ensureSystemTabs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateTab(ss, TABS.SUPERVISORS, HEADERS.SUPERVISORS);
  getOrCreateTab(ss, TABS.CLASSROOMS, HEADERS.CLASSROOMS);
  getOrCreateTab(ss, TABS.MEMBERS, HEADERS.MEMBERS);
  getOrCreateTab(ss, TABS.SUGGESTIONS, HEADERS.SUGGESTIONS);
  return ss;
}

function getActiveUserEmail(fallbackEmail) {
  const active = Session.getActiveUser().getEmail();
  return (active || fallbackEmail || '').trim();
}

function fetchYouTubeMetadata(url) {
  const match = String(url).match(/(?:v=|youtu\\.be\\/|shorts\\/|embed\\/)([a-zA-Z0-9_-]{11})/);
  if (!match) throw new Error('Invalid YouTube URL');
  const videoId = match[1];
  const canonicalUrl = 'https://www.youtube.com/watch?v=' + videoId;
  let title = '';
  let author = '';
  let durationSeconds = null;

  try {
    const oembed = JSON.parse(UrlFetchApp.fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent(canonicalUrl) + '&format=json').getContentText());
    title = oembed.title || '';
    author = oembed.author_name || '';
  } catch (e) {}

  try {
    const html = UrlFetchApp.fetch(canonicalUrl).getContentText();
    const len = html.match(/"lengthSeconds":"(\\d+)"/);
    if (len) durationSeconds = Number(len[1]);
  } catch (e) {}

  return {
    videoId,
    canonicalUrl,
    title,
    author,
    durationSeconds,
    thumbnailUrl: 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg',
  };
}

function doGet(e) {
  const ss = ensureSystemTabs();
  const action = (e.parameter && e.parameter.action) || 'status';
  if (action === 'session') {
    return jsonOut({
      ok: true,
      activeEmail: Session.getActiveUser().getEmail() || '',
      workspaceName: ss.getName(),
    });
  }
  return jsonOut({ ok: true, workspaceName: ss.getName() });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    const action = payload.action;
    const ss = ensureSystemTabs();

    if (action === 'youtubeMetadata') {
      return jsonOut(fetchYouTubeMetadata(payload.url));
    }

    if (action === 'snapshot') {
      return jsonOut(buildSnapshot(ss));
    }

    if (action === 'createClassroom') {
      const supEmail = getActiveUserEmail(payload.email);
      const clsSheet = ss.getSheetByName(TABS.CLASSROOMS);
      const id = 'CLS-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      clsSheet.appendRow([id, payload.classroomName, supEmail, payload.notes || '', now]);
      return jsonOut({ classroomId: id, classroomName: payload.classroomName, supervisorEmail: supEmail, notes: payload.notes || '', createdAt: now });
    }

    if (action === 'addMember') {
      const memSheet = ss.getSheetByName(TABS.MEMBERS);
      const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      memSheet.appendRow([payload.classroomId, payload.username, payload.email.toLowerCase(), payload.addedBy, now]);
      return jsonOut({ classroomId: payload.classroomId, username: payload.username, email: payload.email.toLowerCase(), addedBy: payload.addedBy, addedAt: now });
    }

    if (action === 'addSupervisor') {
      const supSheet = ss.getSheetByName(TABS.SUPERVISORS);
      const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      supSheet.appendRow([payload.email.toLowerCase(), payload.name, payload.addedBy, now]);
      return jsonOut({ email: payload.email.toLowerCase(), name: payload.name, addedBy: payload.addedBy, addedAt: now });
    }

    if (action === 'suggestVideo') {
      const sugSheet = ss.getSheetByName(TABS.SUGGESTIONS);
      const reqId = 'REQ-' + Date.now().toString(36).toUpperCase();
      const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      sugSheet.appendRow([
        reqId, payload.classroomId, payload.username, payload.userEmail,
        payload.videoTitle, payload.youtubeUrl, payload.videoId, payload.aiCategory,
        payload.durationFormatted, payload.creditFormatted, payload.notes || '',
        'Pending', now, '', ''
      ]);
      return jsonOut({ requestId: reqId });
    }

    if (action === 'reviewSuggestion') {
      const sugSheet = ss.getSheetByName(TABS.SUGGESTIONS);
      const values = sugSheet.getDataRange().getValues();
      const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === String(payload.requestId)) {
          sugSheet.getRange(i + 1, 12).setValue(payload.decision);
          sugSheet.getRange(i + 1, 14).setValue(payload.reviewedBy);
          sugSheet.getRange(i + 1, 15).setValue(now);
          break;
        }
      }
      return jsonOut({ ok: true });
    }

    if (action === 'logCompletion') {
      const tab = getOrCreateTab(ss, payload.username, HEADERS.USER_LOG);
      const rows = tab.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][3]).indexOf(payload.videoId) !== -1) {
          return jsonOut({ alreadyCredited: true });
        }
      }
      tab.appendRow([
        payload.classroomId, payload.username, payload.videoTitle, payload.link,
        payload.aiCategory, payload.videoDurationFormatted, payload.trainingTimeFormatted,
        payload.dateTime, payload.totalTrainingTimeFormatted
      ]);
      return jsonOut({ alreadyCredited: false });
    }

    if (action === 'resetCredits') {
      const tab = ss.getSheetByName(payload.username);
      if (tab && tab.getLastRow() > 1) {
        tab.getRange(2, 1, tab.getLastRow() - 1, 9).clearContent();
      }
      return jsonOut({ reset: true });
    }

    return jsonOut({ error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut({ error: err.message });
  }
}

function buildSnapshot(ss) {
  const read = (name) => {
    const sh = ss.getSheetByName(name);
    return sh ? sh.getDataRange().getValues() : [];
  };
  const supervisors = read(TABS.SUPERVISORS).slice(1).filter(r => r[0]);
  const classrooms = read(TABS.CLASSROOMS).slice(1).filter(r => r[0]);
  const members = read(TABS.MEMBERS).slice(1).filter(r => r[0]);
  const suggestions = read(TABS.SUGGESTIONS).slice(1).filter(r => r[0]);

  const userLogs = {};
  members.forEach(m => {
    const uname = String(m[1]).trim();
    if (uname && !userLogs[uname]) {
      userLogs[uname] = read(uname).slice(1).filter(r => r[0]);
    }
  });

  return {
    workspaceName: ss.getName(),
    supervisors,
    classrooms,
    members,
    suggestions,
    userLogs,
  };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
`;
