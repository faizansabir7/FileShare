import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { SocketEvents } from '@shared/api';

export function useSocket() {
  const socketRef = useRef<Socket<SocketEvents> | null>(null);
  const [connectionState, setConnectionState] = useState<string>('initializing');

  useEffect(() => {
    try {
      console.log('🔧 Starting Socket.IO connection setup...');
      
      // Use same origin - Vite proxy will handle routing to backend
      const socketUrl = window.location.origin;
      
      console.log('🌐 Connecting to:', socketUrl);
      console.log('🔍 Socket.IO library loaded:', typeof io);
      
      // Create socket connection
      const socket = io(socketUrl, {
        path: '/socket.io/',
        transports: ['polling', 'websocket'], // Try polling first
        autoConnect: true,
        timeout: 20000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      console.log('✨ Socket object created:', socket);
      socketRef.current = socket;
      setConnectionState('connecting');

      // Event listeners
      socket.on('connect', () => {
        console.log('🎉 Successfully connected! Socket ID:', socket.id);
        setConnectionState('connected');
      });

      socket.on('disconnect', (reason) => {
        console.log('💔 Disconnected. Reason:', reason);
        setConnectionState('disconnected');
      });

      socket.on('error', (error) => {
        console.error('💥 Socket error:', error);
        setConnectionState('error');
      });

      socket.on('connect_error', (error) => {
        console.error('🚫 Connection error:', error.message);
        console.error('Full error:', error);
        setConnectionState('connection_error');
      });

      socket.on('reconnect', (attemptNumber) => {
        console.log('🔄 Reconnected after', attemptNumber, 'attempts');
        setConnectionState('connected');
      });

      socket.on('reconnect_attempt', (attemptNumber) => {
        console.log('🔄 Reconnection attempt', attemptNumber);
        setConnectionState('reconnecting');
      });

      socket.on('reconnect_error', (error) => {
        console.error('🔄❌ Reconnection failed:', error);
        setConnectionState('reconnect_error');
      });

      socket.on('reconnect_failed', () => {
        console.error('🔄💀 All reconnection attempts failed');
        setConnectionState('reconnect_failed');
      });

      // Log current state
      console.log('🔍 Initial socket.connected:', socket.connected);
      console.log('🔍 Initial socket.id:', socket.id);

    } catch (error) {
      console.error('💀 Failed to create socket:', error);
      setConnectionState('creation_error');
    }

    return () => {
      if (socketRef.current) {
        console.log('🧹 Cleaning up socket connection');
        socketRef.current.disconnect();
        socketRef.current = null;
        setConnectionState('cleaned_up');
      }
    };
  }, []);

  // Add debug info to socket object
  if (socketRef.current) {
    (socketRef.current as any)._debugState = connectionState;
  }

  return socketRef.current;
}
