"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

// --- 1. KOMPONEN LOADING OVERLAY ---
function LoadingOverlay({ message = "Sedang Memproses Data..." }) {
  return (
    <div className="fixed inset-0 bg-blue-900/40 backdrop-blur-md z-[9999] flex flex-col items-center justify-center text-white">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 border-4 border-blue-200/20 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-yellow-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        <div className="absolute inset-4 bg-gradient-to-tr from-blue-600 to-blue-400 rounded-full animate-pulse shadow-2xl flex items-center justify-center">
          <span className="text-[10px] font-black tracking-tighter italic uppercase">Syncing</span>
        </div>
      </div>
      <p className="mt-6 font-black tracking-[0.2em] text-sm animate-bounce uppercase">{message}</p>
    </div>
  );
}

// --- 2. KOMPONEN FILTER MULTI-SELECT ---
function MultiSelectFilter({ label, options = [], selected = [], onChange, withSearch = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const filteredOptions = withSearch ? options.filter(opt => (opt || "").toLowerCase().includes(searchTerm.toLowerCase())) : options;
  const toggleOption = (opt) => selected.includes(opt) ? onChange(selected.filter(item => item !== opt)) : onChange([...selected, opt]);

  return (
    <div className="relative inline-block w-64 text-xs">
      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">{label}</label>
      <div className="bg-white border rounded-lg p-2.5 cursor-pointer flex justify-between items-center shadow-sm hover:border-blue-500" onClick={() => setIsOpen(!isOpen)}>
        <span className="truncate font-semibold text-gray-700">{selected.length === 0 ? `Pilih ${label}...` : `${selected.length} dipilih`}</span>
        <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
      </div>
      {isOpen && (
        <div className="absolute z-[100] mt-1 w-full bg-white border rounded-lg shadow-xl max-h-60 overflow-y-auto p-2 text-gray-800">
          {withSearch && <input type="text" placeholder="Cari..." className="w-full p-2 border-b mb-2 outline-none focus:border-blue-500" onChange={(e) => setSearchTerm(e.target.value)} />}
          <div className="space-y-1 mt-1">
            <label className="flex items-center space-x-3 p-1.5 hover:bg-blue-50 rounded cursor-pointer">
              <input type="checkbox" checked={selected.length === options.length && options.length > 0} onChange={() => selected.length === options.length ? onChange([]) : onChange(options)} className="w-4 h-4 text-blue-600 rounded" />
              <span className="font-black text-blue-800">Pilih Semua</span>
            </label>
            <div className="border-t my-1 border-gray-100"></div>
            {filteredOptions.map(opt => (
              <label key={opt} className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded cursor-pointer">
                <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggleOption(opt)} className="w-4 h-4 text-blue-600 rounded" />
                <span className="truncate text-gray-600 font-medium">{opt}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// --- 3. KOMPONEN UTAMA ---
export default function UncategorizedPage() {
  const [rawList, setRawList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  
  // Opsi Filter
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optCatERP, setOptCatERP] = useState([]);
  
  const [selBulan, setSelBulan] = useState([]);
  const [selCabang, setSelCabang] = useState([]);
  const [selCatERP, setSelCatERP] = useState([]);

  // Search Global & Checkbox
  const [globalSearch, setGlobalSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  
  // Action Bar Dinamis (Sesuai Persepsi Master Data)
  const [bulkKatInduk, setBulkKatInduk] = useState("");
  const [bulkAcpGrade, setBulkAcpGrade] = useState("STD");
  const [bulkSisi, setBulkSisi] = useState("1 SISI");
  const [bulkTipeSealant, setBulkTipeSealant] = useState("-");

  useEffect(() => { loadFilterOptions(); }, []);

  async function loadFilterOptions() {
    const { data: filters } = await supabase.from('distinct_filters').select('*');
    if (filters) {
      setOptBulan([...new Set(filters.map(i => i.bulan).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      setOptCabang([...new Set(filters.map(i => i.cabang).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      setOptCatERP([...new Set(filters.map(i => i.category_raw).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
    }
  }

  async function handleRefresh() {
    setLoading(true);
    setSelectedItems([]);
    let query = supabase.from('transaksi_penjualan').select('*').eq('kategori_induk', 'Uncategorized');
    
    if (selBulan.length > 0) query = query.in('bulan', selBulan);
    if (selCabang.length > 0) query = query.in('cabang', selCabang);
    if (selCatERP.length > 0) query = query.in('category_raw', selCatERP);

    const { data } = await query;
    setRawList(data || []);
    setHasFetched(true);
    setLoading(false);
  }

  // Grouping
  const groupedList = {};
  rawList.forEach(item => {
    const k = item.nama_barang_raw;
    if (!groupedList[k]) groupedList[k] = { ...item, qty: 0 };
    groupedList[k].qty += item.qty;
  });
  let displayList = Object.values(groupedList).sort((a, b) => b.qty - a.qty);

  // Global Search Filter
  if (globalSearch.trim() !== "") {
    displayList = displayList.filter(item => 
      item.nama_barang_raw.toLowerCase().includes(globalSearch.toLowerCase())
    );
  }

  // Checkbox Logic
  const toggleSelectAll = () => {
    if (selectedItems.length === displayList.length) setSelectedItems([]);
    else setSelectedItems(displayList.map(i => i.nama_barang_raw));
  };
  const toggleRow = (nama) => {
    if (selectedItems.includes(nama)) setSelectedItems(selectedItems.filter(i => i !== nama));
    else setSelectedItems([...selectedItems, nama]);
  };

  // DETEKSI JENIS YANG DICENTANG (ACP atau SEALANT)
  const categoriesInSelection = [...new Set(selectedItems.map(nama => (groupedList[nama].category_raw || "").toUpperCase()))];
  const containsACP = categoriesInSelection.includes("ACP");
  const containsSealant = categoriesInSelection.includes("SEALANT");

  // --- FUNGSI SYNC MASSAL ---
  async function handleBulkSync() {
    if (selectedItems.length === 0) return alert("Centang barang yang ingin dijinakkan!");
    if (!bulkKatInduk) return alert("Kategori Induk / Nama Master wajib diisi!");

    setLoading(true);
    try {
      for (const nama of selectedItems) {
        const item = groupedList[nama];
        const catRaw = (item.category_raw || "-").toUpperCase();
        
        // Tentukan nilai berdasarkan Category Raw masing-masing item
        const valAcp = catRaw === 'ACP' ? bulkAcpGrade : '-';
        const valSisi = catRaw === 'ACP' ? bulkSisi : '-';
        const valSealant = catRaw === 'SEALANT' ? bulkTipeSealant.toUpperCase() : '-';

        // 1. UPDATE TRANSAKSI (Agar laporan langsung berubah)
        await supabase.from('transaksi_penjualan')
          .update({ 
            kategori_induk: bulkKatInduk.toUpperCase(), 
            kategori_acp: valAcp, 
            sisi: valSisi,
            tipe_sealant: valSealant
          })
          .eq('nama_barang_raw', nama)
          .eq('kategori_induk', 'Uncategorized');

        // 2. INSERT KE MASTER DATA (Agar upload Excel masa depan otomatis)
        const escapedKeyword = nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await supabase.from('master_kategori').insert({
          keyword_regex: escapedKeyword,
          category_raw: catRaw,
          kategori_induk: bulkKatInduk.toUpperCase(),
          kategori_acp: valAcp,
          sisi: valSisi,
          tipe_sealant: valSealant
        });
      }

      alert(`🚀 Sukses! ${selectedItems.length} barang masuk Master Data dan Laporan.`);
      handleRefresh();
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 min-h-screen bg-gray-50/50">
      {loading && <LoadingOverlay message="Sedang Menjinakkan Data..." />}
      
      <h1 className="text-3xl font-black mb-6 text-red-600 uppercase tracking-tighter">Penjinak Data</h1>
      
      {/* FILTER BAR */}
      <div className="flex flex-wrap gap-4 mb-6 bg-white p-5 rounded-2xl shadow-md border border-gray-200 items-end z-30 relative">
        <MultiSelectFilter label="Bulan" options={optBulan} selected={selBulan} onChange={setSelBulan} withSearch={true} />
        <MultiSelectFilter label="Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
        <MultiSelectFilter label="Category ERP" options={optCatERP} selected={selCatERP} onChange={setSelCatERP} withSearch={true} />
        <button onClick={handleRefresh} disabled={loading} className="px-6 py-2.5 rounded-lg font-bold shadow-lg bg-blue-600 text-white hover:bg-blue-700">
          🔍 Cari Uncategorized
        </button>
      </div>

      {/* ACTION BAR DINAMIS */}
      {hasFetched && (
        <div className="bg-white rounded-xl shadow-lg border-2 border-yellow-400 overflow-hidden mb-6 z-20 relative">
          <div className="bg-gray-100 border-b p-4 flex flex-wrap justify-between items-center gap-4">
            <input 
              type="text" 
              placeholder="🔍 Cari cepat nama barang..." 
              className="flex-1 p-2.5 rounded-lg border border-gray-300 outline-none font-bold"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
            
            {selectedItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 bg-yellow-50 p-3 rounded-lg border border-yellow-300 animate-fade-in">
                <span className="text-xs font-black text-yellow-700 uppercase bg-yellow-200 px-2 py-1 rounded">{selectedItems.length} Terpilih</span>
                
                {/* SELALU MUNCUL: KATEGORI INDUK */}
                <input 
                  type="text" 
                  placeholder="Kategori Induk (Contoh: ALCOPAN)" 
                  value={bulkKatInduk} 
                  onChange={(e) => setBulkKatInduk(e.target.value)} 
                  className="border-2 border-blue-400 p-2 rounded bg-white text-xs font-bold w-48 outline-none focus:ring-2" 
                />

                {/* DINAMIS ACP */}
                {containsACP && (
                  <div className="flex gap-2">
                    <select className="border-2 border-yellow-400 p-2 rounded bg-white text-xs font-bold" value={bulkAcpGrade} onChange={(e) => setBulkAcpGrade(e.target.value)}>
                      <option value="STD">STD</option>
                      <option value="ECO">ECO</option>
                      <option value="PLUS">PLUS</option>
                    </select>
                    <select className="border-2 border-yellow-400 p-2 rounded bg-white text-xs font-bold" value={bulkSisi} onChange={(e) => setBulkSisi(e.target.value)}>
                      <option value="1 SISI">1 SISI</option>
                      <option value="2 SISI">2 SISI</option>
                    </select>
                  </div>
                )}

                {/* DINAMIS SEALANT */}
                {containsSealant && (
                  <input 
                    type="text" 
                    placeholder="Tipe Sealant (Contoh: ACETIC)" 
                    value={bulkTipeSealant} 
                    onChange={(e) => setBulkTipeSealant(e.target.value)} 
                    className="border-2 border-blue-400 p-2 rounded bg-white text-xs font-bold w-40 outline-none" 
                  />
                )}

                <button onClick={handleBulkSync} className="bg-yellow-500 text-blue-900 px-6 py-2 rounded-lg font-black hover:bg-yellow-400 shadow-md">
                  SYNC MASSAL
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TABEL DATA */}
      {hasFetched && displayList.length > 0 && (
        <div className="bg-white rounded-xl shadow-xl border overflow-hidden relative z-10">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1e40af] text-white">
              <tr>
                <th className="p-3 text-center w-12">
                  <input type="checkbox" onChange={toggleSelectAll} checked={selectedItems.length === displayList.length && displayList.length > 0} className="w-4 h-4 cursor-pointer" />
                </th>
                <th className="p-3 border-l border-blue-400">Nama Barang Raw</th>
                <th className="p-3 border-l border-blue-400 text-center">Category ERP</th>
                <th className="p-3 border-l border-blue-400 text-center">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayList.map((item, i) => (
                <tr key={i} className={`hover:bg-blue-50 transition cursor-pointer ${selectedItems.includes(item.nama_barang_raw) ? 'bg-yellow-50' : ''}`} onClick={() => toggleRow(item.nama_barang_raw)}>
                  <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" className="w-4 h-4 cursor-pointer" checked={selectedItems.includes(item.nama_barang_raw)} onChange={() => toggleRow(item.nama_barang_raw)} />
                  </td>
                  <td className="p-3 font-mono text-[11px] font-bold text-gray-700">{item.nama_barang_raw}</td>
                  <td className="p-3 text-center">
                     <span className="font-black text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{item.category_raw || '-'}</span>
                  </td>
                  <td className="p-3 text-center font-black text-red-600">{item.qty.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasFetched && displayList.length === 0 && (
        <div className="bg-green-50 p-16 text-center rounded-2xl border-2 border-dashed border-green-200">
          <p className="text-green-600 font-black text-xl">🎉 Data sudah bersih dan terjinakkan!</p>
        </div>
      )}
    </div>
  );
}