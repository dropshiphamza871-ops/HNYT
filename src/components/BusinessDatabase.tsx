/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Upload,
  Layers,
  Database,
  Trash,
  CheckCircle,
  AlertTriangle,
  Sparkles
} from "lucide-react";
import * as XLSX from "xlsx";
import { Business, User } from "../types";

interface BusinessDatabaseProps {
  currentUser: User;
  businesses: Business[];
  onAddBusiness: (data: Partial<Business>) => Promise<any>;
  onEditBusiness: (id: string, data: Partial<Business>) => Promise<any>;
  onDeleteBusiness: (id: string) => Promise<any>;
  onBulkImport: (list: Partial<Business>[]) => Promise<any>;
}

export default function BusinessDatabase({
  currentUser,
  businesses,
  onAddBusiness,
  onEditBusiness,
  onDeleteBusiness,
  onBulkImport
}: BusinessDatabaseProps) {
  const isOwner = currentUser.role === "Owner";
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Search, categories
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Loaders and uploads
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadedRowsCount, setUploadedRowsCount] = useState<number | null>(null);

  // Modal forms
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [activeId, setActiveId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("General");

  // Unique categories list
  const categoriesList = ["All", ...Array.from(new Set(businesses.map((b) => b.category || "General")))];

  // Excel trigger click
  const triggerFileSelect = () => {
    if (!isOwner) {
      alert("Access Denied: Only Owner Hamza can import Excel spreadsheets.");
      return;
    }
    fileInputRef.current?.click();
  };

  // Parsing Excel worksheet
  const handleSpreadsheetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadLoading(true);
    setUploadedRowsCount(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const dataBinary = evt.target?.result;
        const workbook = XLSX.read(dataBinary, { type: "binary" });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rawJsonData = XLSX.utils.sheet_to_json<any>(sheet);

        if (!Array.isArray(rawJsonData) || rawJsonData.length === 0) {
          throw new Error("Active spreadsheet appears to contain empty rows.");
        }

        // Standardize headers
        const parsedBusinesses = rawJsonData.map((row: any) => {
          // Fallbacks for common column header schemas
          const bName = row.name || row.Name || row.Business || row.business || row.Company || row.company || row["Business Name"] || "Unnamed Lead";
          const bPhone = row.phone || row.Phone || row["Phone Number"] || row["phone number"] || row.Mobile || row.mobile || row["Main Phone"] || "";
          const bCategory = row.category || row.Category || row["Business Category"] || "Imported Spreadsheet";

          return {
            name: String(bName).trim(),
            phone: String(bPhone).trim().replace(/[^\d+]/g, ""), // clean non-phone chars
            category: String(bCategory).trim()
          };
        }).filter(b => b.name && b.phone && b.phone.length > 3);

        if (parsedBusinesses.length === 0) {
          throw new Error("No businesses with valid company name & phone columns found. Inspect headers.");
        }

        await onBulkImport(parsedBusinesses);
        setUploadedRowsCount(parsedBusinesses.length);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err: any) {
        alert("Spreadsheet parse failure: " + (err.message || "Ensure column names contain Name and Phone headers."));
      } finally {
        setUploadLoading(false);
      }
    };

    reader.onerror = () => {
      alert("Error reading file.");
      setUploadLoading(false);
    };

    reader.readAsBinaryString(file);
  };

  const handleOpenCreateModal = () => {
    if (!isOwner) {
      alert("Restricted: Only Owner Hamza can populate lead records manually.");
      return;
    }
    setModalMode("create");
    setName("");
    setPhone("");
    setCategory("General");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (biz: Business) => {
    if (!isOwner) {
      alert("Restricted: Only Owner Hamza can modify lead records.");
      return;
    }
    setModalMode("edit");
    setActiveId(biz.id);
    setName(biz.name);
    setPhone(biz.phone);
    setCategory(biz.category);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      alert("Please provide the lead's business name and main phone number.");
      return;
    }

    const payload = { name, phone, category };

    try {
      if (modalMode === "create") {
        await onAddBusiness(payload);
      } else if (modalMode === "edit" && activeId) {
        await onEditBusiness(activeId, payload);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to persist business lead.");
    }
  };

  const handleDeleteClick = async (bizId: string, bizName: string) => {
    if (!isOwner) {
      alert("Access Denied: Only Owner Hamza can delete lead records.");
      return;
    }
    if (confirm(`Are you sure you want to delete lead entry: ${bizName}?`)) {
      await onDeleteBusiness(bizId);
    }
  };

  // Filter listings
  const filteredBusinesses = businesses.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.phone.includes(searchTerm);

    const matchesCategory = categoryFilter === "All" || b.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header and top excel import items */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#27272a] gap-4">
        <div>
          <span className="text-[11px] font-mono tracking-widest text-orange-500 font-bold uppercase block mb-1">
            Global Database Indexes
          </span>
          <h1 className="text-3xl font-display font-semibold text-white tracking-tight">Leads Database</h1>
          <p className="text-[#a1a1aa] text-sm mt-1">
            Browse, search, edit, and bulk-load unlimited lead records from excel files to fuel call trackings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Invisible file element */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleSpreadsheetFileChange}
            accept=".xlsx, .xls, .csv"
            className="hidden"
          />

          {isOwner && (
            <button
              onClick={triggerFileSelect}
              disabled={uploadLoading}
              className="bg-orange-600 hover:bg-orange-500 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/10 cursor-pointer disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>{uploadLoading ? "Uploading Sheet..." : "Upload Excel Database"}</span>
            </button>
          )}

          {isOwner && (
            <button
              onClick={handleOpenCreateModal}
              className="bg-[#1a1a1d] hover:bg-orange-500/10 text-orange-500 hover:text-orange-400 font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 border border-[#27272a] hover:border-orange-500/20 pointer-events-auto cursor-pointer transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Manually Catalog Lead</span>
            </button>
          )}
        </div>
      </div>

      {uploadedRowsCount !== null && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3 text-emerald-400">
          <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
          <div className="text-xs">
            <strong>Spreadsheet cataloged successfully!</strong> Automatically parsed and merged{" "}
            <strong>{uploadedRowsCount} unique businesses</strong> into the real-time Leads Database. Younis and you can select them.
          </div>
        </div>
      )}

      {/* Advanced Filter options */}
      <div className="bg-[#121214] border border-[#27272a] p-4.5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Search Business name or Phone</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by company name, mobile phone number..."
              className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 pl-9 pr-4 text-xs text-white placeholder-[#71717a] focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[#a1a1aa] text-[10px] font-bold uppercase tracking-wider mb-1.5">Business Industry Category</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#71717a]">
              <Layers className="h-4 w-4" />
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            >
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Database catalog ledger table */}
      <div className="bg-[#121214] border border-[#27272a] rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 bg-zinc-950/20 flex justify-between items-center border-b border-[#27272a]">
          <span className="font-semibold text-white flex items-center gap-2 text-xs">
            <Database className="h-4 w-4 text-orange-500" />
            <span>Total Cataloged Elements: {businesses.length}</span>
          </span>
          <span className="text-[10px] bg-[#1a1a1d] border border-[#27272a] text-[#71717a] rounded px-2 py-0.5 font-mono">Real-time DB synced</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#1a1a1d] border-b border-[#27272a] text-[#a1a1aa] font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-4 px-5">Lead / Company details</th>
                <th className="py-4 px-4 text-orange-400">Main Mobile Phone</th>
                <th className="py-4 px-4 font-bold">Category</th>
                <th className="py-4 px-4">Added Date</th>
                {isOwner && <th className="py-4 px-5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272a]/65 text-slate-300">
              {filteredBusinesses.length > 0 ? (
                filteredBusinesses.map((biz) => (
                  <tr key={biz.id} className="hover:bg-orange-500/5 transition-colors">
                    <td className="py-3 px-5 font-bold text-slate-200 text-sm">
                      {biz.name}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-orange-400">
                      {biz.phone}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-[#1a1a1d] text-[#a1a1aa] text-[10px] font-bold px-2 py-0.5 rounded border border-[#27272a]">
                        {biz.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#71717a] font-mono text-[11px]">
                      {biz.createdAt ? new Date(biz.createdAt).toLocaleDateString() : "-"}
                    </td>
                    {isOwner && (
                      <td className="py-3 px-5 text-right space-x-1">
                        <button
                          onClick={() => handleOpenEditModal(biz)}
                          className="bg-[#1a1a1d] hover:bg-orange-500/10 text-[#a1a1aa] hover:text-orange-500 p-2 rounded-lg border border-[#27272a] cursor-pointer inline-flex transition-all hover:border-orange-500/20"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(biz.id, biz.name)}
                          className="bg-red-950/20 hover:bg-red-950/40 text-red-400 p-2 rounded-lg border border-red-900/40 cursor-pointer inline-flex transition-all"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#71717a] bg-[#121214]">
                    <Layers className="h-10 w-10 text-[#27272a] block mx-auto mb-2" />
                    <span className="font-bold block text-sm">No matched leads or businesses found</span>
                    <span className="text-xs text-[#71717a] block mt-1 px-4">
                      {isOwner
                        ? "Drop an .xlsx Excel database on top, or add a custom lead above to catalog."
                        : "Ask Hamza (Owner) to upload an Excel sheet to seed the database."}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Add / Edit Modal (Owner Only) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#121214] border border-[#27272a] rounded-2xl w-full max-w-md shadow-2xl p-6.5 text-xs">
            <div className="flex items-center justify-between pb-4 border-b border-[#27272a] mb-5">
              <h2 className="text-lg font-display font-semibold text-white">
                {modalMode === "create" ? "Catalog Manual Lead" : "Modify Cataloged Lead"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-[#a1a1aa] hover:text-white font-bold text-sm">✕</button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Business Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  placeholder="e.g. Acme Tech Solutions"
                />
              </div>

              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Main Phone Number *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  placeholder="Phone or Mobile numbers"
                />
              </div>

              <div>
                <label className="block text-[#a1a1aa] font-semibold mb-1.5">Business category (Custom Categories Supported)</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#1a1a1d] border border-[#27272a] rounded-lg py-2.5 px-3 text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  placeholder="e.g. Pharmacy, Real Estate, E-Commerce"
                />
              </div>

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
                  {modalMode === "create" ? "Add Lead" : "Apply Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
