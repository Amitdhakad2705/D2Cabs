import Notification from '../models/Notification.js';
import { env } from '../config/env.js';
import { sendMail } from './mailer.service.js';

// Every event creates an in-website notification immediately and dispatches email (if SMTP is set)
// in the background so API responses never block on slow external SMTP connections.

function sendMailAsync(opts) {
  void sendMail(opts).catch((err) => {
    console.error('Background email failed:', err?.message || err);
  });
}

export async function notifyCustomer({ user, type, title, message, booking }) {
  try {
    await Notification.create({ userId: user._id, type, title, message, bookingId: booking?._id });
    if (user.email && !String(user.email).endsWith('@d2cabs.local')) {
      sendMailAsync({ to: user.email, subject: `D2Cabs: ${title}`, text: `${message}\n\n- D2Cabs` });
    }
  } catch (err) {
    console.error('notifyCustomer failed:', err.message);
  }
}

export async function notifyAdmin({ type, title, message, booking }) {
  try {
    await Notification.create({ forAdmin: true, type, title, message, bookingId: booking?._id });
    if (env.adminNotifyEmail) {
      sendMailAsync({ to: env.adminNotifyEmail, subject: `D2Cabs admin: ${title}`, text: message });
    }
  } catch (err) {
    console.error('notifyAdmin failed:', err.message);
  }
}
