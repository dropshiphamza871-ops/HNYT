/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = "Owner" | "Co-Owner";

export interface User {
  id: string;
  username: string;
  role: UserRole;
  profilePicture: string; // Base64 data URL or dynamic avatar styling
  balance: number; // in EGP
  isDisabled: boolean;
  createdAt: string;
}

export type CallStatus = "No Answer" | "Answered" | "Interested" | "Not Interested" | "Follow Up Needed";

export interface CallRecord {
  id: string;
  companyName: string;
  phone1: string;
  phone2: string;
  date: string;
  contactPerson: string;
  status: CallStatus;
  websiteOffer: "Yes" | "No";
  websitePrice: number; // in EGP
  notes: string;
  assignedUserId: string; // user id
  followUpDate: string; // YYYY-MM-DD
  helpedByYounis: boolean; // Yes/No
  commissionYounis: number; // 300 EGP if helpedByYounis, else 0
  profitOwner: number; // websitePrice - commissionYounis
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  name: string;
  phone: string;
  category: string;
  createdAt: string;
}

export type TransactionType = "Add" | "Remove" | "Commission" | "Profit" | "Adjustment" | "Clear";

export interface Transaction {
  id: string;
  userId: string;
  username: string;
  amount: number;
  type: TransactionType;
  date: string; // ISO string or format
  reason: string;
  actor: string; // The user who made the change (e.g. Hamza)
  description: string;
}

export interface ActivityLog {
  id: string;
  username: string;
  action: string;
  timestamp: string;
}

export interface DatabaseState {
  users: User[];
  calls: CallRecord[];
  businesses: Business[];
  transactions: Transaction[];
  logs: ActivityLog[];
}
