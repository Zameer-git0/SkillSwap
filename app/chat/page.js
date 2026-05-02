"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Send, ArrowLeft } from 'lucide-react';
import Link from "next/link";

function ChatList() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/match")
      .then(res => res.json())
      .then(data => {
         if (Array.isArray(data)) setMatches(data);
         setLoading(false);
      })
      .catch(err => {
         console.error(err);
         setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 border border-slate-100 rounded-2xl bg-white shadow-soft">
        <p className="text-lg text-slate-500 font-medium">Loading chats...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-[70vh] flex flex-col bg-white rounded-2xl shadow-soft border border-slate-100 overflow-hidden">
      <div className="p-4 border-b border-slate-100 bg-white shadow-sm z-10">
        <h2 className="font-semibold text-lg text-slate-900">Chats</h2>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50">
        {matches.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <p className="text-slate-400 bg-white px-6 py-4 rounded-xl border border-slate-200">
              No chats yet. Go to Discover and find someone to swap skills with!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {matches.map(m => (
              <Link 
                href={`/chat?matchId=${m.matchId}`} 
                key={m.matchId}
                className="flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors bg-white cursor-pointer"
              >
                <div className="w-14 h-14 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 relative">
                  {m.image && !m.image.includes('ui-avatars') ? (
                    <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl font-bold bg-slate-100">
                      <span className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                      {m.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-slate-900 truncate">{m.name}</h3>
                  <p className="text-sm text-slate-500 truncate">Tap to view conversation</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { cache } from "@/lib/cache";

function IndividualChat({ matchId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(cache.profile?._id || null);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [sessionDuration, setSessionDuration] = useState("60");
  const [toastMsg, setToastMsg] = useState("");
  const [requestSent, setRequestSent] = useState(false);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (cache.profile?._id) {
      setUserId(cache.profile._id);
      fetchMessages();
    } else {
      fetch("/api/users/profile").then(res => res.json()).then(data => {
          cache.profile = data; // Cache it
          setUserId(data._id);
          fetchMessages();
      }).catch(console.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  const fetchMessages = () => {
    fetch(`/api/message?matchId=${matchId}`)
      .then(res => {
         if(!res.ok) throw new Error("Not loaded");
         return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setMessages(data);
        setLoading(false);
        scrollToBottom();
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    try {
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, text })
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(prev => [...prev, data]);
        setText("");
        scrollToBottom();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const requestSession = async () => {
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, date: sessionDate, time: sessionTime, duration: Number(sessionDuration) })
      });
      const data = await res.json();
      if (res.ok) {
        setShowSessionModal(false);
        setRequestSent(true);
        setToastMsg("Session request sent successfully ✅");
        setTimeout(() => setToastMsg(""), 4000);
      } else {
        setShowSessionModal(false);
        setToastMsg(`Error: ${data.error || "Failed request"}`);
        setTimeout(() => setToastMsg(""), 4000);
      }
    } catch(err) {
      console.error(err);
    }
  };

  if (loading || !userId) {
    return (
      <div className="flex justify-center items-center h-64 border border-slate-100 rounded-2xl bg-white shadow-soft">
        <p className="text-lg text-slate-500 font-medium">Loading chat...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-[70vh] flex flex-col bg-white rounded-2xl shadow-soft border border-slate-100 overflow-hidden relative">
      
      {toastMsg && (
        <div className="absolute top-4 right-4 bg-emerald-100 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 font-medium">
          {toastMsg}
        </div>
      )}

      {showSessionModal && (
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 border border-slate-100">
             <h3 className="text-xl font-bold text-slate-900 mb-4">Book Session</h3>
             <div className="space-y-4">
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                 <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20" />
               </div>
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
                 <input type="time" value={sessionTime} onChange={(e) => setSessionTime(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20" />
               </div>
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Duration</label>
                 <select value={sessionDuration} onChange={(e) => setSessionDuration(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white">
                   <option value="30">30 mins</option>
                   <option value="60">1 hour</option>
                   <option value="120">2 hours</option>
                 </select>
               </div>
             </div>
             <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowSessionModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-medium transition-colors">Cancel</button>
                <button onClick={requestSession} disabled={!sessionDate || !sessionTime} className="bg-primary text-white px-5 py-2 rounded-xl font-medium hover:bg-blue-600 disabled:bg-slate-300 transition-colors shadow-soft">Confirm</button>
             </div>
           </div>
        </div>
      )}

      <div className="p-4 border-b border-slate-100 bg-white shadow-sm z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/chat" className="text-slate-500 hover:text-slate-900 transition-colors p-2 -ml-2 rounded-lg hover:bg-slate-50">
            <ArrowLeft size={20} />
          </Link>
          <h2 className="font-semibold text-lg text-slate-900">Exchange Skills</h2>
        </div>
        <button onClick={() => setShowSessionModal(true)} disabled={requestSent} className="bg-primary/10 text-primary px-4 py-2 text-sm rounded-lg font-medium hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          {requestSent ? "Request Sent" : "Request Session"}
        </button>
      </div>

      <div className="flex-1 p-6 bg-slate-50 overflow-y-auto flex flex-col gap-4">
        {messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-slate-400 bg-white px-6 py-3 rounded-xl border border-slate-200 shadow-sm">Say hello to your match!</p>
          </div>
        ) : (
          messages.map(msg => {
            const isMe = msg.senderId === userId;
            return (
              <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-5 py-3 rounded-2xl shadow-sm ${isMe ? 'bg-primary text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'}`}>
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-100 flex items-center gap-3">
        <input 
          type="text" 
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing..." 
          className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-5 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
        />
        <button type="submit" disabled={!text.trim()} className="bg-primary text-white w-12 h-12 flex border-none focus:outline-none items-center justify-center rounded-full hover:bg-blue-600 disabled:bg-slate-300 transition-colors shadow-soft">
          <Send size={18} className="translate-x-[-1px] translate-y-[1px]" />
        </button>
      </form>
    </div>
  );
}

function ChatInterface() {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const matchId = searchParams.get("matchId");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return null;
  }

  // Dual-mode rendering intercept
  return matchId ? <IndividualChat matchId={matchId} /> : <ChatList />;
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div>Loading app state...</div>}>
      <ChatInterface />
    </Suspense>
  );
}
