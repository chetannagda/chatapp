/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Message, User } from '../../types';
import { useP2PChat } from '../../context/P2PChatContext';
import { 
  Reply, 
  Copy, 
  Trash2, 
  Check, 
  CheckCheck, 
  Smile, 
  MoreVertical, 
  FileLock2, 
  Download 
} from 'lucide-react';
import { playSound } from '../../utils/audio';

interface MessageBubbleProps {
  key?: any;
  message: Message;
  currentUserId: string;
  onReplySelect: (msg: Message) => void;
  onMediaExpand: (url: string, type: 'image' | 'video', senderName: string, fileName: string) => void;
}

export default function MessageBubble({ 
  message, 
  currentUserId, 
  onReplySelect,
  onMediaExpand
}: MessageBubbleProps) {
  const { 
    reactToMessage, 
    deleteMessage, 
    uploadProgresses, 
    members 
  } = useP2PChat();

  const [hovered, setHovered] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showReactBar, setShowReactBar] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isMe = message.senderId === currentUserId;
  const isSystem = message.type === 'system';

  // Format ISO timestamp into human readable e.g., "11:24 PM"
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Close context dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
        setShowReactBar(false);
      }
    };
    if (showMenu || showReactBar) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showMenu, showReactBar]);

  const handleCopyText = () => {
    navigator.clipboard.writeText(message.content);
    playSound('message');
    setShowMenu(false);
  };

  const handleDelete = () => {
    deleteMessage(message.id);
    playSound('alert');
    setShowMenu(false);
  };

  const handleQuickReact = (emoji: string) => {
    reactToMessage(message.id, emoji);
    playSound('message');
    setShowReactBar(false);
    setShowMenu(false);
  };

  if (isSystem) {
    return (
      <div className="flex justify-center my-3.5 px-4">
        <span className="bg-[#111625]/45 border border-slate-800 text-slate-400 font-medium text-[11px] px-3.5 py-1 rounded-full text-center tracking-normal inline-block max-w-sm font-sans italic italic">
          {message.content}
        </span>
      </div>
    );
  }

  const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉'];

  // Check read receipt state: sender is me, and at least one other participant (besides me) has read it.
  // Double tick (Seen by at least one other person in the room), Single tick (sent).
  const hasBeenSeen = message.readBy && message.readBy.filter(id => id !== currentUserId).length > 0;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        if (!showMenu && !showReactBar) {
          // Keep active menus open
        }
      }}
      className={`flex flex-col mb-4 px-4 ${isMe ? 'items-end' : 'items-start'} relative group/bubble`}
    >
      {/* Sender name above incoming messages */}
      {!isMe && (
        <span 
          className="text-[11px] font-semibold mb-1 ml-1.5 transition-colors"
          style={{ color: message.senderColor }}
        >
          {message.senderName}
        </span>
      )}

      {/* Primary Message Box */}
      <div className={`flex items-end gap-1.5 max-w-[85%] md:max-w-[70%] relative ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Bubble Shell */}
        <div 
          className={`rounded-2xl px-3.5 py-2.5 shadow-md flex flex-col relative ${
            isMe 
              ? 'bg-gradient-to-tr from-indigo-600 via-indigo-600 to-[#7b5cff] text-white rounded-br-sm' 
              : 'bg-[#1e2538] text-slate-100 rounded-bl-sm border border-[#2b354e]/30'
          }`}
        >
          {/* WhatsApp style Reply preview header */}
          {message.replyTo && (
            <div 
              className={`mb-2 p-2 rounded-lg text-xs flex flex-col border-l-4 border-indigo-500 bg-black/20 text-left select-none`}
            >
              <span className="font-semibold text-slate-300 transform-none text-[10px]">
                {message.replyTo.senderName}
              </span>
              <span className="text-slate-400 truncate mt-0.5 max-w-[200px]">
                {message.replyTo.content}
              </span>
            </div>
          )}

          {/* Media image / video rendering */}
          {(message.type === 'image' || message.type === 'video') && (
            <div className="rounded-xl overflow-hidden mb-1.5 bg-[#05070f] dark-media-box relative border border-black/10">
              
              {/* If media data is still transferring, show a progress overlay */}
              {message.content === '' ? (
                <div className="w-[200px] h-[150px] flex flex-col items-center justify-center p-4 text-center text-slate-400 space-y-2">
                  <div className="w-10 h-10 rounded-full border-2 border-indigo-500/10 border-t-indigo-500 animate-spin flex items-center justify-center" />
                  <span className="text-[10px] font-semibold tracking-wide font-mono">
                    RECEIVING FILE...
                  </span>
                  <p className="text-[9px] text-slate-500 truncate max-w-[170px]">
                    {message.fileName}
                  </p>
                </div>
              ) : message.type === 'image' ? (
                <div 
                  onClick={() => onMediaExpand(message.content, 'image', message.senderName, message.fileName || 'Image')}
                  className="relative group cursor-zoom-in"
                >
                  <img
                    src={message.content}
                    alt={message.fileName || 'Shared Image'}
                    referrerPolicy="no-referrer"
                    className="max-h-[220px] max-w-full object-cover rounded-xl"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <span className="p-2 bg-indigo-600 rounded-full text-white shadow-lg">
                      <Download size={14} />
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative group max-w-[300px]">
                  {/* Inline interactive video player */}
                  <video
                    src={message.content}
                    controls
                    playsInline
                    className="max-h-[220px] max-w-full rounded-xl object-contain"
                  />
                  {/* Gallery expands on meta toggle too */}
                  <button
                    onClick={() => onMediaExpand(message.content, 'video', message.senderName, message.fileName || 'Video')}
                    className="absolute top-2 right-2 p-1.5 bg-[#141928]/85 border border-[#1e2538] text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Fullscreen Lightbox"
                  >
                    <Download size={12} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Simple Text Content */}
          {message.type === 'chat' && (
            <p className="text-sm font-normal break-words whitespace-pre-wrap leading-relaxed text-left select-text">
              {message.content}
            </p>
          )}

          {/* Footer Metadata (time stamp, read receipts ticks) */}
          <div className="flex items-center justify-end gap-1.5 mt-1.5 select-none font-mono">
            <span className={`text-[9px] font-semibold ${isMe ? 'text-indigo-200' : 'text-slate-500'}`}>
              {formatTime(message.timestamp)}
            </span>
            
            {isMe && (
              <span className="shrink-0">
                {hasBeenSeen ? (
                  <CheckCheck size={12} className="text-emerald-300" title="Seen by peers" />
                ) : (
                  <Check size={11} className="text-indigo-200" title="Sent over mesh" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Hover quick settings panel button */}
        {(hovered || showMenu) && (
          <div className="absolute top-1/2 -translate-y-1/2 flex items-center gap-1 z-30" style={{ [isMe ? 'left' : 'right']: '-44px' }}>
            <button
              onClick={() => {
                playSound('message');
                setShowMenu(!showMenu);
              }}
              className="p-1.5 bg-[#111625] hover:bg-slate-800 border border-slate-800 hover:text-white text-slate-400 rounded-full shadow-lg transition-all cursor-pointer"
            >
              <MoreVertical size={12} />
            </button>
          </div>
        )}

        {/* Interactive Dropdown Context Menu popup */}
        {showMenu && (
          <div
            ref={menuRef}
            className={`absolute top-full mt-1 bg-[#141928] border border-slate-800 rounded-2xl shadow-2xl p-1.5 z-40 w-44 animate-in fade-in slide-in-from-top-1.5 duration-150 ${
              isMe ? 'right-0' : 'left-0'
            }`}
          >
            {/* Quick reaction sub row */}
            <div className="px-2 py-1 flex items-center justify-between gap-1 border-b border-slate-800 pb-1.5 mb-1 text-base select-none">
              {QUICK_EMOJIS.slice(0, 5).map(emoji => (
                <button
                  key={emoji}
                  onClick={() => handleQuickReact(emoji)}
                  className="hover:scale-130 transition-transform cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
              <button
                onClick={() => setShowReactBar(true)}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <Smile size={11} />
              </button>
            </div>

            {/* Context menu entries list */}
            <button
              type="button"
              onClick={() => {
                onReplySelect(message);
                setShowMenu(false);
                playSound('message');
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-[#6C63FF]/15 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Reply size={13} className="text-indigo-400" />
              Reply
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-[#6C63FF]/15 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Copy size={13} className="text-indigo-400" />
              Copy Message
            </button>

            {isMe && (
              <button
                type="button"
                onClick={handleDelete}
                className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:text-white hover:bg-red-500/20 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 size={13} />
                Delete own message
              </button>
            )}
          </div>
        )}

        {/* Extended Emoji Reactions Sub-Bar Popover */}
        {showReactBar && (
          <div
            ref={menuRef}
            className={`absolute top-full mt-1 bg-[#141928] border border-slate-800 rounded-full shadow-2xl p-1.5 z-50 flex items-center gap-1.5 animate-in zoom-in-95 duration-100 ${
              isMe ? 'right-0' : 'left-0'
            }`}
          >
            {QUICK_EMOJIS.map(emoji => (
              <button
                key={emoji}
                onClick={() => handleQuickReact(emoji)}
                className="hover:scale-135 transition-transform text-lg cursor-pointer px-1"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Compiled Emoji Reaction Floating Capsules */}
      {message.reactions && Object.keys(message.reactions).length > 0 && (
        <div className={`flex flex-wrap gap-1 mt-1.5 ${isMe ? 'justify-end' : 'justify-start'} w-full max-w-[85%] select-none`}>
          {Object.entries(message.reactions).map(([emoji, list]) => {
            const listText = list.join(', ');
            // Check if I have reacted with this emoji
            const hasMyReaction = list.includes(members.find(m => m.id === currentUserId)?.name || '');

            return (
              <button
                id={`reaction-capsule-${message.id}-${emoji}`}
                key={emoji}
                onClick={() => {
                  reactToMessage(message.id, emoji);
                  playSound('message');
                }}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold transition-all hover:scale-105 cursor-pointer ${
                  hasMyReaction 
                    ? 'bg-[#6C63FF]/20 border-[#6C63FF]/45 text-white' 
                    : 'bg-[#1e2538] border-[#2b354e]/35 text-slate-400 hover:text-white'
                }`}
                title={`Reacted by: ${listText}`}
              >
                <span>{emoji}</span>
                <span className="text-[10px] opacity-85">{list.length}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
