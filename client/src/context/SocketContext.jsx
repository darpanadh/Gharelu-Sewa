import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import api from '../services/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load persisted notifications from the API on login
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const load = async () => {
      try {
        const [listRes, countRes] = await Promise.all([
          api.get('/notifications?limit=20'),
          api.get('/notifications/unread-count')
        ]);
        setNotifications(listRes.data.notifications || []);
        setUnreadCount(countRes.data.count || 0);
      } catch (err) {
        console.error('Failed to load notifications', err);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';
    const token = localStorage.getItem('accessToken');

    const socketInstance = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => setConnected(true));
    socketInstance.on('disconnect', () => setConnected(false));
    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
      setConnected(false);
    });

    // Generic notification push into local state
    const pushNotification = (payload) => {
      const item = {
        id: payload.id || `local-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type: payload.type || 'SYSTEM',
        message: payload.message || 'You have a new notification',
        isRead: false,
        createdAt: payload.createdAt || new Date().toISOString()
      };
      setNotifications((prev) => [item, ...prev].slice(0, 50));
      setUnreadCount((c) => c + 1);
    };

    socketInstance.on('notification:new', pushNotification);
    socketInstance.on('booking:new', (payload) =>
      pushNotification({
        type: 'BOOKING_NEW',
        message: `New booking: ${payload.category || 'service'} in ${payload.ward || 'your area'}`
      })
    );
    socketInstance.on('booking:status_updated', (payload) => {
      if (payload?.status) {
        pushNotification({
          type: 'BOOKING_STATUS',
          message: `A booking is now ${String(payload.status).replace(/_/g, ' ')}`
        });
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.off('notification:new');
      socketInstance.off('booking:new');
      socketInstance.off('booking:status_updated');
      socketInstance.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    if (id && !String(id).startsWith('local-')) {
      try {
        await api.patch(`/notifications/${id}/read`);
      } catch (err) {
        console.error('Failed to mark notification read', err);
      }
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await api.patch('/notifications/read-all');
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  }, []);

  const clearNotification = useCallback((id) => {
    setNotifications((prev) => {
      const target = prev.find((n) => n.id === id);
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
      return prev.filter((n) => n.id !== id);
    });
  }, []);

  const value = {
    socket,
    connected,
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotification
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
