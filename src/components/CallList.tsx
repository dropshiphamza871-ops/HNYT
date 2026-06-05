/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Phone,
  Check,
  UserCheck,
  HelpCircle,
  FileSpreadsheet,
  AlertCircle
} from "lucide-react";
import { CallRecord, CallStatus, User, Business } from "../types";

interface CallListProps {
  currentUser: User;
  calls: CallRecord[];
  users: User[];
  businesses: Business[];
  onAddCall: (data: Partial<CallRecord>) => Promise<any>;
  onEditCall: (callId: string, data: Partial<CallRecord>) => Promise<any>;
  onDeleteCall: (callId: string) => Promise<any>;
}

export default function CallList({
  currentUser,
  calls,
  users,
  businesses,
  onAddCall,
  onEditCall,
  onDeleteCall
}: CallListProps) {
  const isOwner = currentUser.role === "Owner";
  const isCoOwner = currentUser.role === "Co-Owner";
  const isPrivileged = isOwner || isCoOwner;

  // Search & Filter state variables
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [userFilter, setUserFilter] = useState<string>("All");
  const [offerFilter, setOfferFilter] = useState<string>("All");

  // Interaction Form Modal state variables
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [activeCallId, setActiveCallId] = useState<string | null>(null);

  // Form Fields
  const [companyName, setCompanyName] = useState("");
  const [phone1, setPhone1] = useState("");
  const [phone2, setPhone2] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [contactPerson, setContactPerson] = useState("");
  const [status, setStatus] = useState<CallStatus>("No Answer");
  const [websiteOffer, setWebsiteOffer] = useState<"Yes" | "No">("No");
  const [websitePrice, setWebsitePrice] = useState("0");
  const [notes, setNotes] = useState("");
  const [assignedUserId, setAssignedUserId] = useState(currentUser.id);
  const [followUpDate, setFollowUpDate] = useState("");
  const [helpedByYounis, setHelpedByYounis] = useState(false);

  // Leads database search-autofill dropdown selection
  const [leadSearchQuery, setLeadSearchQuery] = useState("");
  const [showLeadsDropdown, setShowLeadsDropdown] = useState(false);

  // Filtered Calls Array
  const filteredCalls = calls.filter((call) => {
    const matchesSearch =
      call.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      call.phone1.includes(searchTerm) ||
      call.contactPerson.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "All" || call.status === statusFilter;
    const matchesUser = userFilter === "All" || call.assignedUserId === userFilter;
    const matchesOffer = offerFilter === "All" || call.websiteOffer === offerFilter;

    return matchesSearch && matchesStatus && matchesUser && matchesOffer;
  });

  const handleOpenCreateModal = () => {
    setModalMode("create");
    setCompanyName("");
    setPhone1("");
    setPhone2("");
    setDate(new Date().toISOString().split("T")[0]);
    setContactPerson("");
    setStatus("No Answer");
    setWebsiteOffer("No");
    setWebsitePrice("0");
    setNotes("");
    setAssignedUserId(currentUser.id);
    setFollowUpDate("");
    setHelpedByYounis(false);
    setLeadSearchQuery("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (call: CallRecord) => {
    // Check permission rules: Co-owner Younis cannot edit or delete Owner data
    const callOwner = users.find(u => u.id === call.assignedUserId || u.username === call.assignedUserId);
    const isOwnerCall = callOwner?.role === "Owner";
    
    if (!isOwner && isOwnerCall) {
      alert("Permission Denied: Co-owners cannot modify call records populated by the Owner.");
      return;
    }

    setModalMode("edit");
    setActiveCallId(call.id);
    setCompanyName(call.companyName);
    setPhone1(call.phone1);
    setPhone2(call.phone2);
    setDate(call.date);
    setContactPerson(call.contactPerson);
    setStatus(call.status);
    setWebsiteOffer(call.websiteOffer);
    setWebsitePrice(String(call.websitePrice));
    setNotes(call.notes);
    setAssignedUserId(call.assignedUserId);
    setFollowUpDate(call.followUpDate);
    setHelpedByYounis(call.helpedByYounis);
    setIsModalOpen(true);
  };

  const handleSelectLeadFromDatabase = (biz: Business) => {
    setCompanyName(biz.name);
    setPhone1(biz.phone);
    if (!notes) {
      setNotes(`Imported Category: ${biz.category}`);
    }
    setShowLeadsDropdown(false);
    setLeadSearchQuery(biz.name);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !phone1) {
      alert("Please provide the company name and main mobile/phone number.");
      return;
    }

    const payload = {
      companyName,
      phone1,
      phone2,
      date,
      contactPerson,
      status,
      websiteOffer,
      websitePrice: Number(websitePrice) || 0,
      notes,
      assignedUserId,
      followUpDate,
      helpedByYounis
    };

    try {
      if (modalMode === "create") {
        await onAddCall(payload);
      } else if (modalMode === "edit" && activeCallId) {
        await onEditCall(activeCallId, payload);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to persist call transaction.");
    }
  };

  const handleDeleteClick = async (callId: string, company: string) => {
    const record = calls.find(c => c.id === callId);
    if (!record) return;

    const isAssigned = record.assignedUserId === currentUser.id || record.assignedUserId === currentUser.username;
    const isOwnerOrCoOwner = currentUser.role === "Owner" || currentUser.role === "Co-Owner";
    
    if (!isOwnerOrCoOwner && !isAssigned) {
      alert("Access Denied: You cannot delete call records assigned to another manager.");
      return;
    }

    if (confirm(`Are you sure you want to delete the call record for ${company}? This will automatically reverse any wallet commission / profit connected to this deal.`)) {
      try {
        await onDeleteCall(callId);
      } catch (err: any) {
        alert(err.message || "Failed to delete call record.");
      }
    }
  };

  // Filter business database for autofill dropdown
  const filteredLeadDatabase = businesses.filter((b) => {
    if (!leadSearchQuery) return false;
    return (
      b.name.toLowerCase().includes(leadSearchQuery.toLowerCase()) ||
      b.phone.includes(leadSearchQuery)
    );
  });

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Core Client Tracking
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">CRM Calls Tracker</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            Instantly synchronized log of leads, callbacks, business allocations, and financial deal structures.
          </p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="bg-orange-600 hover:bg-orange-500 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-150 shadow-md shadow-orange-500/10 cursor-pointer active:translate-y-px"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Log Call Record</span>
        </button>
      </div>

      {/* Advanced Filters Grid */}
      <div className="bg-[#121214] border border-[#27272a] rounded-2xl p-4.5 shadow-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search Input */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Free Text Search</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Company name, phone, contact..."
              className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 pl-9 pr-4 text-xs text-white placeholder-[#71717a] focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Call Outcome</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All Statuses</option>
            <option value="No Answer">No Answer</option>
            <option value="Answered">Answered</option>
            <option value="Interested">Interested</option>
            <option value="Not Interested">Not Interested</option>
            <option value="Follow Up Needed">Follow Up Needed</option>
          </select>
        </div>

        {/* Assigned User Filter */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Assigned Manager</label>
          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All Team Members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
            ))}
          </select>
        </div>

        {/* Offer Filter */}
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Website Agreement</label>
          <select
            value={offerFilter}
            onChange={(e) => setOfferFilter(e.target.value)}
            className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="All">All website Offers</option>
            <option value="Yes">Accepted Offer (Yes)</option>
            <option value="No">No / Under consideration</option>
          </select>
        </div>
      </div>

      {/* CRM Calls Data Table list */}
      <div className="bg-[#121214] border border-[#27272a] rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#1a1a1d] border-b border-[#27272a] text-[#a1a1aa] font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-4.5 px-5">Company & Contact</th>
                <th className="py-4.5 px-4">Phone Numbers</th>
                <th className="py-4.5 px-4">Status</th>
                <th className="py-4.5 px-4">Offer Config</th>
                <th className="py-4.5 px-4">Date & Next Followup</th>
                <th className="py-4.5 px-4 text-orange-500">Assigned</th>
                <th className="py-4.5 px-5 text-right no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272a]/60 text-slate-300">
              {filteredCalls.length > 0 ? (
                filteredCalls.map((call) => {
                  const callOwner = users.find(u => u.id === call.assignedUserId || u.username === call.assignedUserId);
                  const isOwnerCall = callOwner?.role === "Owner";
                  
                  // Status badge stylers
                  const statusColors: Record<CallStatus, string> = {
                    "No Answer": "bg-zinc-900 text-[#71717a] border-[#27272a]",
                    "Answered": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                    "Interested": "bg-orange-500/10 text-orange-400 border-orange-500/20",
                    "Not Interested": "bg-zinc-800/60 text-[#71717a] border-zinc-700/40",
                    "Follow Up Needed": "bg-amber-500/10 text-amber-500 border-amber-500/20"
                  };

                  return (
                    <tr key={call.id} className="hover:bg-orange-500/5 transition-colors">
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-100 block text-sm">{call.companyName}</span>
                        <span className="text-[#71717a] mt-1 block">Contact: {call.contactPerson || "None"}</span>
                      </td>
                      <td className="py-4 px-4 font-mono text-[11px] space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-200">
                          <Phone className="h-3 w-3 text-[#71717a]" />
                          <span>{call.phone1}</span>
                        </div>
                        {call.phone2 && (
                          <div className="flex items-center gap-1.5 text-[#71717a]">
                            <span className="text-[10px] font-semibold text-[#71717a]">Sec:</span>
                            <span>{call.phone2}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2.5 py-1 text-[10px] font-bold rounded-lg border uppercase tracking-wider ${statusColors[call.status]}`}>
                          {call.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {call.websiteOffer === "Yes" ? (
                          <div className="space-y-0.5">
                            <span className="bg-orange-500/10 text-orange-500 text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider inline-block">Yes (Offer Accepted)</span>
                            <span className="block font-mono text-xs font-semibold text-orange-500">{call.websitePrice} EGP</span>
                            {call.helpedByYounis && (
                              <span className="text-[10px] text-orange-400 block font-semibold">+ 300 EGP Co-Owner Comm.</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#71717a] text-xs">-</span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-mono text-[11px]">
                        <span className="text-slate-300 block">Logged: {call.date}</span>
                        {call.followUpDate ? (
                          <span className="text-amber-500 block font-semibold mt-1 flex items-center gap-1 text-[10px]">
                            <Calendar className="h-3 w-3" />
                            <span>Follow-Up: {call.followUpDate}</span>
                          </span>
                        ) : (
                          <span className="text-[#71717a] block text-[10px]">No Followup date</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-orange-500">
                        {users.find(u => u.id === call.assignedUserId || u.username === call.assignedUserId)?.username || call.assignedUserId}
                        {isOwnerCall && <span className="bg-orange-500/10 text-[9px] text-orange-500 border border-orange-500/20 px-1.5 ml-1.5 rounded inline-block">OWNER</span>}
                      </td>
                      <td className="py-4 px-5 text-right space-x-1.5 no-print">
                        <button
                          onClick={() => handleOpenEditModal(call)}
                          className="bg-[#1a1a1d] hover:bg-orange-500/10 text-[#a1a1aa] hover:text-orange-500 p-2 rounded-lg border border-[#27272a] inline-flex items-center transition-all cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {(isPrivileged || call.assignedUserId === currentUser.id || call.assignedUserId === currentUser.username) && (
                          <button
                            onClick={() => handleDeleteClick(call.id, call.companyName)}
                            className="bg-red-950/20 hover:bg-red-950/40 text-red-400 hover:text-red-300 p-2 rounded-lg border border-red-900/30 inline-flex items-center transition-all cursor-pointer"
                            title="Delete Call Tracker Record"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#71717a] bg-zinc-950/20">
                    <AlertCircle className="h-10 w-10 text-[#27272a] block mx-auto mb-2" />
                    <span className="font-bold block text-sm">No synchronized call records found</span>
                    <span className="text-xs text-[#71717a] block mt-1 px-4">Adjust free text filters or log a brand new call to seed the database state.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insert / Edit Call Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#121214] border border-[#27272a] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6.5 text-xs">
            <div className="flex items-center justify-between pb-4 border-b border-[#27272a] mb-6">
              <h2 className="text-xl font-display font-semibold text-white">
                {modalMode === "create" ? "Log New Call transaction" : "Edit Synchronized Call Record"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold h-7 w-7 rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              {/* If creating, provide leads database search-autofill functionality */}
              {modalMode === "create" && (
                <div className="bg-orange-500/5 border border-orange-500/20 p-4 rounded-xl space-y-2">
                  <span className="font-semibold text-orange-500 text-[10px] uppercase font-mono block">Leads Database Instant Link (Optional)</span>
                  <p className="text-[#a1a1aa] text-[10px]">Type below to auto-fill business credentials from your uploaded spreadsheet database.</p>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
                      <FileSpreadsheet className="h-4 w-4 text-orange-500" />
                    </span>
                    <input
                      type="text"
                      value={leadSearchQuery}
                      onChange={(e) => {
                        setLeadSearchQuery(e.target.value);
                        setShowLeadsDropdown(true);
                      }}
                      onFocus={() => setShowLeadsDropdown(true)}
                      placeholder="Type name / mobile phone of imported business..."
                      className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2.5 pl-9 pr-4 text-xs text-white placeholder-[#71717a] focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    />

                    {showLeadsDropdown && leadSearchQuery && (
                      <div className="absolute z-60 left-0 right-0 top-full mt-1.5 bg-[#121214] border border-[#27272a] rounded-xl shadow-2xl max-h-48 overflow-y-auto divide-y divide-[#27272a]">
                        {filteredLeadDatabase.length > 0 ? (
                          filteredLeadDatabase.map((biz) => (
                            <button
                              key={biz.id}
                              type="button"
                              onClick={() => handleSelectLeadFromDatabase(biz)}
                              className="w-full text-left p-3 hover:bg-orange-500/5 transition-colors flex justify-between items-center text-xs"
                            >
                              <div>
                                <span className="font-bold text-slate-200 block">{biz.name}</span>
                                <span className="text-[10px] text-orange-500">{biz.category || "General"}</span>
                              </div>
                              <span className="font-mono text-[#71717a]">{biz.phone}</span>
                            </button>
                          ))
                        ) : (
                          <div className="p-3.5 text-center text-[#71717a] text-[11px]">No matching imported businesses found</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Standard inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    placeholder="e.g. Blaze Agencies"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Contact Person</label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    placeholder="Representative Name"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Main Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={phone1}
                    onChange={(e) => setPhone1(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    placeholder="Main Call Line"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Secondary Phone Number</label>
                  <input
                    type="text"
                    value={phone2}
                    onChange={(e) => setPhone2(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    placeholder="Optional Backup Line"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Call Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Next Follow-Up Date</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Call Outcome *</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CallStatus)}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="No Answer">No Answer</option>
                    <option value="Answered">Answered</option>
                    <option value="Interested">Interested</option>
                    <option value="Not Interested">Not Interested</option>
                    <option value="Follow Up Needed">Follow Up Needed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#a1a1aa] font-semibold mb-1.5">Assigned Manager</label>
                  <select
                    value={assignedUserId}
                    onChange={(e) => setAssignedUserId(e.target.value)}
                    disabled={!isOwner}
                    className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 disabled:opacity-50"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Deal financials block */}
              <div className="bg-[#1a1a1d] border border-[#27272a] rounded-xl p-4.5 space-y-4">
                <span className="font-semibold text-white block uppercase tracking-wide">Website Offer Matrix</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#a1a1aa] font-semibold mb-1.5">Accepted Website Offer?</label>
                    <select
                      value={websiteOffer}
                      onChange={(e) => setWebsiteOffer(e.target.value as "Yes" | "No")}
                      className="w-full bg-[#121214] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    >
                      <option value="No">No / Not Yet</option>
                      <option value="Yes">Yes (Agreed on Deal)</option>
                    </select>
                  </div>

                  {websiteOffer === "Yes" && (
                    <div>
                      <label className="block text-[#a1a1aa] font-semibold mb-1.5">Website Price (EGP)</label>
                      <input
                        type="number"
                        min="0"
                        value={websitePrice}
                        onChange={(e) => setWebsitePrice(e.target.value)}
                        className="w-full bg-[#121214] border border-[#27272a] rounded-lg py-2.5 px-3 text-white font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                        placeholder="Deal value in EGP"
                      />
                    </div>
                  )}
                </div>

                {/* COMMISSION MATRIX SYSTEM (Owner-Only Commission Toggler) */}
                {websiteOffer === "Yes" && (
                  <div className="pt-2 border-t border-[#27272a]">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-slate-300 font-semibold block">Did Younis help on this deal?</span>
                        <p className="text-[10px] text-[#71717a] mt-0.5">Toggle yes to automatically grant 300 EGP commission to Younis, with remaining profit to Owner.</p>
                      </div>
                      
                      <div className="flex gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isOwner) {
                              alert("Restricted: Only Owner Hamza can adjust team commissions.");
                              return;
                            }
                            setHelpedByYounis(true);
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold border transition-all cursor-pointer ${
                            helpedByYounis
                              ? "bg-orange-500/10 text-orange-400 border-orange-500/30"
                              : "bg-[#121214] text-[#a1a1aa] border-[#27272a] hover:bg-[#1a1a1d]"
                          }`}
                        >
                          Yes (Award 300 EGP)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isOwner) {
                              alert("Restricted: Only Owner Hamza can adjust team commissions.");
                              return;
                            }
                            setHelpedByYounis(false);
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold border transition-all cursor-pointer ${
                            !helpedByYounis
                              ? "bg-[#121214] text-orange-500 border-orange-500/30"
                              : "bg-[#121214] text-[#a1a1aa] border-[#27272a] hover:bg-[#1a1a1d]"
                          }`}
                        >
                          No (0 Commission)
                        </button>
                      </div>
                    </div>

                    {/* Show live audit estimate */}
                    <div className="mt-3.5 bg-orange-950/20 border border-orange-900/40 p-3 rounded-lg flex items-center justify-between font-mono text-[11px] text-orange-300">
                      <span>PROJECTED SPLIT ESTIMATE:</span>
                      <div className="space-x-3">
                        <span>Younis: <strong className="text-emerald-400">{helpedByYounis ? "300" : "0"} EGP</strong></span>
                        <span>Owner: <strong className="text-emerald-400">{Math.max(0, (Number(websitePrice) || 0) - (helpedByYounis ? 300 : 0))} EGP</strong></span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Deal / interaction Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 h-20"
                  placeholder="Record summary of notes, calls, follow-up parameters..."
                />
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-[#27272a]">
                {modalMode === "edit" && activeCallId && (
                  <button
                    type="button"
                    onClick={() => {
                      const record = calls.find(c => c.id === activeCallId);
                      if (record) {
                        setIsModalOpen(false);
                        handleDeleteClick(activeCallId, record.companyName);
                      }
                    }}
                    className="bg-red-950/20 hover:bg-red-950/40 text-red-400 hover:text-red-300 px-4 py-2.5 rounded-xl font-semibold border border-red-900/30 flex items-center gap-1.5 transition-all cursor-pointer"
                    title="Delete Call record completely"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Record</span>
                  </button>
                )}
                <div className="flex gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="bg-[#1a1a1d] border border-[#27272a] text-[#a1a1aa] px-4 py-2.5 rounded-xl font-semibold hover:bg-[#1f1f23] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-orange-600 hover:bg-orange-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    {modalMode === "create" ? "Persist Sync record" : "Apply Modifications"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
