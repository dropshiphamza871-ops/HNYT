/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Users,
  Plus,
  Key,
  Shield,
  Trash2,
  Lock,
  UserCheck,
  UserMinus,
  Upload,
  User as UserIcon,
  Search,
  Activity,
  UserX,
  RefreshCw,
  Eye,
  CheckCircle,
  HelpCircle,
  AlertCircle
} from "lucide-react";
import { User, ActivityLog } from "../types";

interface AccountManagementProps {
  currentUser: User;
  users: User[];
  activityLogs: ActivityLog[];
  onAddUser: (data: Partial<User> & { password?: string }) => Promise<any>;
  onEditUser: (userId: string, data: Partial<User> & { password?: string }) => Promise<any>;
  onDeleteUser: (userId: string) => Promise<any>;
}

export default function AccountManagement({
  currentUser,
  users,
  activityLogs,
  onAddUser,
  onEditUser,
  onDeleteUser
}: AccountManagementProps) {
  const isOwner = currentUser.role === "Owner";

  // State variables for adding/editing user
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [activeUserId, setActiveUserId] = useState<string | null>(null);

  // Form Fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"Owner" | "Co-Owner">("Co-Owner");
  const [isDisabled, setIsDisabled] = useState(false);
  const [generatedPass, setGeneratedPass] = useState<string | null>(null);

  const [searchLogsQuery, setSearchLogsQuery] = useState("");

  const handleOpenCreateModal = () => {
    setModalMode("create");
    setUsername("");
    setPassword("");
    setRole("Co-Owner");
    setIsDisabled(false);
    setGeneratedPass(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setModalMode("edit");
    setActiveUserId(user.id);
    setUsername(user.username);
    setPassword("");
    setRole(user.role);
    setIsDisabled(user.isDisabled);
    setGeneratedPass(null);
    setIsModalOpen(true);
  };

  const handleGeneratePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let pass = "";
    for (let i = 0; i < 16; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pass);
    setGeneratedPass(pass);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modalMode === "create" && !username) {
      alert("Username is required.");
      return;
    }

    const payload: any = {
      username,
      role,
      isDisabled
    };

    if (password) {
      payload.password = password;
    }

    try {
      if (modalMode === "create") {
        const response = await onAddUser(payload);
        if (response && response.plainPassword) {
          setGeneratedPass(response.plainPassword);
          setPassword(response.plainPassword);
          alert(`Successfully created account! Generated password: ${response.plainPassword}`);
        } else {
          setIsModalOpen(false);
        }
      } else if (modalMode === "edit" && activeUserId) {
        await onEditUser(activeUserId, payload);
        setIsModalOpen(false);
      }
    } catch (err: any) {
      alert(err.message || "Failed to persist account changes.");
    }
  };

  // Profile Picture base64 local uploader
  const handleProfilePictureUpload = async (userId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Read and compress image locally to base64
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const base64Str = evt.target?.result as string;
      try {
        await onEditUser(userId, { profilePicture: base64Str });
        alert("Profile picture updated successfully.");
      } catch (err: any) {
        alert(err.message || "Failed to upload profile picture.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteUserClick = async (userId: string, targetName: string) => {
    if (targetName.toLowerCase() === "hamza") {
      alert("Owner Hamza cannot be deleted.");
      return;
    }
    if (confirm(`CRITICAL: Are you sure you want to permanently delete user: ${targetName}? This delete action is irreversible.`)) {
      await onDeleteUser(userId);
    }
  };

  // Filter logs list
  const filteredLogs = activityLogs.filter((log) => {
    if (!searchLogsQuery) return true;
    return (
      log.username.toLowerCase().includes(searchLogsQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchLogsQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Corporate Identity gate
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">Team & Identity security</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            Create corporate profiles, toggle user restrictions, reset security credentials, upload avatars, and audit activities.
          </p>
        </div>

        {isOwner && (
          <button
            onClick={handleOpenCreateModal}
            className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/10 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Enroll Team Member</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User cards column */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-display font-semibold text-lg text-white">Registered CRM Access Profiles</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {users.map((user) => {
              const isAdmin = user.role === "Owner";
              return (
                <div
                  key={user.id}
                  className={`bg-[#121214] border rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4 hover:border-orange-500/20 transition-all ${
                    user.isDisabled ? "opacity-60 border-rose-950 bg-zinc-950/40" : "border-[#27272a]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {/* Avatar with local file dialog */}
                      <label className="relative block h-14 w-14 group cursor-pointer border border-[#27272a] rounded-xl overflow-hidden shrink-0">
                        {user.profilePicture ? (
                          <img
                            src={user.profilePicture}
                            alt={user.username}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover rounded-xl"
                          />
                        ) : (
                          <div className="h-full w-full bg-zinc-800 text-slate-300 font-bold text-lg flex items-center justify-center">
                            {user.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                        
                        {/* Hover Overlay */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity flex-col gap-1 text-[9px] text-white">
                          <Upload className="h-4.5 w-4.5 text-orange-500" />
                          <span>Change Pic</span>
                        </div>
                        
                        <input
                          type="file"
                          onChange={(e) => handleProfilePictureUpload(user.id, e)}
                          accept="image/*"
                          className="hidden"
                        />
                      </label>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-base text-slate-100 truncate">{user.username}</h4>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase font-mono tracking-wider border ${
                            isAdmin ? "bg-orange-500/10 text-orange-400 border-orange-500/20" : "bg-zinc-800 text-zinc-400 border-zinc-700/40"
                          }`}>
                            {user.role}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-[#71717a] mt-1">Wallet: <strong className="text-orange-500">{user.balance.toLocaleString()} EGP</strong></p>
                      </div>
                    </div>

                    <div className="text-right">
                      {user.isDisabled ? (
                        <span className="bg-rose-950/30 text-rose-400 border border-rose-900/40 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-widest leading-none">DISABLED</span>
                      ) : (
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-widest leading-none">ACTIVE</span>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <div className="pt-3 border-t border-[#27272a] flex items-center justify-end gap-2 text-xs">
                      <button
                        onClick={() => handleOpenEditModal(user)}
                        className="bg-[#1a1a1d] hover:bg-orange-500/10 text-[#a1a1aa] hover:text-orange-500 border border-[#27272a] hover:border-orange-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer font-semibold transition-all"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Manage / Reset</span>
                      </button>

                      {user.username.toLowerCase() !== "hamza" && (
                        <button
                          onClick={() => handleDeleteUserClick(user.id, user.username)}
                          className="bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-900/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer font-semibold transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Prune</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Audit Activity logs column */}
        <div className="bg-[#121214] border border-[#27272a] p-6 rounded-2xl shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-lg text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-orange-500" />
              <span>Real-Time Audit stream</span>
            </h3>
            <p className="text-xs text-[#71717a]">Sub-second security logs tracking system access and modifications.</p>
          </div>

          <div>
            <input
              type="text"
              value={searchLogsQuery}
              onChange={(e) => setSearchLogsQuery(e.target.value)}
              placeholder="Filter logs by username or action..."
              className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-1.5 px-3 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[360px] pr-1">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <div key={log.id} className="p-3 bg-zinc-950/40 border border-[#27272a] rounded-xl text-[10px] space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-orange-400">{log.username}</span>
                    <span className="text-[#71717a] font-mono text-[9px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-[#a1a1aa] font-sans">{log.action}</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center text-[#71717a]">
                <AlertCircle className="h-8 w-8 text-[#27272a] mb-2" />
                <span className="font-bold text-xs block">Stream is silent</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Account enrollment Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#121214] border border-[#27272a] rounded-2xl w-full max-w-md shadow-2xl p-6 flex flex-col space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#27272a] mb-2">
              <h2 className="text-lg font-display font-semibold text-white">
                {modalMode === "create" ? "Enroll Team Member Profile" : "Modify Member Access Rules"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-[#71717a] hover:text-white font-bold">✕</button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Desired Username *</label>
                <input
                  type="text"
                  required
                  disabled={modalMode === "edit"}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. Aly"
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[#a1a1aa] font-semibold">Security Access Password</label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-orange-500 hover:text-orange-400 inline-flex items-center gap-1 font-bold"
                  >
                    <Key className="h-3.5 w-3.5" />
                    <span>Auto-randomizer</span>
                  </button>
                </div>
                
                <input
                  type="text"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setGeneratedPass(null);
                  }}
                  placeholder={modalMode === "edit" ? "Leave blank to preserve current" : "Minimum 8 characters"}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                />

                {generatedPass && (
                  <div className="mt-2 text-[10px] text-orange-400 bg-orange-950/20 border border-orange-900/45 p-2 rounded-lg leading-relaxed">
                    <strong>Generated Secure Password:</strong> <code className="font-mono bg-zinc-950 select-all p-1 rounded font-bold">{generatedPass}</code>. Copy this value now. It is hashed before storage.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Corporate Access Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "Owner" | "Co-Owner")}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                >
                  <option value="Co-Owner">Co-Owner (Restricted, can log calls/details)</option>
                  <option value="Owner">Owner (Full admin rights & ledger control)</option>
                </select>
              </div>

              {modalMode === "edit" && (
                <div className="flex items-center justify-between p-3.5 bg-zinc-950/45 border border-[#27272a] rounded-xl">
                  <div>
                    <label className="block font-bold text-[#a1a1aa] uppercase tracking-widest text-[9px]">Disable User Account</label>
                    <p className="text-[10px] text-[#71717a] mt-1">Blocks this user from passing authentication entirely.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isDisabled}
                    onChange={(e) => setIsDisabled(e.target.checked)}
                    className="accent-orange-600 h-5 w-5 cursor-pointer rounded"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#27272a]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-[#1a1a1d] border border-[#27272a] text-[#a1a1aa] px-4 py-2 rounded-xl cursor-pointer hover:bg-[#1f1f23] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-orange-600 hover:bg-orange-500 text-white font-semibold px-4 py-2 rounded-xl cursor-pointer"
                >
                  {modalMode === "create" ? "Add Team Member" : "Apply Security Rules"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
