/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Lock, User as UserIcon, ShieldAlert, KeyRound, CheckSquare } from "lucide-react";
import { User } from "../types";

interface LoginScreenProps {
  onLoginSuccess: (user: User, staySignedIn: boolean) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [staySignedIn, setStaySignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all credentials.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      onLoginSuccess(data.user, staySignedIn);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const autofillUser = (user: "hamza" | "younis") => {
    if (user === "hamza") {
      setUsername("Hamza");
      setPassword("H,a,m,z,o,z,o378739ysxyyge0");
    } else {
      setUsername("Younis");
      setPassword("y.o-u108283id8deydjdgeh");
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-[#09090b] px-4 relative overflow-hidden">
      {/* Background Decorative Accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-600/5 rounded-full filter blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-600/5 rounded-full filter blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#121214] border border-[#27272a] rounded-2xl p-8 shadow-2xl relative z-10 animate-fade-in">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="h-14 w-14 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-600/20 mb-3 animate-pulse">
            <Lock className="text-white h-7 w-7" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Blaze Leads</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Enterprise CRM & Commission Matrix</p>
        </div>

        {error && (
          <div className="mb-5 bg-red-950/30 border border-red-900/50 text-red-200 text-xs rounded-lg p-3.5 flex items-start gap-3">
            <ShieldAlert className="h-4.5 w-4.5 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-[#a1a1aa] text-xs font-semibold uppercase tracking-wider mb-2">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
                <UserIcon className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-[#1c1c1f] border border-[#27272a] rounded-xl py-3 pl-10 pr-4 text-white placeholder-[#71717a] focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                placeholder="Manager Username"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#a1a1aa] text-xs font-semibold uppercase tracking-wider mb-2">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
                <KeyRound className="h-4 w-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1c1c1f] border border-[#27272a] rounded-xl py-3 pl-10 pr-4 text-white placeholder-[#71717a] focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                placeholder="••••••••••••••••"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#a1a1aa] select-none">
              <input
                type="checkbox"
                checked={staySignedIn}
                onChange={(e) => setStaySignedIn(e.target.checked)}
                className="accent-orange-500 h-4 w-4 rounded bg-[#1c1c1f] border-[#27272a] focus:ring-0 focus:ring-offset-0"
              />
              <span>Keep me signed in</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-500 text-white font-semibold py-3 rounded-xl transition-all shadow-md shadow-orange-950/20 hover:shadow-orange-900/30 active:translate-y-px disabled:opacity-50 disabled:pointer-events-none mt-2 cursor-pointer"
          >
            {loading ? "Verifying Credentials..." : "Access Control Gate"}
          </button>
        </form>

        <div className="mt-8 border-t border-[#27272a] pt-6">
          <p className="text-[#71717a] text-[11px] font-medium uppercase tracking-wider mb-3 text-center">Quick Access Profiles (Autofill)</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => autofillUser("hamza")}
              className="bg-[#1a1a1d] border border-[#27272a] hover:bg-[#1c1c1f] text-xs text-[#a1a1aa] py-2.5 px-3 rounded-xl transition-all hover:border-[#333336] text-left flex flex-col justify-between cursor-pointer"
            >
              <span className="font-semibold text-white">Owner Admin</span>
              <span className="text-[10px] text-orange-500 mt-1 font-bold">Hamza (Full Access)</span>
            </button>
            <button
              onClick={() => autofillUser("younis")}
              className="bg-[#1a1a1d] border border-[#27272a] hover:bg-[#1c1c1f] text-xs text-[#a1a1aa] py-2.5 px-3 rounded-xl transition-all hover:border-[#333336] text-left flex flex-col justify-between cursor-pointer"
            >
              <span className="font-semibold text-white">Co-Owner Admin</span>
              <span className="text-[10px] text-orange-500 mt-1 font-bold">Younis (Analytics)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
