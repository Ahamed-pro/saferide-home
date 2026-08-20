
const { Resend } = require('resend');

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

async function sendWelcomeEmail(to, fullName, role) {
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — skipping welcome email to ${to}`);
    return;
  }

  const subject = role === 'driver'
    ? 'Welcome to SafeRide Home — Driver Registration Received'
    : 'Welcome to SafeRide Home!';

  const html = role === 'driver'
    ? `<p>Hi ${fullName},</p>
       <p>Thanks for registering as a driver with <strong>SafeRide Home</strong>. Your account is
       pending verification — we'll email you once an admin has reviewed your documents.</p>
       <p>Drive safe!</p>`
    : `<p>Hi ${fullName},</p>
       <p>Welcome to <strong>SafeRide Home</strong> — your pre-booked, drink-responsibly ride
       service. You're all set to pre-book your first safe ride home.</p>
       <p>Stay safe!</p>`;

  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM || 'SafeRide Home <onboarding@resend.dev>',
      to,
      subject,
      html,
    });
  } catch (err) {

    console.error('[email] Failed to send welcome email:', err.message);
  }
}

module.exports = { sendWelcomeEmail };