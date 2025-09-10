
import { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SIGNALING_SERVER_URL = process.env.NODE_ENV === 'production' ? '/' : 'http://localhost:3001';
const CHUNK_SIZE = 64 * 1024; // 64KB

export interface SharedFile {
  name: string;
  size: number;
  type: string;
}

interface DataMessage {
  type: 'file-list' | 'file-request' | 'file-chunk' | 'transfer-complete' | 'error' | 'text-update';
  payload: any;
}

export const usePeer = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [sharedText, setSharedText] = useState('');
  const filesRef = useRef<SharedFile[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const localFilesRef = useRef<Map<string, File>>(new Map());
  const incomingFileChunksRef = useRef<Map<string, ArrayBuffer[]>>(new Map());

  const sendMessage = (message: DataMessage) => {
    if (dataChannelRef.current?.readyState === 'open') {
      dataChannelRef.current.send(JSON.stringify(message));
    }
  };

  const setupDataChannel = useCallback((channel: RTCDataChannel) => {
    channel.binaryType = 'arraybuffer';
    channel.onopen = () => console.log('Data channel is open');
    channel.onclose = () => console.log('Data channel is closed');

    channel.onmessage = (event) => {
      if (typeof event.data === 'string') {
        const message: DataMessage = JSON.parse(event.data);
        switch (message.type) {
          case 'file-list':
            setFiles(message.payload);
            filesRef.current = message.payload;
            break;
          case 'file-request':
            sendFile(message.payload.name);
            break;
          case 'text-update':
            setSharedText(message.payload);
            break;
          default:
            console.log('Unknown message type:', message.type);
        }
      } else {
        const chunk = event.data as ArrayBuffer;
        const nameLength = new Uint32Array(chunk.slice(0, 4))[0];
        const fileName = new TextDecoder().decode(chunk.slice(4, 4 + nameLength));
        const fileChunk = chunk.slice(4 + nameLength);

        if (!incomingFileChunksRef.current.has(fileName)) {
          incomingFileChunksRef.current.set(fileName, []);
        }
        incomingFileChunksRef.current.get(fileName)?.push(fileChunk);

        if (fileChunk.byteLength < CHUNK_SIZE) {
            const fileChunks = incomingFileChunksRef.current.get(fileName) || [];
            const fileInfo = filesRef.current.find(f => f.name === fileName);
            if(fileInfo) {
                const fileBlob = new Blob(fileChunks, { type: fileInfo.type });
                const url = URL.createObjectURL(fileBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                a.remove();
                incomingFileChunksRef.current.delete(fileName);
            }
        }
      }
    };
    dataChannelRef.current = channel;
  }, []);

  const createPeerConnection = useCallback(() => {
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    peer.onicecandidate = (event) => event.candidate && socketRef.current?.emit('signal', { candidate: event.candidate });
    peer.onconnectionstatechange = () => setIsConnected(peer.connectionState === 'connected');
    peerRef.current = peer;
    return peer;
  }, []);

  const hostTable = useCallback(async (tableId: string) => {
    const peer = createPeerConnection();
    const dataChannel = peer.createDataChannel('file-transfer');
    setupDataChannel(dataChannel);
    socketRef.current?.emit('host-table', tableId);
    socketRef.current?.on('guest-joined', async () => {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socketRef.current?.emit('signal', { offer });
    });
  }, [createPeerConnection, setupDataChannel]);

  const joinTable = useCallback((tableId: string) => {
    const peer = createPeerConnection();
    peer.ondatachannel = (event) => setupDataChannel(event.channel);
    socketRef.current?.emit('join-table', tableId);
  }, [createPeerConnection, setupDataChannel]);

  const shareFiles = (newFiles: File[]) => {
    const sharedFileInfos: SharedFile[] = newFiles.map(file => {
      localFilesRef.current.set(file.name, file);
      return { name: file.name, size: file.size, type: file.type };
    });
    sendMessage({ type: 'file-list', payload: sharedFileInfos });
  };

  const shareText = (text: string) => {
    sendMessage({ type: 'text-update', payload: text });
  };

  const requestFile = (fileName: string) => {
    sendMessage({ type: 'file-request', payload: { name: fileName } });
  };

  const sendFile = async (fileName: string) => {
    const file = localFilesRef.current.get(fileName);
    if (!file || !dataChannelRef.current) return;

    const fileReader = new FileReader();
    let offset = 0;

    fileReader.onload = (e) => {
      if (!e.target?.result || !(e.target.result instanceof ArrayBuffer)) return;
      
      const chunk = e.target.result;
      const nameBytes = new TextEncoder().encode(fileName);
      const nameLength = new Uint32Array([nameBytes.length]);
      const combined = new Uint8Array(4 + nameBytes.length + chunk.byteLength);
      combined.set(new Uint8Array(nameLength.buffer), 0);
      combined.set(nameBytes, 4);
      combined.set(new Uint8Array(chunk), 4 + nameBytes.length);

      try {
        dataChannelRef.current?.send(combined.buffer);
        offset += chunk.byteLength;
        if (offset < file.size) {
          readSlice(offset);
        }
      } catch (error) {
        console.error('Error sending data chunk:', error);
      }
    };

    const readSlice = (o: number) => {
      const slice = file.slice(o, o + CHUNK_SIZE);
      fileReader.readAsArrayBuffer(slice);
    };

    readSlice(0);
  };

  useEffect(() => {
    socketRef.current = io(SIGNALING_SERVER_URL);
    socketRef.current.on('connect', () => console.log('Connected to signaling server:', socketRef.current?.id));
    socketRef.current.on('signal', async (data) => {
      if (!peerRef.current) return;
      if (data.offer) {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peerRef.current.createAnswer();
        await peerRef.current.setLocalDescription(answer);
        socketRef.current?.emit('signal', { answer });
      } else if (data.answer) {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
      } else if (data.candidate) {
        await peerRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    return () => { 
      socketRef.current?.disconnect(); 
      peerRef.current?.close(); 
    };
  }, []);

  return { isConnected, files, sharedText, hostTable, joinTable, shareFiles, shareText, requestFile };
};
