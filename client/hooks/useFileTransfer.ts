import { useState, useEffect, useCallback, useRef } from 'react';
import { Socket } from 'socket.io-client';
import { FileTransferOffer, FileTransferProgress, SocketEvents } from '@shared/api';

interface UseFileTransferProps {
  socket: Socket<SocketEvents> | null;
  currentRoom: string | null;
  userName: string | null;
}

interface FileTransfer {
  id: string;
  file?: File;
  offer: FileTransferOffer;
  progress: number;
  status: 'pending' | 'accepted' | 'declined' | 'transferring' | 'completed' | 'error';
  isIncoming: boolean;
  peer?: RTCPeerConnection;
  dataChannel?: RTCDataChannel;
  receivedChunks?: Uint8Array[];
  error?: string;
}

export function useFileTransfer({ socket, currentRoom, userName }: UseFileTransferProps) {
  const [transfers, setTransfers] = useState<FileTransfer[]>([]);
  const transfersRef = useRef<FileTransfer[]>([]);

  useEffect(() => {
    transfersRef.current = transfers;
  }, [transfers]);

  const createPeerConnection = useCallback(() => {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peer.onicecandidate = (event) => {
      if (event.candidate && socket && currentRoom) {
        // Find the transfer this peer belongs to
        const transfer = transfersRef.current.find(t => t.peer === peer);
        if (transfer) {
          socket.emit('webrtc-ice-candidate', {
            transferId: transfer.id,
            candidate: event.candidate.toJSON(),
            fromUserId: socket.id || ''
          });
        }
      }
    };

    return peer;
  }, [socket, currentRoom]);

  const sendFile = useCallback(async (file: File, targetUserId?: string) => {
    if (!socket || !currentRoom || !userName) return;

    const transferId = `transfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const offer: FileTransferOffer = {
      id: transferId,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      fromUserId: socket.id || '',
      fromUserName: userName,
      toUserId: targetUserId,
      roomCode: currentRoom,
      timestamp: new Date()
    };

    const transfer: FileTransfer = {
      id: transferId,
      file,
      offer,
      progress: 0,
      status: 'pending',
      isIncoming: false,
      peer: createPeerConnection()
    };

    setTransfers(prev => [...prev, transfer]);

    // Create data channel for file transfer
    const dataChannel = transfer.peer!.createDataChannel('fileTransfer', {
      ordered: true
    });

    transfer.dataChannel = dataChannel;

    dataChannel.onopen = () => {
      console.log('Data channel opened for sending');
      setTransfers(prev => 
        prev.map(t => t.id === transferId ? { ...t, status: 'transferring' } : t)
      );
      
      // Start sending file
      sendFileChunks(file, dataChannel, transferId);
    };

    dataChannel.onerror = (error) => {
      console.error('Data channel error:', error);
      setTransfers(prev => 
        prev.map(t => t.id === transferId ? { ...t, status: 'error', error: 'Connection failed' } : t)
      );
    };

    // Send offer to recipient
    socket.emit('file-offer', offer);
  }, [socket, currentRoom, userName, createPeerConnection]);

  const sendFileChunks = useCallback((file: File, dataChannel: RTCDataChannel, transferId: string) => {
    const chunkSize = 16384; // 16KB chunks
    let offset = 0;

    const sendNextChunk = () => {
      const chunk = file.slice(offset, offset + chunkSize);
      const reader = new FileReader();

      reader.onload = (e) => {
        if (dataChannel.readyState === 'open' && e.target?.result) {
          dataChannel.send(e.target.result as ArrayBuffer);
          offset += chunkSize;

          const progress = Math.min((offset / file.size) * 100, 100);
          setTransfers(prev => 
            prev.map(t => t.id === transferId ? { ...t, progress } : t)
          );

          if (offset < file.size) {
            setTimeout(sendNextChunk, 10); // Small delay to prevent overwhelming
          } else {
            setTransfers(prev => 
              prev.map(t => t.id === transferId ? { ...t, status: 'completed', progress: 100 } : t)
            );
          }
        }
      };

      reader.readAsArrayBuffer(chunk);
    };

    sendNextChunk();
  }, []);

  const acceptFileTransfer = useCallback(async (transferId: string) => {
    if (!socket) return;

    const transfer = transfers.find(t => t.id === transferId);
    if (!transfer) return;

    setTransfers(prev => 
      prev.map(t => t.id === transferId ? { ...t, status: 'accepted' } : t)
    );

    socket.emit('file-accept', { transferId, accepterId: socket.id || '' });

    // Create peer connection for receiving
    const peer = createPeerConnection();
    
    peer.ondatachannel = (event) => {
      const dataChannel = event.channel;
      const receivedChunks: Uint8Array[] = [];

      dataChannel.onopen = () => {
        console.log('Data channel opened for receiving');
        setTransfers(prev => 
          prev.map(t => t.id === transferId ? { ...t, status: 'transferring' } : t)
        );
      };

      dataChannel.onmessage = (event) => {
        const chunk = new Uint8Array(event.data);
        receivedChunks.push(chunk);

        const totalReceived = receivedChunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const progress = (totalReceived / transfer.offer.fileSize) * 100;

        setTransfers(prev => 
          prev.map(t => t.id === transferId ? 
            { ...t, progress, receivedChunks: [...receivedChunks] } : t
          )
        );

        if (totalReceived >= transfer.offer.fileSize) {
          // File transfer complete
          const blob = new Blob(receivedChunks, { type: transfer.offer.fileType });
          downloadBlob(blob, transfer.offer.fileName);

          setTransfers(prev => 
            prev.map(t => t.id === transferId ? { ...t, status: 'completed', progress: 100 } : t)
          );
        }
      };

      dataChannel.onerror = (error) => {
        console.error('Data channel error:', error);
        setTransfers(prev => 
          prev.map(t => t.id === transferId ? { ...t, status: 'error', error: 'Transfer failed' } : t)
        );
      };
    };

    // Update transfer with peer connection
    setTransfers(prev => 
      prev.map(t => t.id === transferId ? { ...t, peer } : t)
    );
  }, [socket, transfers, createPeerConnection]);

  const declineFileTransfer = useCallback((transferId: string) => {
    if (!socket) return;

    setTransfers(prev => 
      prev.map(t => t.id === transferId ? { ...t, status: 'declined' } : t)
    );

    socket.emit('file-decline', { transferId, declinerId: socket.id || '' });
  }, [socket]);

  const downloadBlob = useCallback((blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('file-offer', (offer) => {
      const transfer: FileTransfer = {
        id: offer.id,
        offer,
        progress: 0,
        status: 'pending',
        isIncoming: true,
        receivedChunks: []
      };

      setTransfers(prev => [...prev, transfer]);
    });

    socket.on('file-accept', async ({ transferId, accepterId }) => {
      const transfer = transfers.find(t => t.id === transferId && !t.isIncoming);
      if (!transfer || !transfer.peer) return;

      // Create and send WebRTC offer
      const offer = await transfer.peer.createOffer();
      await transfer.peer.setLocalDescription(offer);

      socket.emit('webrtc-offer', {
        transferId,
        offer: offer.toJSON(),
        fromUserId: socket.id || ''
      });
    });

    socket.on('webrtc-offer', async ({ transferId, offer, fromUserId }) => {
      const transfer = transfers.find(t => t.id === transferId && t.isIncoming);
      if (!transfer || !transfer.peer) return;

      await transfer.peer.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await transfer.peer.createAnswer();
      await transfer.peer.setLocalDescription(answer);

      socket.emit('webrtc-answer', {
        transferId,
        answer: answer.toJSON(),
        fromUserId: socket.id || ''
      });
    });

    socket.on('webrtc-answer', async ({ transferId, answer }) => {
      const transfer = transfers.find(t => t.id === transferId && !t.isIncoming);
      if (!transfer || !transfer.peer) return;

      await transfer.peer.setRemoteDescription(new RTCSessionDescription(answer));
    });

    socket.on('webrtc-ice-candidate', async ({ transferId, candidate }) => {
      const transfer = transfers.find(t => t.id === transferId);
      if (!transfer || !transfer.peer) return;

      await transfer.peer.addIceCandidate(new RTCIceCandidate(candidate));
    });

    return () => {
      socket.off('file-offer');
      socket.off('file-accept');
      socket.off('webrtc-offer');
      socket.off('webrtc-answer');
      socket.off('webrtc-ice-candidate');
    };
  }, [socket, transfers]);

  const removeTransfer = useCallback((transferId: string) => {
    setTransfers(prev => {
      const transfer = prev.find(t => t.id === transferId);
      if (transfer?.peer) {
        transfer.peer.close();
      }
      return prev.filter(t => t.id !== transferId);
    });
  }, []);

  return {
    transfers,
    sendFile,
    acceptFileTransfer,
    declineFileTransfer,
    removeTransfer
  };
}
