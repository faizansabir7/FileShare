import { useState, useEffect, useCallback, useRef } from 'react';
import { ChatMessage, User } from '@shared/api';

interface UseChatPollingProps {
  isEnabled: boolean;
}

export function useChatPolling({ isEnabled }: UseChatPollingProps) {
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [currentUserName, setCurrentUserName] = useState<string | null>(null);
  
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastMessageTimestamp = useRef<number>(0);

  // Poll for messages every 2 seconds when in a room
  useEffect(() => {
    if (!isEnabled || !currentRoom) {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      return;
    }

    const pollMessages = async () => {
      try {
        const response = await fetch(`/api/chat/messages/${currentRoom}`);
        if (response.ok) {
          const data = await response.json();
          const newMessages = data.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }));
          
          // Only update if we have new messages
          const latestTimestamp = newMessages.length > 0 
            ? Math.max(...newMessages.map((m: ChatMessage) => m.timestamp.getTime()))
            : 0;
            
          if (latestTimestamp > lastMessageTimestamp.current) {
            setMessages(newMessages);
            lastMessageTimestamp.current = latestTimestamp;
          }
        }
      } catch (error) {
        console.error('Error polling messages:', error);
      }
    };

    // Poll immediately and then every 2 seconds
    pollMessages();
    pollingIntervalRef.current = setInterval(pollMessages, 2000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [currentRoom, isEnabled]);

  const createRoom = useCallback(async (userName: string) => {
    try {
      const response = await fetch('/api/chat/create-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName })
      });
      
      const data = await response.json();
      if (response.ok) {
        setCurrentRoom(data.roomCode);
        setCurrentUserName(userName);
        setUsers([{ id: 'user_0', name: userName }]);
        setUserCount(1);
        setIsConnected(true);
        lastMessageTimestamp.current = 0; // Reset message timestamp
        return data.roomCode;
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Error creating room:', error);
      throw error;
    }
  }, []);

  const joinRoom = useCallback(async (roomCode: string, userName: string) => {
    try {
      const response = await fetch('/api/chat/join-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: roomCode.toUpperCase(), userName })
      });
      
      const data = await response.json();
      if (response.ok) {
        setCurrentRoom(roomCode.toUpperCase());
        setCurrentUserName(userName);
        setUsers(data.users);
        setUserCount(data.userCount);
        setIsConnected(true);
        lastMessageTimestamp.current = 0; // Reset message timestamp
        
        // Fetch initial messages
        const messagesResponse = await fetch(`/api/chat/messages/${roomCode.toUpperCase()}`);
        if (messagesResponse.ok) {
          const messagesData = await messagesResponse.json();
          const formattedMessages = messagesData.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }));
          setMessages(formattedMessages);
        }
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Error joining room:', error);
      throw error;
    }
  }, []);

  const leaveRoom = useCallback(async () => {
    if (!currentRoom || !currentUserName) return;
    
    try {
      await fetch('/api/chat/leave-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: currentRoom, userName: currentUserName })
      });
    } catch (error) {
      console.error('Error leaving room:', error);
    }
    
    setCurrentRoom(null);
    setCurrentUserName(null);
    setMessages([]);
    setUsers([]);
    setUserCount(0);
    setIsConnected(false);
    lastMessageTimestamp.current = 0;
  }, [currentRoom, currentUserName]);

  const sendMessage = useCallback(async (content: string) => {
    if (!currentRoom || !currentUserName) return;
    
    try {
      const response = await fetch('/api/chat/send-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          roomCode: currentRoom, 
          userName: currentUserName, 
          content 
        })
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      
      // Message will be picked up by the next polling cycle
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }, [currentRoom, currentUserName]);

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
