import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Upload, 
  MessageSquare, 
  Users, 
  Wifi, 
  Shield, 
  Zap,
  Send,
  Copy,
  Eye,
  EyeOff,
  AlertCircle,
  Info
} from "lucide-react";

import { useChatPolling } from "@/hooks/useChatPolling";
import { ChatRoom } from "@/components/ChatRoom";

export default function IndexProduction() {
  const [userName, setUserName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [showRoomCode, setShowRoomCode] = useState(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);
  const [error, setError] = useState("");

  // Use polling-based chat for production
  const {
    currentRoom,
    messages,
    users,
    userCount,
    isConnected,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage
  } = useChatPolling({ isEnabled: true });

  const handleCreateRoom = async () => {
    if (!userName.trim()) {
      setError("Please enter your name");
      return;
    }

    try {
      setIsJoiningRoom(true);
      setError("");
      const newRoomCode = await createRoom(userName.trim());
      setRoomCode(newRoomCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setIsJoiningRoom(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!userName.trim()) {
      setError("Please enter your name");
      return;
    }

    if (!roomCode.trim()) {
      setError("Please enter a room code");
      return;
    }

    try {
      setIsJoiningRoom(true);
      setError("");
      await joinRoom(roomCode.toUpperCase(), userName.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setIsJoiningRoom(false);
    }
  };

  const handleLeaveRoom = () => {
    leaveRoom();
    setRoomCode("");
  };

  const copyRoomCode = async () => {
    if (currentRoom) {
      try {
        await navigator.clipboard.writeText(currentRoom);
      } catch (err) {
        console.error('Failed to copy room code:', err);
      }
    }
  };

  // If user is in a chat room, show the chat interface
  if (isConnected && currentRoom) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
        {/* Header */}
        <header className="border-b border-white/20 backdrop-blur-sm bg-white/50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">LocalShare</h1>
                  <p className="text-sm text-gray-600">Connected as {userName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-green-100 text-green-700">
                  <Wifi className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              </div>
            </div>
          </div>
        </header>

        {/* Production Notice */}
        <div className="container mx-auto px-4 py-2">
          <Alert className="bg-blue-50 border-blue-200">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-blue-800">
              <strong>Production Mode:</strong> Real-time features use polling for serverless compatibility. 
              Messages refresh every 2 seconds. File transfer via WebRTC is not available in this deployment.
            </AlertDescription>
          </Alert>
        </div>

        {/* Main Interface */}
        <main className="container mx-auto px-4 py-6 h-[calc(100vh-120px)]">
          <Tabs defaultValue="chat" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="chat" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Chat Room
              </TabsTrigger>
              <TabsTrigger value="files" className="flex items-center gap-2" disabled>
                <Upload className="h-4 w-4" />
                File Transfer (Coming Soon)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="chat" className="flex-1 mt-0">
              <Card className="h-full border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <ChatRoom
                  currentRoom={currentRoom}
                  messages={messages}
                  users={users}
                  userCount={userCount}
                  onSendMessage={sendMessage}
                  onLeaveRoom={handleLeaveRoom}
                  userName={userName}
                />
              </Card>
            </TabsContent>

            <TabsContent value="files" className="flex-1 mt-0">
              <Card className="h-full border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader className="text-center">
                  <CardTitle>File Transfer</CardTitle>
                  <CardDescription>
                    WebRTC file transfer requires a persistent connection server. 
                    This feature will be available when deployed to a platform that supports WebSockets.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-64">
                  <div className="text-center text-gray-500">
                    <Upload className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium mb-2">File Transfer Coming Soon</p>
                    <p className="text-sm">This feature requires WebSocket support</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    );
  }

  // Main landing page
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      {/* Header */}
      <header className="border-b border-white/20 backdrop-blur-sm bg-white/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">LocalShare</h1>
                <p className="text-sm text-gray-600">Fast & Secure Local Transfer</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                <Wifi className="h-3 w-3 mr-1" />
                Production Ready
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Share Files & Chat
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-cyan-500"> Instantly</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-6">
            Fast, secure temporary chat rooms hosted on Netlify. 
            Perfect for quick collaboration and communication.
          </p>
          
          <Alert className="max-w-2xl mx-auto mb-8 bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-amber-800">
              <strong>Production Version:</strong> This deployment uses HTTP polling for real-time updates. 
              For full WebRTC file transfer capabilities, consider deploying to a platform with WebSocket support.
            </AlertDescription>
          </Alert>
        </div>

        {/* Chat Room Setup */}
        <div className="max-w-md mx-auto mb-12">
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto h-16 w-16 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center mb-4">
                <Users className="h-8 w-8 text-purple-600" />
              </div>
              <CardTitle className="text-2xl">Join the Network</CardTitle>
              <CardDescription className="text-base">
                Create or join a chat room to start collaborating
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Your Name</Label>
                  <Input
                    id="username"
                    placeholder="Enter your name"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="text-base"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-12 border-2 hover:bg-purple-50 hover:border-purple-300"
                    disabled={!userName.trim() || isJoiningRoom}
                    onClick={handleCreateRoom}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Create Room
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-12 border-2 hover:bg-blue-50 hover:border-blue-300"
                    disabled={!userName.trim() || !roomCode.trim() || isJoiningRoom}
                    onClick={handleJoinRoom}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Join Room
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="roomcode">Room Code (Optional)</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="roomcode"
                        type={showRoomCode ? "text" : "password"}
                        placeholder="Enter 6-digit room code"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                        className="text-base pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowRoomCode(!showRoomCode)}
                      >
                        {showRoomCode ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {currentRoom && (
                      <Button variant="outline" size="icon" onClick={copyRoomCode}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/20">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <Shield className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">100% Secure</h3>
            <p className="text-sm text-gray-600">Temporary rooms that auto-delete. No permanent data storage.</p>
          </div>
          
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/20">
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
              <Zap className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Serverless</h3>
            <p className="text-sm text-gray-600">Deployed on Netlify for reliable, scalable performance.</p>
          </div>
          
          <div className="text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-white/20">
            <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Real-time Chat</h3>
            <p className="text-sm text-gray-600">Instant messaging with polling-based updates every 2 seconds.</p>
          </div>
        </div>

        {/* Status Bar */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 bg-green-500 rounded-full"></div>
                <span className="font-medium text-gray-900">Deployment Status</span>
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                Production Ready
              </Badge>
            </div>
            <div className="text-sm text-gray-600">
              Hosted on Netlify with serverless functions
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
