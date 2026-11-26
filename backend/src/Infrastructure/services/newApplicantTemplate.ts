import { NewApplicantMail } from '../../Application/abstracts/IMailService';

/*
  The new-applicant email, carried over from the Google Sheets script that
  sent it before ICX Hub: same card, same fields, same EXPA button. Two
  changes — every value is escaped (a name can no longer break the markup),
  and the closing note says the applicant is already in ICX Hub rather than
  asking for them to be copied into a tracker by hand.
*/
export function newApplicantHtml(a: NewApplicantMail, esc: (s: string) => string): string {
  const link = a.opportunityId ? `https://expa.aiesec.org/opportunities/${encodeURIComponent(a.opportunityId)}` : 'https://expa.aiesec.org';
  const appUrl = `${process.env['FRONTEND_URL'] || 'http://localhost:5173'}/applicants`;
  const row = (label: string, value: string) => `
<tr>
<td style="padding:10px 0;border-bottom:1px solid #eee;">
<span style="font-size:14px;font-weight:600;color:#6d28d9;">${label}:</span>
<span class="info-text" style="font-size:15px;color:#1e1b4b;margin-left:10px;">${esc(value)}</span>
</td>
</tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>New Applicant – IM Department</title>
<style>
@media only screen and (max-width: 600px) {
  .container { width: 100% !important; max-width: 100% !important; }
  .padding { padding: 20px !important; }
  .header-text { font-size: 14px !important; letter-spacing: 0.5px !important; }
  .full-header { display: none !important; }
  .short-header { display: inline !important; }
  .info-text { font-size: 13px !important; }
  .cta-btn { max-width: 185px !important; font-size: 14px !important; padding: 10px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:#ede9fe;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
<tr><td align="center">
<table width="100%" class="container" style="max-width:560px;margin:0 auto;background:linear-gradient(150deg,#3b1f7a 0%,#6d28d9 30%,#a855f7 55%,#ec4899 80%,#3b1f7a 100%);border-radius:26px;box-shadow:0 20px 70px rgba(0,0,0,0.15);">
<tr><td style="padding:0.05em">
<table width="100%" style="background:#ffffff;border-radius:22px;overflow:hidden;">

<tr>
<td class="padding" style="padding:24px 32px 10px;text-align:center;">
  <table align="center" cellpadding="0" cellspacing="0">
  <tr>
    <td style="background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:999px;padding:6px 20px 6px 6px;">
      <table cellpadding="0" cellspacing="0">
      <tr>
        <td style="vertical-align:middle;padding-right:10px;">
          <img src="https://res.cloudinary.com/do0mboxez/image/upload/v1776036922/vsbjknqfb31p66yyznm0.png" width="40" height="40" style="display:block;border-radius:50%;" alt="">
        </td>
        <td style="vertical-align:middle;">
          <span class="header-text" style="font-size:18px;font-weight:600;color:#5b21b6;letter-spacing:1px;">
            <span class="full-header">INFORMATION MANAGEMENT DEPARTMENT</span>
            <span class="short-header" style="display:none;">IM DEPARTMENT</span>
          </span>
        </td>
      </tr>
      </table>
    </td>
  </tr>
  </table>
</td>
</tr>

<tr>
<td style="padding:20px 40px 10px;text-align:center;">
<p style="margin:0;font-size:11px;font-weight:500;letter-spacing:2px;text-transform:uppercase;color:#8b5cf6;">New ${esc(a.product)} Applicant</p>
<h2 style="margin:6px 0 18px;font-size:26px;font-weight:700;color:#1e1b4b;">${esc(a.fullName)}</h2>
</td>
</tr>

<tr>
<td style="padding:0 40px 10px;">
<table width="100%" cellpadding="0" cellspacing="0">
${row('EP Name', a.fullName)}
${row('EP ID', a.personId)}
${row('Phone', a.phone)}
${row('Nationality', a.nationality)}
${row('Home MC', a.homeMc)}
${row('Home LC', a.homeLc)}
${row('Opportunity', a.opportunityTitle)}
${row('Opportunity Provider', a.organisation)}
</table>
</td>
</tr>

<tr>
<td style="padding:18px 40px;text-align:center;">
  <div style="background:#f8f4ff;border:2px dashed #ddd0f8;border-radius:14px;padding:18px;">
    <a href="${link}" class="cta-btn" style="display:block;max-width:400px;margin:0 auto;background:#6d28d9;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:12px;border-radius:10px;width:100%;">View Opportunity on EXPA</a>
  </div>
</td>
</tr>

<tr>
<td style="padding:0 40px;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr>
    <td style="background:#f8f4ff;border:2px dashed #ddd0f8;border-radius:14px;padding:14px 18px;">
      <p style="margin:0;font-size:13px;color:#5b21b6;line-height:1.65;text-align:left;">
        <strong>Already in ICX Hub:</strong> this applicant is on the
        <a href="${appUrl}" style="color:#6d28d9;font-weight:600;">Applicants</a> page.
      </p>
    </td>
  </tr>
  </table>
</td>
</tr>

<tr>
<td style="padding:20px 40px 24px;text-align:center;">
<p style="margin:0;font-size:13px;color:#6d28d9;">Information Management Department 🚀</p>
<p style="margin:5px 0 0;font-size:11px;color:#a78bfa;">This is an automated message - please do not reply</p>
</td>
</tr>

</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
