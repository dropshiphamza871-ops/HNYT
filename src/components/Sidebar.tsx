/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  LayoutDashboard,
  PhoneCall,
  Database,
  Coins,
  Users,
  FileBarChart,
  LogOut,
  FolderLock,
  Wallet,
  ShieldCheck,
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { User } from "../types";

interface SidebarProps {
  currentUser: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  userBalance: number;
}

export default function Sidebar({ currentUser, activeTab, setActiveTab, onLogout, userBalance }: SidebarProps) {
  const isOwner = currentUser.role === "Owner";

  const [isCollapsed, setIsCollapsed] = React.useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("sidebar-collapsed") === "true";
    }
    return false;
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebar-collapsed", String(next));
      return next;
    });
  };

  const navigationItems = [
    {
      id: "personal-dashboard",
      name: "My Dashboard",
      icon: LayoutDashboard,
      roles: ["Owner", "Co-Owner"]
    },
    {
      id: "business-dashboard",
      name: "Business Dashboard",
      icon: TrendingUp,
      roles: ["Owner"]
    },
    {
      id: "call-tracking",
      name: "Call Tracking",
      icon: PhoneCall,
      roles: ["Owner", "Co-Owner"]
    },
    {
      id: "business-database",
      name: "Leads Database",
      icon: Database,
      roles: ["Owner", "Co-Owner"] // Everyone needs to search/link lead database
    },
    {
      id: "money-management",
      name: "Money Matrix",
      icon: Coins,
      roles: ["Owner"]
    },
    {
      id: "account-management",
      name: "Team & Security",
      icon: Users,
      roles: ["Owner"]
    },
    {
      id: "reports",
      name: "Reports & Logs",
      icon: FileBarChart,
      roles: ["Owner", "Co-Owner"]
    }
  ];

  return (
    <aside className={`transition-all duration-300 ease-in-out bg-[#121214] border-r border-[#27272a] shrink-0 flex flex-col min-h-screen ${isCollapsed ? "w-20" : "w-64"}`}>
      {/* Branding and Title */}
      <div className={`p-4 border-b border-[#27272a] flex ${isCollapsed ? "flex-col gap-4 items-center" : "items-center justify-between"} transition-all duration-300`}>
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-orange-600 flex items-center justify-center shadow-lg shadow-orange-950/30 shrink-0">
            <ShieldCheck className="text-white h-5 w-5" />
          </div>
          {!isCollapsed && (
            <div className="transition-all duration-300 ease-in-out">
              <span className="font-display font-semibold text-white text-base tracking-wide block border border-solid border-orange-500/40 bg-orange-500/10 px-2 py-0.5 rounded-lg text-center font-mono">HNYT System</span>
              <span className="text-[10px] text-orange-500 font-mono tracking-wider uppercase block mt-1">System active</span>
            </div>
          )}
        </div>
        
        <button
          onClick={toggleCollapse}
          id="sidebar-minimize-btn"
          aria-label={isCollapsed ? "Expand sidebar" : "Minimize sidebar"}
          className="h-8 w-8 rounded-lg border border-[#27272a] text-[#71717a] hover:text-white hover:bg-[#1c1c1f] flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation list */}
      <nav className={`flex-1 ${isCollapsed ? "px-2 py-6" : "px-4 py-8"} space-y-1.5 overflow-y-auto transition-all`}>
        {!isCollapsed ? (
          <p className="text-[#52525b] text-[10px] font-bold uppercase tracking-widest px-3 mb-3">Enterprise Core</p>
        ) : (
          <div className="h-px bg-[#27272a]/50 my-4 mx-2" />
        )}
        
        {navigationItems.map((item) => {
          if (!item.roles.includes(currentUser.role)) return null;
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={isCollapsed ? item.name : undefined}
              className={`w-full flex items-center ${isCollapsed ? "justify-center py-3" : "gap-3 px-3.5 py-3"} rounded-lg text-sm font-medium transition-all duration-150 border-l-2 ${
                isActive
                  ? "bg-orange-600/10 text-orange-500 border-orange-500"
                  : "text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#fafafa] border-transparent"
              }`}
            >
              <IconComponent className={`h-4.5 w-4.5 shrink-0 ${isActive ? "text-orange-500" : "text-[#71717a]"}`} />
              {!isCollapsed && <span>{item.name}</span>}
            </button>
          );
        })}
      </nav>

      {/* User profile bottom details */}
      <div className={`p-4 border-t border-[#27272a] bg-[#1a1a1d] transition-all duration-300 ${isCollapsed ? "px-2" : ""}`}>
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-4">
            {/* Simple Balance Tooltip Trigger / Avatar */}
            <div 
              title={`Wallet: ${userBalance.toLocaleString()} EGP (${currentUser.username} - ${currentUser.role})`}
              className="relative group cursor-help"
            >
              {currentUser.profilePicture ? (
                <img
                  src={currentUser.profilePicture}
                  alt={currentUser.username}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-lg object-cover ring-2 ring-orange-500/30"
                />
              ) : (
                <div className="h-10 w-10 rounded-lg bg-orange-600/20 text-orange-500 font-bold flex items-center justify-center border border-orange-500/20">
                  {currentUser.username.charAt(0).toUpperCase()}
                </div>
              )}
              {/* Green active pulse indicator corner badge */}
              <span className="absolute -bottom-1 -right-1 h-3 w-3 bg-emerald-500 border-2 border-[#1a1a1d] rounded-full animate-pulse"></span>
            </div>

            {/* Logout button */}
            <button
              onClick={onLogout}
              title="Exit Blaze leads"
              className="h-9 w-9 rounded-lg text-red-450 hover:bg-red-950/20 hover:text-red-300 border border-transparent hover:border-red-900/30 flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        ) : (
          <>
            <div className="bg-[#1c1c1f] border border-[#27272a] rounded-xl p-3 mb-3">
              <div className="flex items-center gap-3">
                {currentUser.profilePicture ? (
                  <img
                    src={currentUser.profilePicture}
                    alt={currentUser.username}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg object-cover ring-2 ring-orange-500/30"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-orange-600/20 text-orange-500 font-bold flex items-center justify-center border border-orange-500/20">
                    {currentUser.username.charAt(0).toUpperCase()}
                  </div>
                )}
                
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-sm text-[#fafafa] truncate block">{currentUser.username}</span>
                  <span className="text-[10px] text-orange-500 font-bold flex items-center gap-1.5 uppercase tracking-wider mt-0.5">
                    <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
                    {currentUser.role}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#27272a] flex items-center justify-between text-xs">
                <span className="text-[#a1a1aa] flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5 text-[#71717a]" />
                  <span>Wallet:</span>
                </span>
                <span className="font-mono font-semibold text-emerald-400 text-sm">
                  {userBalance.toLocaleString()} <span className="text-[10px]">EGP</span>
                </span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-red-450 hover:bg-red-950/20 hover:text-red-300 border border-transparent hover:border-red-900/30 transition-all duration-150 cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
              <span>Exit Blaze leads</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
