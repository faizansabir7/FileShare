import { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { ChatMessage, User, SocketEvents } from '@shared/api';

interface UseChatProps {
  socket: Socket<SocketEvents> | null;
}

export function useChat({ socket }: UseChatProps) {
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    socket.on('joined-room', ({ roomCode, users, userCount }) => {
      setCurrentRoom(roomCode);
      setUsers(users);
      setUserCount(userCount);
      setIsConnected(true);
      console.log(`Joined room ${roomCode} with ${userCount} users`);
    });

    socket.on('room-history', (roomMessages) => {
      setMessages(roomMessages);
    });

    socket.on('new-message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    socket.on('user-joined', ({ user, userCount }) => {
      setUsers(prev => [...prev, user]);
      setUserCount(userCount);
    });

    socket.on('user-left', ({ user, userCount }) => {
      setUsers(prev => prev.filter(u => u.id !== user.id));
      setUserCount(userCount);
    });

    socket.on('error', ({ message }) => {
      console.error('Chat error:', message);
      alert(`Error: ${message}`);
    });

    return () => {
      socket.off('joined-room');
      socket.off('room-history');
      socket.off('new-message');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('error');
    };
  }, [socket]);

  const createRoom = useCallback(async (userName: string) => {
    try {
      const response = await fetch('/api/chat/create-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName })
      });
      
      const data = await response.json();
      if (response.ok) {
        return data.roomCode;
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Error creating room:', error);
      throw error;
    }
  }, []);

  const joinRoom = useCallback((roomCode: string, userName: string) => {
    if (!socket) return;
    
    socket.emit('join-room', { roomCode: roomCode.toUpperCase(), userName });
  }, [socket]);

  const leaveRoom = useCallback(() => {
    if (!socket || !currentRoom) return;
    
    socket.emit('leave-room', { roomCode: currentRoom });
    setCurrentRoom(null);
    setMessages([]);
    setUsers([]);
    setUserCount(0);
    setIsConnected(false);
  }, [socket, currentRoom]);

  const sendMessage = useCallback((content: string) => {
    if (!socket || !currentRoom) return;
    
    socket.emit('send-message', { roomCode: currentRoom, content });
  }, [socket, currentRoom]);

  return {
    currentRoom,
    messages,
    users,
    userCount,
    isConnected,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage
  };
}
