/**
 * Emails new course announcements to the class.
 *
 * The course website is the source of truth. This script runs in Kyle's UCSD Google account at
 * script.google.com. Every 30 minutes it reads the site's announcements.json, and it emails each
 * announcement it hasn't sent yet to the students in the roster sheet. Nothing here runs on GitHub.
 * The setup steps are in the README, under "Emailing announcements".
 *
 * Run these from the editor by picking one in the toolbar and clicking Run:
 *   setup         Once a term. It asks for permission, marks the announcements already on the site as
 *                 sent so they don't go out, and starts the 30-minute timer.
 *   sendTestToMe  Emails the newest announcement to you only, so you can see what students get.
 *   checkForNew   What the timer runs. It emails any new announcements to the class.
 *   resendNewest  Emails the newest announcement to the class again.
 *   stop          Turns the timer off at the end of the term.
 */

const CONFIG = {
  feedUrl: "https://systems-neuroscience-lab.github.io/cogs177/announcements.json",
  rosterSheetId: "PASTE_THE_SHEET_ID_HERE", // the long id in the sheet's URL, between /d/ and /edit
  rosterTab: "email", // the tab in that sheet with the emails, one per row in column A
  senderName: "Kyle Shannon",
  batchSize: 25, // Gmail allows up to 50 recipients on one email
};

const SENT_KEY = "sentIds";

function setup() {
  const feed = fetchFeed_();
  const roster = readRoster_();
  markSent_(feed.announcements.map((a) => a.id));
  stop(); // so running setup twice doesn't start two timers
  ScriptApp.newTrigger("checkForNew").timeBased().everyMinutes(30).create();
  Logger.log(
    `Ready. ${feed.announcements.length} announcement(s) already on the site are marked as sent. ` +
      `The roster has ${roster.length} email address(es). New announcements go out within about ` +
      `30 minutes of the site deploying.`
  );
}

function checkForNew() {
  const feed = fetchFeed_();
  const sent = new Set(sentIds_());
  const fresh = feed.announcements.filter((a) => !sent.has(a.id));
  if (!fresh.length) return;
  const roster = readRoster_();
  for (const a of fresh) {
    if (a.email && !sendToClass_(feed, a, roster)) return; // out of today's quota, so try again next run
    markSent_([a.id]);
  }
}

function sendTestToMe() {
  const feed = fetchFeed_();
  const a = newest_(feed);
  const me = Session.getActiveUser().getEmail();
  MailApp.sendEmail(Object.assign(message_(feed, a), { to: me }));
  Logger.log(`Sent the announcement from ${a.when} to ${me} only.`);
}

function resendNewest() {
  const feed = fetchFeed_();
  sendToClass_(feed, newest_(feed), readRoster_());
}

function stop() {
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === "checkForNew") ScriptApp.deleteTrigger(trigger);
  }
}

// Emails one announcement to everyone in the roster, in batches. Each batch goes to one student, with the
// rest of the batch in BCC, so no student sees anyone else's address. Returns false, without sending
// anything, if there isn't enough of today's Gmail quota left for the whole class.
function sendToClass_(feed, a, roster) {
  if (!roster.length) throw new Error("The roster sheet has no email addresses in column A.");
  if (MailApp.getRemainingDailyQuota() < roster.length) {
    Logger.log("There isn't enough of today's Gmail quota left to email the class. Trying again next run.");
    return false;
  }
  for (let i = 0; i < roster.length; i += CONFIG.batchSize) {
    const batch = roster.slice(i, i + CONFIG.batchSize);
    const recipients = { to: batch[0] };
    if (batch.length > 1) recipients.bcc = batch.slice(1).join(",");
    MailApp.sendEmail(Object.assign(message_(feed, a), recipients));
  }
  Logger.log(`Sent the announcement from ${a.when} to ${roster.length} student(s).`);
  return true;
}

function message_(feed, a) {
  const title = `${feed.course.split(",")[0]} announcement`; // "COGS 177 announcement"
  return {
    name: CONFIG.senderName,
    subject: `${title}, ${a.when.split(" at ")[0]}`, // "COGS 177 announcement, Tue Jan 5"
    body: `${title}, ${a.when}\n\n${a.text}\n\nSee it on the course website: ${a.url}\n`,
    htmlBody:
      `<p><strong>${title}</strong>, ${a.when}</p>` +
      `<p>${a.html}</p>` +
      `<p><a href="${a.url}">See it on the course website</a></p>`,
  };
}

function fetchFeed_() {
  // The query string asks for a fresh copy, so a new announcement isn't missed because of caching.
  const response = UrlFetchApp.fetch(`${CONFIG.feedUrl}?t=${Date.now()}`, { muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) {
    throw new Error(`Couldn't read ${CONFIG.feedUrl}. The site answered with HTTP ${response.getResponseCode()}.`);
  }
  return JSON.parse(response.getContentText());
}

// Returns the email addresses in column A of the roster tab. Anything else is skipped, such as a header
// row, and each address is used once. Other tabs in the sheet are ignored.
function readRoster_() {
  const sheet = SpreadsheetApp.openById(CONFIG.rosterSheetId).getSheetByName(CONFIG.rosterTab);
  if (!sheet) throw new Error(`The roster sheet has no tab named "${CONFIG.rosterTab}".`);
  const rows = sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), 1).getValues();
  const emails = rows
    .map((row) => String(row[0]).trim().toLowerCase())
    .filter((cell) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cell));
  return [...new Set(emails)];
}

// The newest announcement: the latest date, and the one lowest in the file if two share a date.
function newest_(feed) {
  if (!feed.announcements.length) throw new Error("The site has no announcements yet.");
  return feed.announcements
    .map((a, n) => ({ a, n }))
    .sort((x, y) => (x.a.date === y.a.date ? x.n - y.n : x.a.date < y.a.date ? -1 : 1))
    .pop().a;
}

function shorten_(text, length) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= length ? flat : `${flat.slice(0, length - 1).replace(/\s+\S*$/, "")}…`;
}

function sentIds_() {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty(SENT_KEY) || "[]");
}

function markSent_(ids) {
  const all = new Set(sentIds_());
  ids.forEach((id) => all.add(id));
  PropertiesService.getScriptProperties().setProperty(SENT_KEY, JSON.stringify([...all]));
}
