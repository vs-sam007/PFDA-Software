import { create } from 'zustand';
import type { Notification } from '../types';

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],
  unreadCount: 0,
  isOpen: false,
  setOpen: (open) => set({ isOpen: open }),
  
  fetchNotifications: async () => {
    try {
      const notifications = await window.api.notifications.getAll();
      set({ notifications });
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  },

  fetchUnreadCount: async () => {
    try {
      const count = await window.api.notifications.getUnreadCount();
      set({ unreadCount: count });
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  },

  markAsRead: async (id) => {
    try {
      await window.api.notifications.markAsRead(id);
      set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, is_read: 1 } : n),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  },

  markAllAsRead: async () => {
    try {
      await window.api.notifications.markAllAsRead();
      set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, is_read: 1 })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  },
}));
