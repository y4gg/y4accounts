export type AccountEmail = {
  subject: string;
  title: string;
  paragraphs: string[];
  code?: string;
  action?: { label: string; url: string };
  /** Smaller closing text, such as what to do if the message was unexpected. */
  note?: string;
};

const sans = "'Infinite Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const mono = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function multiline(value: string) {
  return escapeHtml(value).replace(/\n/g, "<br>");
}

/**
 * Lays the message out like the sign-in pages: a sheet over the oversized y4 logo.
 * Colors are inlined because email clients don't support CSS variables. Keep them in sync with app/globals.css.
 */
export function renderAccountEmail({ subject, title, paragraphs, code, action, note }: AccountEmail, origin: string) {
  const text = [
    title,
    ...paragraphs,
    ...(code ? [code] : []),
    ...(action ? [`${action.label}: ${action.url}`] : []),
    ...(note ? [note] : []),
    `Y4 Accounts\n${origin}`,
  ].join("\n\n");

  const body = [
    `<h1 class="text" style="margin:0;font-size:30px;line-height:1.1;font-weight:600;letter-spacing:-0.015em;color:#1f2336">${escapeHtml(title)}</h1>`,
    ...paragraphs.map((paragraph) => `<p class="muted" style="margin:12px 0 0;font-size:16px;line-height:1.625;color:#585d78">${multiline(paragraph)}</p>`),
    code ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr>
<td class="tile text" align="center" bgcolor="#f3f2f9" style="padding:20px 8px 20px 18px;border-radius:20px;background-color:#f3f2f9;font-family:${mono};font-size:34px;line-height:1.2;font-weight:600;letter-spacing:10px;color:#1f2336">${escapeHtml(code)}</td>
</tr></table>` : "",
    action ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr>
<td class="button" align="center" bgcolor="#30354d" style="border-radius:24px;background-color:#30354d;mso-padding-alt:12px 24px"><a class="button-label" href="${escapeHtml(action.url)}" style="display:block;padding:12px 24px;font-size:16px;line-height:24px;font-weight:500;color:#ffffff;text-decoration:none">${escapeHtml(action.label)}</a></td>
</tr></table>` : "",
    note ? `<p class="muted" style="margin:28px 0 0;font-size:14px;line-height:1.625;color:#585d78">${multiline(note)}</p>` : "",
  ].filter(Boolean).join("\n");

  // Each style block stands alone because some clients drop a whole block over one rule they don't support.
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<title>${escapeHtml(subject)}</title>
<style>
:root { color-scheme: light dark; }
</style>
<style>
@media screen {
  @font-face {
    font-family: 'Infinite Sans';
    font-weight: 100 900;
    src: url('${origin}/email/infinite-sans-latin.woff2') format('woff2');
  }
}
</style>
<style>
@media (prefers-color-scheme: dark) {
  .page { background-color: #30354d !important; }
  .logo { background-image: url('${origin}/email/logo-dark.png') !important; }
  .sheet { background-color: #1e2130 !important; }
  .tile { background-color: #272b3d !important; }
  .text { color: #f1f0fa !important; }
  .muted { color: #b1b5cd !important; }
  .button { background-color: #d9d4ff !important; }
  .button-label { color: #1f2336 !important; }
  .footer { color: #d9d4ff !important; }
}
</style>
<!--[if mso]><style>h1, p, td, a { font-family: 'Segoe UI', Arial, sans-serif !important; }</style><![endif]-->
</head>
<body class="page" style="margin:0;padding:0;background-color:#d9d4ff">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(paragraphs[0] ?? title)}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#d9d4ff" style="background-color:#d9d4ff;font-family:${sans}"><tr><td align="center">
<!--[if mso]><table role="presentation" width="472" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px"><tr>
<td class="logo" align="center" style="padding:140px 12px 40px;background-image:url('${origin}/email/logo-light.png');background-position:center top;background-repeat:no-repeat;background-size:100% auto">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:448px"><tr>
<td class="sheet" align="left" bgcolor="#ffffff" style="padding:36px 28px;border-radius:32px;background-color:#ffffff;font-family:${sans};overflow-wrap:anywhere;word-break:break-word">
${body}
</td>
</tr><tr>
<td align="center" style="padding:20px 12px 0;font-family:${sans};font-size:14px;line-height:1.625"><a class="footer" href="${escapeHtml(origin)}" style="color:#30354d;text-decoration:none">Y4 Accounts</a></td>
</tr></table>
</td>
</tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;

  return { html, text };
}
