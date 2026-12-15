import { motion } from 'framer-motion';
import { ArrowDownRight, Layers, Satellite } from 'lucide-react';
import { EASE_ORBITAL } from '../utils/motion';
import { studyAreaSummary } from '../data/wildfireData';

export function HeroSection() {
  return (
    <section
      id="hero"
      className="relative z-10 flex min-h-[88vh] flex-col items-center justify-between px-6 pt-16 pb-10 text-center"
    >
      <div className="mx-auto max-w-4xl pt-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_ORBITAL }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#34D399]/30 bg-[#020408]/52 px-4 py-1.5 backdrop-blur-md"
        >
          <Satellite className="h-3.5 w-3.5 text-[#34D399]" />
          <span className="eyebrow-label">
            Geospatial Intelligence Platform · {studyAreaSummary.name} ({studyAreaSummary.province})
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: 0.08, ease: EASE_ORBITAL }}
          className="font-bold tracking-[-0.03em] leading-[1.12]"
          style={{ fontSize: 'clamp(2.5rem, 4.5vw, 3.75rem)' }}
        >
          <span className="block text-[#F8FAFC]">UNDERSTANDING FOREST FIRE RISK</span>
          <span className="block text-[#34D399]">THROUGH SPATIAL INTELLIGENCE.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.65, delay: 0.18, ease: EASE_ORBITAL }}
          className="mx-auto mt-6 max-w-[640px] text-[16px] leading-relaxed text-[#94A3B8]"
        >
          Nền tảng WebGIS tiếp nhận, chuẩn hóa và trực quan hóa dữ liệu địa hình{' '}
          <span className="text-[#E2E8F0] font-mono-tabular">NASA SRTM 30m</span>, thảm thực vật{' '}
          <span className="text-[#E2E8F0] font-mono-tabular">Sentinel-2 NDVI</span>, khí tượng{' '}
          <span className="text-[#E2E8F0] font-mono-tabular">NASA POWER</span> và điểm nhiệt vệ tinh{' '}
          <span className="text-[#E2E8F0] font-mono-tabular">NASA FIRMS VIIRS</span> tại{' '}
          {studyAreaSummary.name}, {studyAreaSummary.province}.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28, ease: EASE_ORBITAL }}
          className="mt-9 flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href="#webgis-studio"
            className="obsidian-btn-active inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all hover:text-[#F8FAFC]"
          >
            Khởi chạy Trạm Bản đồ WebGIS
            <ArrowDownRight className="h-4 w-4 stroke-[2.5]" />
          </a>

          <a
            href="#catalog"
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#020408]/48 hover:bg-[#04070D]/85 hover:border-white/25 px-7 py-3.5 text-sm font-semibold text-[#CBD5E1] backdrop-blur-md transition-all"
          >
            <Layers className="h-4 w-4 text-[#34D399]" />
            Xem Kho dữ liệu GIS
          </a>
        </motion.div>
      </div>

      {/* Horizon Data Sources Strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        transition={{ duration: 0.9, delay: 0.4 }}
        className="mt-auto pt-24 w-full max-w-5xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-4 text-[11px] font-mono-tabular uppercase tracking-[0.12em] text-[#CBD5E1]">
          <span>NASA FIRMS VIIRS 375M</span>
          <span>COPERNICUS SENTINEL-2 L2A</span>
          <span>NASA SRTM GL1 DEM 30M</span>
          <span>ESA WORLDCOVER 10M</span>
          <span>NASA POWER AGROCLIMATOLOGY</span>
          <span>OPENSTREETMAP ODBL</span>
        </div>
      </motion.div>
    </section>
  );
}
