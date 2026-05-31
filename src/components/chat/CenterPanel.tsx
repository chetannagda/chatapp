/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useP2PChat } from '../../context/P2PChatContext';
import { Message } from '../../types';
import MessageBubble from './MessageBubble';
import { 
  Send, 
  Paperclip, 
  Smile, 
  Camera, 
  X, 
  ChevronRight, 
  Menu, 
  Images, 
  Users, 
  ShieldAlert, 
  LogOut, 
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Sparkles,
  Sun,
  Moon,
  Plus,
  FileVideo,
  MoreVertical
} from 'lucide-react';
import { playSound } from '../../utils/audio';

interface CenterPanelProps {
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onMediaExpand: (url: string, type: 'image' | 'video', senderName: string, fileName: string) => void;
  isLeftOpen: boolean;
  isRightOpen: boolean;
}

export default function CenterPanel({ 
  onToggleLeft, 
  onToggleRight, 
  onMediaExpand,
  isLeftOpen,
  isRightOpen
}: CenterPanelProps) {
  const { 
    user, 
    messages, 
    roomId,
    roomName,
    sendChatMessage, 
    sendFileMessage, 
    setTypingState, 
    typingUsers, 
    leaveRoom,
    closeRoom,
    isSoundEnabled,
    setSoundEnabled,
    isDarkMode,
    setDarkMode,
    uploadProgresses
  } = useP2PChat();

  const [inputText, setInputText] = useState('');
  const [replyTarget, setReplyTarget] = useState<Message | null>(null);
  const [showEmojiTray, setShowEmojiTray] = useState(false);
  const [showAttachTray, setShowAttachTray] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('smileys');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    actionLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const [showMoreActions, setShowMoreActions] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // References for closing menus on outside clicks
  const emojiTrayRef = useRef<HTMLDivElement | null>(null);
  const emojiButtonRef = useRef<HTMLButtonElement | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const plusButtonRef = useRef<HTMLButtonElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const settingsButtonRef = useRef<HTMLButtonElement | null>(null);

  // References for live camera feed
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Scroll to bottom on load or new message arrivals
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Adjust input row height dynamically as user types
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [inputText]);

  // Click outside to close any open trays or popups
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      
      if (showEmojiTray) {
        if (
          emojiTrayRef.current && !emojiTrayRef.current.contains(target) &&
          emojiButtonRef.current && !emojiButtonRef.current.contains(target)
        ) {
          setShowEmojiTray(false);
        }
      }
      
      if (showMoreActions) {
        if (
          actionMenuRef.current && !actionMenuRef.current.contains(target) &&
          plusButtonRef.current && !plusButtonRef.current.contains(target)
        ) {
          setShowMoreActions(false);
        }
      }

      if (showSettingsMenu) {
        if (
          settingsRef.current && !settingsRef.current.contains(target) &&
          settingsButtonRef.current && !settingsButtonRef.current.contains(target)
        ) {
          setShowSettingsMenu(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiTray, showMoreActions, showSettingsMenu]);

  // Handle direct camera actions
  const startCamera = async () => {
    playSound('message');
    try {
      setIsCameraActive(true);
      setTimeout(async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(err => console.warn("Video play error:", err));
          }
        } catch (err) {
          console.error("Camera direct access failure:", err);
          alert("Direct webcam access is restricted or unavailable. Opening native camera device instead.");
          setIsCameraActive(false);
          triggerCameraSelect();
        }
      }, 150);
    } catch (e) {
      console.warn(e);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], `camera_photo_${Date.now()}.png`, { type: 'image/png' });
            sendFileMessage(capturedFile, replyTarget);
            setReplyTarget(null);
            playSound('message');
          }
        }, 'image/png');
      }
      stopCamera();
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user || user.isMuted) return;

    sendChatMessage(inputText.trim(), replyTarget);
    setInputText('');
    setReplyTarget(null);
    setShowEmojiTray(false);
    
    // Reset typing indicator
    setTypingState(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    setTypingState(e.target.value.length > 0);
  };

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      sendFileMessage(file, replyTarget);
      setReplyTarget(null);
      setShowAttachTray(false);
    }
  };

  const triggerFileSelect = (acceptType: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptType;
      fileInputRef.current.click();
    }
  };

  const triggerCameraSelect = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const appendEmoji = (emoji: string) => {
    setInputText(prev => prev + emoji);
    playSound('message');
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleReplySelect = (msg: Message) => {
    setReplyTarget(msg);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 50);
  };

  // Drag and drop attachment file handlers in drop zone viewport
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      sendFileMessage(file, replyTarget);
      setReplyTarget(null);
    }
  };

  // Typing users formatting summary sentence
  const getTypingSummary = () => {
    const list = Object.values(typingUsers);
    if (list.length === 0) return '';
    if (list.length === 1) return `${list[0]} is typing...`;
    if (list.length === 2) return `${list[0]} and ${list[1]} are typing...`;
    return 'Several people are typing...';
  };

  const EMOJI_CATEGORIES = [
    {
      id: 'smileys',
      label: 'Smileys & Emotion',
      icon: '😀',
      emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😪', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🫣', '🤭', '🤫', '🤥', '😶', '😐', '😬', '🫠', '🙄', '😮', '😦', '😧', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕']
    },
    {
      id: 'people',
      label: 'People & Body',
      icon: '👋',
      emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '👂', '👃', '🧠', '👀', '👁️', '👅', '👄', '💋', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟']
    },
    {
      id: 'animals',
      label: 'Animals & Nature',
      icon: '🐶',
      emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🕷️', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🐠', '🐟', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🐘', '🐪', '🐫', '🦒', '🦘', '🐂', '🐄', '🐎', '🐖', '🐏', '🐐', '🦌', '🐕', '🐩', '🐓', '🦃', '🕊️', '🐇', '🦝', '🦨', '🦦', '🦥']
    },
    {
      id: 'food',
      label: 'Food & Drink',
      icon: '🍕',
      emojis: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥒', '🌽', '🥕', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨', '🥚', '🍳', '🥞', '🍔', '🍟', '🍕', '🍿', '🍩', '🍪', '🍰', '🍫', '🍬', '🍭', '🍮', '🍯', '🥛', '☕', '🍵', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤']
    },
    {
      id: 'activities',
      label: 'Activities & Celebration',
      icon: '⚽',
      emojis: ['🎉', '🎊', '🎈', '🎂', '🎀', '🎁', '🎇', '🎆', '🧨', '🧧', '🎃', '🎄', '🎅', '🪁', '🔮', '🧿', '🎮', '🕹️', '🎰', '🎲', '🧩', '🧸', '🎯', '🏈', '🏀', '⚽', '⚾', '🥎', '🎾', '🏐', '🏉', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎫', '🎸', '🎹', '🎺', '🎻', '🥁', '🎨']
    },
    {
      id: 'travel',
      label: 'Travel & Places',
      icon: '✈️',
      emojis: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚜', '🛵', '🏍️', '🚲', '🛴', '⛽', '🚨', '🚥', '🚦', '🚧', '🛑', '⛵', '🚤', '🛳️', '⛴️', '🚢', '✈️', '🛫', '🛬', '🚁', '🚀', '🛸', '⏰', '🧭', '⛰️', '🌋', '🏕️', '🏖️', '🏜️', '🏝️', '🏞️', '🏠', '🏡', '⛪', '🏰', '🕌', '🌈']
    },
    {
      id: 'objects',
      label: 'Objects & Symbols',
      icon: '💡',
      emojis: ['⌚', '📱', '📲', '💻', '💡', '🔦', '🏮', '🕯️', '🔌', '🔋', '💵', '🪙', '⚖️', '🛒', '📦', '🔑', '🔒', '🔨', '✉️', '📝', '📅', '📏', '💯', '✅', '❌', '⚠️', '🚫', '🏁', '🚩']
    }
  ];

  const EMOJI_KEYWORDS: Record<string, string[]> = {
    smile: ['😀', '😃', '😄', '😁', '😆', '😅', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋'],
    laugh: ['😂', '🤣', '😆', '😅'],
    sad: ['😞', '😔', '😟', '😕', '🙁', '☹️', '😢', '😭', '💔'],
    love: ['😍', '🥰', '😘', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💖', '💘', '💝', '💋'],
    thumbs: ['👍', '👎'],
    ok: ['👌', '👍', '✅'],
    fire: ['🔥'],
    rocket: ['🚀'],
    party: ['🎉', '🥳', '🎊', '🎈', '🍺', '🍻'],
    wink: ['😉', '😜', '🤪'],
    cool: ['😎', '💯'],
    angry: ['😡', '😠', '🤬'],
    shock: ['😱', '🤯', '😳', '⚡'],
    sleep: ['😴', '🥱', '💤'],
    cat: ['🐱', '🐈'],
    dog: ['🐶', '🐕', '🐩'],
    food: ['🍕', '🍔', '🍟', '🍏', '🍎', '🍌', '🥑', '🍩'],
    drink: ['☕', '🍻', '🍾', '🥤', '🥛'],
    car: ['🚗', '🚙', '🏎️', '🏍️'],
    money: ['💵', '🪙'],
    heart: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝'],
    clap: ['👏'],
    hello: ['👋'],
    highfive: ['🙌'],
    yes: ['✅', '👍', '👌'],
    no: ['❌', '👎', '🚫'],
    star: ['⭐', '🌟', '✨']
  };

  const getFilteredEmojis = () => {
    if (!emojiSearch.trim()) {
      const currentCat = EMOJI_CATEGORIES.find(c => c.id === selectedCategory);
      return currentCat ? currentCat.emojis : [];
    }
    const query = emojiSearch.toLowerCase().trim();
    const matches: string[] = [];
    Object.entries(EMOJI_KEYWORDS).forEach(([key, list]) => {
      if (key.includes(query) || query.includes(key)) {
        matches.push(...list);
      }
    });
    const uniqueMatches = Array.from(new Set(matches));
    if (uniqueMatches.length > 0) {
      return uniqueMatches;
    }
    // Simple fallback using first category matches
    return EMOJI_CATEGORIES[0].emojis.slice(0, 18);
  };

  return (
    <div 
      id="center-panel" 
      className="flex-1 h-full bg-[#0a0f1e] flex flex-col font-sans relative"
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      {/* Drag & drop helper overlay mask */}
      {dragActive && (
        <div className="absolute inset-0 bg-indigo-600/10 border-4 border-dashed border-[#6C63FF]/50 backdrop-blur-sm z-50 flex flex-col items-center justify-center pointer-events-none transition-all">
          <div className="bg-[#111625] border border-slate-800 p-6 rounded-3xl flex flex-col items-center space-y-3 shadow-2xl scale-100 animate-pulse">
            <Paperclip size={32} className="text-[#6C63FF]" />
            <h3 className="text-sm font-semibold text-white">Drop files to share directly</h3>
            <p className="text-[10px] text-slate-500 font-medium">Images up to 10MB • Videos up to 100MB</p>
          </div>
        </div>
      )}

      {/* Header element bar */}
      <div className="h-16 px-4 border-b border-[#1e2538] bg-[#111625]/85 flex items-center justify-between backdrop-blur-md z-20">
        
        {/* Toggle Left side participants drawer (mobile and tablet) */}
        <div className="flex items-center gap-2">
          <button
            id="btn-toggle-participants"
            onClick={onToggleLeft}
            className={`p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer ${
              isLeftOpen ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20' : ''
            }`}
            title="Toggle Participants Panel"
          >
            <Users size={18} />
          </button>

          <div className="flex flex-col text-left ml-1 max-w-[200px] sm:max-w-xs truncate">
            {roomName ? (
              <span className="text-sm font-bold text-white leading-none truncate">
                {roomName}
              </span>
            ) : (
              <span className="text-sm font-bold text-white leading-none truncate">
                Group Chat Room
              </span>
            )}
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-semibold text-slate-400 font-mono tracking-wider">
                ROOM CODE: {roomId}
              </span>
            </div>
          </div>
        </div>

        {/* Action controllers */}
        <div className="flex items-center gap-1.5 md:gap-2">
          {/* Collapsible right-hand Media gallery (always handy to toggle) */}
          <button
            id="btn-toggle-gallery-right"
            onClick={onToggleRight}
            className={`p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer ${
              isRightOpen ? 'bg-pink-500/15 text-pink-400 border border-pink-500/20' : ''
            }`}
            title="Toggle Shared Media Gallery"
          >
            <Images size={17} />
          </button>

          {/* Inline controllers on medium & larger displays only */}
          <div className="hidden md:flex items-center gap-2">
            {/* Theme Toggler Option */}
            <button
              id="btn-theme-switch"
              onClick={() => {
                playSound('message');
                setDarkMode(!isDarkMode);
              }}
              className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Sound Synthesizer toggler */}
            <button
              id="btn-sound-volume-toggle"
              onClick={() => {
                playSound('message');
                setSoundEnabled(!isSoundEnabled);
              }}
              className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex"
              title={isSoundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            >
              {isSoundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            {/* Destroy room/leave session triggers */}
            {user?.isAdmin ? (
              <button
                id="btn-admin-destroy-room"
                onClick={() => {
                  setConfirmDialog({
                    title: 'Close Room',
                    description: 'Are you sure you want to end this room for all participants? Epoxy logs and channels are destroyed immediately.',
                    actionLabel: 'End Room',
                    onConfirm: () => {
                      closeRoom();
                    }
                  });
                }}
                className="py-1.5 px-3 bg-red-600/15 hover:bg-red-600 border border-red-500/25 hover:border-red-500 text-red-500 hover:text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                title="Close Room"
              >
                <LogOut size={13} />
                <span>Close Room</span>
              </button>
            ) : (
              <button
                id="btn-guest-quit-room"
                onClick={() => {
                  setConfirmDialog({
                    title: 'Leave Room',
                    description: 'Are you sure you want to exit this group chat? Your channel indices are flushed on exit.',
                    actionLabel: 'Leave Room',
                    onConfirm: () => {
                      leaveRoom();
                    }
                  });
                }}
                className="py-1.5 px-3 bg-[#141928] hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                title="Leave Room"
              >
                <LogOut size={13} />
                <span>Leave Room</span>
              </button>
            )}
          </div>

          {/* Compact More Options dropdown (exclusively for mobile/tablet screens) */}
          <div className="relative md:hidden select-none">
            <button
              ref={settingsButtonRef}
              type="button"
              id="btn-mobile-more-settings"
              onClick={() => {
                playSound('message');
                setShowSettingsMenu(!showSettingsMenu);
              }}
              className={`p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex ${
                showSettingsMenu ? 'bg-slate-800 text-white' : ''
              }`}
              title="More System Actions"
            >
              <MoreVertical size={16} />
            </button>

            {showSettingsMenu && (
              <div 
                ref={settingsRef}
                className="absolute right-0 top-full mt-2 bg-[#111625] border border-slate-800 rounded-2xl shadow-2xl p-1.5 z-40 w-48 animate-in slide-in-from-top-2 duration-150 flex flex-col gap-0.5 text-left"
              >
                <button
                  type="button"
                  onClick={() => {
                    playSound('message');
                    setDarkMode(!isDarkMode);
                    setShowSettingsMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs text-left text-slate-300 hover:text-white hover:bg-slate-800/85 rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                >
                  {isDarkMode ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-indigo-400" />}
                  <span>{isDarkMode ? 'Switch to Light' : 'Switch to Dark'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSound('message');
                    setSoundEnabled(!isSoundEnabled);
                    setShowSettingsMenu(false);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs text-left text-slate-300 hover:text-white hover:bg-slate-800/85 rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                >
                  {isSoundEnabled ? <VolumeX size={14} className="text-red-400" /> : <Volume2 size={14} className="text-emerald-400" />}
                  <span>{isSoundEnabled ? 'Mute Sounds' : 'Unmute Sounds'}</span>
                </button>

                <div className="h-[1px] bg-slate-800/80 my-1 mx-1" />

                {user?.isAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      setConfirmDialog({
                        title: 'Close Room',
                        description: 'Are you sure you want to end this room for all participants? Epoxy logs and channels are destroyed immediately.',
                        actionLabel: 'End Room',
                        onConfirm: () => {
                          closeRoom();
                        }
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-left text-red-400 hover:text-white hover:bg-red-500/25 rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <LogOut size={14} />
                    <span>Close Room (Admin)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      setConfirmDialog({
                        title: 'Leave Room',
                        description: 'Are you sure you want to exit this group chat? Your channel indices are flushed on exit.',
                        actionLabel: 'Leave Room',
                        onConfirm: () => {
                          leaveRoom();
                        }
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-left text-slate-300 hover:text-white hover:bg-slate-800/85 rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <LogOut size={14} />
                    <span>Leave Room</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Viewport chat container */}
      <div 
        ref={scrollRef}
        id="scrollable-chats" 
        className="flex-1 overflow-y-auto py-4 space-y-1 relative"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 bg-[#6C63FF]/20 rounded-full blur-xl animate-pulse" />
              <div className="relative w-16 h-16 bg-slate-900 border border-slate-800 text-indigo-400 rounded-2xl flex items-center justify-center shadow-lg">
                <Sparkles size={24} />
              </div>
            </div>
            
            <div className="space-y-1.5 max-w-xs">
              <h3 className="text-white text-sm font-bold">Secure Channel Established</h3>
              <p className="text-slate-400 text-xs leading-normal">
                No active chat logs are stored inside servers or databases. All communication is WebRTC encrypted and local.
              </p>
            </div>
          </div>
        ) : (
          messages.map((item) => (
            <MessageBubble
              key={item.id}
              message={item}
              currentUserId={user?.id || ''}
              onReplySelect={handleReplySelect}
              onMediaExpand={onMediaExpand}
            />
          ))
        )}
      </div>

      {/* Media upload file chunk progress bars bar */}
      {Object.entries(uploadProgresses).map(([fileId, progress]) => (
        <div key={fileId} className="px-4 py-2 border-t border-[#1e2538] bg-[#111625]/40 flex items-center justify-between text-left gap-4 font-mono select-none">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold text-slate-400">TRANSMITTING ATTACHMENT...</span>
              <span className="text-[10px] text-indigo-400 font-bold">{progress}%</span>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
              <div 
                className="bg-indigo-500 h-full hover:brightness-110 transition-all duration-150" 
                style={{ width: `${progress}%` }} 
              />
            </div>
          </div>
        </div>
      ))}

      {/* Floating Indicators block */}
      <div className="px-5 text-left font-sans select-none">
        {getTypingSummary() && (
          <span className="text-[10.5px] font-medium text-indigo-400/85 animate-pulse bg-indigo-500/5 px-2.5 py-1 border border-indigo-500/10 rounded-full inline-block mb-2">
            {getTypingSummary()}
          </span>
        )}
      </div>

      {/* Floating Quick Action triggers layout */}
      <div className="px-4 pb-4 bg-transparent z-10">
        
        {/* Attachment & Emoji Trays popup menu layout */}
        <div className="relative">
          {/* Popover Emoji list (Gboard categories styled) */}
          {showEmojiTray && (
            <div 
              ref={emojiTrayRef}
              className="absolute bottom-full mb-3 left-0 bg-[#111625]/95 backdrop-blur-md border border-slate-800 p-3 rounded-2xl shadow-2xl flex flex-col w-[300px] sm:w-[360px] animate-in slide-in-from-bottom-2 duration-150 z-30"
            >
              {/* Emoji Search */}
              <div className="mb-2">
                <input
                  type="text"
                  placeholder="Search emojis..."
                  value={emojiSearch}
                  onChange={(e) => setEmojiSearch(e.target.value)}
                  className="w-full bg-[#181f33] border border-slate-800 text-white placeholder-slate-500 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Categories Tab Bar */}
              <div className="flex items-center gap-1 border-b border-slate-800/80 pb-2 mb-2 overflow-x-auto scrollbar-none select-none">
                {EMOJI_CATEGORIES.map(category => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(category.id);
                      setEmojiSearch('');
                    }}
                    className={`px-2 py-1.5 rounded-lg text-sm transition-all focus:outline-none flex items-center justify-center shrink-0 cursor-pointer ${
                      selectedCategory === category.id && !emojiSearch
                        ? 'bg-[#6C63FF]/20 text-white font-medium border border-[#6C63FF]/30'
                        : 'hover:bg-slate-800/60 text-slate-400'
                    }`}
                    title={category.label}
                  >
                    <span>{category.icon}</span>
                  </button>
                ))}
              </div>

              {/* Emoji list Grid */}
              <div className="overflow-y-auto pr-1 flex-1 grid grid-cols-7 sm:grid-cols-9 gap-1 max-h-[160px] select-none">
                {getFilteredEmojis().map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => appendEmoji(emoji)}
                    className="text-xl hover:scale-125 active:scale-95 transition-all p-1.5 cursor-pointer hover:bg-slate-800/40 rounded-lg flex items-center justify-center h-8 w-8"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Input Bar Card wrapper formatting */}
        <form 
          onSubmit={handleSend}
          className="bg-[#111625] border border-[#1e2538] hover:border-slate-800 focus-within:border-indigo-500/50 rounded-2xl shadow-xl p-2 transition-all relative"
        >
          {/* Reply Bar nested strip inside input card */}
          {replyTarget && (
            <div className="mx-2 mb-2 p-2 bg-black/25 rounded-xl border-l-4 border-[#6C63FF] text-left flex items-center justify-between text-xs animate-in slide-in-from-top-1.5 duration-150">
              <div className="flex flex-col truncate max-w-[85%]">
                <span className="font-semibold text-slate-300 transform-none text-[10px]">
                  Replying to {replyTarget.senderName}
                </span>
                <span className="text-slate-500 truncate mt-0.5">
                  {replyTarget.type === 'chat' ? replyTarget.content : `Shared ${replyTarget.type === 'image' ? 'Image' : 'Video'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-slate-500 hover:text-white p-1 rounded-full cursor-pointer flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Actual Actions buttons bar */}
          <div className="flex items-end gap-1.5">
            
            {/* Left attachment + emoji button */}
            <div className="flex items-center gap-0.5 mb-1 bg-[#141928] rounded-xl border border-slate-800 p-1 relative select-none">
              <button
                ref={plusButtonRef}
                type="button"
                id="btn-plus-actions-trigger"
                onClick={() => {
                  playSound('message');
                  setShowMoreActions(!showMoreActions);
                }}
                className={`p-2 hover:bg-slate-800 rounded-lg transition-all transform cursor-pointer flex items-center justify-center ${
                  showMoreActions ? 'text-indigo-400 rotate-45 scale-110 bg-[#6C63FF]/10' : 'text-slate-400 hover:text-white'
                }`}
                title="More Actions"
              >
                <Plus size={16} />
              </button>

              {/* Collapsed actions Menu popover */}
              {showMoreActions && (
                <div 
                  ref={actionMenuRef}
                  className="absolute bottom-full mb-3 left-0 bg-[#111625]/95 backdrop-blur-md border border-slate-800 rounded-2xl shadow-2xl p-1.5 z-40 w-48 animate-in slide-in-from-bottom-2 duration-150 text-left flex flex-col gap-0.5"
                >
                  <button
                    type="button"
                    ref={emojiButtonRef}
                    onClick={() => {
                      playSound('message');
                      setShowMoreActions(false);
                      setShowEmojiTray(true);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-850 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <div className="p-1 bg-amber-500/10 text-amber-500 rounded-lg">
                      <Smile size={14} />
                    </div>
                    <span>Emoji Keyboard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreActions(false);
                      triggerFileSelect('image/*');
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-850 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <div className="p-1 bg-indigo-500/10 text-indigo-400 rounded-lg">
                      <Images size={14} />
                    </div>
                    <span>Share Image File</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreActions(false);
                      triggerFileSelect('video/*');
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-850 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <div className="p-1 bg-pink-500/10 text-pink-400 rounded-lg">
                      <FileVideo size={14} />
                    </div>
                    <span>Share Video File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreActions(false);
                      startCamera();
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-850 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <div className="p-1 bg-emerald-500/10 text-emerald-400 rounded-lg">
                      <Camera size={14} />
                    </div>
                    <span>Capture Photo (Webcam)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Input field */}
            <div className="flex-1 min-w-0">
              <textarea
                ref={textareaRef}
                required
                id="chat-textarea-input"
                rows={1}
                placeholder={user?.isMuted ? 'You have been muted by Admin' : 'Type a secure message...'}
                disabled={user?.isMuted}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                className="w-full bg-transparent text-white placeholder-slate-600 focus:outline-none text-sm leading-relaxed tracking-wide py-2.5 px-3 border-none resize-none overflow-y-auto block select-text font-normal disabled:opacity-40"
              />
            </div>

            {/* Sending triggers button */}
            <button
              type="submit"
              id="btn-chat-send"
              disabled={user?.isMuted || !inputText.trim()}
              className="p-3 bg-gradient-to-tr from-[#6C63FF] to-[#8c52ff] hover:from-[#5c54ff] hover:to-[#7c3eff] disabled:opacity-35 text-white rounded-xl shadow-lg transition-all focus:outline-none select-none cursor-pointer mb-1 shrink-0 flex items-center justify-center"
            >
              <Send size={15} />
            </button>
          </div>
        </form>
      </div>

      {/* Sleek Camera Viewfinder Modal */}
      {isCameraActive && (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4 backdrop-blur-md select-none animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-[#0e1322] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative flex flex-col scale-100 animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-slate-850 flex items-center justify-between">
              <h3 className="text-xs font-bold text-white flex items-center gap-2">
                <Camera className="text-emerald-400 animate-pulse animate-duration-1000" size={16} />
                Live Camera Capture
              </h3>
              <button
                type="button"
                onClick={stopCamera}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>
            
            {/* Camera viewport body */}
            <div className="relative bg-black aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover transform -scale-x-100"
              />
              <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 rounded-md text-[9px] text-emerald-400 font-mono tracking-wider flex items-center gap-1.5 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                LIVE VIEWPORT
              </div>
            </div>

            {/* Shutter actions */}
            <div className="p-5 flex items-center justify-between bg-[#111625] border-t border-slate-850">
              <button
                type="button"
                onClick={stopCamera}
                className="py-2 px-4 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 text-xs rounded-xl transition-all font-semibold cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={capturePhoto}
                className="w-14 h-14 rounded-full bg-white border-4 border-slate-850 hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center justify-center cursor-pointer"
                title="Snap Photo"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#6C63FF] to-[#8c52ff]" />
              </button>
              
              {/* Dummy spacing element to match justification */}
              <div className="w-[66px] hidden sm:block" />
            </div>
          </div>
        </div>
      )}

      {/* Hidden file selector node fields */}
      <input
        ref={fileInputRef}
        type="file"
        id="hidden-medias-input"
        className="hidden"
        onChange={handleSelectFile}
      />

      <input
        ref={cameraInputRef}
        type="file"
        id="hidden-camera-input"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleSelectFile}
      />

      {/* Sleek Custom Confirm Modal dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-xs select-none">
          <div className="w-full max-w-sm bg-[#111625] border border-slate-300 dark:border-slate-800 rounded-3xl p-6 shadow-2xl scale-100 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="text-red-500" size={18} />
              {confirmDialog.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="flex gap-2.5 mt-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  playSound('message');
                  setConfirmDialog(null);
                }}
                className="w-1/2 py-2 border border-slate-300 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl transition-all cursor-pointer"
              >
                No, Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('message');
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="w-1/2 py-2 bg-gradient-to-tr from-red-650 to-red-500 hover:from-red-600 hover:to-red-400 text-white rounded-xl shadow-md transition-all cursor-pointer"
              >
                {confirmDialog.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
