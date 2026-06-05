/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, LogOut, Wallet } from "lucide-react";

import { User, CallRecord, Business, Transaction, ActivityLog } from "./types";
import LoginScreen from "./components/LoginScreen";
import Sidebar from "./components/Sidebar";
import PersonalDashboard from "./components/PersonalDashboard";
import BusinessDashboard from "./components/BusinessDashboard";
import CallList from "./components/CallList";
import BusinessDatabase from "./components/BusinessDatabase";
import MoneyManagement from "./components/MoneyManagement";
import AccountManagement from "./components/AccountManagement";
import Reports from "./components/Reports";

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [appLoading, setAppLoading] = useState(true);

  // Synchronized CRM states
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  // Navigation state
  const [activeTab, setActiveTab] = useState<string>("personal-dashboard");

  // Fetch all states from Express API backend
  const fetchAllState = async (authUserId?: string) => {
    const token = authUserId || currentUser?.id;
    if (!token) return;

    try {
      const headers = { "Authorization": `Bearer ${token}` };

      const [callsRes, usersRes, bizRes, txRes, logsRes] = await Promise.all([
        fetch("/api/calls", { headers }),
        fetch("/api/users", { headers }),
        fetch("/api/businesses", { headers }),
        fetch("/api/transactions", { headers }),
        fetch("/api/logs", { headers })
      ]);

      if (callsRes.ok && usersRes.ok && bizRes.ok && txRes.ok && logsRes.ok) {
        const callsData = await callsRes.json();
        const usersData = await usersRes.json();
        const bizData = await bizRes.json();
        const txData = await txRes.json();
        const logsData = await logsRes.json();

        setCalls(callsData.calls || []);
        setUsers(usersData.users || []);
        setBusinesses(bizData.businesses || []);
        setTransactions(txData.transactions || []);
        setActivityLogs(logsData.logs || []);

        // Real-time currency sync for active user's sidebar balance display
        const activeInstance = (usersData.users || []).find((u: User) => u.id === token);
        if (activeInstance) {
          setCurrentUser(activeInstance);
        }
      }
    } catch (err) {
      console.error("System synchronization failed:", err);
    }
  };

  // Check persistent sessions on load
  useEffect(() => {
    const resumeSession = async () => {
      const persistedUserId = localStorage.getItem("blaze_crm_user_id");
      if (persistedUserId) {
        try {
          const response = await fetch("/api/auth/me", {
            headers: { "Authorization": `Bearer ${persistedUserId}` }
          });
          if (response.ok) {
            const data = await response.json();
            setCurrentUser(data.user);
            await fetchAllState(data.user.id);
          } else {
            localStorage.removeItem("blaze_crm_user_id");
          }
        } catch (e) {
          console.error("Session restoration error:", e);
        }
      }
      setAppLoading(false);
    };

    resumeSession();
  }, []);

  // SSE (Server-Sent Events) live updates subscription
  useEffect(() => {
    if (!currentUser) return;

    const eventSource = new EventSource("/api/events");

    eventSource.onopen = () => {
      console.log("Real-time live-update bridge connected.");
    };

    eventSource.onmessage = (event) => {
      if (event.data === "update") {
        console.log("Database update detected. Synchronizing states...");
        fetchAllState(currentUser.id);
      }
    };

    eventSource.onerror = (e) => {
      // Automatic re-fetching on bridge error to fallback cleanly
      console.warn("SSE interface offline, attempting reconnect...");
    };

    return () => {
      eventSource.close();
    };
  }, [currentUser]);

  const handleLoginSuccess = async (user: User, staySignedIn: boolean) => {
    setCurrentUser(user);
    if (staySignedIn) {
      localStorage.setItem("blaze_crm_user_id", user.id);
    } else {
      localStorage.removeItem("blaze_crm_user_id");
    }
    await fetchAllState(user.id);
  };

  const handleLogout = () => {
    localStorage.removeItem("blaze_crm_user_id");
    setCurrentUser(null);
    setActiveTab("personal-dashboard");
  };

  // CRUD operation proxy functions to backend
  const handleAddCall = async (data: Partial<CallRecord>) => {
    if (!currentUser) return;
    const res = await fetch("/api/calls", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleEditCall = async (callId: string, data: Partial<CallRecord>) => {
    if (!currentUser) return;
    const res = await fetch(`/api/calls/${callId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleDeleteCall = async (callId: string) => {
    if (!currentUser) return;
    const res = await fetch(`/api/calls/${callId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${currentUser.id}`
      }
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleAddBusiness = async (data: Partial<Business>) => {
    if (!currentUser) return;
    const res = await fetch("/api/businesses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleEditBusiness = async (bizId: string, data: Partial<Business>) => {
    if (!currentUser) return;
    const res = await fetch(`/api/businesses/${bizId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleDeleteBusiness = async (bizId: string) => {
    if (!currentUser) return;
    const res = await fetch(`/api/businesses/${bizId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${currentUser.id}`
      }
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleBulkImportBusinesses = async (list: Partial<Business>[]) => {
    if (!currentUser) return;
    const res = await fetch("/api/businesses/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify({ list })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleAdjustBalance = async (userId: string, amount: number, actionType: "Add" | "Remove", notes: string) => {
    if (!currentUser) return;
    const res = await fetch(`/api/users/${userId}/adjust-balance`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify({ amount, actionType, notes })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleClearTransactions = async (userId?: string) => {
    if (!currentUser) return;
    const res = await fetch("/api/transactions/clear", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify({ userId })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleDeleteTransaction = async (txId: string) => {
    if (!currentUser) return;
    const res = await fetch(`/api/transactions/${txId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${currentUser.id}`
      }
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleAddUser = async (data: Partial<User> & { password?: string }) => {
    if (!currentUser) return;
    const res = await fetch("/api/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleEditUser = async (userId: string, data: Partial<User> & { password?: string }) => {
    if (!currentUser) return;
    const res = await fetch(`/api/users/${userId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${currentUser.id}`
      },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  const handleDeleteUser = async (userId: string) => {
    if (!currentUser) return;
    const res = await fetch(`/api/users/${userId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${currentUser.id}`
      }
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    await fetchAllState();
    return result;
  };

  if (appLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center text-[#fafafa]">
        <Loader2 className="h-10 w-10 text-orange-500 animate-spin mb-4" />
        <span className="font-display font-medium text-sm tracking-widest uppercase text-orange-550">Initializing Blaze Leads...</span>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Active sync balance
  const activeUserBalance = users.find(u => u.id === currentUser.id)?.balance ?? currentUser.balance;

  return (
    <div className="min-h-screen flex bg-[#09090b] text-[#fafafa] overflow-x-hidden">
      {/* Navigation drawer sidebar */}
      <div className="no-print shrink-0 block">
        <Sidebar
          currentUser={currentUser}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onLogout={handleLogout}
          userBalance={activeUserBalance}
        />
      </div>

      {/* Primary content card wrapper */}
      <main className="flex-1 min-w-0 p-6 md:p-8 overflow-y-auto max-h-screen print:p-0 print:overflow-visible">
        {activeTab === "personal-dashboard" && (
          <PersonalDashboard
            currentUser={currentUser}
            calls={calls}
            transactions={transactions}
            userBalance={activeUserBalance}
          />
        )}

        {activeTab === "business-dashboard" && currentUser.role === "Owner" && (
          <BusinessDashboard
            calls={calls}
            users={users}
          />
        )}

        {activeTab === "call-tracking" && (
          <CallList
            currentUser={currentUser}
            calls={calls}
            users={users}
            businesses={businesses}
            onAddCall={handleAddCall}
            onEditCall={handleEditCall}
            onDeleteCall={handleDeleteCall}
          />
        )}

        {activeTab === "business-database" && (
          <BusinessDatabase
            currentUser={currentUser}
            businesses={businesses}
            onAddBusiness={handleAddBusiness}
            onEditBusiness={handleEditBusiness}
            onDeleteBusiness={handleDeleteBusiness}
            onBulkImport={handleBulkImportBusinesses}
          />
        )}

        {activeTab === "money-management" && currentUser.role === "Owner" && (
          <MoneyManagement
            currentUser={currentUser}
            users={users}
            transactions={transactions}
            onAdjustBalance={handleAdjustBalance}
            onClearTransactions={handleClearTransactions}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {activeTab === "account-management" && currentUser.role === "Owner" && (
          <AccountManagement
            currentUser={currentUser}
            users={users}
            activityLogs={activityLogs}
            onAddUser={handleAddUser}
            onEditUser={handleEditUser}
            onDeleteUser={handleDeleteUser}
          />
        )}

        {activeTab === "reports" && (
          <Reports
            calls={calls}
            users={users}
          />
        )}
      </main>
    </div>
  );
}
