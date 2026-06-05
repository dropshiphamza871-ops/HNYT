/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Response, Request } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { DatabaseState, User, CallRecord, Business, Transaction, ActivityLog } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Data directory & paths
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Secure password hashing
function hashPassword(password: string): string {
  return crypto.pbkdf2Sync(password, "blaze_leads_salt_2026", 1000, 64, "sha512").toString("hex");
}

// Generate secure random passwords
function generateRandomPassword(): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let pass = "";
  for (let i = 0; i < 16; i++) {
    pass += chars.charAt(crypto.randomInt(chars.length));
  }
  return pass;
}

// Default Users setup
const DEFAULT_ACCOUNTS = [
  {
    id: "hamza_owner",
    username: "Hamza",
    passwordRaw: "H,a,m,z,o,z,o378739ysxyyge0",
    role: "Owner" as const,
  },
  {
    id: "younis_co_owner",
    username: "Younis",
    passwordRaw: "y.o-u108283id8deydjdgeh",
    role: "Co-Owner" as const,
  }
];

// In-memory shadow of the DB to avoid frequent reading and concurrent issues
let dbState: DatabaseState & { passwords: Record<string, string> } = {
  users: [],
  calls: [],
  businesses: [],
  transactions: [],
  logs: [],
  passwords: {} // user id -> hashed password
};

// Sync functions
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const dataStr = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(dataStr);
      dbState = {
        users: parsed.users || [],
        calls: parsed.calls || [],
        businesses: parsed.businesses || [],
        transactions: parsed.transactions || [],
        logs: parsed.logs || [],
        passwords: parsed.passwords || {}
      };
    } else {
      dbState = {
        users: [],
        calls: [],
        businesses: [],
        transactions: [],
        logs: [],
        passwords: {}
      };
    }

    // Default accounts integrity check
    let changed = false;
    DEFAULT_ACCOUNTS.forEach((account) => {
      let existingUserIdx = dbState.users.findIndex(u => u.username.toLowerCase() === account.username.toLowerCase());
      if (existingUserIdx === -1) {
        const newUser: User = {
          id: account.id,
          username: account.username,
          role: account.role,
          profilePicture: "", // empty profile pic
          balance: 0,
          isDisabled: false,
          createdAt: new Date().toISOString()
        };
        dbState.users.push(newUser);
        dbState.passwords[account.id] = hashPassword(account.passwordRaw);
        changed = true;
      } else {
        // Enforce the default correct password hash on startup if user is missing a password entry
        const existingUser = dbState.users[existingUserIdx];
        if (!dbState.passwords[existingUser.id]) {
          dbState.passwords[existingUser.id] = hashPassword(account.passwordRaw);
          changed = true;
        }
      }
    });

    if (changed || !fs.existsSync(DB_FILE)) {
      saveDatabase();
    }
  } catch (err) {
    console.error("Failed to load / initialize database:", err);
  }
}

function saveDatabase() {
  try {
    const rawToSave = {
      users: dbState.users,
      calls: dbState.calls,
      businesses: dbState.businesses,
      transactions: dbState.transactions,
      logs: dbState.logs,
      passwords: dbState.passwords
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(rawToSave, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save database:", err);
  }
}

// Call logs helper
function logActivity(username: string, action: string) {
  const newLog: ActivityLog = {
    id: crypto.randomUUID(),
    username,
    action,
    timestamp: new Date().toISOString()
  };
  dbState.logs.unshift(newLog);
  // Cap at 1000 logs for memory efficiency
  if (dbState.logs.length > 1000) {
    dbState.logs = dbState.logs.slice(0, 1000);
  }
  saveDatabase();
}

// Initialize DB state
loadDatabase();

// SSE Connected Clients (for real-time dashboard state updates)
let sseClients: Response[] = [];

app.get("/api/events", (req: Request, res: Response) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  });

  res.write("data: connected\n\n");
  sseClients.push(res);

  req.on("close", () => {
    sseClients = sseClients.filter(c => c !== res);
  });
});

function broadcastStateUpdate() {
  sseClients.forEach((client) => {
    try {
      client.write("data: update\n\n");
    } catch (e) {
      // client connection closed
    }
  });
}

// Middleware: Authenticate Session using Custom Headers OR Search params
function getAuthenticatedUser(req: Request): User | null {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return null;
  const userId = authHeader.replace("Bearer ", "").trim();
  const user = dbState.users.find(u => u.id === userId && !u.isDisabled);
  return user || null;
}

// Auth API Router
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  const user = dbState.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  if (user.isDisabled) {
    res.status(403).json({ error: "Account disabled. Please contact Owner Hamza." });
    return;
  }

  const hashedPassword = hashPassword(password);
  if (dbState.passwords[user.id] !== hashedPassword) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  logActivity(user.username, "Logged in");
  res.json({ user });
});

// Get self info
app.get("/api/auth/me", (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({ user });
});

// Admin Account Management APIs (Hamza Owner only)
app.get("/api/users", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  // Co-owners can view users overview but Owner sees everything
  res.json({ users: dbState.users });
});

// Create new user (Owner Only)
app.post("/api/users", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Action restricted to Owner." });
    return;
  }

  const { username, password, role } = req.body;
  if (!username) {
    res.status(400).json({ error: "Username required" });
    return;
  }

  const existing = dbState.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (existing) {
    res.status(400).json({ error: "Username already exists" });
    return;
  }

  const plainPass = password || generateRandomPassword();
  const newUserId = "user_" + crypto.randomUUID();

  const newUser: User = {
    id: newUserId,
    username,
    role: role || "Co-Owner",
    profilePicture: "",
    balance: 0,
    isDisabled: false,
    createdAt: new Date().toISOString()
  };

  dbState.users.push(newUser);
  dbState.passwords[newUserId] = hashPassword(plainPass);
  saveDatabase();

  logActivity(actor.username, `Created user account ${username} (${newUser.role})`);
  broadcastStateUpdate();

  res.json({ user: newUser, plainPassword: plainPass });
});

// Edit user profile (Owner can update custom roles, state etc; any user can change picture)
app.put("/api/users/:userId", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const targetUserId = req.params.userId;
  const userIdx = dbState.users.findIndex(u => u.id === targetUserId);
  if (userIdx === -1) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const user = dbState.users[userIdx];

  // Permissions validation
  const isOwner = actor.role === "Owner";
  const isSelf = actor.id === targetUserId;

  if (!isOwner && !isSelf) {
    res.status(403).json({ error: "Access denied." });
    return;
  }

  const { role, isDisabled, profilePicture, password } = req.body;

  if (isOwner) {
    // Owner can edit custom settings
    if (role && (role === "Owner" || role === "Co-Owner")) {
      user.role = role;
    }
    if (typeof isDisabled === "boolean") {
      // Prevent owner disabling themselves
      if (user.username.toLowerCase() === "hamza" && isDisabled) {
        res.status(400).json({ error: "Owner Hamza cannot be disabled." });
        return;
      }
      user.isDisabled = isDisabled;
    }
  }

  if (profilePicture !== undefined) {
    // Owner can change anyone's profile picture; regular users can only change their own
    user.profilePicture = profilePicture;
  }

  if (password) {
    // Owner reset password
    dbState.passwords[user.id] = hashPassword(password);
    logActivity(actor.username, `Updated password for user ${user.username}`);
  }

  saveDatabase();
  logActivity(actor.username, `Modified user profile for ${user.username}`);
  broadcastStateUpdate();

  res.json({ user });
});

// Delete user account (Owner only)
app.delete("/api/users/:userId", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Owner-only permission" });
    return;
  }

  const targetUserId = req.params.userId;
  const targetUser = dbState.users.find(u => u.id === targetUserId);
  if (!targetUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (targetUser.username.toLowerCase() === "hamza") {
    res.status(400).json({ error: "Owner Hamza cannot be deleted." });
    return;
  }

  dbState.users = dbState.users.filter(u => u.id !== targetUserId);
  delete dbState.passwords[targetUserId];
  saveDatabase();

  logActivity(actor.username, `Deleted user account: ${targetUser.username}`);
  broadcastStateUpdate();

  res.json({ success: true });
});

// Call Records API Controller
app.get("/api/calls", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  // Everyone sees all synced calls for CRM dashboard real-time data
  res.json({ calls: dbState.calls });
});

app.post("/api/calls", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const {
    companyName,
    phone1,
    phone2,
    date,
    contactPerson,
    status,
    websiteOffer,
    websitePrice,
    notes,
    assignedUserId,
    followUpDate,
    helpedByYounis
  } = req.body;

  if (!companyName || !phone1) {
    res.status(400).json({ error: "Company Name and Main Phone Number are required" });
    return;
  }

  const priceVal = Number(websitePrice) || 0;
  const isHelped = helpedByYounis === true || helpedByYounis === "Yes";
  // Commission System Logic
  let commissionY = 0;
  let profitO = priceVal;

  if (isHelped) {
    commissionY = 300;
    profitO = Math.max(0, priceVal - 300);
  }

  const newCall: CallRecord = {
    id: "call_" + crypto.randomUUID(),
    companyName,
    phone1,
    phone2: phone2 || "",
    date: date || new Date().toISOString().split("T")[0],
    contactPerson: contactPerson || "",
    status: status || "No Answer",
    websiteOffer: websiteOffer || "No",
    websitePrice: priceVal,
    notes: notes || "",
    assignedUserId: assignedUserId || actor.id,
    followUpDate: followUpDate || "",
    helpedByYounis: isHelped,
    commissionYounis: commissionY,
    profitOwner: profitO,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dbState.calls.unshift(newCall);

  // Automatically adjust balances if client creates a Closed/Interested deal with value
  // and log transaction records so both users have accurate historical records
  if (priceVal > 0) {
    // Younis Co-owner commission addition
    if (isHelped) {
      const younisUser = dbState.users.find(u => u.username.toLowerCase() === "younis");
      if (younisUser) {
        younisUser.balance += 300;
        dbState.transactions.push({
          id: "tx_" + crypto.randomUUID(),
          userId: younisUser.id,
          username: younisUser.username,
          amount: 300,
          type: "Commission",
          date: new Date().toISOString(),
          reason: `Deal Closed: ${companyName}`,
          actor: "System",
          description: `Automatically added 300 EGP commission for deal: ${companyName}.`
        });
      }
    }

    // Owner Hamza profit calculation
    const ownerUser = dbState.users.find(u => u.username.toLowerCase() === "hamza");
    if (ownerUser) {
      ownerUser.balance += profitO;
      dbState.transactions.push({
        id: "tx_" + crypto.randomUUID(),
        userId: ownerUser.id,
        username: ownerUser.username,
        amount: profitO,
        type: "Profit",
        date: new Date().toISOString(),
        reason: `Deal Closed: ${companyName}`,
        actor: "System",
        description: `Automatically added ${profitO} EGP profit for deal: ${companyName}.`
      });
    }
  }

  saveDatabase();
  logActivity(actor.username, `Logged new call record for ${companyName}`);
  broadcastStateUpdate();

  res.json({ call: newCall });
});

// Edit Call Record
app.put("/api/calls/:callId", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const callId = req.params.callId;
  const callIdx = dbState.calls.findIndex(c => c.id === callId);
  if (callIdx === -1) {
    res.status(404).json({ error: "Call record not found" });
    return;
  }

  const record = dbState.calls[callIdx];

  // Co-Owner is not allowed to modify owner inputs or delete them
  // Younis is Co-Owner, cannot modify records created by Owner Hamza if that's preferred,
  // but Younis can add/edit his call records. Here, let's enforce general CRM updating
  // with safe permissions: Younis cannot delete owner data.
  
  const {
    companyName,
    phone1,
    phone2,
    date,
    contactPerson,
    status,
    websiteOffer,
    websitePrice,
    notes,
    assignedUserId,
    followUpDate,
    helpedByYounis
  } = req.body;

  const oldPrice = record.websitePrice;
  const oldHelped = record.helpedByYounis;
  const oldCommission = record.commissionYounis;
  const oldProfit = record.profitOwner;

  const newPrice = websitePrice !== undefined ? Number(websitePrice) : oldPrice;
  const newHelped = helpedByYounis !== undefined ? (helpedByYounis === true || helpedByYounis === "Yes") : oldHelped;

  // Let's perform validation: ONLY the Owner Hamza can toggle "Did Younis Help" or manage commissions
  if (actor.role !== "Owner" && helpedByYounis !== undefined && helpedByYounis !== oldHelped) {
    res.status(403).json({ error: "Only Owner can toggle Younis help status." });
    return;
  }

  // Double check fields updates
  if (companyName) record.companyName = companyName;
  if (phone1) record.phone1 = phone1;
  if (phone2 !== undefined) record.phone2 = phone2;
  if (date) record.date = date;
  if (contactPerson !== undefined) record.contactPerson = contactPerson;
  if (status) record.status = status;
  if (websiteOffer) record.websiteOffer = websiteOffer;
  if (notes !== undefined) record.notes = notes;
  if (assignedUserId) record.assignedUserId = assignedUserId;
  if (followUpDate !== undefined) record.followUpDate = followUpDate;

  // Recalculate Balance adjustments if the price or help toggle changed
  if (newPrice !== oldPrice || newHelped !== oldHelped) {
    record.websitePrice = newPrice;
    record.helpedByYounis = newHelped;

    // Recalculate values
    let newCommission = 0;
    let newProfit = newPrice;

    if (newHelped) {
      newCommission = 300;
      newProfit = Math.max(0, newPrice - 300);
    }

    record.commissionYounis = newCommission;
    record.profitOwner = newProfit;

    // Rollback old monetary balances and apply new ones
    // Rollback Younis old commission
    const younisUser = dbState.users.find(u => u.username.toLowerCase() === "younis");
    if (younisUser && oldPrice > 0 && oldHelped) {
      younisUser.balance = Math.max(0, younisUser.balance - 300);
    }
    // Add Younis new commission
    if (younisUser && newPrice > 0 && newHelped) {
      younisUser.balance += 300;
      dbState.transactions.push({
        id: "tx_" + crypto.randomUUID(),
        userId: younisUser.id,
        username: younisUser.username,
        amount: 300,
        type: "Commission",
        date: new Date().toISOString(),
        reason: `Deal Updated (Was Helped): ${record.companyName}`,
        actor: actor.username,
        description: `Adjusted commission payout for Younis to 300 EGP.`
      });
    }

    // Rollback Owner Hamza old profit
    const ownerUser = dbState.users.find(u => u.username.toLowerCase() === "hamza");
    if (ownerUser && oldPrice > 0) {
      ownerUser.balance = Math.max(0, ownerUser.balance - oldProfit);
    }
    // Add Owner Hamza new profit
    if (ownerUser && newPrice > 0) {
      ownerUser.balance += newProfit;
      dbState.transactions.push({
        id: "tx_" + crypto.randomUUID(),
        userId: ownerUser.id,
        username: ownerUser.username,
        amount: newProfit,
        type: "Profit",
        date: new Date().toISOString(),
        reason: `Deal Updated: ${record.companyName}`,
        actor: actor.username,
        description: `Adjusted profit payout for Hamza to ${newProfit} EGP.`
      });
    }
  }

  record.updatedAt = new Date().toISOString();
  saveDatabase();

  logActivity(actor.username, `Updated call record for ${record.companyName}`);
  broadcastStateUpdate();

  res.json({ call: record });
});

// Delete Call Record (Owner or Assigned User with automatic balance reversal)
app.delete("/api/calls/:callId", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const callId = req.params.callId;
  const callIdx = dbState.calls.findIndex(c => c.id === callId);
  if (callIdx === -1) {
    res.status(404).json({ error: "Call record not found" });
    return;
  }

  const record = dbState.calls[callIdx];
  const isOwnerOrCoOwner = actor.role === "Owner" || actor.role === "Co-Owner";
  const isAssigned = record.assignedUserId === actor.id || record.assignedUserId === actor.username;

  if (!isOwnerOrCoOwner && !isAssigned) {
    res.status(403).json({ error: "Access denied. You can only delete call records assigned to you." });
    return;
  }

  // Reverse any currency added to wallets when this call was logged
  if (record.websitePrice > 0) {
    // Reverse Co-Owner Younis commission
    if (record.helpedByYounis) {
      const younisUser = dbState.users.find(u => u.username.toLowerCase() === "younis");
      if (younisUser) {
        younisUser.balance = Math.max(0, younisUser.balance - 300);
        dbState.transactions.push({
          id: "tx_" + crypto.randomUUID(),
          userId: younisUser.id,
          username: younisUser.username,
          amount: 300,
          type: "Remove",
          date: new Date().toISOString(),
          reason: `Auto-Reverse (Call Deleted): ${record.companyName}`,
          actor: actor.username,
          description: `Automatically deducted 300 EGP commission because call record was deleted.`
        });
      }
    }

    // Reverse Owner Hamza profit
    const ownerUser = dbState.users.find(u => u.username.toLowerCase() === "hamza");
    if (ownerUser) {
      ownerUser.balance = Math.max(0, ownerUser.balance - record.profitOwner);
      dbState.transactions.push({
        id: "tx_" + crypto.randomUUID(),
        userId: ownerUser.id,
        username: ownerUser.username,
        amount: record.profitOwner,
        type: "Remove",
        date: new Date().toISOString(),
        reason: `Auto-Reverse (Call Deleted): ${record.companyName}`,
        actor: actor.username,
        description: `Automatically deducted ${record.profitOwner} EGP company profit because call record was deleted.`
      });
    }
  }

  dbState.calls.splice(callIdx, 1);
  saveDatabase();

  logActivity(actor.username, `Deleted call record: ${record.companyName} (Balanced money reversed)`);
  broadcastStateUpdate();

  res.json({ success: true });
});

// Imported Businesses & Excel Database API Section
app.get("/api/businesses", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({ businesses: dbState.businesses });
});

// Add individual business manually (Owner can manage, both can see)
app.post("/api/businesses", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, phone, category } = req.body;
  if (!name || !phone) {
    res.status(400).json({ error: "Name and Phone values are required" });
    return;
  }

  const newBusiness: Business = {
    id: "biz_" + crypto.randomUUID(),
    name,
    phone,
    category: category || "General",
    createdAt: new Date().toISOString()
  };

  dbState.businesses.unshift(newBusiness);
  saveDatabase();

  logActivity(actor.username, `Added new business index: ${name}`);
  broadcastStateUpdate();

  res.json({ business: newBusiness });
});

// Bulk upload parsed excel/json spreadsheets
app.post("/api/businesses/bulk", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Owner-only action." });
    return;
  }

  const { list } = req.body; // array of { name, phone, category? }
  if (!Array.isArray(list)) {
    res.status(400).json({ error: "Valid payload list array is required" });
    return;
  }

  let count = 0;
  list.forEach((item) => {
    if (item.name && item.phone) {
      dbState.businesses.push({
        id: "biz_" + crypto.randomUUID(),
        name: String(item.name).trim(),
        phone: String(item.phone).trim(),
        category: String(item.category || "Imported").trim(),
        createdAt: new Date().toISOString()
      });
      count++;
    }
  });

  saveDatabase();
  logActivity(actor.username, `Bulk imported ${count} businesses from dynamic dashboard sheet`);
  broadcastStateUpdate();

  res.json({ success: true, count });
});

// Edit Business
app.put("/api/businesses/:id", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Action restricted to Owner." });
    return;
  }

  const targetId = req.params.id;
  const biz = dbState.businesses.find(b => b.id === targetId);
  if (!biz) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const { name, phone, category } = req.body;
  if (name) biz.name = name;
  if (phone) biz.phone = phone;
  if (category) biz.category = category;

  saveDatabase();
  logActivity(actor.username, `Edited business entry: ${biz.name}`);
  broadcastStateUpdate();

  res.json({ business: biz });
});

// Delete Business
app.delete("/api/businesses/:id", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Restricted to Owner." });
    return;
  }

  const targetId = req.params.id;
  const bizIdx = dbState.businesses.findIndex(b => b.id === targetId);
  if (bizIdx === -1) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const biz = dbState.businesses[bizIdx];
  dbState.businesses.splice(bizIdx, 1);
  saveDatabase();

  logActivity(actor.username, `Deleted business entry: ${biz.name}`);
  broadcastStateUpdate();

  res.json({ success: true });
});

// Money Management API (Manual balance modifications - Owner Hamza only)
app.post("/api/users/:userId/adjust-balance", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Only Owner Hamza can adjust balances." });
    return;
  }

  const targetUserId = req.params.userId;
  const user = dbState.users.find(u => u.id === targetUserId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { amount, actionType, notes } = req.body; // actionType is "Add" or "Remove"
  if (amount === undefined || isNaN(Number(amount))) {
    res.status(400).json({ error: "Valid numeric amount required" });
    return;
  }

  const valAmount = Math.abs(Number(amount));
  const currentSymbol = actionType === "Remove" ? -1 : 1;
  const finalAdjustment = currentSymbol * valAmount;

  // Edit user's balance
  user.balance += finalAdjustment;

  // Add transaction record
  const newTx: Transaction = {
    id: "tx_" + crypto.randomUUID(),
    userId: user.id,
    username: user.username,
    amount: valAmount,
    type: actionType === "Remove" ? "Remove" : "Add",
    date: new Date().toISOString(),
    reason: notes || "Manual Adjustment by Owner",
    actor: actor.username,
    description: `${actionType === "Remove" ? "Removed" : "Added"} ${valAmount} EGP from account. Reason: ${notes || "None"}`
  };

  dbState.transactions.push(newTx);
  saveDatabase();

  logActivity(actor.username, `Manually adjusted balance of ${user.username}: ${finalAdjustment > 0 ? "+" : ""}${finalAdjustment} EGP`);
  broadcastStateUpdate();

  res.json({ user, transaction: newTx });
});

// Clear transaction history for specific users or all users (Owner Hamza only)
app.post("/api/transactions/clear", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Owner-only action." });
    return;
  }

  const { userId } = req.body; // undefined / null means CLEAR ALL

  if (userId) {
    // Clear specific user's transactions
    dbState.transactions = dbState.transactions.filter(t => t.userId !== userId);
    logActivity(actor.username, `Cleared transaction logs for specific user id ${userId}`);
  } else {
    // Clear all transactions
    dbState.transactions = [];
    logActivity(actor.username, `Cleared entire ledger transaction history`);
  }

  saveDatabase();
  broadcastStateUpdate();
  res.json({ success: true });
});

// Delete individual transaction (Owner action, automatically reverses the balanced money)
app.delete("/api/transactions/:id", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Access denied. Owner-only action." });
    return;
  }

  const txId = req.params.id;
  const txIdx = dbState.transactions.findIndex(t => t.id === txId);
  if (txIdx === -1) {
    res.status(404).json({ error: "Transaction not found." });
    return;
  }

  const tx = dbState.transactions[txIdx];
  const targetUser = dbState.users.find(u => u.id === tx.userId);
  const isAdd = tx.type === "Add" || tx.type === "Commission" || tx.type === "Profit";

  if (targetUser) {
    if (isAdd) {
      targetUser.balance = Math.max(0, targetUser.balance - tx.amount);
    } else if (tx.type === "Remove") {
      targetUser.balance += tx.amount;
    }
    logActivity(actor.username, `Deleted transaction ledger entry for ${targetUser.username}, automatically reversing wallet balance by ${isAdd ? "-" : "+"}${tx.amount} EGP`);
  } else {
    logActivity(actor.username, `Deleted transaction ledger entry`);
  }

  dbState.transactions.splice(txIdx, 1);
  saveDatabase();
  broadcastStateUpdate();
  res.json({ success: true });
});

// Fetch Audit / Activity Logs
app.get("/api/logs", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor || actor.role !== "Owner") {
    res.status(403).json({ error: "Owner-only logs access" });
    return;
  }
  res.json({ logs: dbState.logs });
});

app.get("/api/transactions", (req: Request, res: Response) => {
  const actor = getAuthenticatedUser(req);
  if (!actor) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  // Filter for Co-owner so they only see their transaction history, while Owner Hamza sees all
  if (actor.role === "Owner") {
    res.json({ transactions: dbState.transactions });
  } else {
    const userTxs = dbState.transactions.filter(t => t.userId === actor.id);
    res.json({ transactions: userTxs });
  }
});

// Global metrics
app.get("/api/metadata", (req: Request, res: Response) => {
  res.json({
    appName: "Blaze Leads Manager",
    serverTime: new Date().toISOString()
  });
});

// Mount Vite middleware for dev or Static asset distribution for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Blaze Leads CRM server running at http://localhost:${PORT}`);
  });
}

startServer();
