/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useP2PChat } from '../context/P2PChatContext';
import LeftPanel from './chat/LeftPanel';
import CenterPanel from './chat/CenterPanel';
import RightPanel from './chat/RightPanel';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Users, 
  Images, 
  X, 
  Download, 
  ShieldCheck, 
  ShieldX, 
  Check, 
  Loader2,
  CalendarDays,
  UserCheck
} from 'lucide-react';
import { playSound } from '../utils/audio';

export default function Dashboard() {
  const { 
    joinRequests, 
    approveRequest, 
    denyRequest, 
    messages, 
    user,
    activeTab,
    setActiveTab
  } = useP2PChat();

  // Fullscreen lightbox state
  const [lightbox, setLightbox] = useState<{
    isOpen: boolean;
    url: string;
    type: 'image' | 'video';
    senderName: string;
    fileName: string;
  }>({
    isOpen: false,
    url: '',
    type: 'image',
    senderName: '',
    fileName: ''
  });

  // Sidebar visibility defaults for different screens
  const [isLeftOpen, setIsLeftOpen] = useState(true);
  const [isRightOpen, setIsRightOpen] = useState(false);
  const [screenSize, setScreenSize] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');

  // React to screen size alterations dynamically
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setScreenSize('mobile');
        setIsLeftOpen(false);
        setIsRightOpen(false);
      } else if (width < 1024) {
        setScreenSize('tablet');
        setIsLeftOpen(false); // Hidden behind drawer on tablets
        setIsRightOpen(false);
      } else {
        setScreenSize('desktop');
        setIsLeftOpen(true);
        setIsRightOpen(true); // Open by default on wide monitors
      }
    };

    handleResize(); // trigger initial checks
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync active Mobile top panels with the context activeTab state as well
  useEffect(() => {
    if (screenSize === 'mobile') {
      if (activeTab === 'chat') {
        setIsLeftOpen(false);
        setIsRightOpen(false);
      } else if (activeTab === 'participants') {
        setIsLeftOpen(true);
        setIsRightOpen(false);
      } else if (activeTab === 'media') {
        setIsLeftOpen(false);
        setIsRightOpen(true);
      }
    }
  }, [activeTab, screenSize]);

  const handleMediaExpand = (url: string, type: 'image' | 'video', senderName: string, fileName: string) => {
    playSound('message');
    setLightbox({
      isOpen: true,
      url,
      type,
      senderName,
      fileName
    });
  };

  const handleCloseLightbox = () => {
    playSound('message');
    setLightbox(prev => ({ ...prev, isOpen: false }));
  };

  const downloadMedia = () => {
    playSound('message');
    const a = document.createElement('a');
    a.href = lightbox.url;
    a.download = lightbox.fileName || 'shared-media';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const formatRequestTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  return (
    <div id="dashboard-root" className="h-[100dvh] max-h-[100dvh] min-h-[100dvh] flex flex-col bg-[#05070f] text-slate-100 overflow-hidden font-sans relative select-none">
      
      {/* Top Segmented Control Switcher for Mobile */}
      {screenSize === 'mobile' && (
        <div id="mobile-top-tabs" className="h-[52px] border-b border-[#1e2538] bg-[#111625]/90 backdrop-blur-md flex items-center justify-between px-4 z-40 shrink-0 select-none">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-widest font-mono bg-indigo-500/10 text-indigo-400 p-1 px-2 rounded-lg border border-indigo-500/20">
              meshChat
            </span>
          </div>
          <div className="flex bg-[#05070f] border border-slate-800 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => { playSound('message'); setActiveTab('chat'); }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'chat' 
                  ? 'bg-[#6C63FF] text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => { playSound('message'); setActiveTab('participants'); }}
              className={`px-3 py-1.5 text-xs font-semibold relative rounded-lg transition-all cursor-pointer ${
                activeTab === 'participants' 
                  ? 'bg-[#6C63FF] text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Members</span>
              {user?.isAdmin && joinRequests.length > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              )}
            </button>
            <button
              type="button"
              onClick={() => { playSound('message'); setActiveTab('media'); }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'media' 
                  ? 'bg-[#6C63FF] text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Media
            </button>
          </div>
        </div>
      )}
      
      {/* Upper content dashboard wrapper */}
      <div className="flex-1 flex w-full min-h-0 relative overflow-hidden">
        
        {/* Left Participants panel drawer overlay */}
        <AnimatePresence mode="wait">
          {(isLeftOpen && screenSize !== 'mobile') && (
            <motion.div
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className={`w-72 h-full shrink-0 z-30 ${
                screenSize === 'tablet' ? 'absolute left-0 top-0 shadow-2xl' : 'relative'
              }`}
            >
              <LeftPanel />
            </motion.div>
          )}
        </AnimatePresence>
 
        {/* Swipe backdrop layer for Tablet drawer closure */}
        {screenSize === 'tablet' && isLeftOpen && (
          <div 
            onClick={() => setIsLeftOpen(false)}
            className="absolute inset-0 bg-black/45 z-25 backdrop-blur-xs cursor-pointer"
          />
        )}
 
        {/* Left Participants full view panel for MOBILE (renders full screen) */}
        {screenSize === 'mobile' && activeTab === 'participants' && (
          <div className="absolute inset-x-0 top-0 bottom-0 z-30 w-full bg-[#111625] pt-0">
            <LeftPanel />
          </div>
        )}
 
        {/* Central secure thread chat stream panel */}
        {/* Rendered only if mobile current active tab is chat, or in wider viewports */}
        {(screenSize !== 'mobile' || activeTab === 'chat') && (
          <div className="flex-1 min-h-0 min-w-0 bg-[#0a0f1e] text-slate-100 relative">
            <CenterPanel
              onToggleLeft={() => {
                playSound('message');
                if (screenSize === 'mobile') {
                  setActiveTab(activeTab === 'participants' ? 'chat' : 'participants');
                } else {
                  setIsLeftOpen(!isLeftOpen);
                }
              }}
              onToggleRight={() => {
                playSound('message');
                if (screenSize === 'mobile') {
                  setActiveTab(activeTab === 'media' ? 'chat' : 'media');
                } else {
                  setIsRightOpen(!isRightOpen);
                }
              }}
              onMediaExpand={handleMediaExpand}
              isLeftOpen={isLeftOpen}
              isRightOpen={isRightOpen}
            />
          </div>
        )}
 
        {/* Swipe backdrop layer for Right drawer closure */}
        {isRightOpen && screenSize !== 'mobile' && (
          <div 
            id="right-panel-backdrop"
            onClick={() => {
              playSound('message');
              setIsRightOpen(false);
            }}
            className="absolute inset-0 bg-black/45 z-25 backdrop-blur-xs cursor-pointer"
          />
        )}
 
        {/* Right Media Gallery panel drawer overlay */}
        <AnimatePresence mode="wait">
          {(isRightOpen && screenSize !== 'mobile') && (
            <motion.div
              initial={{ x: 280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 280, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className={`w-72 h-full shrink-0 z-30 ${
                screenSize === 'tablet' ? 'absolute right-0 top-0 shadow-2xl' : 'relative'
              }`}
            >
              <RightPanel onMediaSelect={handleMediaExpand} onClose={() => setIsRightOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
 
        {/* Right Media full view panel for MOBILE (renders full screen) */}
        {screenSize === 'mobile' && activeTab === 'media' && (
          <div className="absolute inset-x-0 top-0 bottom-0 z-30 w-full bg-[#111625] pt-0">
            <RightPanel onMediaSelect={handleMediaExpand} onClose={() => {
              playSound('message');
              setActiveTab('chat');
              setIsRightOpen(false);
            }} />
          </div>
        )}
      </div>

      {/* Admin Floating Alerts Overlay bar */}
      {user?.isAdmin && joinRequests.length > 0 && (
        <div id="join-requests-overlay" className="absolute top-18 right-4 space-y-2.5 max-w-sm w-full z-40 select-none">
          <AnimatePresence>
            {joinRequests.map((req, index) => (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, scale: 0.85, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, x: 100 }}
                transition={{ duration: 0.35, type: 'spring', damping: 15 }}
                className="bg-[#111625] border border-slate-800 rounded-2xl p-4 shadow-2xl backdrop-blur-md flex flex-col space-y-3.5 relative"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-[#6C63FF]/15 border border-[#6C63FF]/30 text-indigo-400 rounded-full flex items-center justify-center shrink-0">
                    <UserCheck size={18} />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">Join Request</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      <span className="text-pink-400 font-semibold">{req.name}</span> requests permission to enter your room.
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-500 font-semibold font-mono tracking-wide">
                    {formatRequestTime(req.timestamp)}
                  </span>
                </div>

                <div className="flex gap-2 w-full text-xs font-semibold">
                  <button
                    id={`btn-deny-admission-${req.id}`}
                    onClick={() => denyRequest(req.id)}
                    className="w-1/2 py-2 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ShieldX size={14} className="text-red-400" />
                    Decline
                  </button>
                  <button
                    id={`btn-approve-admission-${req.id}`}
                    onClick={() => approveRequest(req.id)}
                    className="w-1/2 py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check size={14} className="text-emerald-300" />
                    Allow User
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}



      {/* Fullscreen Media Lightbox Overlay popup */}
      <AnimatePresence>
        {lightbox.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 backdrop-blur-md select-none"
          >
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                id="btn-lightbox-download"
                onClick={downloadMedia}
                className="p-3 bg-[#111625] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold shadow-lg"
              >
                <Download size={15} />
                Download Full
              </button>
              <button
                id="btn-lightbox-close"
                onClick={handleCloseLightbox}
                className="p-3 bg-[#111625] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white rounded-xl transition-all cursor-pointer shadow-lg"
              >
                <X size={15} />
              </button>
            </div>

            <div className="w-full max-w-4l max-h-[80vh] flex flex-col items-center justify-center space-y-4">
              {lightbox.type === 'image' ? (
                <img
                  src={lightbox.url}
                  alt={lightbox.fileName}
                  referrerPolicy="no-referrer"
                  className="max-h-[70vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-800"
                />
              ) : (
                <video
                  src={lightbox.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[70vh] max-w-full rounded-2xl shadow-2xl border border-slate-800"
                />
              )}

              {/* Lightbox descriptive stats footer block */}
              <div className="text-center space-y-1 bg-[#111625]/90 border border-slate-800 p-3 px-5 rounded-2xl backdrop-blur-xs max-w-md w-full">
                <span className="text-xs font-bold text-white block truncate">
                  {lightbox.fileName}
                </span>
                <span className="text-[10px] text-[#FF6584] block font-semibold">
                  Injected by: {lightbox.senderName}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
