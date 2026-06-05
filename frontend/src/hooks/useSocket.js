import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

export function useSocket(token, eventHandlers) {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    const s = io('/', {
      path: '/socket.io',
      auth: { token }
    });

    s.on('connect', () => {
    });

    s.on('connect_error', () => {
    });

    if (eventHandlers) {
      Object.entries(eventHandlers).forEach(([event, handler]) => {
        s.on(event, handler);
      });
    }

    socketRef.current = s;

    return () => {
      s.disconnect();
    };
  }, [token]);

  return socketRef;
}
