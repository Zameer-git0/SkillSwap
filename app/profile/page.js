"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Edit2, Save, X, User as UserIcon } from "lucide-react";
import { cache } from "@/lib/cache";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(!cache.profile);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: cache.profile?.name || "",
    bio: cache.profile?.bio || "",
    skillsOffered: Array.isArray(cache.profile?.skillsOffered) ? cache.profile.skillsOffered.join(", ") : "",
    skillsWanted: Array.isArray(cache.profile?.skillsWanted) ? cache.profile.skillsWanted.join(", ") : ""
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      // Robust Cache-First + Background Refresh pattern
      if (cache.profile) {
        mapProfileToState(cache.profile);
        setIsLoading(false);
        fetchProfile(); // Silent background refresh
      } else {
        fetchProfile(); // Initial load
      }
    }
  }, [status, router]);

  const mapProfileToState = (data) => {
    setFormData({
      name: data.name || session?.user?.name || "",
      bio: data.bio || "",
      skillsOffered: Array.isArray(data.skillsOffered) ? data.skillsOffered.join(", ") : "",
      skillsWanted: Array.isArray(data.skillsWanted) ? data.skillsWanted.join(", ") : "",
    });
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/users/profile");
      const data = await res.json();
      
      if (data && !data.error) {
        cache.profile = data; // Update cache
        mapProfileToState(data);
        
        const hasData = data.bio || (data.skillsOffered && data.skillsOffered.length > 0);
        // Force edit mode if profile is essentially empty
        if (!hasData) {
          setEditMode(true);
        }
      } else {
        setEditMode(true);
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
      if (!cache.profile) setEditMode(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.bio.trim()) {
      return setErrorMsg("Bio is required to help matches learn about you.");
    }
    
    const offered = formData.skillsOffered.split(",").map(s => s.trim()).filter(Boolean);
    if (offered.length === 0) {
      return setErrorMsg("At least 1 skill offered is required.");
    }

    const wanted = formData.skillsWanted.split(",").map(s => s.trim()).filter(Boolean);
    if (wanted.length === 0) {
      return setErrorMsg("At least 1 skill wanted is required.");
    }

    setIsSaving(true);

    try {
      const res = await fetch("/api/users/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      const result = await res.json();
      if (result.success) {
        cache.profile = null; // Invalidate profile cache
        setEditMode(false);
        fetchProfile(); // Refresh cache in background
        router.refresh();
      } else {
        setErrorMsg("Failed to save profile: " + result.error);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("An error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-pulse">
        <div className="w-12 h-12 bg-slate-200 rounded-full mb-4"></div>
        <div className="text-slate-400 font-medium tracking-wide uppercase text-xs">Loading profile...</div>
      </div>
    );
  }

  // Parse skills for View Mode
  const offeredSkills = formData.skillsOffered.split(",").map(s => s.trim()).filter(Boolean);
  const wantedSkills = formData.skillsWanted.split(",").map(s => s.trim()).filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-50/30 pb-12 pt-8">
      <div className="max-w-xl mx-auto px-4">
        
        {!editMode ? (
          /* VIEW MODE */
          <div className="bg-white rounded-3xl shadow-soft border border-slate-100 overflow-hidden hover:shadow-md transition-shadow">
            <div className="h-32 bg-gradient-to-r from-primary/10 to-indigo-50" />
            
            <div className="px-8 pb-8">
              <div className="relative -mt-16 mb-6">
                <div className="w-32 h-32 rounded-3xl bg-white p-1.5 shadow-md">
                   <div className="w-full h-full rounded-[1.25rem] bg-slate-100 flex items-center justify-center text-primary font-black text-4xl uppercase relative overflow-hidden group">
                      <span className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
                      {formData.name?.charAt(0) || <UserIcon size={40} />}
                   </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">{formData.name}</h1>
                    <p className="text-slate-500 font-medium leading-relaxed mt-2 italic text-sm">
                      {formData.bio || "No bio added yet. Tell us about yourself!"}
                    </p>
                  </div>
                  <button 
                    onClick={() => setEditMode(true)}
                    className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-primary/5 hover:text-primary transition-all active:scale-95"
                  >
                    <Edit2 size={20} />
                  </button>
                </div>

                <div className="h-px bg-slate-50 w-full" />

                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Skills Offered</h3>
                  <div className="flex flex-wrap gap-2">
                    {offeredSkills.length > 0 ? (
                      offeredSkills.map((skill, i) => (
                        <span key={i} className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-bold tracking-tight">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-slate-400 italic font-medium">No skills added</span>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Skills Wanted</h3>
                  <div className="flex flex-wrap gap-2">
                    {wantedSkills.length > 0 ? (
                      wantedSkills.map((skill, i) => (
                        <span key={i} className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-bold tracking-tight">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-slate-400 italic font-medium">No skills added</span>
                    )}
                  </div>
                </div>

                <div className="pt-6">
                   <button 
                     onClick={() => setEditMode(true)}
                     className="w-full bg-primary text-white py-4 rounded-2xl font-black shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all active:scale-95 text-lg"
                   >
                     Edit Profile
                   </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* EDIT MODE */
          <div className="bg-white rounded-3xl shadow-soft border border-slate-100 p-8 space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Edit Profile</h1>
                <p className="text-slate-400 text-sm font-medium mt-1">Update your info and skills</p>
              </div>
              <button 
                onClick={() => setEditMode(false)}
                className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl transition-colors"
                title="Cancel"
              >
                <X size={24} />
              </button>
            </div>
            
            {errorMsg && (
              <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-2xl text-sm font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Display Name</label>
                <input 
                  type="text" 
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-slate-700"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Bio</label>
                <textarea 
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-slate-700 resize-none leading-relaxed"
                  placeholder="Tell others about yourself..."
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Skills Offered (comma separated)</label>
                <input 
                  type="text" 
                  name="skillsOffered"
                  value={formData.skillsOffered}
                  onChange={handleChange}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-slate-700"
                  placeholder="React, Python, Guitar..."
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Skills Wanted (comma separated)</label>
                <input 
                  type="text" 
                  name="skillsWanted"
                  value={formData.skillsWanted}
                  onChange={handleChange}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-primary/20 transition-all font-semibold text-slate-700"
                  placeholder="Spanish, Photography..."
                  required
                />
              </div>

              <div className="pt-6 grid grid-cols-2 gap-4">
                <button 
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="bg-slate-50 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-100 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="bg-primary text-white py-4 rounded-2xl font-black shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all disabled:opacity-70 active:scale-95 flex items-center justify-center gap-2"
                >
                  {isSaving ? "Saving..." : <><Save size={20} /> Save Profile</>}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
