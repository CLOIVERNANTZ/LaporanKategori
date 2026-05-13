"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

// --- 1. KOMPONEN LOADING OVERLAY ---
function LoadingOverlay({ message = "Mengkalkulasi Laporan Others..." }) {
  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[9999] flex flex-col items-center justify-center text-white">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 border-4 border-gray-200/20 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-blue-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        <div className="absolute inset-4 bg-gradient-to-tr from-gray-600 to-gray-400 rounded-full animate-pulse shadow-2xl flex items-center justify-center">
          <span className="text-[10px] font-black tracking-tighter italic">OTHERS</span>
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

// --- 3. KOMPONEN UTAMA LAPORAN OTHERS ---
export default function LaporanOthersPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  // STATE FILTER KHUSUS: Target vs Compare
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optCatOthers, setOptCatOthers] = useState([]);
  
  const [selBulanTarget, setSelBulanTarget] = useState([]);   // Bulan yang ingin dianalisa
  const [selBulanCompare, setSelBulanCompare] = useState([]); // Bulan pembanding (VS)
  const [selCabang, setSelCabang] = useState([]);
  const [selCatOthers, setSelCatOthers] = useState([]);

  // State untuk Header Tabel Dinamis
  const [labelTarget, setLabelTarget] = useState("TARGET");
  const [labelCompare, setLabelCompare] = useState("VS");

  useEffect(() => { loadOptions(); }, []);

  async function loadOptions() {
    const { data: filters } = await supabase.from('distinct_filters').select('*');
    if (filters) {
      setOptBulan([...new Set(filters.map(i => i.bulan).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCabang([...new Set(filters.map(i => i.cabang).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      
      // Ambil Category Raw yang BUKAN ACP dan BUKAN SEALANT
      const others = [...new Set(filters.map(i => i.category_raw))]
        .filter(c => c && c.toUpperCase() !== 'ACP' && c.toUpperCase() !== 'SEALANT' && c !== '-')
        .sort((a,b) => a.localeCompare(b));
      setOptCatOthers(others);
    }
  }

  async function handleKalkulasi() {
    if (selBulanTarget.length === 0) return alert("Pilih minimal satu Bulan Target!");
    if (selBulanCompare.length === 0) return alert("Pilih minimal satu Bulan Pembanding (VS)!");
    if (selCabang.length === 0) return alert("Pilih minimal satu Cabang!");
    
    setLoading(true);

    // Gabungkan array bulan untuk ditarik sekaligus dari database
    const allMonths = [...new Set([...selBulanTarget, ...selBulanCompare])];

    let query = supabase.from('summary_laporan')
      .select('*')
      .in('bulan', allMonths)
      .in('cabang', selCabang)
      .limit(999999);
      
    // Terapkan filter others jika user memilih, jika tidak, pakai default list others
    if (selCatOthers.length > 0) {
      query = query.in('category_raw', selCatOthers);
    } else {
      query = query.in('category_raw', optCatOthers);
    }

    const { data: res } = await query;
    setData(res || []);
    
    // Set label header tabel berdasarkan pilihan
    setLabelTarget(selBulanTarget.length === 1 ? selBulanTarget[0] : `${selBulanTarget.length} Bln Target`);
    setLabelCompare(selBulanCompare.length === 1 ? selBulanCompare[0] : `${selBulanCompare.length} Bln VS`);
    
    setHasFetched(true);
    setLoading(false);
  }

  // --- LOGIKA PIVOT CUSTOM TARGET VS COMPARE ---
  const generatePivot = () => {
    const pivot = {};
    const listCabang = [...selCabang].sort((a,b) => a.localeCompare(b));

    data.forEach(item => {
      const kat = String(item.category_raw || "OTHERS").trim();
      const cb = String(item.cabang || "").trim();
      const qty = item.total_qty || 0;
      
      // Cek apakah data ini milik Target atau Compare
      const isTarget = selBulanTarget.includes(item.bulan);
      const isCompare = selBulanCompare.includes(item.bulan);

      if (!pivot[kat]) pivot[kat] = { tCurr: 0, tPrev: 0, cabang: {} };

      // Update Grand Total
      if (isTarget) pivot[kat].tCurr += qty;
      if (isCompare) pivot[kat].tPrev += qty;

      // Update Rincian Cabang
      if (!pivot[kat].cabang[cb]) pivot[kat].cabang[cb] = { c: 0, p: 0 };
      if (isTarget) pivot[kat].cabang[cb].c += qty;
      if (isCompare) pivot[kat].cabang[cb].p += qty;
    });

    return { pivot, listCabang, kategoriList: Object.keys(pivot).sort((a,b) => a.localeCompare(b)) };
  };

  const { pivot, listCabang, kategoriList } = generatePivot();

  return (
    <div className="p-8 bg-gray-50/50 min-h-screen">
      {loading && <LoadingOverlay />}
      <h1 className="text-3xl font-black mb-6 text-gray-800 tracking-tighter uppercase">📦 Laporan Produk Others</h1>

      {/* FILTER BAR - DENGAN FITUR CUSTOM VS */}
      <div className="flex flex-wrap gap-4 mb-8 bg-white p-5 rounded-2xl shadow-sm border border-gray-200 items-end relative z-20">
        
        {/* Filter Custom: Target & Pembanding */}
        <div className="flex gap-2 p-2 bg-blue-50 border border-blue-200 rounded-xl">
           <MultiSelectFilter label="Bulan Target (C)" options={optBulan} selected={selBulanTarget} onChange={setSelBulanTarget} withSearch={true} />
           <div className="flex flex-col justify-center px-2 font-black text-gray-400 italic">VS</div>
           <MultiSelectFilter label="Bulan Pembanding (P)" options={optBulan} selected={selBulanCompare} onChange={setSelBulanCompare} withSearch={true} />
        </div>

        <MultiSelectFilter label="Filter Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
        <MultiSelectFilter label="Kategori Others" options={optCatOthers} selected={selCatOthers} onChange={setSelCatOthers} withSearch={true} />
        
        <button onClick={handleKalkulasi} disabled={loading} className="px-8 py-2.5 bg-gray-800 text-white rounded-xl font-bold shadow-lg hover:bg-black transition-all">
          🚀 KALKULASI LAPORAN
        </button>
      </div>

      {!hasFetched && !loading ? (
        <div className="bg-white border-2 border-dashed border-gray-300 p-24 text-center rounded-3xl">
          <p className="text-gray-500 font-bold text-lg">Siap Membandingkan Data</p>
          <p className="text-gray-400 text-sm mt-2">Pilih bulan target dan pembanding bebas sesuai kebutuhan analisa Anda.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden relative z-10">
          <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-[11px] border-collapse min-w-[1200px]">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-gray-900 to-gray-800 text-white">
                  <th className="p-4 border-r border-gray-600 text-left uppercase tracking-wider" rowSpan={2}>CATEGORY RAW (OTHERS)</th>
                  <th className="p-2 border-r border-gray-600 text-center bg-blue-900" colSpan={3}>GRAND TOTAL</th>
                  {listCabang.map(h => <th key={h} className="p-2 border-r border-gray-600 text-center uppercase tracking-wider" colSpan={3}>{h}</th>)}
                </tr>
                <tr className="bg-gray-700 text-white text-[9px]">
                  <th className="p-2 border-r border-gray-500 bg-blue-800">{labelTarget}</th>
                  <th className="p-2 border-r border-gray-500 bg-gray-600">{labelCompare}</th>
                  <th className="p-2 border-r border-gray-500 bg-gray-800">%</th>
                  {listCabang.map(h => (
                    <React.Fragment key={h}>
                      <th className="p-2 border-r border-gray-500 bg-blue-800/40 text-blue-100">{labelTarget}</th>
                      <th className="p-2 border-r border-gray-500 bg-gray-600/40 text-gray-300">{labelCompare}</th>
                      <th className="p-2 border-r border-gray-500 bg-gray-700/50">%</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {kategoriList.map(kat => {
                  const d = pivot[kat];
                  const pctGT = d.tPrev > 0 ? Math.round((d.tCurr / d.tPrev) * 100) + "%" : "-";
                  return (
                    <tr key={kat} className="hover:bg-gray-50 font-medium transition-colors">
                      <td className="p-3 border-r font-bold text-gray-800 bg-gray-50/80">{kat}</td>
                      
                      {/* Grand Total */}
                      <td className="p-2 border-r text-right font-black text-blue-700 bg-blue-50/50">{d.tCurr.toLocaleString()}</td>
                      <td className="p-2 border-r text-right text-gray-500 bg-gray-50/50">{d.tPrev.toLocaleString()}</td>
                      <td className={`p-2 border-r text-center font-black bg-gray-50/50 ${d.tCurr >= d.tPrev ? 'text-green-600' : 'text-red-500'}`}>{pctGT}</td>
                      
                      {/* Breakdown Cabang */}
                      {listCabang.map(cb => {
                        const detail = d.cabang[cb] || { c: 0, p: 0 };
                        const pctDetail = detail.p > 0 ? Math.round((detail.c / detail.p) * 100) + "%" : "-";
                        return (
                          <React.Fragment key={cb}>
                            <td className="p-2 border-r text-right text-gray-800 font-bold">{detail.c.toLocaleString()}</td>
                            <td className="p-2 border-r text-right text-gray-400">{detail.p.toLocaleString()}</td>
                            <td className={`p-2 border-r text-center text-[10px] font-black ${detail.c >= detail.p ? 'text-green-600' : 'text-red-500'}`}>{pctDetail}</td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}