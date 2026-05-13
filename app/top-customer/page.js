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
      <div className="bg-white border rounded-lg p-2.5 cursor-pointer flex justify-between items-center shadow-sm" onClick={() => setIsOpen(!isOpen)}>
        <span className="truncate font-semibold text-gray-700">{selected.length === 0 ? `Pilih ${label}...` : `${selected.length} dipilih`}</span>
        <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
      </div>
      {isOpen && (
        <div className="absolute z-[100] mt-1 w-full bg-white border rounded-lg shadow-xl max-h-60 overflow-y-auto p-2 text-gray-800">
          {withSearch && <input type="text" placeholder="Cari..." className="w-full p-2 border-b mb-2 outline-none" onChange={(e) => setSearchTerm(e.target.value)} />}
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

export default function TopCustomerPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optCatERP, setOptCatERP] = useState([]);
  
  const [selBulan, setSelBulan] = useState([]);
  const [selCabang, setSelCabang] = useState([]);
  const [selCatERP, setSelCatERP] = useState([]);

  useEffect(() => { loadOptions(); }, []);

  async function loadOptions() {
    const { data } = await supabase.from('distinct_filters').select('bulan, cabang, category_raw');
    if (data) {
      setOptBulan([...new Set(data.map(i => i.bulan).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCabang([...new Set(data.map(i => i.cabang).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCatERP([...new Set(data.map(i => i.category_raw).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
    }
  }

  async function fetchTopCustomer() {
    if (selBulan.length === 0) return alert("Pilih minimal 1 Bulan!");
    setLoading(true);
    
    let query = supabase.from('transaksi_penjualan').select('nama_customer, qty').in('bulan', selBulan);
    if (selCabang.length > 0) query = query.in('cabang', selCabang);
    if (selCatERP.length > 0) query = query.in('category_raw', selCatERP);

    const { data: res } = await query.limit(999999);

    const group = {};
    res?.forEach(i => {
      // Membersihkan nama customer, jika kosong tampilkan peringatan
      const custName = (i.nama_customer && i.nama_customer !== "-") ? i.nama_customer.trim() : "DATA PELANGGAN KOSONG";
      group[custName] = (group[custName] || 0) + i.qty;
    });

    const sorted = Object.entries(group)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);

    setData(sorted);
    setLoading(false);
  }

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-black mb-6 text-gray-800 tracking-tighter">🏆 TOP CUSTOMER</h1>

      <div className="flex flex-wrap gap-4 mb-8 bg-white p-5 rounded-2xl shadow-sm border items-end relative z-20">
         <MultiSelectFilter label="Bulan Target" options={optBulan} selected={selBulan} onChange={setSelBulan} withSearch={true} />
         <MultiSelectFilter label="Filter Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
         <MultiSelectFilter label="Category ERP" options={optCatERP} selected={selCatERP} onChange={setSelCatERP} withSearch={true} />
         
         <button onClick={fetchTopCustomer} disabled={loading} className="px-8 py-2.5 bg-yellow-500 text-blue-900 hover:bg-yellow-400 rounded-xl font-black shadow-lg transition-transform hover:scale-105">
           {loading ? '⏳ MENGHITUNG...' : 'TAMPILKAN PERINGKAT'}
         </button>
      </div>

      {data.length === 0 && !loading && (
        <div className="bg-white border-2 border-dashed border-gray-200 p-24 text-center rounded-3xl relative z-10">
          <p className="text-gray-500 font-bold text-lg">Pilih filter dan klik Tampilkan Peringkat.</p>
        </div>
      )}

      {/* GRID LAYOUT YANG SUDAH DIPERKUAT (Tidak Berantakan) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 relative z-10">
        {data.map((cust, index) => (
          <div key={index} className="bg-white p-5 rounded-2xl border shadow-sm flex flex-col justify-between hover:shadow-lg transition-all relative overflow-hidden h-36">
            
            {/* Pita Top 3 */}
            {index < 3 && (
              <div className={`absolute top-0 right-0 font-black text-[10px] px-4 py-1.5 rounded-bl-lg shadow-sm ${index === 0 ? 'bg-yellow-400 text-yellow-900' : index === 1 ? 'bg-gray-300 text-gray-800' : 'bg-orange-300 text-orange-900'}`}>
                TOP {index + 1}
              </div>
            )}
            
            <div className="pr-12"> {/* Memberi ruang agar teks tidak tertutup pita */}
              <span className="text-[10px] font-bold text-gray-400">RANK #{index + 1}</span>
              {/* truncate agar teks panjang dipotong dengan "..." dan tidak merusak tinggi kotak */}
              <h3 className="font-black text-gray-800 text-sm leading-tight mt-1 truncate" title={cust.name}>
                {cust.name}
              </h3>
            </div>

            <div className="mt-auto pt-3 border-t border-dashed border-gray-200">
              <p className="text-2xl font-black text-blue-600 leading-none">{cust.total.toLocaleString()}</p>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Total Qty Terjual</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}