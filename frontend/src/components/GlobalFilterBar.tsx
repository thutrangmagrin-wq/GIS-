import { Filter, Flame, RotateCcw } from 'lucide-react';
import { REGION_OPTIONS, type UnifiedFilters } from '../services/unifiedApi';

interface Props {
  filters: UnifiedFilters;
  onChange: (next: UnifiedFilters) => void;
  apiOnline: boolean;
  totalMatched: number | null;
}

const ALL_YEARS = [2019, 2020, 2021, 2022, 2023, 2024];

export function GlobalFilterBar({ filters, onChange, apiOnline, totalMatched }: Props) {
  const toggleYear = (yr: number) => {
    const exists = filters.years.includes(yr);
    const next = exists ? filters.years.filter((y) => y !== yr) : [...filters.years, yr].sort();
    onChange({ ...filters, years: next.length ? next : [yr] });
  };

  const resetAll = () => {
    onChange({ years: ALL_YEARS, regions: [], season: 'ALL', onlySevere: false });
  };

  return (
    <section id="global-filters" className="relative z-20 mx-auto max-w-7xl px-6 pb-8">
      <div className="glass-card border-white/[0.1] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#34D399]/15 border border-[#34D399]/30">
              <Filter className="h-4 w-4 text-[#34D399]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC]">Bộ lọc Đồng bộ Toàn Hệ thống (State Sync)</h3>
              <p className="text-[11px] text-[#94A3B8]">
                Thay đổi tại đây đồng bộ trực tiếp sang Trạm WebGIS, KPI và Phòng thí nghiệm Phân tích
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-mono-tabular border ${
                apiOnline
                  ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                  : 'border-amber-400/40 bg-amber-400/10 text-amber-300'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${apiOnline ? 'bg-[#34D399]' : 'bg-amber-400'}`} />
              {apiOnline
                ? `FastAPI Live · ${totalMatched !== null ? totalMatched.toLocaleString('en-US') : '...'} điểm`
                : 'Chế độ tĩnh Mộc Châu (Khởi chạy API :8000 để bật toàn quốc)'}
            </span>

            <button
              onClick={resetAll}
              className="obsidian-container inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[#64748B] hover:text-[#CBD5E1] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 items-center">
          {/* Years */}
          <div className="md:col-span-4 flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Năm:</span>
            <div className="obsidian-container flex flex-wrap items-center gap-1 rounded-lg p-1">
              {ALL_YEARS.map((yr) => {
                const active = filters.years.includes(yr);
                return (
                  <button
                    key={yr}
                    onClick={() => toggleYear(yr)}
                    className={`rounded-md px-2 py-1 text-xs font-mono-tabular transition-all ${
                      active ? 'obsidian-btn-active font-semibold' : 'obsidian-btn-inactive'
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region dropdown */}
          <div className="md:col-span-4 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] whitespace-nowrap">
              Vùng sinh thái:
            </span>
            <select
              value={filters.regions.length === 1 ? filters.regions[0] : 'ALL'}
              onChange={(e) => {
                const v = e.target.value;
                onChange({ ...filters, regions: v === 'ALL' ? [] : [v] });
              }}
              className="obsidian-container w-full rounded-lg px-3 py-1.5 text-xs text-[#F8FAFC] focus:border-white/20 focus:outline-none"
            >
              <option value="ALL">Toàn quốc (8 vùng sinh thái)</option>
              {REGION_OPTIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Season + Only Severe */}
          <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-2">
            <select
              value={filters.season}
              onChange={(e) => onChange({ ...filters, season: e.target.value as UnifiedFilters['season'] })}
              className="obsidian-container rounded-lg px-3 py-1.5 text-xs text-[#F8FAFC] focus:border-white/20 focus:outline-none"
            >
              <option value="ALL">Cả năm (Khô & Mưa)</option>
              <option value="Mua_Kho">Mùa khô (Tháng 11–4)</option>
              <option value="Mua_Mua">Mùa mưa (Tháng 5–10)</option>
            </select>

            <button
              onClick={() => onChange({ ...filters, onlySevere: !filters.onlySevere })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                filters.onlySevere
                  ? 'obsidian-btn-active !text-rose-300'
                  : 'obsidian-container text-[#64748B] hover:text-[#CBD5E1]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Chỉ cháy nghiêm trọng
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
