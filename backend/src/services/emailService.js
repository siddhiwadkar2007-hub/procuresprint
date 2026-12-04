const nodemailer = require('nodemailer');
const config = require('../config/env');

let cachedTestTransporter = null;

async function getTransporter() {
  if (config.smtp.host && config.smtp.user && config.smtp.pass) {
    return {
      mode: 'configured_smtp',
      transporter: nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
      }),
    };
  }

  // Fallback to Nodemailer Ethereal Test SMTP when real SMTP credentials are not yet configured in .env
  if (!cachedTestTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    cachedTestTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return {
    mode: 'ethereal_test_smtp',
    transporter: cachedTestTransporter,
  };
}

async function sendPasswordResetEmail({ toEmail, toName, resetUrl }) {
  const { mode, transporter } = await getTransporter();

  const info = await transporter.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: 'ProcureSprint — Reset Your Password',
    text: [
      `Hello ${toName || 'User'},`,
      '',
      'We received a request to reset your ProcureSprint account password.',
      `Click the link below to set a new password (valid for 30 minutes):`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
      '',
      '— ProcureSprint Platform',
    ].join('\n'),
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #102B4E; padding: 20px 24px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px;">Procure<span style="color: #16A6A0;">Sprint</span> Password Reset</h2>
        </div>
        <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
          <p>Hello <strong>${toName || 'User'}</strong>,</p>
          <p>We received a request to reset the password for your ProcureSprint account (<strong>${toEmail}</strong>).</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background-color: #16A6A0; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600; display: inline-block;">
              Reset Password
            </a>
          </p>
          <p style="font-size: 12px; color: #64748b;">Or copy and paste this link in your browser:<br/><a href="${resetUrl}">${resetUrl}</a></p>
          <p style="font-size: 12px; color: #64748b;">This link expires in 30 minutes. If you did not request a password reset, please ignore this email.</p>
        </div>
      </div>
    `,
  });

  const previewUrl = mode === 'ethereal_test_smtp' ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) {
    console.log(`[SMTP Ethereal Preview] Email to ${toEmail}: ${previewUrl}`);
  } else {
    console.log(`[SMTP] Password reset email sent to ${toEmail} (MessageId: ${info.messageId})`);
  }

  return { mode, messageId: info.messageId, previewUrl };
}

module.exports = {
  sendPasswordResetEmail,
};
