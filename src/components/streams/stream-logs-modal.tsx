'use client';
import { useEffect, useRef, useState } from 'react';
import { IconX, IconRefresh, IconCircleFilled } from '@tabler/icons-react';

interface LogEntry { timestamp: string; message: string; }

export function StreamLogsModal({ streamId, onClose }: { streamId: string; onClose: () => void }) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isActive, setIsActive] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<NodeJS.Timeout>();

  async function fetchLogs() {
    try {
      const res = await fetch(`/api/streams/${streamId}/logs`);
      const data = await res.json();
      if (data.success) { setLogs(data.logs); setIsActive(data.isActive); }
    } catch {}
  }

  useEffect(() => {
    fetchLogs();
    intervalRef.current = setInterval(fetchLogs, 2000);
    return () => clearInterval(intervalRef.current);
  }, [streamId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-full max-w-2xl animate-fade-in flex flex-col" style={{ height: '70vh' }}>
        <div className="flex items-center justify-between p-4 border-b border-white/[0.07] flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-neutral-100">Stream Logs</span>
            {isActive && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400">
                <IconCircleFilled size={7} className="animate-pulse-dot" /> Live
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={fetchLogs} className="btn-icon w-7 h-7"><IconRefresh size={13} /></button>
            <button onClick={onClose} className="btn-icon w-7 h-7"><IconX size={13} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-0.5 bg-black/20">
          {logs.length === 0 ? (
            <p className="text-neutral-600 italic">No logs yet…</p>
          ) : logs.map((log, i) => (
            <div key={i} className="flex gap-3 hover:bg-white/[0.02] rounded px-1 py-0.5">
              <span className="text-neutral-700 flex-shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
              <span className={`${log.message.startsWith('▶') ? 'text-emerald-400' : log.message.startsWith('⏹') ? 'text-amber-400' : log.message.startsWith('❌') || log.message.includes('Error') ? 'text-red-400' : 'text-neutral-400'}`}>
                {log.message}
              </span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
