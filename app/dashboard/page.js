"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

// --- 1. KOMPONEN LOADING OVERLAY ---
function LoadingOverlay({ message = "Sedang Menghitung Data..." }) {
  return (
    <div className="fixed inset-0 bg-blue-900/40 backdrop-blur-md z-[9999] flex flex-col items-center justify-center text-white">
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 border-4 border-blue-200/20 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-yellow-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        <div className="absolute inset-4 bg-gradient-to-tr from-blue-600 to-blue-400 rounded-full animate-pulse shadow-2xl flex items-center justify-center">
          <span className="text-[10px] font-black tracking-tighter italic">JELLYRA</span>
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
      <div className="bg-white border rounded-lg p-2.5 cursor-pointer flex justify-between items-center shadow-sm hover:border-blue-500 transition-colors" onClick={() => setIsOpen(!isOpen)}>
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

// --- 3. KOMPONEN UTAMA DASHBOARD ---
export default function LaporanKategori() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [activeTab, setActiveTab] = useState('BULAN'); // 'BULAN', 'CABANG', 'TIPE'

  // STATE FILTER KHUSUS REVOLUSI (CUSTOM VS)
  const [optBulan, setOptBulan] = useState([]);
  const [optCabang, setOptCabang] = useState([]);
  const [optCatERP, setOptCatERP] = useState([]);
  
  const [selBulanTarget, setSelBulanTarget] = useState([]);
  const [selBulanCompare, setSelBulanCompare] = useState([]);
  const [selCabang, setSelCabang] = useState([]);
  const [selCatERP, setSelCatERP] = useState([]);

  // State Dinamis untuk Label Header
  const [labelTarget, setLabelTarget] = useState("TARGET");
  const [labelCompare, setLabelCompare] = useState("VS");

  useEffect(() => {
    loadFilterOptions();
  }, []);

  async function loadFilterOptions() {
    const { data: filters } = await supabase.from('distinct_filters').select('*');
    if (filters) {
      setOptBulan([...new Set(filters.map(i => String(i.bulan||"").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCabang([...new Set(filters.map(i => String(i.cabang||"").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
      setOptCatERP([...new Set(filters.map(i => String(i.category_raw||"").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b)));
    }
  }

  async function handleKalkulasi() {
    if (selBulanTarget.length === 0) return alert("Pilih minimal satu Bulan Target!");
    if (selBulanCompare.length === 0) return alert("Pilih minimal satu Bulan Pembanding (VS)!");
    if (selCabang.length === 0) return alert("Pilih minimal satu Cabang!");
    
    setLoading(true);

    // Gabungkan array bulan agar database ditarik 1 kali saja
    const allMonths = [...new Set([...selBulanTarget, ...selBulanCompare])];
    
    let query = supabase.from('summary_laporan').select('*').in('bulan', allMonths).in('cabang', selCabang).limit(999999);
    
    // Filter Category Raw
    if (selCatERP.length > 0) {
      query = query.in('category_raw', selCatERP);
    }

    const { data: res } = await query;
    setData(res || []);
    
    // Set Label Tabel Dinamis
    setLabelTarget(selBulanTarget.length === 1 ? selBulanTarget[0] : `${selBulanTarget.length} Bln Target`);
    setLabelCompare(selBulanCompare.length === 1 ? selBulanCompare[0] : `${selBulanCompare.length} Bln VS`);

    setHasFetched(true);
    setLoading(false);
  }

  const generatePivot = () => {
    const pivot = {};
    const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // List Bulan hanya berdasarkan Target yang dipilih agar kolom tabel terfokus
    const listBulan = monthOrder.filter(m => selBulanTarget.some(s => s.startsWith(m)));
    const listCabang = [...selCabang].sort((a,b) => a.localeCompare(b));

    data.forEach(item => {
      const kat = String(item.kategori_induk || "").trim();
      const mName = String(item.nama_bulan || "").trim();
      const cb = String(item.cabang || "").trim();
      const tipeSealant = String(item.tipe_sealant || "").trim().toUpperCase();
      const qty = item.total_qty || 0;

      // Logika Custom VS
      const isTarget = selBulanTarget.includes(item.bulan);
      const isCompare = selBulanCompare.includes(item.bulan);

      if (!pivot[kat]) pivot[kat] = { tCurr: 0, tPrev: 0, bulan: {}, cabang: {} };

      // 1. Update Grand Total
      if (isTarget) pivot[kat].tCurr += qty;
      if (isCompare) pivot[kat].tPrev += qty;

      // 2. Update Sub-Total Bulan (Berdasarkan Target vs Compare di bulan yang sama)
      if (!pivot[kat].bulan[mName]) pivot[kat].bulan[mName] = { c: 0, p: 0 };
      if (isTarget) pivot[kat].bulan[mName].c += qty;
      if (isCompare) pivot[kat].bulan[mName].p += qty;

      // 3. Update Sub-Total Cabang & Breakdown TIPE (Neutral vs Acetic)
      if (!pivot[kat].cabang[cb]) pivot[kat].cabang[cb] = { c: 0, p: 0, neutralC: 0, aceticC: 0 };
      if (isTarget) {
        pivot[kat].cabang[cb].c += qty;
        // Hitung khusus Neutral dan Acetic di Bulan Target saja (agar fokus)
        if (tipeSealant === 'NEUTRAL') pivot[kat].cabang[cb].neutralC += qty;
        if (tipeSealant === 'ACETIC' || tipeSealant === 'ACETYC') pivot[kat].cabang[cb].aceticC += qty;
      }
      if (isCompare) {
        pivot[kat].cabang[cb].p += qty;
      }
    });

    return { pivot, listBulan, listCabang, kategoriList: Object.keys(pivot).sort((a,b) => a.localeCompare(b)) };
  };

  const { pivot, listBulan, listCabang, kategoriList } = generatePivot();

  return (
    <div className="p-8 bg-gray-50/50 min-h-screen">
      {loading && <LoadingOverlay message="Menyusun Revolusi Data..." />}
      
      <h1 className="text-3xl font-black mb-6 text-gray-800 tracking-tighter uppercase">📊 LAPORAN KATEGORI <span className="text-blue-600">PRO</span></h1>

      {/* FILTER BAR CUSTOM VS */}
      <div className="flex flex-wrap gap-4 mb-8 bg-white p-5 rounded-2xl shadow-sm border border-gray-200 items-end relative z-20">
        
        <div className="flex gap-2 p-2 bg-blue-50 border border-blue-200 rounded-xl">
           <MultiSelectFilter label="Bulan Target" options={optBulan} selected={selBulanTarget} onChange={setSelBulanTarget} withSearch={true} />
           <div className="flex flex-col justify-center px-2 font-black text-gray-400 italic">VS</div>
           <MultiSelectFilter label="Bulan Pembanding" options={optBulan} selected={selBulanCompare} onChange={setSelBulanCompare} withSearch={true} />
        </div>

        <MultiSelectFilter label="Filter Cabang" options={optCabang} selected={selCabang} onChange={setSelCabang} withSearch={true} />
        <MultiSelectFilter label="Category ERP" options={optCatERP} selected={selCatERP} onChange={setSelCatERP} withSearch={true} />
        
        <button onClick={handleKalkulasi} disabled={loading} className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-black shadow-lg hover:bg-blue-700 hover:scale-105 transition-all">
          🚀 KALKULASI
        </button>
      </div>

      {!hasFetched && !loading ? (
        <div className="bg-white border-2 border-dashed border-blue-200 p-24 text-center rounded-3xl">
          <p className="text-blue-500 font-bold text-lg">Era Baru Data Analytics</p>
          <p className="text-gray-400 text-sm mt-2">Bebas bandingkan bulan apapun tanpa terikat tahun.</p>
        </div>
      ) : (
        <>
          {/* NAVIGASI 3 TAB */}
          <div className="flex space-x-2 mb-0 relative z-10">
            {['BULAN', 'CABANG', 'TIPE'].map(t => (
              <button key={t} onClick={() => setActiveTab(t)} className={`px-8 py-3 rounded-t-xl font-black text-xs tracking-widest transition-all ${activeTab === t ? 'bg-[#1e40af] text-white shadow-md' : 'bg-white border border-gray-200 text-gray-400 hover:bg-gray-50'}`}>
                PER {t}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-b-xl rounded-tr-xl shadow-2xl border border-gray-200 overflow-hidden relative z-10">
            <div className="overflow-x-auto min-h-[400px]">
              <table className="w-full text-[11px] border-collapse min-w-[1200px]">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-gradient-to-r from-gray-800 to-gray-700 text-white">
                    <th className="p-4 border-r border-gray-600 text-left uppercase tracking-wider" rowSpan={2}>KATEGORI MASTER</th>
                    <th className="p-2 border-r border-gray-600 text-center bg-blue-900" colSpan={3}>GRAND TOTAL</th>
                    
                    {/* Header Level 1 Dinamis berdasarkan Tab */}
                    {activeTab === 'BULAN' && listBulan.map(h => <th key={h} className="p-2 border-r border-gray-600 text-center uppercase tracking-wider" colSpan={3}>{h}</th>)}
                    {activeTab === 'CABANG' && listCabang.map(h => <th key={h} className="p-2 border-r border-gray-600 text-center uppercase tracking-wider" colSpan={3}>{h}</th>)}
                    {activeTab === 'TIPE' && listCabang.map(h => <th key={h} className="p-2 border-r border-gray-600 text-center uppercase tracking-wider" colSpan={2}>{h}</th>)}
                  </tr>
                  <tr className="bg-[#1e40af] text-white text-[10px]">
                    <th className="p-2 border-r border-blue-500 bg-blue-800">{labelTarget}</th>
                    <th className="p-2 border-r border-blue-500 bg-gray-600">{labelCompare}</th>
                    <th className="p-2 border-r border-blue-500 bg-gray-800">%</th>
                    
                    {/* Header Level 2 Dinamis berdasarkan Tab */}
                    {activeTab === 'TIPE' ? (
                      listCabang.map(h => (
                        <React.Fragment key={h}>
                          <th className="p-2 border-r border-blue-700 bg-blue-700/40 text-blue-100">NEUTRAL ({labelTarget})</th>
                          <th className="p-2 border-r border-blue-700 bg-blue-700/40 text-red-200">ACETIC ({labelTarget})</th>
                        </React.Fragment>
                      ))
                    ) : (
                      (activeTab === 'BULAN' ? listBulan : listCabang).map(h => (
                        <React.Fragment key={h}>
                          <th className="p-2 border-r border-blue-700 bg-blue-700/40 text-yellow-300">{labelTarget}</th>
                          <th className="p-2 border-r border-blue-700 bg-gray-600/60">{labelCompare}</th>
                          <th className="p-2 border-r border-blue-700 bg-gray-700/60">%</th>
                        </React.Fragment>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {kategoriList.map(kat => {
                    const d = pivot[kat];
                    const pctGT = d.tPrev > 0 ? Math.round((d.tCurr / d.tPrev) * 100) + "%" : "-";
                    return (
                      <tr key={kat} className="hover:bg-blue-50 font-medium transition-colors">
                        <td className="p-3 border-r font-bold text-gray-700 bg-gray-50/80">{kat}</td>
                        <td className="p-2 border-r text-right font-black text-blue-700 bg-blue-50/30">{d.tCurr.toLocaleString()}</td>
                        <td className="p-2 border-r text-right text-gray-500 bg-gray-50/30">{d.tPrev.toLocaleString()}</td>
                        <td className={`p-2 border-r text-center font-black bg-gray-50/30 ${d.tCurr >= d.tPrev ? 'text-green-600' : 'text-red-500'}`}>{pctGT}</td>
                        
                        {/* Body Dinamis berdasarkan Tab */}
                        {activeTab === 'TIPE' ? (
                          listCabang.map(cb => {
                            const detail = d.cabang[cb] || { neutralC: 0, aceticC: 0 };
                            return (
                              <React.Fragment key={cb}>
                                <td className="p-2 border-r text-right text-blue-700 font-bold bg-blue-50/20">{detail.neutralC.toLocaleString()}</td>
                                <td className="p-2 border-r text-right text-red-700 font-bold bg-red-50/20">{detail.aceticC.toLocaleString()}</td>
                              </React.Fragment>
                            );
                          })
                        ) : (
                          (activeTab === 'BULAN' ? listBulan : listCabang).map(item => {
                            const detail = (activeTab === 'BULAN' ? d.bulan[item] : d.cabang[item]) || { c: 0, p: 0 };
                            const pctDetail = detail.p > 0 ? Math.round((detail.c / detail.p) * 100) + "%" : "-";
                            return (
                              <React.Fragment key={item}>
                                <td className="p-2 border-r text-right font-bold text-gray-800">{detail.c.toLocaleString()}</td>
                                <td className="p-2 border-r text-right text-gray-400">{detail.p.toLocaleString()}</td>
                                <td className={`p-2 border-r text-center text-[10px] font-black ${detail.c >= detail.p ? 'text-green-600' : 'text-red-500'}`}>{pctDetail}</td>
                              </React.Fragment>
                            );
                          })
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}