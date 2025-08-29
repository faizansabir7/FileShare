import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Send, 
  Users, 
  LogOut,
  MessageSquare,
  Copy,
  Check
} from "lucide-react";
import { ChatMessage } from "@shared/api";
import { format } from "date-fns";

interface ChatRoomProps {
  currentRoom: string;
  messages: ChatMessage[];
  users: { id: string; name: string; }[];
  userCount: number;
  onSendMessage: (content: string) => void;
  onLeaveRoom: () => void;
  userName: string;
}

export function ChatRoom({ 
  currentRoom, 
  messages, 
  users, 
  userCount, 
  onSendMessage, 
  onLeaveRoom,
  userName 
}: ChatRoomProps) {
  const [newMessage, setNewMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage(newMessage.trim());
      setNewMessage("");
    }
  };

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(currentRoom);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy room code:', err);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
            <MessageSquare className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Chat Room</h3>
            <div className="flex items-center gap-2">
              <code className="text-sm bg-gray-100 px-2 py-1 rounded font-mono">
                {currentRoom}
              </code>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyRoomCode}
                className="h-6 w-6 p-0"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="bg-purple-100 text-purple-700">
            <Users className="h-3 w-3 mr-1" />
            {userCount} {userCount === 1 ? 'user' : 'users'}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={onLeaveRoom}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Leave
          </Button>
        </div>
      </div>

      {/* Users List */}
      <div className="p-4 border-b bg-gray-50/50">
        <div className="flex flex-wrap gap-2">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border"
            >
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">
                {user.name}
                {user.name === userName && (
                  <span className="text-purple-600 ml-1">(you)</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.userName === userName ? 'flex-row-reverse' : ''
              }`}
            >
              <Avatar className="h-8 w-8 flex-shrink-0">
                <AvatarFallback className="text-sm bg-purple-100 text-purple-700">
                  {message.userName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={`flex flex-col ${
                message.userName === userName ? 'items-end' : 'items-start'
              }`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {message.userName}
                    {message.userName === userName && (
                      <span className="text-purple-600 ml-1">(you)</span>
                    )}
                  </span>
                  <span className="text-xs text-gray-500">
                    {format(new Date(message.timestamp), 'HH:mm')}
                  </span>
                </div>
                <div className={`max-w-xs lg:max-w-md px-3 py-2 rounded-2xl ${
                  message.userName === userName
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}>
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t bg-white/50 backdrop-blur-sm">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1"
            maxLength={1000}
          />
          <Button 
            type="submit" 
            disabled={!newMessage.trim()}
            className="bg-purple-500 hover:bg-purple-600"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send • {newMessage.length}/1000 characters
        </p>
      </form>
    </div>
  );
}
