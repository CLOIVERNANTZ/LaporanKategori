"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

// --- KOMPONEN FILTER MULTI-SELECT ---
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

export default function RawDataPage() {
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  // --- DEKLARASI STATE FILTER (Solusi Error setOptKategori) ---
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optKategori, setOptKategori] = useState([]); 

  const [selBulan, setSelBulan] = useState([]);
  const [selCabang, setSelCabang] = useState([]);
  const [selKategori, setSelKategori] = useState([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 200;

  useEffect(() => {
    loadFilterOptions();
  }, []);

  async function loadFilterOptions() {
    const { data: filters } = await supabase.from('distinct_filters').select('*');
    const { data: categories } = await supabase.from('distinct_categories').select('*');
    
    if (filters) {
      setOptBulan([...new Set(filters.map(i => i.bulan).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      setOptCabang([...new Set(filters.map(i => i.cabang).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
    }
    if (categories) {
      setOptKategori([...new Set(categories.map(i => i.kategori_induk).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
    }
  }

  async function handleRefresh() {
    if (selBulan.length === 0 || selCabang.length === 0) {
      return alert("Harap pilih minimal satu Bulan dan satu Cabang.");
    }

    setLoading(true);
    setCurrentPage(1); 

    let query = supabase.from('transaksi_penjualan').select('*').in('bulan', selBulan).in('cabang', selCabang).order('bulan', { ascending: false });

    if (selKategori.length > 0) {
      query = query.in('kategori_induk', selKategori);
    }

    const { data, error } = await query;

    if (data) {
      setRawData(data);
      setHasFetched(true);
    } else if (error) {
      alert("Gagal mengambil data: " + error.message);
    }
    setLoading(false);
  }

  const totalPages = Math.ceil(rawData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentData = rawData.slice(startIndex, startIndex + itemsPerPage);

  const goToPage = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="p-8 min-h-screen bg-gray-50/50">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-black text-gray-800 tracking-tight uppercase">Database Transaksi</h1>
          <p className="text-sm text-gray-500 mt-1 font-medium italic">Data mentah hasil sinkronisasi Master Data.</p>
        </div>
        {hasFetched && (
          <div className="text-right bg-white p-3 px-5 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Total Record</p>
            <p className="text-2xl font-black text-blue-600 leading-none mt-1">{rawData.length.toLocaleString()}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 mb-8 bg-white p-5 rounded-2xl border border-gray-200 shadow-md items-end z-20 relative">
        <MultiSelectFilter label="Bulan" options={optBulan} selected={selBulan} onChange={setSelBulan} withSearch={true} />
        <MultiSelectFilter label="Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
        <MultiSelectFilter label="Kategori Master" options={optKategori} selected={selKategori} onChange={setSelKategori} withSearch={true} />
        
        <button onClick={handleRefresh} disabled={loading} className={`px-8 py-2.5 rounded-xl font-black shadow-lg transition-all ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
          {loading ? '⏳ MEMUAT...' : '🔍 TAMPILKAN DATA'}
        </button>
      </div>

      {!hasFetched && !loading ? (
        <div className="bg-white border-2 border-dashed border-blue-100 p-24 text-center rounded-3xl">
          <p className="text-gray-400 font-bold text-lg italic">Gunakan filter di atas untuk melihat isi database.</p>
        </div>
      ) : loading ? (
        <div className="space-y-4 bg-white p-6 rounded-2xl border animate-pulse">
          {[...Array(10)].map((_, i) => <div key={i} className="h-10 bg-gray-100 rounded-lg w-full"></div>)}
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden mb-6 z-10 relative">
            <div className="overflow-x-auto min-h-[500px]">
              <table className="w-full text-[11px] text-left border-collapse min-w-[1300px]">
                <thead className="bg-gray-800 text-white sticky top-0 shadow-md">
                  <tr>
                    <th className="p-3 border-r border-gray-700">Bulan</th>
                    <th className="p-3 border-r border-gray-700">Cabang</th>
                    <th className="p-3 border-r border-gray-700">Customer (P)</th>
                    <th className="p-3 border-r border-gray-700">Salesman (Q)</th>
                    <th className="p-3 border-r border-gray-700">Invoice</th>
                    <th className="p-3 border-r border-gray-700">Nama Barang Raw</th>
                    <th className="p-3 border-r border-gray-700 text-center">Qty</th>
                    <th className="p-3 bg-yellow-500 text-blue-900 font-black">Kategori Master</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 italic">
                  {currentData.map((item, i) => (
                    <tr key={i} className={`hover:bg-blue-50 transition-colors ${item.kategori_induk === 'Uncategorized' ? 'bg-red-50/50' : ''}`}>
                      <td className="p-2 border-r whitespace-nowrap text-gray-500">{item.bulan}</td>
                      <td className="p-2 border-r whitespace-nowrap font-bold text-gray-700">{item.cabang}</td>
                      <td className="p-2 border-r font-black text-purple-700 max-w-[150px] truncate">{item.nama_customer}</td>
                      <td className="p-2 border-r font-bold text-green-700 max-w-[120px] truncate">{item.nama_salesmen}</td>
                      <td className="p-2 border-r font-mono text-gray-400">{item.no_invoice}</td>
                      <td className="p-2 border-r font-medium text-gray-900">{item.nama_barang_raw}</td>
                      <td className="p-2 border-r text-center font-black text-red-600 bg-red-50/20">{item.qty}</td>
                      <td className={`p-2 font-black ${item.kategori_induk === 'Uncategorized' ? 'text-red-500' : 'text-blue-800'}`}>
                        {item.kategori_induk}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-gray-200 shadow-sm sticky bottom-4 z-20">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Menampilkan {startIndex + 1} - {Math.min(startIndex + itemsPerPage, rawData.length)} dari {rawData.length} data
              </span>
              <div className="flex gap-2">
                <button disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)} className="px-4 py-2 border rounded-xl text-xs font-black hover:bg-gray-100 disabled:opacity-30 transition-all">◀ PREV</button>
                <div className="flex items-center px-4 text-xs font-black bg-blue-50 text-blue-700 rounded-xl border border-blue-200 uppercase tracking-widest">Halaman {currentPage} / {totalPages}</div>
                <button disabled={currentPage === totalPages} onClick={() => goToPage(currentPage + 1)} className="px-4 py-2 border rounded-xl text-xs font-black hover:bg-gray-100 disabled:opacity-30 transition-all">NEXT ▶</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}