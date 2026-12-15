import { motion } from 'framer-motion';
import { SpringNumber } from './SpringNumber';
import { fireHotspots, studyAreaSummary } from '../data/wildfireData';
import type { OverviewResponse } from '../services/unifiedApi';
import { staggerContainerVariants, revealItemVariants } from '../utils/motion';

interface KpiProps {
  overview?: OverviewResponse | null;
}

export function KpiStripSection({ overview }: KpiProps) {
  const maxFrp = Math.max(...fireHotspots.map((h) => h.frp));

  const kpis = overview
    ? [
        {
          label: 'Tổng điểm cháy thực bì (2019–2024)',
          sublabel: 'NASA FIRMS VIIRS 375m · Toàn quốc 8 vùng',
          value: overview.kpis.total_fires,
          decimals: 0,
          suffix: ' điểm',
        },
        {
          label: 'Điểm cháy nghiêm trọng (Top 25% FRP)',
          sublabel: `Chiếm ${overview.kpis.severe_pct}% tổng điểm nhiệt hợp lệ`,
          value: overview.kpis.severe_fires,
          decimals: 0,
          suffix: ' vụ',
        },
        {
          label: 'Trung vị công suất bức xạ (FRP)',
          sublabel: `Nhiệt độ tối đa TB ${overview.kpis.avg_t2m_max} °C`,
          value: overview.kpis.median_frp,
          decimals: 2,
          suffix: ' MW',
        },
        {
          label: 'Độ chính xác Dự báo (ROC-AUC 2024)',
          sublabel: 'Random Forest · Chống rò rỉ dữ liệu',
          value: overview.kpis.roc_auc,
          decimals: 3,
          suffix: '',
        },
      ]
    : [
        {
          label: 'Diện tích Huyện Mộc Châu (km²)',
          sublabel: `Chu vi ${studyAreaSummary.perimeter_km} km · GADM ${studyAreaSummary.gadm_id}`,
          value: studyAreaSummary.area_km2,
          decimals: 1,
          suffix: ' km²',
        },
        {
          label: 'Tỷ lệ che phủ rừng hiện trạng',
          sublabel: `${studyAreaSummary.forest_area_ha.toLocaleString('en-US')} ha diện tích rừng`,
          value: studyAreaSummary.forest_coverage_pct,
          decimals: 1,
          suffix: '%',
        },
        {
          label: 'Điểm nhiệt NASA FIRMS (2021–2024)',
          sublabel: 'Cảm biến VIIRS 375m S-NPP / NOAA-20',
          value: fireHotspots.length,
          decimals: 0,
          suffix: ' điểm',
        },
        {
          label: 'Công suất bức xạ lửa cực đại (FRP)',
          sublabel: 'Ghi nhận tại điểm nhiệt độ tin cậy cao',
          value: maxFrp,
          decimals: 1,
          suffix: ' MW',
        },
      ];

  return (
    <section className="relative z-10 mx-auto max-w-7xl px-6 pb-20">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
        variants={staggerContainerVariants}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((kpi) => (
          <motion.div
            key={kpi.label}
            variants={revealItemVariants}
            className="glass-card p-6 border-white/[0.08] hover:border-[#34D399]/35 transition-colors"
          >
            <div className="text-[36px] xl:text-[40px] font-bold leading-none text-[#F8FAFC]">
              <SpringNumber value={kpi.value} decimals={kpi.decimals} suffix={kpi.suffix} />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#E2E8F0]">{kpi.label}</p>
            <p className="mt-1 text-xs font-mono-tabular text-[#64748B]">{kpi.sublabel}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
