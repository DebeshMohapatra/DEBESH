import React from 'react';
import { Newspaper, MessageSquare, Flame } from 'lucide-react';
import { MediaItem } from '../game/types';

interface MediaFeedProps {
  items: MediaItem[];
  compact?: boolean;
}

export const MediaFeed: React.FC<MediaFeedProps> = ({ items, compact = false }) => {
  if (items.length === 0) {
    return (
      <div className="p-4 border border-slate-800 bg-[#0d1522] text-slate-400 text-sm">
        Press dispatches and fan reactions will appear as wickets fall, sixes fly, and auction deals close.
      </div>
    );
  }

  const visible = compact ? items.slice(0, 6) : items;

  return (
    <div className="space-y-2.5">
      {visible.map((item) =>
        item.type === 'newspaper' ? (
          <article
            key={item.id}
            className="bg-[#f4efe4] text-[#17191d] border border-[#cfc6b0] p-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#c9bfa7] pb-1.5 mb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Newspaper className="w-3.5 h-3.5 text-[#8a1c1c] shrink-0" />
                <span className="font-display font-bold uppercase tracking-[0.14em] text-[11px] text-[#2b2d33] truncate">
                  {item.outlet}
                </span>
              </div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#8a1c1c] whitespace-nowrap shrink-0">
                {item.tag} · {item.timestampLabel}
              </span>
            </div>
            <h4 className="font-display font-extrabold uppercase tracking-tight text-lg leading-tight text-[#111317]">
              {item.headline}
            </h4>
            <p className="text-xs leading-relaxed text-[#383c44] mt-1.5">{item.body}</p>
          </article>
        ) : (
          <article
            key={item.id}
            className="bg-[#0e1726] border border-slate-700/80 p-3 text-slate-100"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <MessageSquare className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                <span className="text-xs font-semibold text-white truncate">{item.outlet}</span>
                {item.handle && (
                  <span className="text-[11px] text-slate-400 font-mono truncate">{item.handle}</span>
                )}
              </div>
              <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                {item.timestampLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              {item.tone === 'hype' && <Flame className="w-3.5 h-3.5 text-[#e2a83b] shrink-0" />}
              <h4 className="text-sm font-bold text-[#f8fafc] leading-snug">{item.headline}</h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{item.body}</p>
            <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-800 text-[10px] font-mono text-slate-400">
              <span className="text-[#e2a83b] uppercase tracking-wider">{item.tag}</span>
              {item.engagement && <span className="tabular-nums">{item.engagement}</span>}
            </div>
          </article>
        )
      )}
    </div>
  );
};
