export interface DemoResponse {
  message: string;
}

// Chat System Types
export interface User {
  id: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  roomCode: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: Date;
}

export interface ChatRoom {
  code: string;
  userCount: number;
  users: User[];
}

export interface CreateRoomRequest {
  userName: string;
}

export interface CreateRoomResponse {
  roomCode: string;
  message: string;
}

export interface JoinRoomRequest {
  roomCode: string;
  userName: string;
}

// File Transfer Types
export interface FileTransferOffer {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fromUserId: string;
  fromUserName: string;
  toUserId?: string; // If not specified, broadcast to all users in room
  roomCode?: string;
  timestamp: Date;
}

export interface FileTransferProgress {
  transferId: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
}

export interface FileTransferComplete {
  transferId: string;
  success: boolean;
  error?: string;
}

// Socket Events
export interface SocketEvents {
  // Chat events
  "join-room": (data: { roomCode: string; userName: string }) => void;
  "leave-room": (data: { roomCode: string }) => void;
  "send-message": (data: { roomCode: string; content: string }) => void;
  "new-message": (message: ChatMessage) => void;
  "user-joined": (data: { user: User; userCount: number }) => void;
  "user-left": (data: { user: User; userCount: number }) => void;
  "joined-room": (data: { roomCode: string; users: User[]; userCount: number }) => void;
  "room-history": (messages: ChatMessage[]) => void;
  
  // File transfer events
  "file-offer": (offer: FileTransferOffer) => void;
  "file-accept": (data: { transferId: string; accepterId: string }) => void;
  "file-decline": (data: { transferId: string; declinerId: string }) => void;
  "webrtc-offer": (data: { transferId: string; offer: RTCSessionDescriptionInit; fromUserId: string }) => void;
  "webrtc-answer": (data: { transferId: string; answer: RTCSessionDescriptionInit; fromUserId: string }) => void;
  "webrtc-ice-candidate": (data: { transferId: string; candidate: RTCIceCandidateInit; fromUserId: string }) => void;
  "file-transfer-progress": (progress: FileTransferProgress) => void;
  "file-transfer-complete": (result: FileTransferComplete) => void;
  
  // General events
  "error": (data: { message: string }) => void;
  "disconnect": () => void;
}
