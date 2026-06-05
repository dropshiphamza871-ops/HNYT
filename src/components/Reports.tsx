/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  Calendar,
  DollarSign,
  TrendingUp,
  Award,
  Download,
  Printer,
  ChevronDown,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import * as XLSX from "xlsx";
import { CallRecord, User, CallStatus } from "../types";

interface ReportsProps {
  calls: CallRecord[];
  users: User[];
}

export default function Reports({ calls, users }: ReportsProps) {
  // Query Filters state
  const [filterUser, setFilterUser] = useState("All");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [filterOffer, setFilterOffer] = useState("All");
  const [filterOutcome, setFilterOutcome] = useState("All");
  const [minRevenue, setMinRevenue] = useState("");
  const [maxRevenue, setMaxRevenue] = useState("");

  // Process filters
  const filteredCalls = calls.filter((call) => {
    // 1. User Filter
    const matchesUser = filterUser === "All" || call.assignedUserId === filterUser;

    // 2. Date Filter
    let matchesDate = true;
    if (filterStartDate) {
      matchesDate = matchesDate && call.date >= filterStartDate;
    }
    if (filterEndDate) {
      matchesDate = matchesDate && call.date <= filterEndDate;
    }

    // 3. Website Offer Filter
    const matchesOffer = filterOffer === "All" || call.websiteOffer === filterOffer;

    // 4. Outcome Status Filter
    const matchesOutcome = filterOutcome === "All" || call.status === filterOutcome;

    // 5. Revenue boundaries
    let matchesRevenue = true;
    if (minRevenue) {
      matchesRevenue = matchesRevenue && call.websitePrice >= Number(minRevenue);
    }
    if (maxRevenue) {
      matchesRevenue = matchesRevenue && call.websitePrice <= Number(maxRevenue);
    }

    return matchesUser && matchesDate && matchesOffer && matchesOutcome && matchesRevenue;
  });

  // Calculate stats for current filter layout
  const totalCallsFiltered = filteredCalls.length;
  const closedDealsFiltered = filteredCalls.filter(c => c.websiteOffer === "Yes");
  const revenueFiltered = filteredCalls.reduce((sum, c) => sum + c.websitePrice, 0);
  const conversionRateFiltered = totalCallsFiltered > 0 ? Math.round((closedDealsFiltered.length / totalCallsFiltered) * 100) : 0;

  // EXCEL EXPORTER (SheetJS)
  const handleExportToExcel = () => {
    if (totalCallsFiltered === 0) {
      alert("No data available to translate to Excel. Adjust your filters first.");
      return;
    }

    const formattedDataForSheet = filteredCalls.map((call) => {
      const assignedManager = users.find(u => u.id === call.assignedUserId || u.username === call.assignedUserId)?.username || call.assignedUserId;
      return {
        "Company Name": call.companyName,
        "Contact Person": call.contactPerson || "None",
        "Primary Phone": call.phone1,
        "Secondary Phone": call.phone2 || "None",
        "Call Date": call.date,
        "Status": call.status,
        "Website Offer Accepted": call.websiteOffer,
        "Website Price (EGP)": call.websitePrice,
        "Assigned Manager": assignedManager,
        "Follow-Up Date": call.followUpDate || "None",
        "Younis Helped": call.helpedByYounis ? "Yes" : "No",
        "Commission Younis (EGP)": call.commissionYounis,
        "Profit Owner (EGP)": call.profitOwner,
        "Notes": call.notes
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(formattedDataForSheet);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Blaze Filtered Leads");
    
    // Auto design cell widths beautifully
    const maxColumnWidths = [{ wch: 25 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 15 }, { wch: 22 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 30 }];
    worksheet["!cols"] = maxColumnWidths;

    XLSX.writeFile(workbook, `Blaze_CRM_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // PDF EXPORT (Native print style launcher)
  const handlePrintReport = () => {
    window.print();
  };

  const handleClearFilters = () => {
    setFilterUser("All");
    setFilterStartDate("");
    setFilterEndDate("");
    setFilterOffer("All");
    setFilterOutcome("All");
    setMinRevenue("");
    setMaxRevenue("");
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4 no-print">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Corporate Statement Board
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">Reports & Ledger Prints</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            Filter calls by deals, revenue buckets, outcome types, or temporal ranges and immediately output vector PDFs or Excel.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportToExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl border border-emerald-500/10 flex items-center gap-2 text-xs cursor-pointer shadow-md shadow-emerald-500/5 transition-all"
          >
            <FileSpreadsheet className="h-4.5 w-4.5" />
            <span>Generate Excel Sheet</span>
          </button>
          
          <button
            onClick={handlePrintReport}
            className="bg-[#1a1a1d] hover:bg-orange-500/10 text-orange-500 hover:text-orange-400 font-semibold px-4 py-2.5 rounded-xl border border-[#27272a] hover:border-orange-500/20 flex items-center gap-2 text-xs cursor-pointer transition-all"
          >
            <Printer className="h-4.5 w-4.5" />
            <span>Export to vector PDF (Print)</span>
          </button>
        </div>
      </div>

      {/* Styled Printable Brand Header */}
      <div className="hidden print:block mb-8 text-center border-b border-zinc-700 pb-5">
        <h1 className="text-3xl font-display font-bold text-slate-800">BLAZE LEADS CRM SYSTEM REPORT</h1>
        <p className="text-xs text-slate-500 mt-1">Authorized corporate metrics statement sheet | Database State synced online</p>
        <p className="text-[10px] text-slate-400 mt-0.5">Date generated: {new Date().toLocaleString()}</p>
      </div>

      {/* Query filtration grid */}
      <div className="bg-[#121214] border border-[#27272a] p-5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        {/* Manager selector */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Communication Manager</label>
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white uppercase focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All team members</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.username}</option>
            ))}
          </select>
        </div>

        {/* Date Ranges */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Start Date</label>
          <input
            type="date"
            value={filterStartDate}
            onChange={(e) => setFilterStartDate(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">End Date</label>
          <input
            type="date"
            value={filterEndDate}
            onChange={(e) => setFilterEndDate(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          />
        </div>

        {/* Status filtration */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Call Outcome status</label>
          <select
            value={filterOutcome}
            onChange={(e) => setFilterOutcome(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-3 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All Outcomes</option>
            <option value="No Answer">No Answer</option>
            <option value="Answered">Answered</option>
            <option value="Interested">Interested</option>
            <option value="Not Interested">Not Interested</option>
            <option value="Follow Up Needed">Follow Up Needed</option>
          </select>
        </div>

        {/* Web deal offer toggles */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Website Agreement</label>
          <select
            value={filterOffer}
            onChange={(e) => setFilterOffer(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All details</option>
            <option value="Yes">Accepted deal parameters (Yes)</option>
            <option value="No">No / Not Yet</option>
          </select>
        </div>

        {/* Minimum price EGP */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Minimum Deal Volume (EGP)</label>
          <input
            type="number"
            value={minRevenue}
            onChange={(e) => setMinRevenue(e.target.value)}
            placeholder="0"
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-mono"
          />
        </div>

        {/* Maximum price EGP */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Maximum Deal Volume (EGP)</label>
          <input
            type="number"
            value={maxRevenue}
            onChange={(e) => setMaxRevenue(e.target.value)}
            placeholder="15000"
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-mono"
          />
        </div>

        {/* Reset filters action */}
        <div className="flex items-end">
          <button
            onClick={handleClearFilters}
            className="w-full bg-[#1a1a1d] hover:bg-orange-500/10 text-orange-500 hover:text-orange-400 font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-[#27272a] hover:border-orange-500/20 cursor-pointer transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reset filters</span>
          </button>
        </div>
      </div>

      {/* Summary card print grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:text-black">
        <div className="bg-[#121214] border border-[#27272a] p-4 rounded-xl shadow-md flex justify-between items-center print-card">
          <div className="text-xs">
            <span className="text-[#a1a1aa] font-semibold block uppercase tracking-wide">Total Calls Filtered</span>
            <span className="text-2xl font-bold text-white print:text-black mt-2 block">{totalCallsFiltered}</span>
          </div>
          <p className="text-[10px] text-[#71717a] font-mono">COUNT</p>
        </div>

        <div className="bg-[#121214] border border-[#27272a] p-4 rounded-xl shadow-md flex justify-between items-center print-card">
          <div className="text-xs">
            <span className="text-[#a1a1aa] font-semibold block uppercase tracking-wide">Total Deals Closed</span>
            <span className="text-2xl font-bold text-orange-500 print:text-black mt-2 block">{closedDealsFiltered.length}</span>
          </div>
          <p className="text-[10px] text-[#71717a] font-mono">DEALS</p>
        </div>

        <div className="bg-[#121214] border border-[#27272a] p-4 rounded-xl shadow-md flex justify-between items-center print-card">
          <div className="text-xs">
            <span className="text-[#a1a1aa] font-semibold block uppercase tracking-wide">Conversion efficiency</span>
            <span className="text-2xl font-bold text-orange-400 print:text-black mt-2 block">{conversionRateFiltered}%</span>
          </div>
          <p className="text-[10px] text-[#71717a] font-mono">RATIO</p>
        </div>

        <div className="bg-[#121214] border border-[#27272a] p-4 rounded-xl shadow-md flex justify-between items-center print-card">
          <div className="text-xs">
            <span className="text-[#a1a1aa] font-semibold block uppercase tracking-wide">Statement Revenue</span>
            <span className="text-2xl font-bold text-emerald-400 print:text-black mt-2 block">{revenueFiltered.toLocaleString()} EGP</span>
          </div>
          <p className="text-[10px] text-[#71717a] font-mono">CURRENCY</p>
        </div>
      </div>

      {/* Synced leads report body */}
      <div className="bg-[#121214] border border-[#27272a] rounded-2xl overflow-hidden shadow-xl print-card print:text-black">
        <div className="p-4 bg-zinc-950/20 border-b border-[#27272a] text-xs font-semibold uppercase tracking-wider text-[#a1a1aa] flex justify-between print:bg-transparent">
          <span>Active Filtered Results ({totalCallsFiltered})</span>
          <span className="font-mono text-[9px] text-[#71717a]">BLAZE STATEMENT LEDGER</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#1a1a1d] border-b border-[#27272a] text-[#a1a1aa] font-bold uppercase tracking-wider text-[9px] print:border-slate-300">
                <th className="py-3 px-4">Company Name</th>
                <th className="py-3 px-4 text-orange-400">Phone Number</th>
                <th className="py-3 px-4">Call Date</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Offer Choice</th>
                <th className="py-3 px-4 text-emerald-400">Price (EGP)</th>
                <th className="py-3 px-4 font-bold">Assigned Manager</th>
                <th className="py-3 px-4 print:hidden">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272a]/50 text-slate-300 print:text-black">
              {filteredCalls.length > 0 ? (
                filteredCalls.map((call) => (
                  <tr key={call.id} className="hover:bg-orange-500/5 cursor-default transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-100">{call.companyName}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-orange-400">{call.phone1}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#71717a]">{call.date}</td>
                    <td className="py-3 px-4">
                      <span className="uppercase text-[9px] font-extrabold text-orange-400">{call.status}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${call.websiteOffer === "Yes" ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-800 text-zinc-400"}`}>
                        {call.websiteOffer}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-emerald-400">{call.websitePrice.toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-200">
                      {users.find(u => u.id === call.assignedUserId || u.username === call.assignedUserId)?.username || call.assignedUserId}
                    </td>
                    <td className="py-3 px-4 text-[#71717a] italic truncate max-w-xs print:hidden">{call.notes || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#71717a]">
                    <AlertCircle className="h-9 w-9 text-[#27272a] block mx-auto mb-2" />
                    <span className="font-bold text-xs">No records matching the selected statement filters.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
