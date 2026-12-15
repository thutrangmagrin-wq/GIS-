import { motion } from 'framer-motion';
import { ArrowUpRight, Flame } from 'lucide-react';
import { climateData, fireHotspots } from '../data/wildfireData';
import { revealItemVariants } from '../utils/motion';

export function SplitShowcaseSection() {
  // Real monthly hotspot count grouped from fire_events_moc_chau_2021_2024.csv
  const monthlyTelemetry = climateData.monthly_dry_season_summary.map((m) => {
    const hotspotCount = fireHotspots.filter((h) => h.month === m.month).length;
    return {
      ...m,
      hotspotCount,
    };
  });

  const maxHotspots = Math.max(...monthlyTelemetry.map((m) => m.hotspotCount), 1);

  return (
    <section id="telemetry" className="relative z-10 mx-auto max-w-7xl px-6 py-24">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left 45% (5 cols) */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={revealItemVariants}
          className="lg:col-span-5"
        >
          <p className="eyebrow-label mb-3">ĐỘNG LỰC KHÍ HẬU & ĐIỂM NHIỆT</p>
          <h2
            className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
          >
            Tương quan Mùa khô &{' '}
            <span className="text-[#34D399]">Tần suất Điểm cháy</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#94A3B8]">
            Dữ liệu khí tượng từ <span className="text-[#E2E8F0]">{climateData.source}</span> giai đoạn{' '}
            <span className="font-mono-tabular text-[#E2E8F0]">
              {climateData.temporal_extent.baseline_years}
            </span>{' '}
            cho thấy cửa sổ cháy cao điểm từ{' '}
            <span className="font-mono-tabular text-[#34D399]">
              {climateData.peak_fire_window.start}
            </span>{' '}
            đến{' '}
            <span className="font-mono-tabular text-[#34D399]">
              {climateData.peak_fire_window.end}
            </span>
            :
          </p>

          <ul className="mt-4 space-y-2.5 text-sm text-[#CBD5E1]">
            {climateData.peak_fire_window.dominant_factors.map((factor) => (
              <li key={factor} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <a
              href="#webgis-studio"
              className="obsidian-btn-active inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-all hover:text-[#F8FAFC]"
            >
              Phân tích trên Bản đồ
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            </a>
          </div>
        </motion.div>

        {/* Right 55% (7 cols): Glass Card with glowing emerald data bars */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={revealItemVariants}
          className="lg:col-span-7 glass-card p-7"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <p className="eyebrow-label">NASA POWER × FIRMS VIIRS</p>
              <h3 className="mt-1 text-lg font-bold text-[#F8FAFC]">
                Phân bố Điểm nhiệt & Thâm hụt Áp suất Hơi nước (VPD)
              </h3>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-[#34D399]/25 bg-[#34D399]/10 px-3 py-1 text-xs font-mono-tabular text-[#34D399]">
              <Flame className="h-3.5 w-3.5" />
              <span>{fireHotspots.length} Hotspots (2021–2024)</span>
            </div>
          </div>

          <div className="space-y-4">
            {monthlyTelemetry.map((item, idx) => {
              const widthPct = Math.max((item.hotspotCount / maxHotspots) * 100, 6);
              return (
                <div key={item.month} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-20 font-semibold text-[#F8FAFC]">{item.month_name}</span>
                      <span className="font-mono-tabular text-[#94A3B8]">
                        Tmax {item.t2m_max}°C · RH {item.rh2m_pct}% · VPD {item.vpd_kpa} kPa
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-tabular">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          item.fire_danger_climatology === 'Very High'
                            ? 'bg-[#EF4444]/15 text-[#EF4444]'
                            : item.fire_danger_climatology === 'High'
                              ? 'bg-[#F97316]/15 text-[#F97316]'
                              : item.fire_danger_climatology === 'Moderate'
                                ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                                : 'bg-[#10B981]/15 text-[#10B981]'
                        }`}
                      >
                        {item.fire_danger_climatology}
                      </span>
                      <span className="w-16 text-right font-bold text-[#34D399]">
                        {item.hotspotCount} điểm
                      </span>
                    </div>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${widthPct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: idx * 0.08 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#34D399] shadow-[0_0_12px_rgba(52,211,153,0.45)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
