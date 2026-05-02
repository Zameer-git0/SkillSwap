"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Menu, X, LogOut, Bell } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from "next-auth/react";

import { cache } from "@/lib/cache";
import { formatTime } from "@/lib/formatTime";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState(cache.notifications || []);
  const [unreadCount, setUnreadCount] = useState(cache.unreadCount === -1 ? 0 : cache.unreadCount);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const dropdownRef = useRef(null);

  const isLoggedIn = status === "authenticated";

  useEffect(() => {
    if (!isLoggedIn) return;

    const fetchNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        if (res.ok) {
          const data = await res.json();
          const newNotifications = data.notifications || [];
          const newUnreadCount = data.unreadCount || 0;

          // Optimization: Only update state and cache if count or data has changed
          if (newUnreadCount !== cache.unreadCount || JSON.stringify(cache.notifications) !== JSON.stringify(newNotifications)) {
            cache.notifications = newNotifications;
            cache.unreadCount = newUnreadCount;
            
            setNotifications(newNotifications);
            setUnreadCount(newUnreadCount);
          }
        }
      } catch (err) {
        console.error("Failed to fetch notifications");
      }
    };

    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, 30000); // 30s interval
    return () => clearInterval(intervalId);
  }, [isLoggedIn]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      const res = await fetch('/api/notifications', { method: 'PATCH' });
      if (res.ok) setUnreadCount(0);
    } catch (err) {}
  };

  const navLinks = isLoggedIn ? [
    { name: 'Dashboard', href: '/dashboard' },
    { name: 'Discover', href: '/discover' },
    { name: 'Matches', href: '/matches' },
    { name: 'Chat', href: '/chat' },
    { name: 'Sessions', href: '/session' },
    { name: 'Ongoing', href: '/ongoing' },
    { name: 'Profile', href: '/profile' },
  ] : [
    { name: 'Home', href: '/' }
  ];

  const toggleMenu = () => setIsOpen(!isOpen);

  const isActive = (href) => pathname === href;

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex-shrink-0 flex items-center">
              <span className="text-2xl font-bold text-primary">SkillSwap</span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden sm:flex sm:items-center sm:space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  isActive(link.href) ? 'text-primary' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {link.name}
              </Link>
            ))}

            {!isLoggedIn ? (
              <Link
                href="/login"
                className="bg-primary text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                Login
              </Link>
            ) : (
              <div className="flex items-center gap-4">
                <div className="relative" ref={dropdownRef}>
                  <button 
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      if (!showNotifications) handleMarkAsRead();
                    }}
                    className="relative p-2 text-slate-500 hover:text-slate-900 transition-colors rounded-full hover:bg-slate-100 focus:outline-none"
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
                    )}
                  </button>
                  
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
                      <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                        <h3 className="font-semibold text-slate-900">Notifications</h3>
                        {unreadCount > 0 && <span className="text-xs bg-red-100 text-red-600 px-2.5 py-0.5 rounded-full font-medium">{unreadCount} New</span>}
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-sm text-slate-500">No notifications yet</div>
                        ) : (
                          <div className="divide-y divide-slate-50">
                            {notifications.map(n => {
                              let href = "#";
                              if (n.refType === "profile") href = `/profile/${n.refId}`;
                              else if (n.refType === "chat") href = `/chat?matchId=${n.refId}`;
                              else if (n.refType === "session") href = `/session#${n.refId}`;
                              else if (n.refType === "discover") href = "/discover";
                              else if (n.refType === "match") href = `/chat?matchId=${n.refId}`;
                              return (
                                <Link 
                                  href={href} 
                                  key={n._id} 
                                  onClick={() => {
                                    console.log(
                                      "Notification clicked:",
                                      n.type,
                                      n.refType,
                                      n.refId
                                    );
                                    setShowNotifications(false);
                                  }}
                                  className={`p-4 hover:bg-slate-50 transition-colors block ${!n.read ? 'bg-blue-50/30' : ''}`}
                                >
                                  <p className="text-sm text-slate-800">{n.message}</p>
                                  <span className="text-xs text-slate-400 mt-1.5 block">{formatTime(n.createdAt)}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center sm:hidden">
            <button
              onClick={toggleMenu}
              className="text-slate-500 hover:text-slate-900 focus:outline-none"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="sm:hidden bg-white border-b border-slate-100">
          <div className="pt-2 pb-3 space-y-1 px-4">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`block px-3 py-2 rounded-lg text-base font-medium ${
                  isActive(link.href)
                    ? 'bg-blue-50 text-primary'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {link.name}
              </Link>
            ))}
            {!isLoggedIn ? (
              <Link
                href="/login"
                onClick={() => setIsOpen(false)}
                className="block w-full mt-4 text-center bg-primary text-white px-3 py-2 rounded-lg text-base font-medium hover:bg-blue-600"
              >
                Login
              </Link>
            ) : (
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="block w-full text-center mt-4 bg-slate-100 text-slate-700 px-3 py-2 rounded-lg text-base font-medium hover:bg-slate-200"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
