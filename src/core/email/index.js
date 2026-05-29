'use strict';

const nodemailer = require('nodemailer');
const config = require('../../config');
const logger = require('../../logger');

let transporter;

async function getTransporter() {
  if (transporter) return transporter;

  if (config.smtp.host) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    logger.info({ user: testAccount.user }, 'Using Ethereal test SMTP account');
  }
  return transporter;
}

async function sendVerificationEmail(toEmail, verifyUrl) {
  const transport = await getTransporter();
  const info = await transport.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: 'Verify your ICS Forms email address',
    text: `Please verify your email by visiting:\n\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <p>Thanks for registering with <strong>ICS Forms</strong>.</p>
      <p>Please verify your email address by clicking the link below:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in 24 hours. If you did not register, you can safely ignore this email.</p>
    `,
  });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) logger.info({ preview }, 'Verification email preview (Ethereal)');
}

async function sendPasswordResetEmail(toEmail, resetUrl) {
  const transport = await getTransporter();
  const info = await transport.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: 'Reset your ICS Forms password',
    text: `You requested a password reset.\n\n${resetUrl}\n\nThis link expires in 1 hour.`,
    html: `
      <p>You requested a password reset for your <strong>ICS Forms</strong> account.</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>This link expires in 1 hour. If you did not request this, ignore this email.</p>
    `,
  });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) logger.info({ preview }, 'Password reset email preview (Ethereal)');
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
