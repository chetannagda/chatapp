/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useP2PChat } from '../context/P2PChatContext';
import { motion } from 'motion/react';
import { Loader2, LogOut, MessageSquareDashed } from 'lucide-react';
import { playSound } from '../utils/audio';

export default function WaitingScreen() {
  const { roomId, user, leaveRoom } = useP2PChat();

  const handleCancel = () => {
    playSound('alert');
    leaveRoom();
  };

  return (
    <div id="waiting-screen" className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white font-sans relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-[#6C63FF]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm flex flex-col items-center text-center z-10 relative">
        {/* Pulsing Visual radar */}
        <div className="relative w-28 h-28 flex items-center justify-center mb-8">
          <motion.div
            animate={{
              scale: [1, 2.2],
              opacity: [0.4, 0],
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className="absolute inset-0 bg-[#6C63FF]/30 rounded-full"
          />
          <motion.div
            animate={{
              scale: [1, 1.6],
              opacity: [0.3, 0],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: 'easeOut',
              delay: 0.7,
            }}
            className="absolute inset-0 bg-pink-500/25 rounded-full"
          />
          <div className="relative w-16 h-16 bg-[#111625] border border-slate-800 rounded-full flex items-center justify-center shadow-xl">
            <MessageSquareDashed size={24} className="text-indigo-400" />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs rounded-full font-mono font-semibold tracking-wider">
            ROOM CODE: {roomId}
          </div>

          <h2 className="text-xl font-bold tracking-tight text-white">
            Waiting for Admin Approval...
          </h2>
          
          <p className="text-slate-400 text-sm max-w-xs leading-relaxed">
            Hi <span className="text-pink-400 font-semibold">{user?.name}</span>, your request was sent. The room moderator has been notified to let you in.
          </p>

          <div className="flex items-center justify-center gap-2 text-xs text-indigo-400/70 py-4 font-medium">
            <Loader2 size={14} className="animate-spin" />
            <span>Connecting direct data link...</span>
          </div>

          <div className="pt-2">
            <button
              id="btn-cancel-waiting"
              onClick={handleCancel}
              className="px-6 py-2.5 border border-slate-800 rounded-xl hover:bg-white/5 font-semibold text-xs text-slate-400 hover:text-white transition-all duration-200 cursor-pointer flex items-center gap-2 mx-auto"
            >
              <LogOut size={14} />
              Cancel & Leave
            </button>
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-4 text-slate-600 text-[10px] uppercase tracking-wider select-none font-mono">
        Handshake Pending
      </div>
    </div>
  );
}
