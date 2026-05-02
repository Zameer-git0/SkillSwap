"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { UserPlus, MessageCircle, Calendar, Edit2, MapPin, Clock, ShieldCheck, Star } from "lucide-react";
import { cache } from "@/lib/cache";

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  
  const [user, setUser] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [interestStatus, setInterestStatus] = useState("idle");

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    const fetchUser = async () => {
      try {
        // 1. Check if it's the current user
        let myProfile = cache.profile;
        if (!myProfile) {
          const res = await fetch("/api/users/profile");
          myProfile = await res.json();
          if (!myProfile.error) cache.profile = myProfile;
        }

        if (myProfile && (myProfile._id === params.id || myProfile.id === params.id)) {
          setUser(myProfile);
          setIsOwnProfile(true);
          setLoading(false);
          return;
        }

        // 2. Find in other users
        let otherUsers = cache.users;
        if (!otherUsers) {
          const res = await fetch("/api/users");
          otherUsers = await res.json();
          if (Array.isArray(otherUsers)) cache.users = otherUsers;
        }

        const foundUser = otherUsers?.find(u => u._id === params.id || u.id === params.id);
        if (foundUser) {
          setUser(foundUser);
          setInterestStatus(foundUser.connectionStatus || foundUser.matchStatus || "idle");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [params.id, status, router]);

  const handleInterest = async () => {
    setInterestStatus("loading");
    try {
      const res = await fetch("/api/match/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: user._id || user.id })
      });
      const data = await res.json();
      
      if (data.matched) {
        setInterestStatus("matched");
      } else if (res.ok) {
        setInterestStatus("sent");
      } else {
        setInterestStatus("idle");
      }
    } catch (err) {
      console.error(err);
      setInterestStatus("idle");
    }
  };

  if (loading || status === "loading") {
    return (
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6 animate-pulse">
        <div className="bg-white rounded-2xl shadow-sm p-8 h-64 border border-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-sm p-8 h-48 border border-slate-100" />
          <div className="bg-white rounded-2xl shadow-sm p-8 h-48 border border-slate-100" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">User not found</h2>
        <p className="text-slate-500 mb-6">The profile you're looking for doesn't exist or has been removed.</p>
        <button onClick={() => router.push("/discover")} className="px-6 py-2 bg-primary text-white rounded-xl font-medium transition-all hover:scale-[1.02]">
          Back to Discover
        </button>
      </div>
    );
  }

  const username = user.username || user.name?.toLowerCase().replace(/\s+/g, '');
  const totalSkills = (user.skillsOffered?.length || 0) + (user.skillsWanted?.length || 0);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* TOP HERO CARD */}
      <div className="bg-white rounded-2xl shadow-sm p-8 border border-slate-100 transition-all duration-200 hover:shadow-md flex flex-col md:flex-row gap-8 items-start md:items-center">
        
        {/* Left/Main Profile Info */}
        <div className="flex items-center gap-6 flex-1">
          <div className="w-28 h-28 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 border-4 border-white shadow-lg">
            {user.image && !user.image.includes('ui-avatars') ? (
              <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary text-4xl font-black bg-slate-100 relative">
                <span className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                {user.name?.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              {user.name}
              {totalSkills > 5 && <ShieldCheck className="text-blue-500 w-6 h-6" title="Highly Active User" />}
            </h1>
            <p className="text-slate-400 font-medium text-lg">@{username}</p>
            <p className="text-slate-600 mt-2 max-w-xl leading-relaxed">{user.bio || "No bio provided."}</p>
            
            <div className="flex items-center gap-4 mt-4 text-sm font-medium text-slate-500">
              {user.location ? (
                <span className="flex items-center gap-1"><MapPin size={16} /> {user.location}</span>
              ) : (
                <span className="flex items-center gap-1"><MapPin size={16} /> Global</span>
              )}
              <span className="flex items-center gap-1"><Clock size={16} /> Active recently</span>
            </div>
          </div>
        </div>

        {/* Right Side Stats & Actions */}
        <div className="flex flex-col gap-6 w-full md:w-auto">
          {/* Stats */}
          <div className="flex gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100 justify-center">
            <div className="text-center px-2">
              <div className="text-2xl font-black text-slate-800">12</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Matches</div>
            </div>
            <div className="w-px bg-slate-200" />
            <div className="text-center px-2">
              <div className="text-2xl font-black text-slate-800">8</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Sessions</div>
            </div>
            <div className="w-px bg-slate-200" />
            <div className="text-center px-2">
              <div className="text-2xl font-black text-slate-800">{totalSkills}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Skills</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3 justify-end">
            {isOwnProfile ? (
              <button 
                onClick={() => router.push("/profile")}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-xl font-bold transition-all hover:scale-[1.02] shadow-sm"
              >
                <Edit2 size={18} />
                Edit Profile
              </button>
            ) : (
              <>
                <button 
                  onClick={interestStatus === "idle" ? handleInterest : undefined}
                  disabled={interestStatus !== "idle"}
                  className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-sm ${
                    interestStatus === "idle" ? "bg-primary text-white hover:bg-blue-600 hover:scale-[1.02]" :
                    interestStatus === "loading" ? "bg-slate-100 text-slate-400 cursor-not-allowed" :
                    interestStatus === "sent" ? "bg-slate-100 text-slate-500 cursor-not-allowed" :
                    "bg-emerald-100 text-emerald-700 cursor-not-allowed"
                  }`}
                >
                  {interestStatus === "idle" && <><UserPlus size={18} /> Interested</>}
                  {interestStatus === "loading" && "Processing..."}
                  {interestStatus === "sent" && <><Clock size={18} /> Pending</>}
                  {interestStatus === "matched" && <><ShieldCheck size={18} /> Matched</>}
                </button>
                <button className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-xl font-bold transition-all hover:scale-[1.02] shadow-sm">
                  <MessageCircle size={18} />
                  Message
                </button>
                <button className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-purple-50 hover:bg-purple-100 text-purple-700 px-6 py-3 rounded-xl font-bold transition-all hover:scale-[1.02] shadow-sm border border-purple-100">
                  <Calendar size={18} />
                  Request Session
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* SKILLS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-8 border border-slate-100 transition-all duration-200 hover:shadow-md">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">🎓</span>
            Can Teach
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {user.skillsOffered?.length > 0 ? (
              user.skillsOffered.map((skill, index) => (
                <span key={index} className="px-5 py-2.5 bg-blue-50/50 border border-blue-100 text-blue-700 rounded-full text-sm font-semibold tracking-tight transition-colors hover:bg-blue-100">
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-slate-400 italic">No skills offered yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8 border border-slate-100 transition-all duration-200 hover:shadow-md">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg">🌱</span>
            Wants To Learn
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {user.skillsWanted?.length > 0 ? (
              user.skillsWanted.map((skill, index) => (
                <span key={index} className="px-5 py-2.5 bg-emerald-50/50 border border-emerald-100 text-emerald-700 rounded-full text-sm font-semibold tracking-tight transition-colors hover:bg-emerald-100">
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-slate-400 italic">No skills wanted yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION */}
      <div className="bg-white rounded-2xl shadow-sm p-8 border border-slate-100 transition-all duration-200 hover:shadow-md">
        <h2 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
          <Star className="text-amber-400" fill="currentColor" size={24} />
          Professional Stats
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center sm:text-left transition-all hover:bg-slate-100">
            <div className="text-slate-500 text-sm font-semibold mb-1 uppercase tracking-wider">Member Since</div>
            <div className="text-xl font-black text-slate-800">April 2026</div>
          </div>
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center sm:text-left transition-all hover:bg-slate-100">
            <div className="text-slate-500 text-sm font-semibold mb-1 uppercase tracking-wider">Response Rate</div>
            <div className="text-xl font-black text-slate-800">95%</div>
          </div>
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-center sm:text-left transition-all hover:bg-slate-100">
            <div className="text-slate-500 text-sm font-semibold mb-1 uppercase tracking-wider">Completed Sessions</div>
            <div className="text-xl font-black text-slate-800">8 Sessions</div>
          </div>
        </div>

        <div className="py-12 border-t-2 border-slate-100 border-dashed text-center bg-slate-50/50 rounded-2xl">
          <div className="w-16 h-16 bg-white shadow-sm rounded-full flex items-center justify-center mx-auto mb-4">
            <Star className="text-slate-300" size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-700">Reviews Coming Soon</h3>
          <p className="text-slate-500 mt-2 max-w-md mx-auto">
            We are actively building the review system. Soon you'll be able to see detailed feedback from {user.name}'s past swap partners!
          </p>
        </div>
      </div>

    </div>
  );
}
