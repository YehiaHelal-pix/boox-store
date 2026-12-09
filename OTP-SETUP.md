# Free email OTP setup

Email codes use Gmail SMTP through Nodemailer. This setup uses Gmail's free
SMTP service and does not use paid SMS or WhatsApp delivery.

1. Turn on two-step verification for the Gmail account used to send store mail.
2. Create a Google App Password for that account and copy it securely.
3. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER` to the Gmail
   address, `SMTP_PASS` to the App Password, and `SMTP_FROM` to the sender
   address (for example, the same Gmail address). Keep the password private.
4. Add these variables in the Vercel project's environment settings and in the
   local `.env` file. Restart the local server after changing `.env`.

Never put SMTP credentials in source control. The OTP migration is a file only;
apply it only through the reviewed database migration process.
