"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import UserCard from '@/components/UserCard';

import { cache } from "@/lib/cache";

export default function MatchesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [matches, setMatches] = useState(cache.matches || []);
  const [loading, setLoading] = useState(!cache.matches);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      if (cache.matches) {
        setMatches(cache.matches);
        setLoading(false);
        fetchMatches(); // Background refresh
      } else {
        fetchMatches();
      }
    }
  }, [status, router]);

  const fetchMatches = () => {
    fetch("/api/match")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          cache.matches = data; // Update cache
          setMatches(data);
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

  return (
    <div className="space-y-6 min-h-[400px]">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Your Matches</h1>
        <p className="text-slate-500 mt-2">People who want to swap skills with you!</p>
      </div>
      
      {matches.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-soft border border-slate-100 p-12 text-center text-slate-500">
          <p className="text-lg">No matches yet. Keep exploring and finding people to swap skills with!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
          {matches.map(user => (
            <UserCard key={user.id || user._id} user={user} chatUrl={`/chat?matchId=${user.matchId}`} />
          ))}
        </div>
      )}
    </div>
  );
}
