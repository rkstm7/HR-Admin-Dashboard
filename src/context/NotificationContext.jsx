import { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext(null);

/**
 * Notification sources in this panel:
 *  - 'attendance'  → FE / JL attendance marked or missed
 *  - 'support'     → new support request raised
 *  - 'task'        → task added / completed / overdue
 *  - 'billing'     → vendor bill or expense submitted
 *  - 'system'      → role change, user added/removed
 *
 * Any page can call  pushNotification({ title, body, source, link })
 * to add a live notification that shows up in the Topbar bell.
 */

const SOURCE_META = {
  attendance: { color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', emoji: '📋' },
  support:    { color: '#d97706', bg: '#fffbeb', border: '#fde68a', emoji: '🎧' },
  task:       { color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', emoji: '✅' },
  billing:    { color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', emoji: '💰' },
  system:     { color: '#d0112b', bg: '#fff0f1', border: '#fecdd3', emoji: '⚙️' },
};

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  /** Add a notification from anywhere in the app */
  const pushNotification = useCallback(({ title, body, source = 'system', link = null }) => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [
      { id, title, body, source, link, read: false, time: new Date() },
      ...prev,
    ]);
  }, []);

  /** Mark one as read */
  const markRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  /** Mark all as read */
  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  /** Remove one */
  const dismiss = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  /** Clear all */
  const clearAll = useCallback(() => setNotifications([]), []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount,
      pushNotification, markRead, markAllRead, dismiss, clearAll,
      SOURCE_META,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be inside <NotificationProvider>');
  return ctx;
}

export { SOURCE_META };
