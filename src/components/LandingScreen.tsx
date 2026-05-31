/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useP2PChat } from '../context/P2PChatContext';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Video, MessageCircle, Shield, Volume2, VolumeX, Moon, Sun, Loader2, Clipboard } from 'lucide-react';
import { playSound } from '../utils/audio';

export default function LandingScreen() {
  const { 
    createRoom, 
    joinRoom, 
    isDarkMode, 
    setDarkMode, 
    isSoundEnabled, 
    setSoundEnabled, 
    connectionStatus,
    errorMsg,
    clearError
  } = useP2PChat();

  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [userName, setUserName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [roomNameInput, setRoomNameInput] = useState('');

  const handlePasteCode = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const code = text.replace(/\D/g, '').slice(0, 6);
      if (code) {
        setRoomInput(code);
        playSound('message');
      }
    } catch (err) {
      console.warn('Clipboard paste blocked or unsupported:', err);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;
    createRoom(userName.trim(), roomNameInput.trim() || undefined);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !roomInput.trim()) return;
    joinRoom(roomInput.trim(), userName.trim());
  };

  const changeMode = (newMode: 'menu' | 'create' | 'join') => {
    playSound('message');
    setMode(newMode);
    clearError();
  };

  return (
    <div id="landing-container" className="min-h-screen bg-radial from-[#0a0f1e] via-[#05070f] to-stone-950 flex flex-col items-center justify-center p-4 text-white font-sans relative overflow-hidden selection:bg-indigo-500/35 selection:text-white">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Floating System Bar */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-white/5 border border-white/10 p-2 rounded-full backdrop-blur-md z-15">
        <button
          onClick={() => {
            playSound('message');
            setSoundEnabled(!isSoundEnabled);
          }}
          className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white"
          title={isSoundEnabled ? 'Mute Sounds' : 'Unmute Sounds'}
        >
          {isSoundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          onClick={() => {
            playSound('message');
            setDarkMode(!isDarkMode);
          }}
          className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white"
          title="Toggle Theme"
        >
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="w-full max-w-md z-10 flex flex-col items-center">
        {/* Logo / Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center text-center mb-8"
        >
          <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 via-[#6C63FF] to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4 ring-4 ring-indigo-500/10">
            <MessageCircle size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-pink-200 bg-clip-text text-transparent font-sans">
            P2P Group Chat
          </h1>
          <p className="text-slate-400 text-sm mt-2 max-w-xs font-sans">
            Ephemeral, session-based group chat rooms with zero server retention. WebRTC secure.
          </p>
        </motion.div>

        {/* Action Panel Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-[#111625]/80 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl relative"
        >
          {errorMsg && (
            <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-start gap-2.5">
              <Shield size={16} className="mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'menu' && (
            <div className="flex flex-col gap-4">
              <button
                id="btn-nav-create"
                onClick={() => changeMode('create')}
                className="group relative flex items-center justify-between p-5 bg-gradient-to-r from-indigo-600/15 to-indigo-500/5 hover:from-indigo-600/25 hover:to-indigo-500/10 border border-indigo-500/20 hover:border-indigo-500/30 rounded-2xl text-left cursor-pointer transition-all hover:-translate-y-0.5 duration-200"
              >
                <div>
                  <h3 className="font-semibold text-white group-hover:text-indigo-400 transition-colors">Create a Room</h3>
                  <p className="text-xs text-slate-400 mt-1">Setup room code, invite friends and host admin control</p>
                </div>
                <div className="p-2.5 bg-[#6C63FF]/20 rounded-xl group-hover:bg-[#6C63FF]/30 transition-colors text-indigo-400">
                  <Sparkles size={18} />
                </div>
              </button>

              <button
                id="btn-nav-join"
                onClick={() => changeMode('join')}
                className="group relative flex items-center justify-between p-5 bg-gradient-to-r from-pink-500/10 to-pink-500/5 hover:from-pink-500/20 hover:to-pink-500/10 border border-pink-500/20 hover:border-pink-500/30 rounded-2xl text-left cursor-pointer transition-all hover:-translate-y-0.5 duration-200"
              >
                <div>
                  <h3 className="font-semibold text-white group-hover:text-pink-400 transition-colors">Join Room</h3>
                  <p className="text-xs text-slate-400 mt-1">Input a 4-digit room code to join an active session</p>
                </div>
                <div className="p-2.5 bg-pink-500/20 rounded-xl group-hover:bg-pink-500/30 transition-colors text-pink-400">
                  <ArrowRight size={18} />
                </div>
              </button>
            </div>
          )}

          {mode === 'create' && (
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Your Display Name
                </label>
                <input
                  id="create-username"
                  type="text"
                  required
                  placeholder="e.g., Katherine"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value.slice(0, 16))}
                  className="w-full bg-[#111625] border border-slate-800 text-white placeholder-slate-600 px-4 py-3 rounded-xl focus:outline-none focus:border-indigo-500 text-sm focus:ring-1 focus:ring-indigo-500 transition-all"
                  maxLength={16}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Room Name <span className="text-slate-500 text-[10px] lowercase italic">(Optional)</span>
                </label>
                <input
                  id="create-roominput-name"
                  type="text"
                  placeholder="e.g., Katherine's Lounge"
                  value={roomNameInput}
                  onChange={(e) => setRoomNameInput(e.target.value.slice(0, 24))}
                  className="w-full bg-[#111625] border border-slate-800 text-white placeholder-slate-600 px-4 py-3 rounded-xl focus:outline-none focus:border-indigo-500 text-sm focus:ring-1 focus:ring-indigo-500 transition-all"
                  maxLength={24}
                />
              </div>

              <div className="flex gap-2.5 mt-2">
                <button
                  type="button"
                  id="btn-back-create"
                  onClick={() => changeMode('menu')}
                  className="w-1/3 py-3 border border-slate-800 rounded-xl hover:bg-white/5 font-medium text-sm text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  id="btn-submit-create"
                  disabled={connectionStatus === 'linking' || !userName.trim()}
                  className="w-2/3 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 rounded-xl text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/25 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
                >
                  {connectionStatus === 'linking' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Room'
                  )}
                </button>
              </div>
            </form>
          )}

          {mode === 'join' && (
            <form onSubmit={handleJoin} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Room ID (4 digits)
                </label>
                <div className="relative flex items-center">
                  <input
                    id="join-room-id"
                    type="text"
                    required
                    placeholder="e.g., 5430"
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full bg-[#111625] border border-slate-800 text-white placeholder-slate-600 pl-4 pr-18 py-3 rounded-xl focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 font-mono text-center tracking-widest text-lg transition-all"
                    maxLength={6}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handlePasteCode}
                    className="absolute right-2.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 hover:text-white rounded-lg transition-colors font-medium flex items-center gap-1 cursor-pointer select-none"
                    title="Paste from clipboard"
                  >
                    <Clipboard size={12} />
                    <span>Paste</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Your Display Name
                </label>
                <input
                  id="join-username"
                  type="text"
                  required
                  placeholder="e.g., Frank"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value.slice(0, 16))}
                  className="w-full bg-[#111625] border border-slate-800 text-white placeholder-slate-600 px-4 py-3 rounded-xl focus:outline-none focus:border-pink-500 text-sm focus:ring-1 focus:ring-pink-500 transition-all animate-none"
                  maxLength={16}
                />
              </div>

              <div className="flex gap-2.5 mt-2">
                <button
                  type="button"
                  id="btn-back-join"
                  onClick={() => changeMode('menu')}
                  className="w-1/3 py-3 border border-slate-800 rounded-xl hover:bg-white/5 font-medium text-sm text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  id="btn-submit-join"
                  disabled={connectionStatus === 'linking' || !userName.trim() || !roomInput.trim()}
                  className="w-2/3 py-3 bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 rounded-xl text-white font-semibold text-sm transition-all shadow-lg shadow-pink-600/25 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2"
                >
                  {connectionStatus === 'linking' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    'Request to Join'
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>

      {/* Decorative credit margins footer (humble, compliant with Design guidelines) */}
      <div className="absolute bottom-4 text-center text-slate-600 text-xs tracking-wide select-none">
        Secure, direct data transfer • Ephemeral Sessions
      </div>
    </div>
  );
}
