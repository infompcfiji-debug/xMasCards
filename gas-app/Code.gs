/**
 * Ministry of Policing and Communications — 3D Season's Greeting Card Web App
 * Google Apps Script Backend (Code.gs)
 *
 * URL Routes:
 *   - Public Partner 3D Card:  <WEB_APP_URL>?to=Partner+Name&theme=crimson-tower
 *   - Static Cards Studio:     <WEB_APP_URL>?page=static
 *   - Admin Dispatch UI:       <WEB_APP_URL>?page=admin
 *
 * Supported Themes:
 *   crimson-tower | alabaster-botanical | midnight-pine | royal-crimson
 */

const CONFIG = {
  MINISTRY_NAME: 'Ministry of Policing and Communications',
  SENDER_NAME: 'Ministry of Policing & Communications',
  DEFAULT_THEME: 'crimson-tower',
  EMAIL_SUBJECT: "Season's Greetings 2026–2027 | Ministry of Policing & Communications",
  // Set this to your GitHub Pages URL (e.g. 'https://YOUR_USERNAME.github.io/xMasCards/')
  // to send banner-free 3D cards to partners! Leave blank to use the GAS Web App URL.
  PUBLIC_CARD_URL: 'https://infompcfiji-debug.github.io/xMasCards/',
  // Optional: Paste a Google Sheet ID below to automatically log every dispatched partner card.
  LOG_SHEET_ID: ''
};

const VALID_THEMES = ['crimson-tower', 'alabaster-botanical', 'midnight-pine', 'royal-crimson'];

/**
 * Web App entry point.
 */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const page = (params.page || '').toLowerCase();

  if (page === 'admin' || params.admin === '1') {
    const tpl = HtmlService.createTemplateFromFile('Admin');
    tpl.appUrl = getPublicCardBaseUrl();
    tpl.gasUrl = getWebAppUrl();
    tpl.remainingQuota = getSafeEmailQuota();
    return tpl.evaluate()
      .setTitle('Partner Card Dispatch Console | Ministry of Policing & Communications')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  }

  if (page === 'static') {
    const tpl = HtmlService.createTemplateFromFile('StaticCards');
    tpl.appUrl = getWebAppUrl();
    tpl.recipient = (params.to || '').trim().substring(0, 90);
    tpl.coatOfArmsUri = getCoatOfArmsDataUri();
    return tpl.evaluate()
      .setTitle('Static Season\'s Greeting Cards | Ministry of Policing & Communications')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  }

  // Partner-facing 3D Folding Card view
  const theme = VALID_THEMES.indexOf(params.theme) !== -1 ? params.theme : CONFIG.DEFAULT_THEME;
  const recipient = (params.to || '').trim().substring(0, 90);
  const customNote = (params.note || '').trim().substring(0, 260);
  const lockTheme = params.lock === '1';

  const tpl = HtmlService.createTemplateFromFile('Card3D');
  tpl.recipient = recipient;
  tpl.theme = theme;
  tpl.customNote = customNote;
  tpl.lockTheme = lockTheme;
  tpl.coatOfArmsUri = getCoatOfArmsDataUri();

  const pageTitle = recipient
    ? `Season's Greetings for ${recipient} | ${CONFIG.MINISTRY_NAME}`
    : `Season's Greetings 2026–2027 | ${CONFIG.MINISTRY_NAME}`;

  return tpl.evaluate()
    .setTitle(pageTitle)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/**
 * Loads the embedded Coat of Arms SVG data URI from CoatOfArms.html.
 */
function getCoatOfArmsDataUri() {
  try {
    return HtmlService.createHtmlOutputFromFile('CoatOfArms').getContent().trim();
  } catch (err) {
    return '';
  }
}

/**
 * Returns the deployed Web App URL (or placeholder if running in preview/test).
 */
function getWebAppUrl() {
  try {
    return ScriptApp.getService().getUrl() || '';
  } catch (err) {
    return '';
  }
}

/**
 * Safely retrieves remaining daily MailApp quota.
 */
function getSafeEmailQuota() {
  try {
    return MailApp.getRemainingDailyQuota();
  } catch (err) {
    return -1;
  }
}

/**
 * Returns the public base URL for partner cards (GitHub Pages if set, otherwise GAS Web App URL).
 */
function getPublicCardBaseUrl() {
  if (CONFIG.PUBLIC_CARD_URL && CONFIG.PUBLIC_CARD_URL.trim()) {
    return CONFIG.PUBLIC_CARD_URL.trim().replace(/\/+$/, '') + '/';
  }
  return getWebAppUrl();
}

/**
 * Builds a personalized partner link for a 3D greeting card.
 */
function buildCardLink(recipientName, theme, customNote, lockTheme) {
  const baseUrl = getPublicCardBaseUrl();
  const safeTheme = VALID_THEMES.indexOf(theme) !== -1 ? theme : CONFIG.DEFAULT_THEME;
  const query = [];

  if (recipientName && recipientName.trim()) {
    query.push('to=' + encodeURIComponent(recipientName.trim()));
  }
  query.push('theme=' + encodeURIComponent(safeTheme));
  if (customNote && customNote.trim()) {
    query.push('note=' + encodeURIComponent(customNote.trim()));
  }
  if (lockTheme) {
    query.push('lock=1');
  }

  return baseUrl ? `${baseUrl}?${query.join('&')}` : `?${query.join('&')}`;
}

/**
 * Server function called by Admin.html to send a single personalized 3D card email.
 */
function sendCardEmail(payload) {
  const name = (payload.name || '').trim();
  const email = (payload.email || '').trim();
  const theme = VALID_THEMES.indexOf(payload.theme) !== -1 ? payload.theme : CONFIG.DEFAULT_THEME;
  const customNote = (payload.note || '').trim();
  const lockTheme = Boolean(payload.lockTheme);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid partner email address.');
  }

  const cardUrl = buildCardLink(name, theme, customNote, lockTheme);
  const greetingName = name || 'Valued Partner';

  const htmlBody = buildEmailHtml(greetingName, cardUrl, customNote);
  const plainBody = [
    `Season's Greetings from the ${CONFIG.MINISTRY_NAME}`,
    '',
    `Dear ${greetingName},`,
    '',
    customNote || 'Wishing you a safe, connected, and joyful Christmas 2026 and a prosperous New Year 2027.',
    '',
    `Open your interactive 3D Season's Greeting Card here:`,
    cardUrl,
    '',
    'With warmest wishes,',
    'The Honourable Minister, Permanent Secretary, Management & Staff',
    'Ministry of Policing and Communications • Republic of Fiji'
  ].join('\n');

  MailApp.sendEmail({
    to: email,
    subject: CONFIG.EMAIL_SUBJECT,
    name: CONFIG.SENDER_NAME,
    body: plainBody,
    htmlBody: htmlBody
  });

  logDispatch_(name, email, theme, cardUrl, 'SENT');

  return {
    ok: true,
    name: greetingName,
    email: email,
    cardUrl: cardUrl,
    remainingQuota: getSafeEmailQuota()
  };
}

/**
 * Server function called by Admin.html to batch-send personalized 3D cards.
 * Each item in recipients: { name: string, email: string }
 */
function sendBatchEmails(recipients, theme, customNote, lockTheme) {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error('No valid recipients provided.');
  }

  const results = [];
  for (let i = 0; i < recipients.length; i++) {
    const r = recipients[i];
    try {
      const res = sendCardEmail({
        name: r.name,
        email: r.email,
        theme: theme,
        note: customNote,
        lockTheme: lockTheme
      });
      results.push({ ok: true, name: res.name, email: res.email, cardUrl: res.cardUrl });
    } catch (err) {
      logDispatch_(r.name || '', r.email || '', theme, '', 'ERROR: ' + err.message);
      results.push({ ok: false, name: r.name || '', email: r.email || '', error: err.message });
    }
  }

  return {
    results: results,
    remainingQuota: getSafeEmailQuota()
  };
}

/**
 * Generates an executive, email-client-safe HTML invitation linking to the 3D card.
 */
function buildEmailHtml(greetingName, cardUrl, customNote) {
  const safeName = escapeHtml_(greetingName);
  const safeNote = customNote ? escapeHtml_(customNote) : '';

  return `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:0;background-color:#0A1220;font-family:'Segoe UI',Arial,sans-serif;color:#F4F7FA;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0A1220;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#0E1E36;border:1px solid #C69C4E;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="height:5px;background:linear-gradient(90deg,#C4162C,#D8B46E,#C4162C);"></td>
            </tr>
            <tr>
              <td style="padding:32px 36px 20px;text-align:center;background-color:#6B1020;">
                <p style="margin:0 0 6px;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#F3DFB2;font-weight:700;">Official Season's Greetings • 2026–2027</p>
                <h1 style="margin:0;font-size:22px;line-height:1.3;color:#FFFFFF;font-weight:700;letter-spacing:0.5px;">Ministry of Policing &amp; Communications</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 36px;text-align:left;color:#DCE5F0;font-size:15px;line-height:1.7;">
                <p style="margin:0 0 14px;color:#F3DFB2;font-weight:700;font-size:16px;">Dear ${safeName},</p>
                <p style="margin:0 0 16px;">
                  As we celebrate the warmth of Christmas and welcome <strong>2027</strong>, the
                  <strong>Ministry of Policing and Communications</strong> extends our heartfelt appreciation
                  for your partnership and support throughout the year.
                </p>
                ${safeNote ? `<p style="margin:0 0 18px;padding:12px 16px;background-color:#132846;border-left:3px solid #D8B46E;border-radius:6px;color:#F6F8FB;font-style:italic;">"${safeNote}"</p>` : ''}
                <p style="margin:0 0 26px;">
                  We have prepared an interactive <strong>3D Season's Greeting Card</strong> especially for you.
                  Click the button below to open and unfold your card:
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 24px;">
                  <tr>
                    <td align="center" style="border-radius:999px;background-color:#C4162C;">
                      <a href="${cardUrl}" target="_blank" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;letter-spacing:0.6px;border-radius:999px;border:1px solid #F3DFB2;">
                        Open Your 3D Greeting Card &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;font-size:12px;color:#93A7BE;text-align:center;">
                  Or copy this direct link:<br />
                  <a href="${cardUrl}" style="color:#5BC8E8;word-break:break-all;">${cardUrl}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px 26px;border-top:1px solid rgba(216,180,110,0.25);text-align:center;font-size:12px;color:#A6B8CE;">
                <strong style="color:#F3DFB2;">Safer Communities &nbsp;•&nbsp; Connected Nation &nbsp;•&nbsp; Cyber Resilience</strong><br />
                The Honourable Minister, Permanent Secretary, Management &amp; Staff<br />
                Ministry of Policing and Communications • Republic of Fiji
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

/**
 * Optional dispatch logger to Google Sheets if CONFIG.LOG_SHEET_ID is set.
 */
function logDispatch_(name, email, theme, url, status) {
  if (!CONFIG.LOG_SHEET_ID) return;
  try {
    const ss = SpreadsheetApp.openById(CONFIG.LOG_SHEET_ID);
    let sheet = ss.getSheetByName('CardDispatchLog');
    if (!sheet) {
      sheet = ss.insertSheet('CardDispatchLog');
      sheet.appendRow(['Timestamp', 'Partner Name', 'Email', '3D Theme', 'Card Link', 'Status']);
    }
    sheet.appendRow([new Date(), name, email, theme, url, status]);
  } catch (err) {
    // Non-fatal logging error
    Logger.log('Dispatch log warning: ' + err.message);
  }
}

function escapeHtml_(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
