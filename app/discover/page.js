"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import UserCard from '@/components/UserCard';

import { cache } from "@/lib/cache";

export default function DiscoverPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [users, setUsers] = useState(cache.users || []);
  const [loading, setLoading] = useState(!cache.users);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      // 1. Verify profile (always fresh for security/logic)
      fetch("/api/users/profile")
        .then(res => res.json())
        .then(profile => {
           if (!profile.bio || !Array.isArray(profile.skillsOffered) || profile.skillsOffered.length === 0) {
             router.push("/profile");
           } else {
             // 2. Load users with Cache-First + BG Refresh
             if (cache.users) {
               setUsers(cache.users);
               setLoading(false);
               fetchUsers(); // Silent update
             } else {
               fetchUsers(); // Initial load
             }
           }
        })
        .catch(() => fetchUsers());
    }
  }, [status, router]);

  const fetchUsers = () => {
    fetch("/api/users")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          cache.users = data; // Update cache
          setUsers(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  if (loading || status === "loading") {
    return (
      <div className="space-y-6">
        <div className="mb-8 blur-[1px] opacity-70">
          <div className="h-9 w-48 bg-slate-200 rounded-lg mb-2" />
          <div className="h-4 w-64 bg-slate-100 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 flex flex-col gap-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-3/4" />
                </div>
              </div>
              <div className="space-y-4 mt-2 flex-grow">
                <div className="space-y-2">
                  <div className="h-3 bg-slate-100 rounded w-1/4" />
                  <div className="flex gap-2"><div className="h-7 w-20 bg-slate-100 rounded-lg" /><div className="h-7 w-16 bg-slate-100 rounded-lg" /></div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-slate-100 rounded w-1/4" />
                  <div className="flex gap-2"><div className="h-7 w-16 bg-slate-100 rounded-lg" /><div className="h-7 w-24 bg-slate-100 rounded-lg" /></div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 flex justify-end">
                <div className="h-10 w-28 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter(user => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      user.name?.toLowerCase().includes(q) ||
      user.username?.toLowerCase().includes(q) ||
      user.bio?.toLowerCase().includes(q) ||
      user.skillsOffered?.some(s => s.toLowerCase().includes(q)) ||
      user.skillsWanted?.some(s => s.toLowerCase().includes(q))
    );
  });

  // Check if this user already sent interest to current user
  const incomingInterests = cache.notifications
    ?.filter(n => n.type === "interest")
    .map(n => n.refId) || [];

  return (
    <div className="space-y-6 min-h-[400px]">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Discover</h1>
          <p className="text-slate-500 mt-2">Find people with skills you want to learn.</p>
        </div>
        
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search skills or people..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors sm:text-sm"
          />
        </div>
      </div>
      
      {filteredUsers.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-soft text-center border border-slate-100">
          <p className="text-lg text-slate-500">
            {searchQuery ? "No users match your search" : "No users found"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500">
          {filteredUsers.map(user => {
            const isIncoming = incomingInterests.includes(user.id || user._id);
            return (
              <UserCard 
                key={user.id || user._id} 
                user={{
                  ...user, 
                  connectionStatus: isIncoming ? "incoming" : (user.connectionStatus || undefined)
                }} 
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
