import Notification from '../models/Notification.js';

/**
 * Persist an in-app notification safely without interrupting primary workflow on failure.
 */
export async function pushNotification({ userId, title, message, type = 'request', link = '/' }) {
  try {
    if (!userId) return;
    await Notification.create({ user: userId, title, message, type, link });
  } catch (err) {
    console.error('Notification write failed:', err.message);
  }
}
