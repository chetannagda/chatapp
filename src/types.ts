/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  color: string;
  isAdmin: boolean;
  isMuted: boolean;
  joinedAt: string;
}

export interface ReplyPreview {
  id: string;
  senderName: string;
  content: string;
  type: 'chat' | 'image' | 'video';
}

export interface Message {
  id: string;
  type: 'chat' | 'image' | 'video' | 'system';
  senderId: string;
  senderName: string;
  senderColor: string;
  content: string; // text message, or blob URL once assembled, or base64 for small images
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  duration?: number;
  timestamp: string;
  replyTo?: ReplyPreview | null;
  /**
   * Record of emoji to array of user names who reacted.
   * e.g., { "👍": ["Arjun", "Rahul"], "❤️": ["Priya"] }
   */
  reactions: Record<string, string[]>;
  /**
   * Tracks who has seen this message.
   */
  readBy: string[];
}

export interface JoinRequest {
  id: string; // requester peer id
  name: string;
  timestamp: string;
}

export interface FileTransferState {
  fileId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  chunksReceived: number;
  totalChunks: number;
  dataChunks: string[]; // base64 parts
  isSending: boolean;
  progress: number;
}

// Media item for right-side Media Gallery panel
export interface MediaItem {
  id: string;
  messageId: string;
  type: 'image' | 'video';
  url: string;
  fileName: string;
  timestamp: string;
  senderName: string;
}

export type PeerPayload =
  | {
      type: 'join_request';
      name: string;
    }
  | {
      type: 'allow_join';
      adminId: string;
      members: User[];
      history: Message[];
    }
  | {
      type: 'deny_join';
      reason: string;
    }
  | {
      type: 'sync_state';
      members: User[];
      history: Message[];
    }
  | {
      type: 'chat';
      messageId: string;
      content: string;
      replyTo?: ReplyPreview | null;
    }
  | {
      type: 'file_init';
      messageId: string;
      fileId: string;
      fileName: string;
      fileType: string;
      fileSize: number;
      duration?: number;
      replyTo?: ReplyPreview | null;
    }
  | {
      type: 'file_chunk';
      fileId: string;
      chunkIndex: number;
      totalChunks: number;
      chunkData: string; // slice in base64
    }
  | {
      type: 'typing';
      isTyping: boolean;
    }
  | {
      type: 'reaction';
      messageId: string;
      emoji: string;
      userName: string;
      action: 'add' | 'remove';
    }
  | {
      type: 'delete_message';
      messageId: string;
    }
  | {
      type: 'mute_user';
      targetUserId: string;
      isMuted: boolean;
    }
  | {
      type: 'kick_user';
      targetUserId: string;
    }
  | {
      type: 'transfer_admin';
      targetUserId: string;
    }
  | {
      type: 'close_room';
    }
  | {
      type: 'member_left';
      userId: string;
      userName: string;
    }
  | {
      type: 'read_receipt';
      messageId: string;
    };
