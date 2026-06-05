/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  TrendingUp,
  BarChart3,
  Percent,
  CircleDollarSign,
  Briefcase,
  Users2,
  Coins,
  Gem,
  Award,
  Flame,
  LineChart
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  Legend,
  PieChart,
  Pie
} from "recharts";
import { CallRecord, User } from "../types";

interface BusinessDashboardProps {
  calls: CallRecord[];
  users: User[];
}

export default function BusinessDashboard({ calls, users }: BusinessDashboardProps) {
  // Aggregate company-wide metrics
  const totalCalls = calls.length;
  
  const answeredCalls = calls.filter((c) => c.status === "Answered" || c.status === "Interested" || c.status === "Follow Up Needed");
  const answeredCount = answeredCalls.length;

  const dealsClosed = calls.filter((c) => c.websiteOffer === "Yes");
  const dealsCount = dealsClosed.length;

  const totalRevenue = calls.reduce((sum, c) => sum + c.websitePrice, 0);

  const acceptanceRate = totalCalls > 0 ? Math.round((calls.filter(c => c.websiteOffer === "Yes").length / totalCalls) * 100) : 0;
  const conversionRate = totalCalls > 0 ? Math.round((dealsCount / totalCalls) * 100) : 0;

  const averageDealValue = dealsCount > 0 ? Math.round(totalRevenue / dealsCount) : 0;

  // Render real-time outcomes. If no calls are logged, load a polished preview baseline to keep the dashboard visual.
  const hasCallsData = calls.length > 0;
  
  const outcomeStats = hasCallsData ? [
    { name: "Answered", value: calls.filter(c => c.status === "Answered").length, color: "#f97316" }, // orange-500
    { name: "No Answer", value: calls.filter(c => c.status === "No Answer").length, color: "#3f3f46" },  // zinc-700
    { name: "Interested", value: calls.filter(c => c.status === "Interested").length, color: "#fbbf24" }, // amber-400
    { name: "Not Interested", value: calls.filter(c => c.status === "Not Interested").length, color: "#71717a" }, // zinc-500
    { name: "Follow Up", value: calls.filter(c => c.status === "Follow Up Needed").length, color: "#ea580c" }, // orange-600
  ] : [
    { name: "Answered", value: 45, color: "#f97316" },
    { name: "No Answer", value: 30, color: "#3f3f46" },
    { name: "Interested", value: 15, color: "#fbbf24" },
    { name: "Not Interested", value: 10, color: "#71717a" },
    { name: "Follow Up", value: 12, color: "#ea580c" },
  ];

  // Top Performing Users ranking
  const prepareRankingData = () => {
    return users.map((user) => {
      const userCallList = calls.filter(c => c.assignedUserId === user.id || c.assignedUserId === user.username);
      const userLoggedCount = userCallList.length;
      const userDealsClosed = userCallList.filter(c => c.websiteOffer === "Yes").length;
      const userSalesVolume = userCallList.reduce((sum, c) => sum + c.websitePrice, 0);

      return {
        name: user.username,
        calls: userLoggedCount,
        deals: userDealsClosed,
        sales: userSalesVolume,
        role: user.role
      };
    }).sort((a,b) => b.sales - a.sales);
  };

  const rankings = prepareRankingData();

  // MAIN RENDER WITH TARGETS & FORECASTING REMOVED
  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Executive Analytics Hub
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">
            Blaze Leads <span className="text-orange-500">Business Dashboard</span>
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            In-depth operational metrics, conversion trends, and top closers ledger hierarchy.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-[#121214] border border-[#27272a] rounded-xl px-4 py-2.5 shadow-md">
          <Gem className="text-orange-500 h-5 w-5" />
          <div>
            <span className="text-[10px] text-[#71717a] block uppercase font-bold">Total Operations</span>
            <span className="text-xs font-semibold text-slate-100 font-mono">{(totalRevenue).toLocaleString()} EGP Revenue</span>
          </div>
        </div>
      </div>

      {/* Grid containing high-fidelity numerical cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#121214] border border-[#27272a] p-5 rounded-2xl shadow-xl flex items-center justify-between group hover:border-orange-500/40 transition-all">
          <div>
            <span className="text-xs text-[#a1a1aa] font-medium block uppercase tracking-wider mb-2">Total Revenue</span>
            <p className="text-3xl font-display font-bold text-orange-500 font-semibold">{totalRevenue.toLocaleString()}</p>
            <span className="text-[10px] text-[#71717a] block mt-1.5 font-mono">EGYPTIAN POUNDS</span>
          </div>
          <div className="h-11 w-11 rounded-xl bg-orange-600/10 border border-orange-505/20 flex items-center justify-center text-orange-500">
            <CircleDollarSign className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#121214] border border-[#27272a] p-5 rounded-2xl shadow-xl flex items-center justify-between group hover:border-orange-500/40 transition-all">
          <div>
            <span className="text-xs text-[#a1a1aa] font-medium block uppercase tracking-wider mb-2">Average Deal Size</span>
            <p className="text-3xl font-display font-bold text-orange-500">{averageDealValue.toLocaleString()}</p>
            <span className="text-[10px] text-[#71717a] block mt-1.5 font-mono">EGP PER WEBSITE DEAL</span>
          </div>
          <div className="h-11 w-11 rounded-xl bg-orange-600/10 border border-orange-505/20 flex items-center justify-center text-orange-500">
            <Briefcase className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#121214] border border-[#27272a] p-5 rounded-2xl shadow-xl flex items-center justify-between group hover:border-amber-500/40 transition-all">
          <div>
            <span className="text-xs text-[#a1a1aa] font-medium block uppercase tracking-wider mb-2">Acceptance Rate</span>
            <p className="text-3xl font-display font-bold text-amber-500">{acceptanceRate}%</p>
            <span className="text-[10px] text-[#71717a] block mt-1.5 font-mono">WEBSITE OFFER RATIO</span>
          </div>
          <div className="h-11 w-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Percent className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#121214] border border-[#27272a] p-5 rounded-2xl shadow-xl flex items-center justify-between group hover:border-orange-500/40 transition-all">
          <div>
            <span className="text-xs text-[#a1a1aa] font-medium block uppercase tracking-wider mb-2">Leads Conversion</span>
            <p className="text-3xl font-display font-bold text-orange-500">{conversionRate}%</p>
            <span className="text-[10px] text-[#71717a] block mt-1.5 font-mono">DEAL CONVERSION INDEX</span>
          </div>
          <div className="h-11 w-11 rounded-xl bg-orange-600/10 border border-orange-505/20 flex items-center justify-center text-orange-500">
            <BarChart3 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Charts & Rankings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Outcome analytics circular graph */}
        <div className="bg-[#121214] border border-[#27272a] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-display font-semibold text-lg text-white mb-1">Call Outcome Segments</h3>
              <p className="text-xs text-[#a1a1aa]">
                {hasCallsData 
                  ? "Breakdown of communication statuses logged across all clients." 
                  : "Standard reference breakdown (Demo Baseline)."}
              </p>
            </div>
            {!hasCallsData && (
              <span className="text-[9px] font-mono font-bold bg-[#1a1a1d] text-[#a1a1aa] px-2 py-0.5 rounded border border-[#27272a] uppercase tracking-wider shrink-0 mt-0.5">Preview</span>
            )}
          </div>

          <div className="h-64 w-full my-4 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip contentStyle={{ backgroundColor: "#121214", borderRadius: "10px", borderColor: "#27272a" }} />
                <Pie
                  data={outcomeStats.filter(s => s.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  nameKey="name"
                >
                  {outcomeStats.filter(s => s.value > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs pt-4 border-t border-[#27272a]/40">
            {outcomeStats.map((stat) => {
              const totalVal = outcomeStats.reduce((sum, s) => sum + s.value, 0);
              const percentage = totalVal > 0 ? Math.round((stat.value / totalVal) * 100) : 0;
              return (
                <div key={stat.name} className="flex items-center gap-2 bg-zinc-950/20 px-2.5 py-1.5 rounded-lg border border-[#27272a]/45">
                  <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: stat.color }}></span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[#a1a1aa] block text-[10px] uppercase font-semibold truncate">{stat.name}</span>
                    <span className="font-bold text-slate-100 font-mono text-[11px] block mt-0.5">
                      {stat.value} <span className="text-[9px] text-[#71717a] font-normal">({percentage}%)</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: User performance Rankings */}
        <div className="bg-[#121214] border border-[#27272a] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Award className="h-5 w-5 text-orange-500" />
              <h3 className="font-display font-semibold text-lg text-white">Top Sales Rankings</h3>
            </div>
            <p className="text-xs text-[#a1a1aa]">Evaluating team managers by overall deal monetary closure sizes.</p>
          </div>

          <div className="space-y-3.5 my-6 flex-1 max-h-[320px] overflow-y-auto pr-1">
            {rankings.map((userStats, idx) => {
              const bgColors = ["border-orange-500/40 bg-orange-500/5", "border-zinc-500/40 bg-zinc-700/5", "border-orange-850/40 bg-orange-700/5"];
              const rankCls = idx < 3 ? bgColors[idx] : "border-[#27272a] bg-[#1a1a1d]/40";

              return (
                <div key={userStats.name} className={`p-4 border rounded-xl flex items-center justify-between gap-3 text-xs ${rankCls}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-display font-bold text-base text-orange-500/70 h-8 w-6 flex items-center justify-center">#{idx + 1}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-100 text-sm truncate">{userStats.name}</p>
                      <p className="text-[10px] text-[#71717a] font-mono uppercase tracking-wider mt-0.5">{userStats.role}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <p className="font-bold text-orange-500 text-sm">{userStats.sales.toLocaleString()} EGP</p>
                    <p className="text-[10px] text-[#71717a] font-medium mt-0.5">{userStats.deals} deals closed</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-zinc-950/25 border border-[#27272a]/60 rounded-xl text-[11px] text-[#a1a1aa] flex items-center gap-2">
            <span className="font-bold text-orange-500 font-mono uppercase bg-orange-500/10 px-2 py-0.5 border border-orange-500/20 rounded">Real-time</span>
            <span>Standings automatically adjust upon logging new deals or deleting calls.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
