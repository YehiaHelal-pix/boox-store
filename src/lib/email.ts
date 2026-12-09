import nodemailer from 'nodemailer';

function smtpTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass) {
    throw new Error('SMTP is not configured.');
  }
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

export async function sendOtpEmail(email: string, code: string): Promise<void> {
  const from = process.env.SMTP_FROM?.trim();
  if (!from) throw new Error('SMTP_FROM is not configured.');
  await smtpTransport().sendMail({
    from,
    to: email,
    subject: 'رمز التحقق — بوكس ستور',
    text: `رمز التحقق الخاص بك هو ${code}. تنتهي صلاحيته خلال 10 دقائق.`,
  });
}
