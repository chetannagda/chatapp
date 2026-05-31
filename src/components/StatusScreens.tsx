/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useP2PChat } from '../context/P2PChatContext';
import { motion } from 'motion/react';
import { ShieldAlert, AlertCircle, Sparkles, Home, DoorOpen } from 'lucide-react';
import { playSound } from '../utils/audio';

export default function StatusScreens() {
  const { connectionStatus, errorMsg, leaveRoom } = useP2PChat();

  const handleReturn = () => {
    playSound('message');
    leaveRoom();
  };

  const getScreenDetails = () => {
    switch (connectionStatus) {
      case 'rejected':
        return {
          icon: <ShieldAlert size={42} className="text-red-400" />,
          title: 'Request Denied',
          badge: 'ADMISSION REJECTED',
          badgeColor: 'bg-red-500/10 border-red-500/20 text-red-400',
          desc: errorMsg || 'The room Admin declined your request to join this group chat.',
        };
      case 'kicked':
        return {
          icon: <DoorOpen size={42} className="text-orange-400" />,
          title: 'Removed from Room',
          badge: 'DISCONNECTED',
          badgeColor: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
          desc: 'You were removed from the room by the Admin. All session key logs and channels have been flushed.',
        };
      case 'ended':
        return {
          icon: <AlertCircle size={42} className="text-indigo-400" />,
          title: 'Room Terminated',
          badge: 'SESSION ENDED',
          badgeColor: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
          desc: 'The Administrator closed this room. The ephemeral chat history has been securely destroyed.',
        };
      default:
        return {
          icon: <ShieldAlert size={42} className="text-slate-400" />,
          title: 'Connection Interrupted',
          badge: 'ERROR',
          badgeColor: 'bg-slate-500/10 border-slate-500/20 text-slate-400',
          desc: errorMsg || 'An unexpected connection failure occurred on the WebRTC data layer.',
        };
    }
  };

  const info = getScreenDetails();

  return (
    <div id="status-screen" className="min-h-screen bg-[#05070f] flex flex-col items-center justify-center p-4 text-white font-sans relative overflow-hidden">
      {/* Soft background textures */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-[#111625]/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center flex flex-col items-center space-y-6"
        >
          {/* Centered Graphic Ring */}
          <div className="w-20 h-20 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center shadow-inner relative">
            {info.icon}
          </div>

          <div className="space-y-4 w-full">
            <span className={`inline-flex px-3 py-1 border font-mono font-bold text-[10px] tracking-wider rounded-full ${info.badgeColor}`}>
              {info.badge}
            </span>

            <h2 className="text-2xl font-bold tracking-tight text-white font-sans">
              {info.title}
            </h2>

            <p className="text-slate-400 text-sm leading-relaxed antialiased">
              {info.desc}
            </p>
          </div>

          <hr className="w-full border-slate-800" />

          {/* Home triggers */}
          <button
            id="btn-status-home"
            onClick={handleReturn}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl font-semibold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/55 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <Home size={16} />
            Return to Home Screen
          </button>
        </motion.div>
      </div>

      <div className="absolute bottom-4 text-slate-800 text-[10px] uppercase font-mono tracking-wider select-none">
        Null-State Ephemeral Shell
      </div>
    </div>
  );
}
