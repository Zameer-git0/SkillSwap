"use client";

import React, { useState } from 'react';
import SkillTag from './SkillTag';
import { UserPlus, Check, Sparkles, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function UserCard({ user, hideAction = false, chatUrl = null }) {
  const [status, setStatus] = useState(user.connectionStatus || user.matchStatus || "idle");
  const router = useRouter();

  const handleInterest = async (e) => {
    e.stopPropagation();
    setStatus("loading");
    try {
      const res = await fetch("/api/match/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: user._id })
      });
      const data = await res.json();
      
      if (data.matched) {
        setStatus("matched");
      } else if (res.ok) {
        setStatus("sent");
      } else {
        setStatus("idle");
      }
    } catch (err) {
      console.error(err);
      setStatus("idle");
    }
  };

  return (
    <div 
      onClick={() => !hideAction && router.push(`/profile/${user.id || user._id}`)}
      className="bg-white rounded-2xl shadow-soft p-6 flex flex-col gap-4 border border-slate-100 transition-all duration-200 hover:scale-[1.02] hover:shadow-md cursor-pointer group"
    >
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-slate-200 overflow-hidden flex-shrink-0">
          {user.image && !user.image.includes('ui-avatars') ? (
            <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl font-bold bg-slate-100 relative">
               <span className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
              {user.name?.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-xl font-semibold text-slate-900 truncate group-hover:text-primary transition-colors">{user.name}</h3>
          <p className="text-slate-400 text-sm mb-1 truncate">@{user.username || user.name?.toLowerCase().replace(/\s+/g, '')}</p>
          <p className="text-slate-500 text-sm line-clamp-2">{user.bio}</p>
        </div>
      </div>

      <div className="space-y-3 mt-2 flex-grow">
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-2">Can Teach</h4>
          <div className="flex flex-wrap gap-2">
            {user.skillsOffered?.slice(0, 3).map((skill, index) => (
              <SkillTag key={index} skill={skill} type="offered" />
            ))}
            {user.skillsOffered?.length > 3 && (
              <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md flex items-center border border-slate-100">
                +{user.skillsOffered.length - 3}
              </span>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-2">Wants to Learn</h4>
          <div className="flex flex-wrap gap-2">
            {user.skillsWanted?.slice(0, 3).map((skill, index) => (
              <SkillTag key={index} skill={skill} type="wanted" />
            ))}
            {user.skillsWanted?.length > 3 && (
              <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md flex items-center border border-slate-100">
                +{user.skillsWanted.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      {!hideAction && (
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
          <button 
            onClick={(e) => { e.stopPropagation(); router.push(`/profile/${user.id || user._id}`); }}
            className="text-slate-500 hover:text-primary font-medium text-sm transition-colors px-2 py-1 -ml-2 rounded-lg hover:bg-slate-50"
          >
            View Profile
          </button>
          
          <div>
            {chatUrl ? (
              <a 
                href={chatUrl} 
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-2 bg-primary text-white px-5 py-2 rounded-xl font-medium hover:bg-blue-600 transition-all hover:scale-[1.05] shadow-sm"
              >
                Chat
              </a>
            ) : (
              <>
                {status === "incoming" && (
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <span className="text-sm font-medium text-pink-600 flex items-center mr-2">
                      💌 Interested In You
                    </span>
                    <button 
                      onClick={() => setStatus("idle")} 
                      className="px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Ignore
                    </button>
                    <button 
                      onClick={handleInterest} 
                      className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-600 transition-all hover:scale-[1.05] shadow-sm"
                    >
                      Interested Back
                    </button>
                  </div>
                )}
                {status === "idle" && (
                  <button 
                    onClick={handleInterest} 
                    className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-600 transition-all hover:scale-[1.05] shadow-sm"
                  >
                    <UserPlus size={18} />
                    Interested
                  </button>
                )}
                {status === "loading" && (
                  <button disabled onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 bg-slate-100 text-slate-400 px-4 py-2 rounded-xl font-medium cursor-not-allowed opacity-50">
                    Processing...
                  </button>
                )}
                {status === "sent" && (
                  <button disabled onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 bg-slate-100 text-slate-500 px-4 py-2 rounded-xl font-medium">
                    <Clock size={18} />
                    Pending
                  </button>
                )}
                {status === "matched" && (
                  <button disabled onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl font-medium">
                    <Check size={18} />
                    Matched
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
