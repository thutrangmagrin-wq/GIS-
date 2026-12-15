import { Orbit, ArrowUpRight } from 'lucide-react';
import { qualityReport } from '../data/wildfireData';

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-white/[0.08] bg-[#020408]/52 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        {/* Left: Glowing Orbital Icon + Project Name */}
        <a href="#hero" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#34D399]/15 border border-[#34D399]/35 shadow-[0_0_18px_rgba(52,211,153,0.3)] transition-transform group-hover:scale-105">
            <Orbit className="h-5 w-5 text-[#34D399]" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wider text-[#F8FAFC]">
              WILDFIRE INTELLIGENCE
            </span>
            <span className="text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#34D399]">
              Vietnam AI &amp; WebGIS Platform
            </span>
          </div>
        </a>

        {/* Center: Smooth Scroll Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]">
          <a href="#webgis-studio" className="hover:text-[#34D399] transition-colors">
            Trạm WebGIS
          </a>
          <a href="#analytics-lab" className="hover:text-[#F8FAFC] transition-colors">
            Phân tích D4a–D4c
          </a>
          <a href="#analysis-lab" className="hover:text-[#F8FAFC] transition-colors">
            AHP &amp; TIN
          </a>
          <a href="#forecasting-studio" className="hover:text-[#F8FAFC] transition-colors">
            Dự báo AI
          </a>
          <a href="#catalog" className="hover:text-[#F8FAFC] transition-colors">
            Kho dữ liệu
          </a>
        </nav>

        {/* Right: System Status Pill + Primary Pill CTA */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-[#020408]/52 px-3 py-1.5 text-xs text-[#CBD5E1]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34D399] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34D399]" />
            </span>
            <span className="font-mono-tabular text-[11px]">
              {qualityReport.passed_count}/{qualityReport.total_datasets} Datasets Valid
            </span>
          </div>

          <a
            href="#webgis-studio"
            className="obsidian-btn-active inline-flex items-center gap-1.5 rounded-full px-[22px] py-[10px] text-xs font-semibold transition-all hover:text-[#F8FAFC]"
          >
            Mở Trạm WebGIS
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
          </a>
        </div>
      </div>
    </header>
  );
}
