/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Coins,
  PlusCircle,
  MinusCircle,
  HelpCircle,
  Trash2,
  RefreshCw,
  FolderMinus,
  CheckCircle,
  History,
  FileMinus,
  AlertCircle
} from "lucide-react";
import { User, Transaction } from "../types";

interface MoneyManagementProps {
  currentUser: User;
  users: User[];
  transactions: Transaction[];
  onAdjustBalance: (userId: string, amount: number, actionType: "Add" | "Remove", notes: string) => Promise<any>;
  onClearTransactions: (userId?: string) => Promise<any>;
  onDeleteTransaction: (txId: string) => Promise<any>;
}

export default function MoneyManagement({
  currentUser,
  users,
  transactions,
  onAdjustBalance,
  onClearTransactions,
  onDeleteTransaction
}: MoneyManagementProps) {
  const isOwner = currentUser.role === "Owner";

  // Balance adjustment helper state
  const [targetUserId, setTargetUserId] = useState(users[0]?.id || "");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustmentType, setAdjustmentType] = useState<"Add" | "Remove">("Add");
  const [adjustmentNotes, setAdjustmentNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Clear states
  const [clearFilterUserId, setClearFilterUserId] = useState<string>("all");

  const handleAdjustBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) {
      alert("Access Denied: Adjustments restriction active.");
      return;
    }
    if (!targetUserId) {
      alert("Please select a target team member.");
      return;
    }
    const numericAmount = Math.abs(Number(adjustAmount));
    if (!numericAmount || isNaN(numericAmount)) {
      alert("Please specify a valid numeric currency amount.");
      return;
    }

    setSubmitting(true);
    try {
      const selectedU = users.find(u => u.id === targetUserId);
      await onAdjustBalance(targetUserId, numericAmount, adjustmentType, adjustmentNotes);
      setAdjustAmount("");
      setAdjustmentNotes("");
      alert(`Success: Adjusted of ${selectedU?.username}'s wallet balance updated successfully.`);
    } catch (err: any) {
      alert(err.message || "Failed to make balance adjustment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearHistory = async () => {
    if (!isOwner) return;
    const targetUser = users.find(u => u.id === clearFilterUserId);
    const label = targetUser ? `for user ${targetUser.username}` : "for ALL corporate team profiles";

    if (confirm(`CRITICAL WARNING: Are you sure you want to permanently clear the transaction ledger logs ${label}? This cannot be rolled back.`)) {
      try {
        if (clearFilterUserId === "all") {
          await onClearTransactions();
        } else {
          await onClearTransactions(clearFilterUserId);
        }
        alert("Transaction ledger cleared successfully.");
      } catch (err: any) {
        alert(err.message || "Failed to clear transactions ledger.");
      }
    }
  };

  const handleIndividualDelete = async (txId: string, description: string) => {
    if (!isOwner) return;
    if (confirm(`Permanent Deletion: Are you sure you want to delete ledger entry: "${description}"? This WILL automatically reverse the currency adjustment from the member's wallet balance.`)) {
      await onDeleteTransaction(txId);
    }
  };

  const handleQuickAdjust = async (userId: string, amount: number, action: "Add" | "Remove") => {
    if (!isOwner) return;
    const targetU = users.find(u => u.id === userId);
    if (!targetU) return;
    
    const actionLabel = action === "Add" ? "add (+)" : "remove (-)";
    if (confirm(`Are you sure you want to quickly ${actionLabel} ${amount} EGP for ${targetU.username}?`)) {
      setSubmitting(true);
      try {
        await onAdjustBalance(userId, amount, action, `Quick ${action === "Add" ? "Credit" : "Debit"} Adjustment`);
      } catch (err: any) {
        alert(err.message || "Failed to make balance adjustment.");
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Corporate Treasury Board
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">Money & Commissions Matrix</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            Manually add/remove money from user wallets, logs commission allocations, view corporate ledger, and prune audit lines.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Adjusters */}
        <div className="space-y-6">
          {/* Adjustment card */}
          <div className="bg-[#121214] border border-[#27272a] p-6 rounded-2xl shadow-xl space-y-5">
          <div>
            <h3 className="font-display font-semibold text-lg text-white mb-1">Manual Wallet Adjuster</h3>
            <p className="text-xs text-[#71717a]">Directly increment or decrement manager balances inside the secure ledger structure.</p>
          </div>

          <form onSubmit={handleAdjustBalanceSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#a1a1aa] font-semibold mb-1.5">Target Team Member</label>
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              >
                <option value="">-- Choose Member --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} (Role: {u.role} | Balance: {u.balance} EGP)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[#a1a1aa] font-semibold mb-1.25">Operation Vector</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAdjustmentType("Add")}
                  className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    adjustmentType === "Add"
                      ? "bg-[#1a1a1d] border-emerald-500/60 text-emerald-400"
                      : "bg-[#1a1a1d] text-[#71717a] border-[#27272a] hover:bg-[#1f1f23] hover:text-[#a1a1aa]"
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>CREDIT (Add)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustmentType("Remove")}
                  className={`py-2 px-3 rounded-lg border font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    adjustmentType === "Remove"
                      ? "bg-[#1a1a1d] border-rose-500/60 text-rose-400"
                      : "bg-[#1a1a1d] text-[#71717a] border-[#27272a] hover:bg-[#1f1f23] hover:text-[#a1a1aa]"
                  }`}
                >
                  <MinusCircle className="h-4 w-4" />
                  <span>DEBIT (Remove)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[#a1a1aa] font-semibold mb-1.5">Amount in Egyptian Pounds (EGP)</label>
              <input
                type="number"
                min="0.1"
                required
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="2000"
                className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 font-mono text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-[#a1a1aa] font-semibold mb-1.5">Adjustment Audit Notes (Reason)</label>
              <textarea
                value={adjustmentNotes}
                required
                onChange={(e) => setAdjustmentNotes(e.target.value)}
                placeholder="e.g. Cleared monthly retainer payment / Bonus deal closure adjustment"
                className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 h-20 placeholder-[#71717a]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg shadow-orange-500/10 font-semibold uppercase tracking-wider cursor-pointer active:translate-y-px disabled:opacity-50"
            >
              {submitting ? "Applying..." : "Apply Financial Matrix update"}
            </button>
          </form>
        </div>

        {/* Quick Balance Actions card */}
        <div className="bg-[#121214] border border-[#27272a] p-6 rounded-2xl shadow-xl space-y-4">
          <div>
            <h3 className="font-display font-semibold text-lg text-white mb-1">Quick Balance Presets</h3>
            <p className="text-xs text-[#71717a]">One-tap credit or debit actions to update wallet balances instantly.</p>
          </div>
          
          <div className="space-y-3">
            {users.map((u) => (
              <div key={u.id} className="p-4 bg-zinc-950/40 border border-[#27272a]/75 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-100 text-sm">{u.username}</span>
                    <span className="text-[#a1a1aa] text-[10px] ml-1.5 bg-[#1a1a1d] border border-[#27272a] px-1.5 py-0.5 rounded font-semibold uppercase">{u.role}</span>
                  </div>
                  <span className="font-mono text-orange-500 font-bold bg-orange-600/5 px-2.5 py-1 border border-orange-550/20 rounded text-xs">{u.balance.toLocaleString()} EGP</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  {/* Credit Column */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Credit (+)</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 100, "Add")}
                        className="flex-1 py-1 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-emerald-500/25 transition-all text-[10px]"
                        title="Add 100 EGP"
                      >
                        +100
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 300, "Add")}
                        className="flex-1 py-1 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-emerald-500/25 transition-all text-[10px]"
                        title="Add 300 EGP"
                      >
                        +300
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 1000, "Add")}
                        className="flex-1 py-1 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-emerald-500/25 transition-all text-[10px]"
                        title="Add 1000 EGP"
                      >
                        +1k
                      </button>
                    </div>
                  </div>
                  
                  {/* Debit Column */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider block">Debit (-)</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 100, "Remove")}
                        className="flex-1 py-1 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-rose-500/25 transition-all text-[10px]"
                        title="Subtract 100 EGP"
                      >
                        -100
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 300, "Remove")}
                        className="flex-1 py-1 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-rose-500/25 transition-all text-[10px]"
                        title="Subtract 300 EGP"
                      >
                        -300
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(u.id, 1000, "Remove")}
                        className="flex-1 py-1 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-lg font-bold cursor-pointer text-center active:bg-rose-500/25 transition-all text-[10px]"
                        title="Subtract 1000 EGP"
                      >
                        -1k
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ledger table displays transactions logs */}
      <div className="bg-[#121214] border border-[#27272a] p-6 rounded-2xl shadow-xl lg:col-span-2 flex flex-col justify-between space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#27272a] pb-4 gap-4">
            <div>
              <h3 className="font-display font-semibold text-lg text-white flex items-center gap-2">
                <History className="h-5 w-5 text-orange-500" />
                <span>Synchronized Ledger Ledger</span>
              </h3>
              <p className="text-xs text-[#71717a]">Complete audit log of cash movements, commissions, and adjustments.</p>
            </div>

            {/* Clear database selection */}
            <div className="flex items-center gap-2.5 text-xs no-print">
              <select
                value={clearFilterUserId}
                onChange={(e) => setClearFilterUserId(e.target.value)}
                className="bg-[#1a1a1d] border border-[#27272a] rounded-lg py-1.5 px-2 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              >
                <option value="all">Entire Team</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
              <button
                onClick={handleClearHistory}
                className="bg-red-950/20 hover:bg-red-950/45 text-red-500 border border-red-900/40 py-1.5 px-3 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer text-[11px] transition-all"
              >
                <FileMinus className="h-3.5 w-3.5" />
                <span>Clear Ledger</span>
              </button>
            </div>
          </div>

          <div className="overflow-y-auto flex-1 max-h-[460px] space-y-3.5 pr-1">
            {transactions.length > 0 ? (
              transactions.map((tx) => {
                const isAdd = tx.type === "Add" || tx.type === "Commission" || tx.type === "Profit";
                return (
                  <div
                    key={tx.id}
                    className="p-4 bg-zinc-950/40 border border-[#27272a]/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-slate-100 text-sm capitalize">{tx.username}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded border ${
                          isAdd
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                        }`}>
                          {tx.type}
                        </span>
                      </div>
                      <p className="text-[#a1a1aa] text-xs mt-1.5 leading-relaxed">{tx.reason}</p>
                      <p className="text-[10px] text-[#71717a] font-mono mt-1">
                        Actor: <strong className="text-slate-300">{tx.actor || "System"}</strong> | {new Date(tx.date).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-4 sm:gap-2 shrink-0">
                      <span className={`font-mono font-extrabold text-base ${isAdd ? "text-emerald-400" : "text-rose-400"}`}>
                        {isAdd ? "+" : "-"}{tx.amount.toLocaleString()} EGP
                      </span>
                      
                      <button
                        onClick={() => handleIndividualDelete(tx.id, tx.reason)}
                        className="text-red-400 p-1 bg-red-950/20 rounded hover:bg-red-950/40 border border-red-900/40 font-semibold inline-flex items-center gap-1 text-[9px] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete log</span>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center text-[#71717a]">
                <AlertCircle className="h-10 w-10 text-[#27272a] block mb-2" />
                <span className="font-bold block text-sm">Ledger transaction ledger is empty</span>
                <span className="text-xs text-[#71717a] mt-1 px-8 block">Automatic system payouts and direct wallet adjustments will record details here immediately.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
