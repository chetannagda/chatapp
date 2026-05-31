/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Peer, type DataConnection } from 'peerjs';
import { 
  User, 
  Message, 
  JoinRequest, 
  FileTransferState, 
  MediaItem, 
  PeerPayload, 
  ReplyPreview 
} from '../types';
import { playSound, toggleSound } from '../utils/audio';

// Helper to generate a light-mode safe, beautiful accent color for letters avatar and display name
export const ACCENT_COLORS = [
  '#FF6584', // Coral
  '#6C63FF', // Indigo
  '#38BDF8', // Light Sky Blue
  '#34D399', // Emerald Green
  '#FBBF24', // Amber Orange
  '#F472B6', // Warm Pink
  '#A78BFA', // Soft Purple
  '#FB923C', // Tangerine Orange
];

export function getUserColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % ACCENT_COLORS.length;
  return ACCENT_COLORS[index];
}

interface P2PChatContextType {
  roomId: string | null;
  roomName: string | null;
  user: User | null;
  members: User[];
  messages: Message[];
  joinRequests: JoinRequest[];
  connectionStatus: 'idle' | 'linking' | 'waiting' | 'ready' | 'rejected' | 'kicked' | 'ended' | 'error';
  errorMsg: string | null;
  isSoundEnabled: boolean;
  isDarkMode: boolean;
  activeTab: 'chat' | 'participants' | 'media';
  typingUsers: Record<string, string>; // userId -> name
  peerId: string | null;
  uploadProgresses: Record<string, number>; // fileId -> progress %
  
  createRoom: (name: string, roomName?: string) => void;
  joinRoom: (roomId: string, name: string) => void;
  approveRequest: (requestId: string) => void;
  denyRequest: (requestId: string) => void;
  sendChatMessage: (content: string, replyTo?: Message | null) => void;
  sendFileMessage: (file: File, replyTo?: Message | null) => void;
  reactToMessage: (messageId: string, emoji: string) => void;
  deleteMessage: (messageId: string) => void;
  kickUser: (userId: string) => void;
  muteUser: (userId: string, isMuted: boolean) => void;
  transferAdmin: (userId: string) => void;
  closeRoom: () => void;
  leaveRoom: () => void;
  setTypingState: (isTyping: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setDarkMode: (enabled: boolean) => void;
  setActiveTab: (tab: 'chat' | 'participants' | 'media') => void;
  clearError: () => void;
}

const P2PChatContext = createContext<P2PChatContextType | undefined>(undefined);

export function useP2PChat() {
  const context = useContext(P2PChatContext);
  if (!context) {
    throw new Error('useP2PChat must be used within a P2PChatProvider');
  }
  return context;
}

export function P2PChatProvider({ children }: { children: React.ReactNode }) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<P2PChatContextType['connectionStatus']>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSoundEnabled, setSoundEnabled] = useState(true);
  const [isDarkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'participants' | 'media'>('chat');
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const [peerId, setPeerId] = useState<string | null>(null);
  
  // Track chunk assemblies for active incoming file transfers
  const [incomingTransfers, setIncomingTransfers] = useState<Record<string, FileTransferState>>({});
  const [uploadProgresses, setUploadProgresses] = useState<Record<string, number>>({});

  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Record<string, DataConnection>>({});
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const processedPayloadsRef = useRef<Set<string>>(new Set());

  const membersRef = useRef<User[]>([]);
  const userRef = useRef<User | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const connectionStatusRef = useRef<string>('idle');
  const handleIncomingPayloadRef = useRef<any>(null);

  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  useEffect(() => {
    connectionStatusRef.current = connectionStatus;
  }, [connectionStatus]);

  // Retrieve states from localStorage on initialization if available
  useEffect(() => {
    const savedTheme = localStorage.getItem('p2p_chat_theme');
    if (savedTheme) {
      setDarkMode(savedTheme === 'dark');
    }
    const savedSound = localStorage.getItem('p2p_chat_sound');
    if (savedSound) {
      setSoundEnabled(savedSound !== 'false');
    }
  }, []);

  // Save themes to local storage
  useEffect(() => {
    localStorage.setItem('p2p_chat_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('p2p_chat_sound', String(isSoundEnabled));
    toggleSound(isSoundEnabled);
  }, [isSoundEnabled]);

  // Handle document focus to trigger read-receipts for unread messages
  useEffect(() => {
    const markAllAsRead = () => {
      if (connectionStatus === 'ready' && user && messages.length > 0) {
        messages.forEach(msg => {
          if (msg.senderId !== user.id && !msg.readBy.includes(user.id)) {
            sendPayload({
              type: 'read_receipt',
              messageId: msg.id
            });
            setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, readBy: [...m.readBy, user.id] } : m));
          }
        });
      }
    };

    window.addEventListener('focus', markAllAsRead);
    markAllAsRead();

    return () => {
      window.removeEventListener('focus', markAllAsRead);
    };
  }, [connectionStatus, messages, user]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      cleanupConnections();
    };
  }, []);

  const cleanupConnections = () => {
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.close();
      broadcastChannelRef.current = null;
    }
    (Object.values(connectionsRef.current) as any[]).forEach(conn => {
      try { conn.close(); } catch (e) {}
    });
    connectionsRef.current = {};
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }
    processedPayloadsRef.current.clear();
    setIncomingTransfers({});
    setUploadProgresses({});
  };

  const clearError = () => setErrorMsg(null);

  // Generate unique room ID of 4 digits
  const generateRoomId = () => {
    return Math.floor(1000 + Math.random() * 9000).toString();
  };

  // Helper to trigger custom client-side notifications
  const sendLocalNotification = useCallback((title: string, body: string) => {
    if (Notification.permission === 'granted' && document.hidden) {
      new Notification(title, { body });
    }
  }, []);

  // Initialize browser BroadcastChannel for multi-tab testing on the same device
  const setupBroadcastChannel = (roomCode: string, localUser: User) => {
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.close();
    }
    
    const channel = new BroadcastChannel(`p2p-chat-channel-${roomCode}`);
    broadcastChannelRef.current = channel;

    channel.onmessage = (event) => {
      const payload: any = event.data;
      if (!payload) return;

      // Ensure we don't process loops or duplicates
      const payloadHash = `${payload.type}-${(payload as any).messageId || (payload as any).fileId || payload.timestamp || ''}-${payload.senderId || ''}`;
      if (payload.senderId === localUser.id || processedPayloadsRef.current.has(payloadHash)) {
        return;
      }
      processedPayloadsRef.current.add(payloadHash);

      // Handle the payload
      if (handleIncomingPayloadRef.current) {
        handleIncomingPayloadRef.current(payload, payload.senderId || 'unknown', payload.senderName || 'Anonymous');
      }
    };
  };

  // Dispatch payloads over both active WebRTC connections and BroadcastChannel
  const sendPayload = (payload: any) => {
    if (!user) return;

    // Attach metadata
    const augmentedPayload = {
      ...payload,
      senderId: user.id,
      senderName: user.name,
      timestamp: new Date().toISOString()
    };

    // 1. Broadcast locally for multi-tab
    if (broadcastChannelRef.current) {
      try {
        broadcastChannelRef.current.postMessage(augmentedPayload);
      } catch (err) {
        console.warn('BroadcastChannel error:', err);
      }
    }

    // 2. Distribute through direct PeerJS connections
    (Object.values(connectionsRef.current) as any[]).forEach(conn => {
      if (conn && conn.open) {
        try {
          conn.send(augmentedPayload);
        } catch (err) {
          console.warn(`Connection error sending to ${conn.peer}:`, err);
        }
      }
    });
  };

  // Core handler for all actions arriving via WebRTC or BroadcastChannel
  const handleIncomingPayload = (payload: any, partnerPeerId: string, partnerName: string) => {
    const now = new Date().toISOString();
    const currentUser = userRef.current;
    const currentMembers = membersRef.current;

    switch (payload.type) {
      case 'join_request': {
        // Only admin handles join requests
        if (!currentUser?.isAdmin) return;

        setJoinRequests(prev => {
          const reqId = payload.senderId || partnerPeerId;
          if (prev.some(r => r.id === reqId)) return prev;
          playSound('join_request');
          return [...prev, {
            id: reqId,
            name: payload.name,
            timestamp: now
          }];
        });
        break;
      }

      case 'allow_join': {
        if (payload.targetId && payload.targetId !== currentUser?.id) {
          break; // Targeted at another guest
        }
        const currentStatus = connectionStatusRef.current;
        if (currentStatus === 'waiting' || currentStatus === 'linking') {
          setConnectionStatus('ready');
          setRoomId(payload.roomId || (roomIdRef.current || ''));
          setRoomName(payload.roomName || null);
          setMembers(payload.members);
          setMessages(payload.history);
          playSound('notification');
          
          // Connect to all other members in the newly synchronized room!
          payload.members.forEach((m: User) => {
            if (m.id !== currentUser?.id && m.id !== payload.adminId) {
              connectToPeerDirectly(m.id);
            }
          });
        }
        break;
      }

      case 'deny_join': {
        if (payload.targetId && payload.targetId !== currentUser?.id) {
          break; // Targeted at another guest
        }
        setConnectionStatus('rejected');
        setErrorMsg(payload.reason || 'Join request was denied by the Admin.');
        cleanupConnections();
        playSound('alert');
        break;
      }

      case 'sync_state': {
        // Received from admin, sync existing user directory or history
        setMembers(payload.members);
        if (payload.history && payload.history.length > 0) {
          setMessages(payload.history);
        }
        break;
      }

      case 'chat': {
        // Append chat bubble
        setMessages(prev => {
          if (prev.some(m => m.id === payload.messageId)) return prev;
          
          const senderObj = currentMembers.find(m => m.id === payload.senderId);
          const color = senderObj?.color || getUserColor(payload.senderName || 'Guest');
          
          const newMsg: Message = {
            id: payload.messageId,
            type: 'chat',
            senderId: payload.senderId,
            senderName: payload.senderName,
            senderColor: color,
            content: payload.content,
            timestamp: payload.timestamp || now,
            replyTo: payload.replyTo,
            reactions: {},
            readBy: [currentUser?.id || '']
          };
          playSound('message');
          sendLocalNotification(`New chat from ${payload.senderName}`, payload.content);

          // Acknowledge read immediately
          sendPayload({
            type: 'read_receipt',
            messageId: payload.messageId
          });

          return [...prev, newMsg];
        });
        break;
      }

      case 'file_init': {
        // Initialize file receiving buffer
        setIncomingTransfers(prev => ({
          ...prev,
          [payload.fileId]: {
            fileId: payload.fileId,
            fileName: payload.fileName,
            fileType: payload.fileType,
            fileSize: payload.fileSize,
            chunksReceived: 0,
            totalChunks: Math.ceil(payload.fileSize / (16384 * 4)), // Chunk size calculation helper
            dataChunks: [],
            isSending: false,
            progress: 0
          }
        }));

        setMessages(prev => {
          if (prev.some(m => m.id === payload.messageId)) return prev;
          const senderObj = currentMembers.find(m => m.id === payload.senderId);
          const color = senderObj?.color || getUserColor(payload.senderName || 'Guest');
          
          return [...prev, {
            id: payload.messageId,
            type: payload.fileType.startsWith('image/') ? 'image' : 'video',
            senderId: payload.senderId,
            senderName: payload.senderName,
            senderColor: color,
            content: '', // Starts empty, filled on complete chunk assembly
            fileName: payload.fileName,
            fileType: payload.fileType,
            fileSize: payload.fileSize,
            duration: payload.duration,
            timestamp: payload.timestamp || now,
            replyTo: payload.replyTo,
            reactions: {},
            readBy: [currentUser?.id || '']
          }];
        });
        break;
      }

      case 'file_chunk': {
        setIncomingTransfers(prev => {
          const trans = prev[payload.fileId];
          if (!trans) return prev;

          const updatedChunks = [...trans.dataChunks];
          updatedChunks[payload.chunkIndex] = payload.chunkData;
          
          let received = trans.chunksReceived + 1;
          // Guard index overlap
          if (trans.dataChunks[payload.chunkIndex] !== undefined) {
            received = trans.chunksReceived; // Already counted
          }

          const progress = Math.round((received / payload.totalChunks) * 100);

          // If fully assembled, merge and create Object URL!
          if (received >= payload.totalChunks) {
            setTimeout(() => {
              assembleFileAndComplete(payload.fileId, trans.fileName, trans.fileType, updatedChunks);
            }, 50);
          }

          return {
            ...prev,
            [payload.fileId]: {
              ...trans,
              dataChunks: updatedChunks,
              chunksReceived: received,
              progress
            }
          };
        });
        break;
      }

      case 'typing': {
        setTypingUsers(prev => {
          const next = { ...prev };
          if (payload.isTyping) {
            next[payload.senderId] = payload.senderName;
          } else {
            delete next[payload.senderId];
          }
          return next;
        });
        break;
      }

      case 'reaction': {
        setMessages(prev => {
          return prev.map(m => {
            if (m.id !== payload.messageId) return m;
            const updatedReactions = { ...m.reactions };
            const users = updatedReactions[payload.emoji] || [];

            if (payload.action === 'add') {
              if (!users.includes(payload.userName)) {
                updatedReactions[payload.emoji] = [...users, payload.userName];
              }
            } else {
              updatedReactions[payload.emoji] = users.filter((u: string) => u !== payload.userName);
              if (updatedReactions[payload.emoji].length === 0) {
                delete updatedReactions[payload.emoji];
              }
            }

            return { ...m, reactions: updatedReactions };
          });
        });
        break;
      }

      case 'delete_message': {
        setMessages(prev => prev.filter(m => m.id !== payload.messageId));
        break;
      }

      case 'mute_user': {
        setMembers(prev => prev.map(m => {
          if (m.id === payload.targetUserId) {
            return { ...m, isMuted: payload.isMuted };
          }
          return m;
        }));

        if (currentUser && currentUser.id === payload.targetUserId) {
          setUser(prev => prev ? { ...prev, isMuted: payload.isMuted } : null);
          const feedback = payload.isMuted ? 'You have been muted by Admin.' : 'You have been unmuted by Admin.';
          playSound('alert');
          alert(feedback);
        }

        // Add a system feedback message
        const affectedMember = currentMembers.find(m => m.id === payload.targetUserId);
        if (affectedMember) {
          setMessages(prev => [...prev, {
            id: `system-mute-${Date.now()}-${Math.random()}`,
            type: 'system',
            senderId: 'system',
            senderName: 'System',
            senderColor: '#8892A4',
            content: `${affectedMember.name} was ${payload.isMuted ? 'muted' : 'unmuted'} by Admin`,
            timestamp: now,
            reactions: {},
            readBy: []
          }]);
        }
        break;
      }

      case 'kick_user': {
        if (currentUser && currentUser.id === payload.targetUserId) {
          setConnectionStatus('kicked');
          setErrorMsg('You were removed from this room by the Admin.');
          cleanupConnections();
          playSound('alert');
        } else {
          // Remove from members list
          setMembers(prev => prev.filter(m => m.id !== payload.targetUserId));
          const kickedPerson = currentMembers.find(m => m.id === payload.targetUserId);
          if (kickedPerson) {
            setMessages(prev => [...prev, {
              id: `system-kick-${Date.now()}-${Math.random()}`,
              type: 'system',
              senderId: 'system',
              senderName: 'System',
              senderColor: '#8892A4',
              content: `${kickedPerson.name} was removed from the room`,
              timestamp: now,
              reactions: {},
              readBy: []
            }]);
          }
        }
        break;
      }

      case 'transfer_admin': {
        setMembers(prev => prev.map(m => {
          if (m.id === payload.targetUserId) return { ...m, isAdmin: true };
          if (m.isAdmin) return { ...m, isAdmin: false };
          return m;
        }));

        if (currentUser) {
          const isNewAdminMe = currentUser.id === payload.targetUserId;
          setUser(prev => prev ? { ...prev, isAdmin: isNewAdminMe } : null);
        }

        const promoteTarget = currentMembers.find(m => m.id === payload.targetUserId);
        if (promoteTarget) {
          setMessages(prev => [...prev, {
            id: `system-admin-transfer-${Date.now()}`,
            type: 'system',
            senderId: 'system',
            senderName: 'System',
            senderColor: '#8892A4',
            content: `${promoteTarget.name} has been promoted to Admin`,
            timestamp: now,
            reactions: {},
            readBy: []
          }]);
        }
        playSound('notification');
        break;
      }

      case 'close_room': {
        setConnectionStatus('ended');
        setErrorMsg('This room session has been ended by the Admin.');
        cleanupConnections();
        playSound('alert');
        break;
      }

      case 'member_left': {
        setMembers(prev => prev.filter(m => m.id !== payload.userId));
        setMessages(prev => [...prev, {
          id: `system-left-${Date.now()}`,
          type: 'system',
          senderId: 'system',
          senderName: 'System',
          senderColor: '#8892A4',
          content: `${payload.userName} has left the room`,
          timestamp: now,
          reactions: {},
          readBy: []
        }]);

        // Close peer connection
        if (connectionsRef.current[payload.userId]) {
          connectionsRef.current[payload.userId].close();
          delete connectionsRef.current[payload.userId];
        }

        // AUTO-PROMOTE ADMIN EDGE CASE!
        // "If admin leaves -> auto-promote next oldest member to admin, notify room."
        const departedUser = currentMembers.find(m => m.id === payload.userId);
        if (departedUser?.isAdmin && currentMembers.length > 1) {
          // Find next oldest user in list (index 1 if admin was index 0)
          const remainingUsers = currentMembers.filter(m => m.id !== payload.userId);
          const nextAdmin = remainingUsers[0]; // First user in remaining list

          if (nextAdmin) {
            setMembers(prev => prev.map(m => m.id === nextAdmin.id ? { ...m, isAdmin: true } : m));
            if (currentUser && currentUser.id === nextAdmin.id) {
              setUser(prev => prev ? { ...prev, isAdmin: true } : null);
            }

            setMessages(prev => [...prev, {
              id: `system-auto-admin-${Date.now()}`,
              type: 'system',
              senderId: 'system',
              senderName: 'System',
              senderColor: '#8892A4',
              content: `${nextAdmin.name} has been auto-promoted to Admin`,
              timestamp: now,
              reactions: {},
              readBy: []
            }]);
          }
        }
        break;
      }

      case 'read_receipt': {
        setMessages(prev => {
          return prev.map(m => {
            if (m.id === payload.messageId) {
              const currentRead = m.readBy || [];
              if (!currentRead.includes(payload.senderId)) {
                return { ...m, readBy: [...currentRead, payload.senderId] };
              }
            }
            return m;
          });
        });
        break;
      }

      default:
        console.warn('Unhandled message event received:', payload);
    }
  };

  useEffect(() => {
    handleIncomingPayloadRef.current = handleIncomingPayload;
  }, [handleIncomingPayload]);

  // Reassemble raw chunk pieces into inline browser Blob URLs
  const assembleFileAndComplete = (fileId: string, fileName: string, fileType: string, chunkArray: string[]) => {
    try {
      // Decode Base64 string back into ArrayBuffer chunks
      const byteCharacters = atob(chunkArray.join(''));
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: fileType });
      const objectURL = URL.createObjectURL(blob);

      // Map this URL back to the placeholder message content
      setMessages(prev => prev.map(m => {
        if (m.fileName === fileName && m.content === '') {
          return {
            ...m,
            content: objectURL
          };
        }
        return m;
      }));

      // Flush assembly cache
      setIncomingTransfers(prev => {
        const next = { ...prev };
        delete next[fileId];
        return next;
      });
    } catch (e) {
      console.error('Failed file chunk reassembly:', e);
    }
  };

  // Create & Register Admin Node with Peer.js Broker
  const createRoom = (displayName: string, customRoomName?: string) => {
    cleanupConnections();
    const generatedRoom = generateRoomId();
    setConnectionStatus('linking');
    clearError();

    const adminUserId = `admin-${Math.random().toString(36).substring(2, 8)}`;
    const adminPeerId = `p2pchat-${generatedRoom}-admin`;

    const localAdmin: User = {
      id: adminUserId,
      name: displayName,
      color: getUserColor(displayName),
      isAdmin: true,
      isMuted: false,
      joinedAt: new Date().toISOString()
    };

    setPeerId(adminPeerId);
    setRoomId(generatedRoom);
    setRoomName(customRoomName || null);
    setUser(localAdmin);
    setMembers([localAdmin]);
    setMessages([{
      id: `system-init-${Date.now()}`,
      type: 'system',
      senderId: 'system',
      senderName: 'System',
      senderColor: '#8892A4',
      content: `Welcome! Created Room ID ${generatedRoom}. Ask peers to join.`,
      timestamp: new Date().toISOString(),
      reactions: {},
      readBy: []
    }]);

    // Initialise Local Broadcast Sync
    setupBroadcastChannel(generatedRoom, localAdmin);

    // Initialise WebRTC Peer Broker
    const peer = new Peer(adminPeerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' }
        ]
      }
    });

    peerRef.current = peer;

    peer.on('open', (id) => {
      setConnectionStatus('ready');
      playSound('notification');
    });

    peer.on('connection', (conn) => {
      // Direct message routing
      conn.on('open', () => {
        // Wait for incoming join request payload
      });

      conn.on('data', (data: any) => {
        if (!data || typeof data !== 'object') return;
        
        // Cache peer reference on first handshake/request
        if (!connectionsRef.current[data.senderId]) {
          connectionsRef.current[data.senderId] = conn;
        }

        if (handleIncomingPayloadRef.current) {
          handleIncomingPayloadRef.current(data, conn.peer, data.senderName);
        }
      });

      conn.on('close', () => {
        // Identify which peer disconnected
        const closedPeerId = Object.keys(connectionsRef.current).find(key => connectionsRef.current[key] === conn);
        if (closedPeerId) {
          const removedName = membersRef.current.find(m => m.id === closedPeerId)?.name || 'Someone';
          if (handleIncomingPayloadRef.current) {
            handleIncomingPayloadRef.current({
              type: 'member_left',
              userId: closedPeerId,
              userName: removedName
            }, conn.peer, removedName);
          }
        }
      });

      conn.on('error', (err) => {
        console.warn('Connection listener error event:', err);
      });
    });

    peer.on('error', (err) => {
      console.warn('Admin peer registry error:', err.type, err);
      if (err.type === 'unavailable-id') {
        setErrorMsg('This Room ID is already active under another Admin.');
        setConnectionStatus('error');
      } else {
        // Fall back to local BroadcastChannel-only mode gracefully
        setConnectionStatus('ready');
        console.info('No broker connectivity. Operating on virtual multi-tab fallback!');
      }
    });
  };

  // Create Guest Connection Node to Request Access
  const joinRoom = (roomCode: string, displayName: string) => {
    cleanupConnections();
    setConnectionStatus('linking');
    clearError();

    const guestUserId = `guest-${Math.random().toString(36).substring(2, 8)}`;
    const guestPeerId = `p2pchat-${roomCode}-guest-${Math.random().toString(36).substring(2, 6)}`;
    const adminPeerId = `p2pchat-${roomCode}-admin`;

    const localGuest: User = {
      id: guestUserId,
      name: displayName,
      color: getUserColor(displayName),
      isAdmin: false,
      isMuted: false,
      joinedAt: new Date().toISOString()
    };

    setPeerId(guestPeerId);
    setRoomId(roomCode);
    setUser(localGuest);

    setupBroadcastChannel(roomCode, localGuest);

    // Initialise Webrtc Peer Client
    const peer = new Peer(guestPeerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' }
        ]
      }
    });

    peerRef.current = peer;

    peer.on('open', (id) => {
      setConnectionStatus('waiting');

      // Attempt to establish link to Admin
      const adminConn = peer.connect(adminPeerId, {
        metadata: { name: displayName, senderId: guestUserId }
      });

      connectionsRef.current[adminPeerId] = adminConn;

      adminConn.on('open', () => {
        // Disseminate admission request payload immediately on connection open
        adminConn.send({
          type: 'join_request',
          senderId: guestUserId,
          senderName: displayName,
          name: displayName,
          timestamp: new Date().toISOString()
        });

        // Also trigger via local BroadcastChannel in case they are in a sandbox multi-tab!
        if (broadcastChannelRef.current) {
          broadcastChannelRef.current.postMessage({
            type: 'join_request',
            senderId: guestUserId,
            senderName: displayName,
            name: displayName,
            timestamp: new Date().toISOString()
          });
        }
      });

      adminConn.on('data', (data: any) => {
        if (!data || typeof data !== 'object') return;
        if (handleIncomingPayloadRef.current) {
          handleIncomingPayloadRef.current(data, adminConn.peer, data.senderName);
        }
      });

      adminConn.on('close', () => {
        // If helper connection was closed or rejected, handle status transitions
        setConnectionStatus(prev => {
          if (prev === 'ready') {
            playSound('alert');
            return 'ended';
          }
          return prev;
        });
      });

      adminConn.on('error', (err) => {
        console.warn('Guest admin link error:', err);
      });
    });

    peer.on('connection', (peerConn) => {
      // Handles connecting mesh nodes when approved guests connect directly
      peerConn.on('open', () => {});
      peerConn.on('data', (data: any) => {
        if (!data || typeof data !== 'object') return;
        if (!connectionsRef.current[data.senderId]) {
          connectionsRef.current[data.senderId] = peerConn;
        }
        if (handleIncomingPayloadRef.current) {
          handleIncomingPayloadRef.current(data, peerConn.peer, data.senderName);
        }
      });
    });

    peer.on('error', (err) => {
      console.warn('Guest peer registration error:', err.type, err);
      if (err.type === 'peer-unavailable') {
        // In restricted Sandboxes, direct Broker link fails immediately.
        // We can establish virtual admission bypass internally over BroadcastChannel if tabs are local!
        setTimeout(() => {
          // Send broadcast request fallbacks
          if (broadcastChannelRef.current) {
            broadcastChannelRef.current.postMessage({
              type: 'join_request',
              senderId: guestUserId,
              senderName: displayName,
              name: displayName,
              timestamp: new Date().toISOString()
            });
          }
        }, 300);
      } else {
        setErrorMsg('Network error linking to signaling broker.');
        setConnectionStatus('error');
      }
    });
  };

  // Admin approves guest admission request
  const approveRequest = (requestId: string) => {
    if (!user?.isAdmin || !roomId) return;

    const requestObj = joinRequests.find(r => r.id === requestId);
    if (!requestObj) return;

    setJoinRequests(prev => prev.filter(r => r.id !== requestId));
    playSound('notification');

    const newMemberObj: User = {
      id: requestId,
      name: requestObj.name,
      color: getUserColor(requestObj.name),
      isAdmin: false,
      isMuted: false,
      joinedAt: new Date().toISOString()
    };

    const updatedMembersList = [...members, newMemberObj];
    setMembers(updatedMembersList);

    // Relate arrival system notification
    const systemNotice: Message = {
      id: `system-welcome-${Date.now()}`,
      type: 'system',
      senderId: 'system',
      senderName: 'System',
      senderColor: '#8892A4',
      content: `${requestObj.name} has entered the chat`,
      timestamp: new Date().toISOString(),
      reactions: {},
      readBy: []
    };
    const updatedHistory = [...messages, systemNotice];
    setMessages(updatedHistory);

    // 1. Send allow_join payload directly to the requester
    const connection = connectionsRef.current[requestId];
    const admissionPayload = {
      type: 'allow_join',
      roomId: roomId,
      roomName: roomName,
      adminId: user.id,
      members: updatedMembersList,
      history: updatedHistory,
      senderId: user.id,
      senderName: user.name,
      timestamp: new Date().toISOString()
    };

    if (connection && connection.open) {
      connection.send(admissionPayload);
    }

    // Always dispatch over BroadcastChannel in case they are local same-browser tabs!
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        ...admissionPayload,
        // Override target to avoid standard guests picking it up prematurely
        targetId: requestId 
      });
    }

    // 2. Broadcast updated member directory to all other approved guests
    setTimeout(() => {
      sendPayload({
        type: 'sync_state',
        members: updatedMembersList,
        history: updatedHistory
      });
    }, 150);
  };

  const denyRequest = (requestId: string) => {
    if (!user?.isAdmin) return;

    setJoinRequests(prev => prev.filter(r => r.id !== requestId));

    // Send deny_join payload
    const conn = connectionsRef.current[requestId];
    const rejectionPayload = {
      type: 'deny_join',
      reason: 'Your join request was declined by the room Admin.',
      senderId: user.id,
      senderName: user.name,
      timestamp: new Date().toISOString()
    };

    if (conn && conn.open) {
      conn.send(rejectionPayload);
      conn.close();
      delete connectionsRef.current[requestId];
    }

    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        ...rejectionPayload,
        targetId: requestId
      });
    }
  };

  // Direct peer-to-peer connection linkage between approved guests
  const connectToPeerDirectly = (peerToTargetId: string) => {
    const currentUser = userRef.current;
    const currentRoomId = roomIdRef.current;
    if (!peerRef.current || connectionsRef.current[peerToTargetId] || !currentUser) return;

    const actualPeerJSId = peerToTargetId.includes('p2pchat-') 
      ? peerToTargetId 
      : `p2pchat-${currentRoomId}-guest-${peerToTargetId.split('-').pop()}`;

    const conn = peerRef.current.connect(actualPeerJSId, {
      metadata: { name: currentUser.name, senderId: currentUser.id }
    });

    connectionsRef.current[peerToTargetId] = conn;

    conn.on('open', () => {
      console.info(`Direct mesh opened between guests: ${currentUser.id} <-> ${peerToTargetId}`);
    });

    conn.on('data', (data: any) => {
      if (!data || typeof data !== 'object') return;
      if (handleIncomingPayloadRef.current) {
        handleIncomingPayloadRef.current(data, conn.peer, data.senderName);
      }
    });
  };

  const sendChatMessage = (content: string, replyTo?: Message | null) => {
    if (!user || user.isMuted) return;

    const chatMsgId = `chat-msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const formattedReply: ReplyPreview | null = replyTo ? {
      id: replyTo.id,
      senderName: replyTo.senderName,
      content: replyTo.type === 'chat' ? replyTo.content : `Shared ${replyTo.type === 'image' ? 'Image' : 'Video'}`,
      type: replyTo.type as any
    } : null;

    const newMsg: Message = {
      id: chatMsgId,
      type: 'chat',
      senderId: user.id,
      senderName: user.name,
      senderColor: user.color,
      content,
      timestamp: new Date().toISOString(),
      replyTo: formattedReply,
      reactions: {},
      readBy: [user.id]
    };

    setMessages(prev => [...prev, newMsg]);
    playSound('message');

    sendPayload({
      type: 'chat',
      messageId: chatMsgId,
      content,
      replyTo: formattedReply
    });
  };

  // Chunk and transmit media file (up to 10MB images, 100MB videos)
  const sendFileMessage = async (file: File, replyTo?: Message | null) => {
    if (!user || user.isMuted) return;

    // Checks size rules
    const LIMIT_IMAGE = 10 * 1024 * 1024; // 10MB
    const LIMIT_VIDEO = 100 * 1024 * 1024; // 100MB

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (isImage && file.size > LIMIT_IMAGE) {
      alert('Media too large. Images are capped at 10MB.');
      return;
    }
    if (isVideo && file.size > LIMIT_VIDEO) {
      alert('Media too large. Videos are capped at 100MB.');
      return;
    }
    if (!isImage && !isVideo) {
      alert('Unsupported file format. Please select an image or video.');
      return;
    }

    const fileId = `file-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const messageId = `media-msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const localBlobURL = URL.createObjectURL(file);

    const formattedReply: ReplyPreview | null = replyTo ? {
      id: replyTo.id,
      senderName: replyTo.senderName,
      content: replyTo.type === 'chat' ? replyTo.content : `Shared ${replyTo.type === 'image' ? 'Image' : 'Video'}`,
      type: replyTo.type as any
    } : null;

    // Append sending message bubble locally
    const placeholderMsg: Message = {
      id: messageId,
      type: isImage ? 'image' : 'video',
      senderId: user.id,
      senderName: user.name,
      senderColor: user.color,
      content: localBlobURL, // Local preview immediately
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      timestamp: new Date().toISOString(),
      replyTo: formattedReply,
      reactions: {},
      readBy: [user.id]
    };

    setMessages(prev => [...prev, placeholderMsg]);
    setUploadProgresses(prev => ({ ...prev, [fileId]: 0 }));

    // Read and chunk binary files as base64 segments
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const base64Content = dataUrl.split(',')[1];
      
      const CHUNK_SIZE = 16384 * 4; // 64KB per chunk
      const totalChunks = Math.ceil(base64Content.length / CHUNK_SIZE);

      // 1. Send file_init
      sendPayload({
        type: 'file_init',
        messageId,
        fileId,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        replyTo: formattedReply
      });

      // 2. Relay chunk slices sequentially to avoid channel congestion
      let currentIdx = 0;
      
      const transmitNextChunk = () => {
        if (currentIdx >= totalChunks) {
          setUploadProgresses(prev => {
            const next = { ...prev };
            delete next[fileId];
            return next;
          });
          return;
        }

        const start = currentIdx * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, base64Content.length);
        const slicedBase64 = base64Content.substring(start, end);

        sendPayload({
          type: 'file_chunk',
          fileId,
          chunkIndex: currentIdx,
          totalChunks,
          chunkData: slicedBase64
        });

        currentIdx++;
        const currentProgress = Math.round((currentIdx / totalChunks) * 100);
        setUploadProgresses(prev => ({ ...prev, [fileId]: currentProgress }));

        // Adjust chunking interval (50ms interval distributes load perfectly over WebRTC mesh)
        setTimeout(transmitNextChunk, 45);
      };

      // Trigger the queue loop
      setTimeout(transmitNextChunk, 100);
    };

    reader.readAsDataURL(file);
  };

  const reactToMessage = (messageId: string, emoji: string) => {
    if (!user) return;

    // Check if user has already reacted with this emoji
    const targetMsg = messages.find(m => m.id === messageId);
    const hasReacted = targetMsg?.reactions[emoji]?.includes(user.name);
    const action = hasReacted ? 'remove' : 'add';

    setMessages(prev => {
      return prev.map(m => {
        if (m.id !== messageId) return m;
        const updatedReactions = { ...m.reactions };
        const users = updatedReactions[emoji] || [];

        if (action === 'add') {
          if (!users.includes(user.name)) {
            updatedReactions[emoji] = [...users, user.name];
          }
        } else {
          updatedReactions[emoji] = users.filter((u: string) => u !== user.name);
          if (updatedReactions[emoji].length === 0) {
            delete updatedReactions[emoji];
          }
        }

        return { ...m, reactions: updatedReactions };
      });
    });

    sendPayload({
      type: 'reaction',
      messageId,
      emoji,
      userName: user.name,
      action
    });
  };

  const deleteMessage = (messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
    sendPayload({
      type: 'delete_message',
      messageId
    });
  };

  const kickUser = (targetUserId: string) => {
    if (!user?.isAdmin) return;

    // System event
    const kickedPerson = members.find(m => m.id === targetUserId);
    setMembers(prev => prev.filter(m => m.id !== targetUserId));
    
    if (kickedPerson) {
      setMessages(prev => [...prev, {
        id: `system-kick-${Date.now()}`,
        type: 'system',
        senderId: 'system',
        senderName: 'System',
        senderColor: '#8892A4',
        content: `${kickedPerson.name} was removed from the room`,
        timestamp: new Date().toISOString(),
        reactions: {},
        readBy: []
      }]);
    }

    sendPayload({
      type: 'kick_user',
      targetUserId
    });

    // Close connections locally
    if (connectionsRef.current[targetUserId]) {
      connectionsRef.current[targetUserId].close();
      delete connectionsRef.current[targetUserId];
    }
  };

  const muteUser = (targetUserId: string, isMuted: boolean) => {
    if (!user?.isAdmin) return;

    setMembers(prev => prev.map(m => m.id === targetUserId ? { ...m, isMuted } : m));
    
    const affectedMember = members.find(m => m.id === targetUserId);
    if (affectedMember) {
      setMessages(prev => [...prev, {
        id: `system-mute-${Date.now()}`,
        type: 'system',
        senderId: 'system',
        senderName: 'System',
        senderColor: '#8892A4',
        content: `${affectedMember.name} was ${isMuted ? 'muted' : 'unmuted'} by Admin`,
        timestamp: new Date().toISOString(),
        reactions: {},
        readBy: []
      }]);
    }

    sendPayload({
      type: 'mute_user',
      targetUserId,
      isMuted
    });
  };

  const transferAdmin = (targetUserId: string) => {
    if (!user?.isAdmin) return;

    setMembers(prev => prev.map(m => {
      if (m.id === targetUserId) return { ...m, isAdmin: true };
      if (m.id === user.id) return { ...m, isAdmin: false };
      return m;
    }));
    setUser(prev => prev ? { ...prev, isAdmin: false } : null);

    const promoteTarget = members.find(m => m.id === targetUserId);
    if (promoteTarget) {
      setMessages(prev => [...prev, {
        id: `system-admin-transfer-${Date.now()}`,
        type: 'system',
        senderId: 'system',
        senderName: 'System',
        senderColor: '#8892A4',
        content: `${promoteTarget.name} has been promoted to Admin`,
        timestamp: new Date().toISOString(),
        reactions: {},
        readBy: []
      }]);
    }

    sendPayload({
      type: 'transfer_admin',
      targetUserId
    });
  };

  const closeRoom = () => {
    if (!user?.isAdmin) return;

    playSound('alert');
    sendPayload({
      type: 'close_room'
    });

    // Provide a short delay to allow WebRTC packets to flush before terminating connections
    setTimeout(() => {
      setConnectionStatus('ended');
      cleanupConnections();
    }, 450);
  };

  const leaveRoom = () => {
    if (user && roomId) {
      sendPayload({
        type: 'member_left',
        userId: user.id,
        userName: user.name
      });
    }

    setConnectionStatus('idle');
    setRoomId(null);
    setUser(null);
    setMembers([]);
    setMessages([]);
    setJoinRequests([]);
    cleanupConnections();
  };

  const setTypingState = (isTyping: boolean) => {
    if (!user || user.isMuted) return;

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    sendPayload({
      type: 'typing',
      isTyping
    });

    if (isTyping) {
      typingTimerRef.current = setTimeout(() => {
        sendPayload({
          type: 'typing',
          isTyping: false
        });
      }, 3000);
    }
  };

  return (
    <P2PChatContext.Provider value={{
      roomId,
      roomName,
      user,
      members,
      messages,
      joinRequests,
      connectionStatus,
      errorMsg,
      isSoundEnabled,
      isDarkMode,
      activeTab,
      typingUsers,
      peerId,
      uploadProgresses,

      createRoom,
      joinRoom,
      approveRequest,
      denyRequest,
      sendChatMessage,
      sendFileMessage,
      reactToMessage,
      deleteMessage,
      kickUser,
      muteUser,
      transferAdmin,
      closeRoom,
      leaveRoom,
      setTypingState,
      setSoundEnabled,
      setDarkMode,
      setActiveTab,
      clearError
    }}>
      {children}
    </P2PChatContext.Provider>
  );
}
