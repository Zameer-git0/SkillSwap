"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { PlayCircle, Clock, MessageCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { cache } from "@/lib/cache";

export default function OngoingPage() {
  const { status } = useSession();
  const router = useRouter();

  const [ongoing, setOngoing] = useState(() => {
    if (!cache.allSessions) return [];
    return cache.allSessions.filter(s => s.status === "accepted" || s.status === "completed");
  });
  const [loading, setLoading] = useState(!cache.allSessions);

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/session");
      if (res.ok) {
        const data = await res.json();
        cache.allSessions = data; // Update global cache
        const active = data.filter(s => s.status === "accepted" || s.status === "completed");
        setOngoing(active);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (sessionId) => {
    const oldState = [...ongoing];
    const updatedState = ongoing.map(s => s._id === sessionId ? { ...s, status: "completed" } : s);
    
    setOngoing(updatedState); // Optimistic Update

    try {
      const res = await fetch("/api/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, status: "completed" })
      });
      if (res.ok) {
        cache.allSessions = null; // Invalidate cache
        fetchSessions(); // Background refresh
      } else {
        setOngoing(oldState); // Fallback
        alert("Action failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setOngoing(oldState); // Fallback
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status === "authenticated") {
      if (cache.allSessions) {
        const active = cache.allSessions.filter(s => s.status === "accepted" || s.status === "completed");
        setOngoing(active);
        setLoading(false);
        fetchSessions(); // Background
      } else {
        fetchSessions();
      }
    }
  }, [status, router]);

  if (loading || status === "loading") {
    return (
      <div className="space-y-6 max-w-4xl mx-auto md:p-4">
        <div className="mb-8 blur-[1px] opacity-70">
          <div className="h-9 w-48 bg-slate-200 rounded-lg mb-2" />
          <div className="h-4 w-64 bg-slate-100 rounded-lg" />
        </div>
        <div className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-4 w-full">
                <div className="w-16 h-16 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-1/4" />
                </div>
              </div>
              <div className="h-10 w-32 bg-slate-100 rounded-xl w-full md:w-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const now = new Date();
  const upcomingSessions = ongoing.filter(s => new Date(s.date) >= new Date(now.setHours(0, 0, 0, 0)));

  return (
    <div className="space-y-6 max-w-4xl mx-auto md:p-4 min-h-[400px]">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Ongoing Sessions</h1>
          <p className="text-slate-500 mt-2">Manage your active skill exchanges.</p>
        </div>
        <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl shadow-soft">
          <PlayCircle size={28} />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Upcoming Exchanges</h2>

        {upcomingSessions.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-soft border border-slate-100 p-12 text-center text-slate-500 flex flex-col items-center">
            <Clock size={40} className="text-slate-300 mb-4" />
            <p className="text-lg">No ongoing sessions currently mapped. Go accept some matches!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingSessions.map(s => (
              <div key={s._id} className="bg-white p-5 rounded-2xl shadow-soft border border-slate-100 flex flex-col justify-between">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 relative">
                    {s.otherUser?.image && !s.otherUser.image.includes('ui-avatars') ? (
                      <img src={s.otherUser.image} alt={s.otherUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl font-bold bg-slate-100">
                        <span className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                        {s.otherUser?.name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Session with {s.otherUser?.name}</h3>
                    <div className={`text-xs font-medium tracking-wide uppercase px-2 py-0.5 rounded-full inline-block mt-1 ${s.status === 'completed' ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-700'}`}>
                      {s.status === 'completed' ? 'Completed' : 'Confirmed'}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl mb-4 space-y-3 text-sm text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Date</span>
                    <span className="font-semibold">{new Date(s.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Time</span>
                    <span className="font-semibold">
                      {(() => {
                        if (!s.time) return "N/A";
                        const [h, m] = s.time.split(':');
                        let hour = parseInt(h, 10);
                        const ampm = hour >= 12 ? 'PM' : 'AM';
                        hour = hour % 12 || 12;
                        return `${hour}:${m} ${ampm}`;
                      })()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Duration</span>
                    <span className="font-semibold">{s.duration === 60 ? "1 hour" : s.duration === 120 ? "2 hours" : `${s.duration} mins`}</span>
                  </div>
                </div>

                {s.status === "accepted" ? (
                  <button
                    onClick={() => handleComplete(s._id)}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-2.5 rounded-xl font-medium hover:bg-emerald-700 transition-colors shadow-sm mb-2"
                  >
                    <CheckCircle size={18} />
                    Mark as Completed
                  </button>
                ) : (
                  <div className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-500 py-2.5 rounded-xl font-medium cursor-not-allowed mb-2">
                    <CheckCircle size={18} />
                    Session Completed
                  </div>
                )}

                {s.matchId && (
                  <Link href={`/chat?matchId=${s.matchId}`} className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium transition-colors shadow-sm ${s.status === 'completed' ? 'bg-slate-50 text-slate-400 border border-slate-100' : 'bg-primary text-white hover:bg-blue-600'}`}>
                    <MessageCircle size={18} />
                    Go to Chat
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}