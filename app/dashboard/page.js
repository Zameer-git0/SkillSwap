import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import Link from 'next/link';
import { 
  Users, 
  CalendarCheck, 
  CalendarSearch, 
  Bell, 
  Search, 
  MessageCircle, 
  PlayCircle, 
  ArrowRight, 
  Clock,
  CheckCircle,
  Zap
} from 'lucide-react';
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import Match from "@/models/Match";
import Session from "@/models/Session";
import Notification from "@/models/Notification";
import { formatTime } from "@/lib/formatTime";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  await connectToDatabase();
  const currentUser = await User.findOne({ email: session.user.email });

  if (!currentUser) {
    redirect("/login");
  }

  // Fetch all necessary data in parallel
  const [matches, allSessions, recentNotifs] = await Promise.all([
    Match.find({ users: currentUser._id }).lean(),
    Session.find({ users: currentUser._id })
      .populate("users", "name image")
      .populate("requestedBy", "name")
      .lean(),
    Notification.find({ userId: currentUser._id })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean()
  ]);

  // Process Stats with renamed labels
  const activeSessionsCount = allSessions.filter(s => s.status === "accepted").length;
  const requestsWaitingCount = allSessions.filter(
    s => s.status === "pending" && s.requestedBy?._id?.toString() !== currentUser._id.toString()
  ).length;
  const completedCount = allSessions.filter(s => s.status === "completed").length;

  const stats = [
    { label: "Matches", value: matches.length, icon: Users, color: "blue" },
    { label: "Active Sessions", value: activeSessionsCount, icon: CalendarCheck, color: "emerald" },
    { label: "Requests Waiting", value: requestsWaitingCount, icon: CalendarSearch, color: "yellow" },
    { label: "Completed Sessions", value: completedCount, icon: CheckCircle, color: "slate" }
  ];

  // Logic for Next Session Focus Card
  const now = new Date();
  const todayStart = new Date(now.setHours(0,0,0,0));
  const nowTime = new Date();

  // Filter only upcoming/ongoing sessions (status accepted)
  const upcoming = allSessions
    .filter(s => s.status === "accepted")
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  
  const nextSessionRaw = upcoming.length > 0 ? upcoming[0] : null;

  let nextSession = null;
  if (nextSessionRaw) {
    const otherUser = nextSessionRaw.users.find(u => u._id.toString() !== currentUser._id.toString());
    
    // Determine Badge and Timing
    const sessionDate = new Date(nextSessionRaw.date);
    const dateStr = sessionDate.toISOString().split('T')[0];
    const sessionDateTime = new Date(`${dateStr}T${nextSessionRaw.time}`);
    
    const isToday = sessionDate.toDateString() === nowTime.toDateString();
    const isUpcoming = sessionDateTime > nowTime;
    const diffHours = (sessionDateTime - nowTime) / (1000 * 60 * 60);
    const isStartingSoon = diffHours <= 24 && diffHours > 0;

    // We need the matchId for the "Go to Chat" link
    const match = await Match.findOne({ 
      users: { $all: [currentUser._id, otherUser._id] } 
    }).lean();

    nextSession = {
      ...nextSessionRaw,
      otherUser,
      matchId: match ? match._id.toString() : null,
      isToday,
      isUpcoming,
      isStartingSoon,
      sessionDateTime
    };
  }

  const firstName = session.user.name?.split(' ')[0] || "User";

  return (
    <div className="min-h-screen bg-slate-50/30">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, {firstName} 👋
            </h1>
            <p className="text-slate-500 font-medium">Here’s your activity overview</p>
          </div>
          <div className="hidden md:block">
             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-full border border-slate-100 shadow-sm">
               {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
             </span>
          </div>
        </div>

        {/* SECTION 1: STATS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md transition-transform transition-shadow duration-200 hover:scale-[1.02] group">
              <div>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">{stat.label}</p>
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-xl bg-${stat.color}-50 text-${stat.color}-600 group-hover:scale-110 transition-transform duration-200`}>
                <stat.icon size={24} />
              </div>
            </div>
          ))}
        </div>

        {/* MIDDLE SECTION: MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT: UPCOMING SESSION FOCUS */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between px-1">
               <h2 className="text-xl font-bold text-slate-800">Next Upcoming Session</h2>
               {nextSession && (
                 <Link href="/ongoing" className="text-primary text-sm font-bold flex items-center gap-1 hover:underline">
                    View all <ArrowRight size={14} />
                 </Link>
               )}
            </div>

            {nextSession ? (
              <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-all border border-slate-100 relative overflow-hidden group">
                {/* Status Badge */}
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-2">
                    {nextSession.isToday ? (
                       <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold uppercase tracking-wider animate-pulse">
                         <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                         Happening Today
                       </span>
                    ) : (
                       <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold uppercase tracking-wider">
                         <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                         Upcoming
                       </span>
                    )}
                    {nextSession.isStartingSoon && (
                      <span className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold uppercase tracking-wider">
                        <Zap size={12} fill="currentColor" />
                        Starting soon
                      </span>
                    )}
                  </div>
                  <div className="text-slate-300 group-hover:text-primary transition-colors">
                     <CalendarCheck size={28} />
                  </div>
                </div>

                <div className="flex flex-col md:flex-row md:items-center gap-6 mb-8">
                  <div className="w-24 h-24 rounded-2xl bg-slate-100 overflow-hidden flex-shrink-0 shadow-inner relative">
                    {nextSession.otherUser.image && !nextSession.otherUser.image.includes('ui-avatars') ? (
                      <img src={nextSession.otherUser.image} alt={nextSession.otherUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300 text-3xl font-black bg-slate-50 uppercase">
                        {nextSession.otherUser.name?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight">
                      Session with {nextSession.otherUser.name}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-slate-500 font-bold text-sm">
                       <span className="flex items-center gap-2">
                          <Clock size={16} className="text-primary" />
                          {(() => {
                            const [h, m] = nextSession.time.split(':');
                            let hour = parseInt(h, 10);
                            const ampm = hour >= 12 ? 'PM' : 'AM';
                            hour = hour % 12 || 12;
                            return `${hour}:${m} ${ampm}`;
                          })()}
                       </span>
                       <span className="flex items-center gap-2">
                          <CalendarCheck size={16} className="text-primary" />
                          {new Date(nextSession.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                       </span>
                       <span className="flex items-center gap-2 text-slate-400">
                          {nextSession.duration} mins
                       </span>
                    </div>
                  </div>
                </div>

                <Link 
                  href={`/chat?matchId=${nextSession.matchId}`} 
                  className="w-full bg-primary text-white py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg hover:bg-blue-600 hover:scale-[1.02] transition-all active:scale-95"
                >
                  Go to Chat 
                  <MessageCircle size={20} />
                </Link>
              </div>
            ) : (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-16 text-center flex flex-col items-center justify-center min-h-[400px]">
                <div className="bg-slate-50 p-6 rounded-full mb-6">
                  <Search size={48} className="text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">No upcoming sessions</h3>
                <p className="text-slate-400 mb-8 max-w-xs mx-auto font-medium">Discover matches and propose a skill exchange to get started!</p>
                <Link href="/discover" className="bg-primary text-white px-10 py-3.5 rounded-xl font-bold shadow-lg hover:bg-blue-600 transition-all hover:scale-105 active:scale-95">
                  Find Matches
                </Link>
              </div>
            )}
          </div>

          {/* RIGHT: RECENT ACTIVITY sidebar */}
          <div className="space-y-4">
             <h2 className="text-xl font-bold text-slate-800 px-1 flex items-center gap-2">
               Recent Activity
               {recentNotifs.length > 0 && <span className="bg-red-500 w-2 h-2 rounded-full animate-ping"></span>}
             </h2>
             <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col max-h-[500px]">
               <div className="overflow-y-auto flex-grow divide-y divide-slate-50">
                 {recentNotifs.length === 0 ? (
                   <div className="p-12 text-center text-slate-400 space-y-4 flex flex-col items-center">
                     <Bell size={40} className="opacity-20" />
                     <p className="font-bold">All caught up!</p>
                   </div>
                 ) : (
                   recentNotifs.map(n => {
                     let href = "#";
                     if (n.refType === "chat") href = `/chat?matchId=${n.refId}`;
                     else if (n.refType === "session") href = `/session#${n.refId}`;
                     else if (n.refType === "discover") href = "/discover";
                     else if (n.refType === "match") href = `/chat?matchId=${n.refId}`;
                     return (
                       <Link href={href} key={n._id.toString()} className="block p-5 hover:bg-slate-50 transition-colors group">
                          <div className="flex gap-4">
                             <div className={`mt-1 h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${n.type === 'message' ? 'bg-blue-50 text-blue-500' : 'bg-emerald-50 text-emerald-500'}`}>
                                {n.type === 'message' ? <MessageCircle size={16} /> : <Zap size={16} />}
                             </div>
                             <div className="space-y-1">
                                <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-primary transition-colors">
                                  {n.message}
                                </p>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                                  <Clock size={10} />
                                  {formatTime(n.createdAt)}
                                </p>
                             </div>
                          </div>
                       </Link>
                     )
                   })
                 )}
               </div>
               {recentNotifs.length > 0 && (
                 <Link href="#" className="p-4 text-center bg-slate-50 block text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-primary transition-colors">
                   View All Notifications
                 </Link>
               )}
             </div>
          </div>
        </div>

        {/* BOTTOM SECTION: QUICK ACTIONS */}
        <div className="space-y-4 pt-4">
          <h2 className="text-xl font-bold text-slate-800 px-1">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Discover", href: "/discover", icon: Search, color: "blue" },
              { label: "Matches", href: "/matches", icon: Users, color: "purple" },
              { label: "Chat", href: "/chat", icon: MessageCircle, color: "emerald" },
              { label: "Ongoing", href: "/ongoing", icon: PlayCircle, color: "amber" }
            ].map((action, i) => (
              <Link key={i} href={action.href} className="group bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-md transition-transform transition-shadow duration-200 hover:scale-[1.02]">
                <div className={`p-4 rounded-2xl bg-${action.color}-50 text-${action.color}-500 group-hover:bg-primary group-hover:text-white transition-all duration-200`}>
                  <action.icon size={28} />
                </div>
                <span className="font-extrabold text-slate-700 tracking-tight">{action.label}</span>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
