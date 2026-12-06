import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../api/axios.js';
import { useAuth } from './AuthContext.jsx';

const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 12000;

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [latestToast, setLatestToast] = useState(null);
  const [lastBookingUpdateAt, setLastBookingUpdateAt] = useState(0);

  const seenIdsRef = useRef(new Set());
  const lastFetchedIsoRef = useRef('');
  const socketRef = useRef(null);

  const mergeIncomingNotifications = useCallback((incoming, showToastForNew = false) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;

    const trulyNew = [];
    setNotifications((prev) => {
      const map = new Map();
      prev.forEach((n) => map.set(n._id, n));

      incoming.forEach((n) => {
        if (!seenIdsRef.current.has(n._id)) {
          seenIdsRef.current.add(n._id);
          trulyNew.push(n);
        }
        map.set(n._id, n);
      });

      return Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    if (showToastForNew && trulyNew.length > 0) {
      setLatestToast(trulyNew[0]);
      setLastBookingUpdateAt(Date.now());
    }
  }, []);

  const fetchNotifications = useCallback(
    async (incremental = false) => {
      if (!user || !token) return;
      try {
        const params = {};
        if (incremental && lastFetchedIsoRef.current) {
          params.since = lastFetchedIsoRef.current;
        }
        const res = await api.get('/notifications', { params });
        const data = res.data?.data;
        if (!data) return;

        if (data.serverTime) {
          lastFetchedIsoRef.current = data.serverTime;
        }
        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }

        if (!incremental) {
          const list = data.notifications || [];
          seenIdsRef.current = new Set(list.map((n) => n._id));
          setNotifications(list);
        } else if (data.notifications?.length > 0) {
          mergeIncomingNotifications(data.notifications, true);
        }
      } catch {
        // Silent retry on next polling cycle
      }
    },
    [user, token, mergeIncomingNotifications]
  );

  // Hybrid Socket.IO + HTTP Polling lifecycle
  useEffect(() => {
    if (!user || !token) {
      setNotifications([]);
      setUnreadCount(0);
      setSocketConnected(false);
      seenIdsRef.current = new Set();
      lastFetchedIsoRef.current = '';
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // 1. Initial HTTP load from MongoDB
    fetchNotifications(false);

    // 2. HTTP Polling fallback & reliability loop (works everywhere including Vercel serverless)
    const pollTimer = setInterval(() => {
      fetchNotifications(true);
    }, POLL_INTERVAL_MS);

    // 3. Socket.IO persistent connection (when enabled & supported by host)
    const socketEnabled = import.meta.env.VITE_ENABLE_SOCKET !== 'false';
    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;

    if (socketEnabled) {
      const socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        setSocketConnected(true);
      });

      socket.on('disconnect', () => {
        setSocketConnected(false);
      });

      socket.on('connect_error', () => {
        setSocketConnected(false);
      });

      socket.on('notification:new', (payload) => {
        const incoming = payload?.notification;
        if (!incoming) return;
        const isFirstSeen = !seenIdsRef.current.has(incoming._id);
        mergeIncomingNotifications([incoming], true);
        if (isFirstSeen && !incoming.isRead) {
          setUnreadCount((c) => c + 1);
        }
      });

      socket.on('booking:updated', () => {
        setLastBookingUpdateAt(Date.now());
      });
    }

    return () => {
      clearInterval(pollTimer);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocketConnected(false);
    };
  }, [user, token, fetchNotifications, mergeIncomingNotifications]);

  const markAsRead = async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    const data = res.data?.data;
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
    if (typeof data?.unreadCount === 'number') {
      setUnreadCount(data.unreadCount);
    } else {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const markAllAsRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
    );
    setUnreadCount(0);
  };

  const dismissToast = () => setLatestToast(null);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        socketConnected,
        transportMode: socketConnected ? 'Socket.IO + Polling' : 'HTTP Polling (12s)',
        latestToast,
        lastBookingUpdateAt,
        dismissToast,
        markAsRead,
        markAllAsRead,
        refreshNotifications: () => fetchNotifications(false),
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }
  return ctx;
};
