"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Calendar, Check, X, Clock } from 'lucide-react';

import { cache } from "@/lib/cache";

export default function SessionPage() {
  const { data: sessionAuth, status } = useSession();
  const router = useRouter();
  
  const [sessions, setSessions] = useState(cache.allSessions || []);
  const [loading, setLoading] = useState(!cache.allSessions);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      if (cache.allSessions) {
        setSessions(cache.allSessions);
        setLoading(false);
        fetchSessions(); // Background
      } else {
        fetchSessions();
      }
    }
  }, [status, router]);

  const fetchSessions = () => {
    fetch("/api/session")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
           cache.allSessions = data; // Update cache
           setSessions(data);
        }
        setLoading(false);
      })
      .catch(err => {
         console.error(err);
         setLoading(false);
      });
  };

  const handleUpdate = async (sessionId, updateStatus) => {
    const oldState = [...sessions];
    const updatedState = sessions.map(s => s._id === sessionId ? { ...s, status: updateStatus } : s);
    
    setSessions(updatedState); // Optimistic Update

    try {
      const res = await fetch("/api/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, status: updateStatus })
      });
      if (res.ok) {
        cache.allSessions = null; // Invalidate cache
        fetchSessions(); // Background refresh
      } else {
        setSessions(oldState); // Fallback
        alert("Action failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setSessions(oldState); // Fallback
    }
  };

  if (loading || status === "loading") {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="mb-8 blur-[1px] opacity-70">
          <div className="h-9 w-48 bg-slate-200 rounded-lg mb-2" />
          <div className="h-4 w-64 bg-slate-100 rounded-lg" />
        </div>
        <div className="space-y-4">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-4 w-full">
                <div className="w-16 h-16 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-1/4" />
                </div>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <div className="h-10 w-24 bg-slate-100 rounded-xl" />
                <div className="h-10 w-24 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto min-h-[400px]">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Your Sessions</h1>
          <p className="text-slate-500 mt-2">Manage your skill swap bookings.</p>
        </div>
        <div className="bg-primary/10 text-primary p-3 rounded-xl">
          <Calendar size={28} />
        </div>
      </div>
      
      {sessions.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-soft border border-slate-100 p-12 text-center text-slate-500 flex flex-col items-center">
          <Clock size={40} className="text-slate-300 mb-4" />
          <p className="text-lg">No active sessions yet. Request one from your chats!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {sessions.map(s => (
            <div key={s._id} className="bg-white p-6 rounded-2xl shadow-soft border border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 relative">
                  {s.otherUser.image && !s.otherUser.image.includes('ui-avatars') ? (
                    <img src={s.otherUser.image} alt={s.otherUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl font-bold bg-slate-100">
                       <span className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                      {s.otherUser.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl font-semibold text-slate-900">Session with {s.otherUser.name}</h3>

                  <div className="text-sm text-slate-500 mb-2 mt-1">
                    Requested by {s.isRequester ? "You" : s.otherUser.name} • {new Date(s.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, {new Date(s.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                  </div>

                  {s.date && s.time && (
                    <div className="flex flex-col gap-1 text-slate-700 text-sm">
                      <div className="flex items-center gap-2">
                        <span>📅</span> 
                        <span className="font-medium">{new Date(s.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>⏰</span> 
                        <span className="font-medium">
                          {(() => {
                            const [h, m] = s.time.split(':');
                            let hour = parseInt(h, 10);
                            const ampm = hour >= 12 ? 'PM' : 'AM';
                            hour = hour % 12 || 12;
                            return `${hour}:${m} ${ampm}`;
                          })()}
                        </span>
                      </div>
                      {s.duration && (
                        <div className="flex items-center gap-2">
                          <span>⏳</span> 
                          <span className="font-medium">
                            {s.duration === 60 ? "1 hour" : s.duration === 120 ? "2 hours" : `${s.duration} mins`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-sm text-slate-500 font-medium">Status:</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize tracking-wide ${
                      s.status === 'accepted' ? 'bg-green-100 text-green-700' :
                      s.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      s.status === 'completed' ? 'bg-slate-100 text-slate-600' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {s.status === "rejected" ? (s.isRejectedByMe ? "Rejected by You" : "Rejected") : s.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {s.status === "pending" && !s.isRequester && (
                   <>
                     <button onClick={() => handleUpdate(s._id, "accepted")} className="flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl font-medium hover:bg-emerald-200 transition-colors">
                       <Check size={18} />
                       Accept
                     </button>
                     <button onClick={() => handleUpdate(s._id, "rejected")} className="flex items-center gap-2 bg-red-100 text-red-700 px-4 py-2 rounded-xl font-medium hover:bg-red-200 transition-colors">
                       <X size={18} />
                       Reject
                     </button>
                   </>
                )}
                
                {s.status === "pending" && s.isRequester && (
                  <span className="bg-orange-100 text-orange-700 px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-2">
                    <Clock size={16} /> Awaiting Response
                  </span>
                )}

                {s.status === "accepted" && (
                  <span className="bg-primary/10 text-primary px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-2">
                    <Check size={16} /> Confirmed Map
                  </span>
                )}

                {s.status === "rejected" && (
                  <span className="bg-slate-100 text-slate-500 px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-2">
                    <X size={16} /> {s.isRejectedByMe ? "Rejected by You" : "Rejected"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
