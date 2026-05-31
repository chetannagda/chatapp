/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useP2PChat } from '../../context/P2PChatContext';
import { 
  Users, 
  Crown, 
  MicOff, 
  MoreVertical, 
  UserMinus, 
  Mic, 
  ShieldAlert, 
  Copy, 
  Check, 
  Share2,
  VolumeX
} from 'lucide-react';
import { playSound } from '../../utils/audio';

export default function LeftPanel() {
  const { 
    roomId, 
    user, 
    members, 
    kickUser, 
    muteUser, 
    transferAdmin 
  } = useP2PChat();

  const [activeMenuUserId, setActiveMenuUserId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    actionLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close context menu on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuUserId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleCopyLink = () => {
    if (!roomId) return;
    
    // Copy invite text
    const inviteText = `Join my direct P2P Group Chat! Room ID: ${roomId}\nLink: ${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(inviteText);
    
    setCopied(true);
    playSound('message');
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleUserMenu = (targetId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setActiveMenuUserId(activeMenuUserId === targetId ? null : targetId);
  };

  const handleMuteToggle = (memberId: string, currentMuteState: boolean) => {
    muteUser(memberId, !currentMuteState);
    setActiveMenuUserId(null);
    playSound('notification');
  };

  const handleKick = (memberId: string) => {
    setConfirmDialog({
      title: 'Remove Participant',
      description: 'Are you sure you want to remove this participant? They will be kicked out of the chat instantly.',
      actionLabel: 'Kick User',
      onConfirm: () => {
        kickUser(memberId);
        setActiveMenuUserId(null);
        playSound('alert');
      }
    });
  };

  const handlePromote = (memberId: string) => {
    setConfirmDialog({
      title: 'Transfer Admin Privilege',
      description: 'Are you sure you want to transfer your Admin privileges to this user? This cannot be undone and you will lose admin capability.',
      actionLabel: 'Transfer',
      onConfirm: () => {
        transferAdmin(memberId);
        setActiveMenuUserId(null);
        playSound('notification');
      }
    });
  };

  return (
    <div id="left-panel" className="w-full h-full bg-[#111625] border-r border-[#1e2538] flex flex-col font-sans">
      {/* Upper header section */}
      <div className="p-4 border-b border-[#1e2538] space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-[#6C63FF]/15 text-indigo-400 rounded-lg">
              <Users size={16} />
            </span>
            <span className="font-semibold text-xs uppercase tracking-wider text-slate-400">
              Participants
            </span>
          </div>
          <span className="px-2.5 py-0.5 bg-slate-800 text-[10px] text-indigo-300 rounded-full font-bold">
            {members.length} {members.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        {/* Room code display */}
        <div className="bg-[#05070f] border border-[#1e2538] rounded-xl p-3.5 flex items-center justify-between transition-all">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-semibold font-mono tracking-wider block">
              ROOM CODE
            </span>
            <span className="text-xl font-bold text-white tracking-widest font-mono">
              {roomId}
            </span>
          </div>

          <button
            id="btn-copy-room-id"
            onClick={handleCopyLink}
            className="p-2.5 bg-[#141928] border border-[#1e2538] hover:bg-[#1e2538] hover:border-indigo-500/20 rounded-lg text-slate-400 hover:text-indigo-400 transition-all cursor-pointer relative"
          >
            {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
          </button>
        </div>

        {/* Invite buttons */}
        <button
          id="btn-invite-participants"
          onClick={handleCopyLink}
          className="w-full py-2.5 bg-[#6C63FF]/10 hover:bg-[#6C63FF]/20 text-indigo-300 border border-[#6C63FF]/20 hover:border-[#6C63FF]/30 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Share2 size={12} />
          Copy Share Invite Link
        </button>
      </div>

      {/* Participants Directory List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {members.map((member) => {
          const isMeId = user?.id === member.id;
          const initials = member.name.slice(0, 2).toUpperCase();

          return (
            <div
              key={member.id}
              className={`flex items-center justify-between p-2.5 rounded-xl transition-all ${
                isMeId ? 'bg-[#1e2538]/30 border border-[#1e2538]' : 'hover:bg-[#1e2538]/20 group'
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Custom Avatar initials */}
                <div 
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-md transition-all border border-black/10"
                  style={{ backgroundColor: member.color, color: '#030712' }}
                >
                  {initials}
                </div>

                <div className="space-y-0.5">
                  <span className="text-sm font-medium flex items-center gap-1 text-slate-100 max-w-[120px] truncate">
                    {member.name}
                    {isMeId && <span className="text-[9px] text-indigo-400 bg-indigo-500/10 px-1 py-0.25 rounded font-mono font-medium">(You)</span>}
                  </span>
                  
                  {/* Status Indicator Bar */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                    <span className="text-[10px] text-slate-500 font-medium">Online</span>
                  </div>
                </div>
              </div>

              {/* Status & Options badge list */}
              <div className="flex items-center gap-1 relative font-mono">
                {member.isAdmin && (
                  <span title="Owner Crown" className="p-1 bg-amber-500/10 text-amber-500 rounded-lg" id={`admin-crown-${member.id}`}>
                    <Crown size={12} />
                  </span>
                )}
                {member.isMuted && (
                  <span title="Muted by Moderator" className="p-1 bg-red-500/10 text-red-500 rounded-lg" id={`muted-badge-${member.id}`}>
                    <MicOff size={11} />
                  </span>
                )}

                {/* Administration option drop menu triggers */}
                {user?.isAdmin && !isMeId && (
                  <div className="relative">
                    <button
                      id={`btn-moderation-menu-${member.id}`}
                      onClick={(e) => toggleUserMenu(member.id, e)}
                      className="p-1 text-slate-500 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <MoreVertical size={14} />
                    </button>

                    {activeMenuUserId === member.id && (
                      <div
                        ref={menuRef}
                        className="absolute right-0 mt-1 w-44 bg-[#141928] border border-slate-800 rounded-xl shadow-2xl p-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                      >
                        {/* Mute option */}
                        <button
                          type="button"
                          id={`btn-toggle-mute-${member.id}`}
                          onClick={() => handleMuteToggle(member.id, member.isMuted)}
                          className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-[#6C63FF]/20 rounded-lg flex items-center gap-2 cursor-pointer"
                        >
                          {member.isMuted ? <Mic size={13} className="text-emerald-400" /> : <MicOff size={13} className="text-red-400" />}
                          {member.isMuted ? 'Unmute User' : 'Mute User'}
                        </button>

                        {/* Promote Admin option */}
                        <button
                          type="button"
                          id={`btn-promote-${member.id}`}
                          onClick={() => handlePromote(member.id)}
                          className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-[#6C63FF]/20 rounded-lg flex items-center gap-2 cursor-pointer"
                        >
                          <Crown size={13} className="text-amber-500" />
                          Transfer Admin
                        </button>

                        <hr className="border-slate-800 my-1" />

                        {/* Kick option */}
                        <button
                          type="button"
                          id={`btn-kick-${member.id}`}
                          onClick={() => handleKick(member.id)}
                          className="w-full text-left px-3 py-2 text-xs text-red-400 hover:text-white hover:bg-red-500/20 rounded-lg flex items-center gap-2 cursor-pointer"
                        >
                          <UserMinus size={13} />
                          Kick Member
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty space filler check */}
      <div className="p-4 border-t border-[#1e2538] text-[10px] text-slate-600 flex items-center justify-between font-mono">
        <span>Session-Isolated</span>
        <span>v1.0.0</span>
      </div>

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
