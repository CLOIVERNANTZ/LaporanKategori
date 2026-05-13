"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

// --- 1. KOMPONEN LOADING OVERLAY ---
function LoadingOverlay({ message = "Mengkalkulasi Laporan ACP..." }) {
  return (
    <div className="fixed inset-0 bg-indigo-900/40 backdrop-blur-md z-[9999] flex flex-col items-center justify-center text-white">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 border-4 border-indigo-200/20 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-yellow-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        <div className="absolute inset-4 bg-gradient-to-tr from-indigo-600 to-indigo-400 rounded-full animate-pulse shadow-2xl flex items-center justify-center">
          <span className="text-[10px] font-black tracking-tighter italic uppercase">ACP PRO</span>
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
      <div className="bg-white border rounded-lg p-2.5 cursor-pointer flex justify-between items-center shadow-sm hover:border-indigo-500 transition-colors" onClick={() => setIsOpen(!isOpen)}>
        <span className="truncate font-semibold text-gray-700">{selected.length === 0 ? `Pilih ${label}...` : `${selected.length} dipilih`}</span>
        <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
      </div>
      {isOpen && (
        <div className="absolute z-[100] mt-1 w-full bg-white border rounded-lg shadow-xl max-h-60 overflow-y-auto p-2 text-gray-800">
          {withSearch && <input type="text" placeholder="Cari..." className="w-full p-2 border-b mb-2 outline-none focus:border-indigo-500" onChange={(e) => setSearchTerm(e.target.value)} />}
          <div className="space-y-1 mt-1">
            <label className="flex items-center space-x-3 p-1.5 hover:bg-indigo-50 rounded cursor-pointer">
              <input type="checkbox" checked={selected.length === options.length && options.length > 0} onChange={() => selected.length === options.length ? onChange([]) : onChange(options)} className="w-4 h-4 text-indigo-600 rounded" />
              <span className="font-black text-indigo-800">Pilih Semua</span>
            </label>
            <div className="border-t my-1 border-gray-100"></div>
            {filteredOptions.map(opt => (
              <label key={opt} className="flex items-center space-x-3 p-1.5 hover:bg-gray-50 rounded cursor-pointer">
                <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggleOption(opt)} className="w-4 h-4 text-indigo-600 rounded" />
                <span className="truncate text-gray-600">{opt}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// --- 3. KOMPONEN UTAMA ---
export default function LaporanAcpPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [activeTab, setActiveTab] = useState('TOTAL'); // 'TOTAL' atau 'CABANG'

  // STATE FILTER KHUSUS REVOLUSI (CUSTOM VS)
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optCatERP, setOptCatERP] = useState([]);
  
  const [selBulanTarget, setSelBulanTarget] = useState([]);
  const [selBulanCompare, setSelBulanCompare] = useState([]);
  const [selCabang, setSelCabang] = useState([]);
  const [selCatERP, setSelCatERP] = useState(['ACP']);

  // State Dinamis untuk Label Header
  const [labelTarget, setLabelTarget] = useState("TARGET");
  const [labelCompare, setLabelCompare] = useState("VS");

  useEffect(() => { loadOptions(); }, []);

  async function loadOptions() {
    const { data: filters } = await supabase.from('distinct_filters').select('*');
    if (filters) {
      setOptBulan([...new Set(filters.map(i => i.bulan).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCabang([...new Set(filters.map(i => i.cabang).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      
      const cats = [...new Set(filters.map(i => i.category_raw).filter(Boolean))].sort();
      setOptCatERP(cats);
      if (cats.includes('ACP')) setSelCatERP(['ACP']);
    }
  }

  async function handleKalkulasi() {
    if (selBulanTarget.length === 0) return alert("Pilih minimal satu Bulan Target!");
    if (selBulanCompare.length === 0) return alert("Pilih minimal satu Bulan Pembanding (VS)!");
    if (selCabang.length === 0) return alert("Pilih minimal satu Cabang!");
    
    setLoading(true);

    const allMonths = [...new Set([...selBulanTarget, ...selBulanCompare])];

    let query = supabase.from('summary_laporan').select('*')
      .in('bulan', allMonths).in('cabang', selCabang).limit(999999);
      
    if (selCatERP.length > 0) query = query.in('category_raw', selCatERP);

    const { data: res } = await query;
    setData(res || []);
    
    setLabelTarget(selBulanTarget.length === 1 ? selBulanTarget[0] : `${selBulanTarget.length} Bln Target`);
    setLabelCompare(selBulanCompare.length === 1 ? selBulanCompare[0] : `${selBulanCompare.length} Bln VS`);

    setHasFetched(true);
    setLoading(false);
  }

  // --- LOGIKA PIVOT ACP (REVOLUSI VS) ---
  const generatePivot = () => {
    const summary = {
      "1 SISI": { STD: { c: 0, p: 0 }, ECO: { c: 0, p: 0 }, PLUS: { c: 0, p: 0 } },
      "2 SISI": { STD: { c: 0, p: 0 }, ECO: { c: 0, p: 0 }, PLUS: { c: 0, p: 0 } }
    };
    
    const byCabang = {};
    const listCabang = [...selCabang].sort((a,b) => a.localeCompare(b));

    data.forEach(item => {
      const isTarget = selBulanTarget.includes(item.bulan);
      const isCompare = selBulanCompare.includes(item.bulan);
      
      const cb = item.cabang;
      const sisi = String(item.sisi || "1 SISI").trim();
      const grade = String(item.kategori_acp || "STD").trim();
      const qty = item.total_qty || 0;

      // 1. Fill Summary
      if (summary[sisi] && summary[sisi][grade]) {
        if (isTarget) summary[sisi][grade].c += qty;
        if (isCompare) summary[sisi][grade].p += qty;
      }

      // 2. Fill By Cabang
      if (!byCabang[cb]) {
        byCabang[cb] = {
          sisi1: { STD: { c: 0, p: 0 }, ECO: { c: 0, p: 0 }, PLUS: { c: 0, p: 0 }, total: { c: 0, p: 0 } },
          sisi2: { STD: { c: 0, p: 0 }, ECO: { c: 0, p: 0 }, PLUS: { c: 0, p: 0 }, total: { c: 0, p: 0 } },
          grand: { c: 0, p: 0 }
        };
      }

      if (sisi === '1 SISI') {
        if (byCabang[cb].sisi1[grade]) {
          if (isTarget) byCabang[cb].sisi1[grade].c += qty;
          if (isCompare) byCabang[cb].sisi1[grade].p += qty;
        }
        if (isTarget) byCabang[cb].sisi1.total.c += qty;
        if (isCompare) byCabang[cb].sisi1.total.p += qty;
      } else if (sisi === '2 SISI') {
        if (byCabang[cb].sisi2[grade]) {
          if (isTarget) byCabang[cb].sisi2[grade].c += qty;
          if (isCompare) byCabang[cb].sisi2[grade].p += qty;
        }
        if (isTarget) byCabang[cb].sisi2.total.c += qty;
        if (isCompare) byCabang[cb].sisi2.total.p += qty;
      }

      if (isTarget) byCabang[cb].grand.c += qty;
      if (isCompare) byCabang[cb].grand.p += qty;
    });

    return { summary, byCabang, listCabang };
  };

  const { summary, byCabang, listCabang } = generatePivot();

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      {loading && <LoadingOverlay />}
      <h1 className="text-3xl font-black mb-6 text-indigo-900 tracking-tighter uppercase">📊 LAPORAN KHUSUS ACP <span className="text-yellow-500 italic">PRO</span></h1>

      {/* FILTER BAR CUSTOM VS */}
      <div className="flex flex-wrap gap-4 mb-6 bg-white p-5 rounded-2xl shadow-sm border border-indigo-100 items-end z-20 relative">
        <div className="flex gap-2 p-2 bg-indigo-50 border border-indigo-200 rounded-xl">
           <MultiSelectFilter label="Bulan Target" options={optBulan} selected={selBulanTarget} onChange={setSelBulanTarget} withSearch={true} />
           <div className="flex flex-col justify-center px-2 font-black text-indigo-300 italic">VS</div>
           <MultiSelectFilter label="Bulan Pembanding" options={optBulan} selected={selBulanCompare} onChange={setSelBulanCompare} withSearch={true} />
        </div>

        <MultiSelectFilter label="Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
        <MultiSelectFilter label="Category ERP (ACP)" options={optCatERP} selected={selCatERP} onChange={setSelCatERP} withSearch={true} />
        
        <button onClick={handleKalkulasi} disabled={loading} className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 hover:scale-105 transition-all">
          🚀 RENDER LAPORAN
        </button>
      </div>

      {!hasFetched && !loading ? (
        <div className="bg-white border-2 border-dashed border-indigo-200 p-24 text-center rounded-3xl">
          <p className="text-indigo-500 font-bold text-lg">Matriks ACP Siap Beraksi</p>
          <p className="text-gray-400 text-sm mt-2">Bandingkan performa Sisi dan Grade ACP bebas antar bulan.</p>
        </div>
      ) : (
        <>
          {/* TAB NAVIGASI */}
          <div className="flex space-x-2 mb-0 relative z-10">
            <button onClick={() => setActiveTab('TOTAL')} className={`px-8 py-3 rounded-t-xl font-black text-xs transition-all ${activeTab === 'TOTAL' ? 'bg-[#1e40af] text-white shadow-md' : 'bg-white text-gray-400 border border-gray-200 hover:bg-gray-50'}`}>
              PERBANDINGAN TOTAL
            </button>
            <button onClick={() => setActiveTab('CABANG')} className={`px-8 py-3 rounded-t-xl font-black text-xs transition-all ${activeTab === 'CABANG' ? 'bg-[#1e40af] text-white shadow-md' : 'bg-white text-gray-400 border border-gray-200 hover:bg-gray-50'}`}>
              BREAKDOWN CABANG
            </button>
          </div>

          <div className="bg-white rounded-b-xl rounded-tr-xl shadow-2xl border border-gray-200 overflow-hidden relative z-10">
            
            {/* TAB 1: PERBANDINGAN TOTAL (RINGKASAN) */}
            {activeTab === 'TOTAL' && (
              <div className="p-6">
                <table className="w-full text-sm border-collapse text-left shadow-sm">
                  <thead className="bg-gray-800 text-white">
                    <tr>
                      <th className="p-4 border-r border-gray-700">STRUKTUR ACP</th>
                      <th className="p-4 border-r border-gray-700 text-center">GRADE</th>
                      <th className="p-4 border-r border-gray-700 text-right bg-blue-900">{labelTarget}</th>
                      <th className="p-4 border-r border-gray-700 text-right bg-gray-600">{labelCompare}</th>
                      <th className="p-4 text-center bg-gray-900">GROWTH (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-bold">
                    {['1 SISI', '2 SISI'].map(sisi => (
                      ['STD', 'ECO', 'PLUS'].map((grade, idx) => {
                        const d = summary[sisi][grade];
                        const pct = d.p > 0 ? Math.round((d.c / d.p) * 100) + "%" : "-";
                        return (
                          <tr key={sisi + grade} className="hover:bg-indigo-50">
                            {idx === 0 && <td className="p-4 border-r border-gray-200 bg-gray-50 font-black text-indigo-800 text-lg" rowSpan={3}>{sisi}</td>}
                            <td className="p-4 border-r border-gray-200 text-center text-gray-500">{grade}</td>
                            <td className="p-4 border-r border-gray-200 text-right text-blue-700 bg-blue-50/30">{d.c.toLocaleString()}</td>
                            <td className="p-4 border-r border-gray-200 text-right text-gray-400 bg-gray-50/30">{d.p.toLocaleString()}</td>
                            <td className={`p-4 text-center font-black ${d.c >= d.p ? 'text-green-600' : 'text-red-500'}`}>{pct}</td>
                          </tr>
                        )
                      })
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: BREAKDOWN CABANG (MATRIX RAKSASA) */}
            {activeTab === 'CABANG' && (
              <div className="overflow-x-auto min-h-[400px]">
                <table className="w-full text-[10px] border-collapse text-center min-w-[1500px]">
                  <thead>
                    {/* Header Baris 1 */}
                    <tr className="bg-gray-800 text-white">
                      <th className="p-3 border-r border-gray-600 text-left" rowSpan={3}>NAMA CABANG</th>
                      <th className="p-2 border-r border-gray-600 bg-indigo-900" colSpan={6}>GRAND TOTAL ACP</th>
                      <th className="p-2 border-r border-gray-600 bg-blue-800" colSpan={6}>1 SISI (BREAKDOWN)</th>
                      <th className="p-2 border-r border-gray-600 bg-green-800" colSpan={6}>2 SISI (BREAKDOWN)</th>
                    </tr>
                    
                    {/* Header Baris 2 */}
                    <tr className="bg-gray-700 text-white">
                      <th className="p-1 border-r border-gray-600" colSpan={2}>TOTAL ACP</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>1 SISI (ALL)</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>2 SISI (ALL)</th>
                      
                      <th className="p-1 border-r border-gray-600" colSpan={2}>STD</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>ECO</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>PLUS</th>
                      
                      <th className="p-1 border-r border-gray-600" colSpan={2}>STD</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>ECO</th>
                      <th className="p-1 border-r border-gray-600" colSpan={2}>PLUS</th>
                    </tr>

                    {/* Header Baris 3 (TGT vs VS) */}
                    <tr className="bg-[#1e40af] text-[9px] uppercase">
                      {[...Array(9)].map((_, i) => (
                        <React.Fragment key={i}>
                          <th className="p-1.5 border-r border-blue-500 text-yellow-300 font-black" title={labelTarget}>TGT</th>
                          <th className="p-1.5 border-r border-blue-500 text-blue-200" title={labelCompare}>VS</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {listCabang.map(c => {
                      const d = byCabang[c];
                      if(!d || (d.grand.c === 0 && d.grand.p === 0)) return null;
                      return (
                        <tr key={c} className="hover:bg-indigo-50 font-bold transition-colors">
                          <td className="p-2 border-r border-gray-200 text-left bg-gray-50">{c}</td>
                          
                          {/* Grand Totals */}
                          <td className="p-1.5 border-r border-gray-200 text-blue-700 bg-blue-50/20">{d.grand.c.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-400 bg-gray-50/50">{d.grand.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-blue-700 bg-blue-50/40">{d.sisi1.total.c.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-400 bg-gray-50/50">{d.sisi1.total.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-green-700 bg-green-50/40">{d.sisi2.total.c.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-400 bg-gray-50/50">{d.sisi2.total.p.toLocaleString()}</td>
                          
                          {/* 1 Sisi Breakdown */}
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi1.STD.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi1.STD.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi1.ECO.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi1.ECO.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi1.PLUS.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi1.PLUS.p.toLocaleString()}</td>
                          
                          {/* 2 Sisi Breakdown */}
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi2.STD.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi2.STD.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi2.ECO.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi2.ECO.p.toLocaleString()}</td>
                          <td className="p-1.5 border-r border-gray-200 text-gray-800">{d.sisi2.PLUS.c.toLocaleString()}</td><td className="p-1.5 border-r border-gray-200 text-gray-300">{d.sisi2.PLUS.p.toLocaleString()}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}