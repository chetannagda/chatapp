/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useP2PChat } from '../../context/P2PChatContext';
import { Images, Play, FileVideo, Eye, RefreshCw, X } from 'lucide-react';

interface RightPanelProps {
  onMediaSelect: (url: string, type: 'image' | 'video', senderName: string, fileName: string) => void;
  onClose?: () => void;
}

export default function RightPanel({ onMediaSelect, onClose }: RightPanelProps) {
  const { messages } = useP2PChat();

  // Filter messages to derive the real-time active gallery items list!
  const mediaItems = messages
    .filter(m => (m.type === 'image' || m.type === 'video') && m.content)
    .map(m => ({
      id: m.id,
      type: m.type as 'image' | 'video',
      url: m.content,
      fileName: m.fileName || 'Shared Media',
      timestamp: m.timestamp,
      senderName: m.senderName
    }));

  return (
    <div id="right-panel" className="w-full h-full bg-[#111625] border-l border-[#1e2538] flex flex-col font-sans">
      {/* Header section */}
      <div className="p-4 border-b border-[#1e2538] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="p-1.5 bg-[#FF6584]/15 text-[#FF6584] rounded-lg">
            <Images size={16} />
          </span>
          <span className="font-semibold text-xs uppercase tracking-wider text-slate-400">
            Shared Media
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-400 rounded-full font-bold">
            {mediaItems.length} {mediaItems.length === 1 ? 'file' : 'files'}
          </span>
          {onClose && (
            <button
              id="btn-right-panel-close"
              onClick={onClose}
              className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer flex"
              title="Close Panel"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Grid gallery */}
      <div className="flex-1 overflow-y-auto p-4">
        {mediaItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600">
              <Images size={20} />
            </div>
            <div className="space-y-1">
              <h3 className="text-white text-xs font-semibold">No media shared yet</h3>
              <p className="text-[11px] text-slate-500 max-w-[160px] mx-auto leading-normal">
                Images and videos shared in this room will appear in this persistent grid.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {mediaItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onMediaSelect(item.url, item.type, item.senderName, item.fileName)}
                className="group relative aspect-square bg-slate-950 rounded-xl overflow-hidden cursor-pointer border border-[#1e2538] hover:border-indigo-500/35 transition-all text-white"
              >
                {/* Media representation */}
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.fileName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full relative flex items-center justify-center">
                    {/* Render a silent video preview */}
                    <video
                      src={item.url}
                      muted
                      playsInline
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <span className="p-1.5 bg-indigo-600 rounded-full text-white scale-90 group-hover:scale-100 transition-transform">
                        <Play size={10} fill="currentColor" />
                      </span>
                    </div>
                  </div>
                )}

                {/* Hover overlay description */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col justify-end p-2 text-left">
                  <span className="text-[9px] text-slate-300 truncate font-semibold block">
                    {item.fileName}
                  </span>
                  <span className="text-[8px] text-[#FF6584] truncate">
                    by {item.senderName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ephemeral alert footer */}
      <div className="p-3 border-t border-[#1e2538] bg-[#05070f] flex items-center gap-2 text-[9px] text-slate-500">
        <RefreshCw size={10} className="text-slate-600" />
        <span>Media elements expire on window reload.</span>
      </div>
    </div>
  );
}
