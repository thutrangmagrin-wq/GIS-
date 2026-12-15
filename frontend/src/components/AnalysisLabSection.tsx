import { motion } from 'framer-motion';
import { CheckCircle2, Database, GitBranch, Layers, ShieldCheck } from 'lucide-react';
import { ahpWeightsData, spatialAnalysisSummary } from '../data/wildfireData';
import { revealItemVariants, staggerContainerVariants } from '../utils/motion';
import { SpotlightCard } from './SpotlightCard';
import { SpringNumber } from './SpringNumber';

export function AnalysisLabSection() {
  return (
    <section id="analysis-lab" className="relative z-10 mx-auto max-w-7xl px-6 py-20">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={revealItemVariants}
        className="mb-10 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="eyebrow-label mb-2">AHP ENGINE & SPATIAL ANALYSIS LAB</p>
          <h2
            className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
          >
            Phân tích Đa tiêu chí{' '}
            <span className="text-[#34D399]">AHP & Kiểm định FIRMS</span>
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-4 py-1.5 text-xs font-mono-tabular text-[#34D399]">
          <ShieldCheck className="h-4 w-4" />
          <span>
            CR = {ahpWeightsData.consistency_ratio_cr} (&lt; 0.10 ·{' '}
            {ahpWeightsData.is_consistent ? 'Nhất quán' : 'Không đạt'})
          </span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: AHP Weights & Consistency Metrics */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={revealItemVariants}
          className="lg:col-span-6 glass-card p-6"
        >
          <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-4">
            <div>
              <p className="eyebrow-label">SAATY ANALYTIC HIERARCHY PROCESS</p>
              <h3 className="mt-1 text-base font-bold text-[#F8FAFC]">
                Trọng số 5 Tiêu chí Nguy cơ Cháy rừng
              </h3>
            </div>
            <div className="text-right font-mono-tabular text-[11px] text-[#94A3B8]">
              <div>λmax = {ahpWeightsData.lambda_max}</div>
              <div>CI = {ahpWeightsData.consistency_index_ci}</div>
            </div>
          </div>

          <div className="space-y-4">
            {ahpWeightsData.factors.map((factor, idx) => (
              <div key={factor.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#E2E8F0]">{factor.name}</span>
                  <span className="font-mono-tabular font-bold text-[#34D399]">
                    {factor.weight_pct.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${factor.weight_pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, delay: idx * 0.08 }}
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#34D399]"
                  />
                </div>
                <p className="text-[11px] text-[#64748B]">{factor.description}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right: 5-Level Risk Distribution & FIRMS Validation */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={revealItemVariants}
          className="lg:col-span-6 glass-card p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div>
              <p className="eyebrow-label">WEIGHTED OVERLAY · {spatialAnalysisSummary.projected_crs}</p>
              <h3 className="mt-1 text-base font-bold text-[#F8FAFC]">
                Phân tầng 5 Cấp độ & Đối soát Điểm nhiệt
              </h3>
            </div>
            <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/10 px-3 py-1.5 text-right">
              <div className="text-[10px] font-mono-tabular uppercase text-[#94A3B8]">
                Điểm cháy rơi vào vùng Cao / Rất cao
              </div>
              <div className="text-sm font-bold text-[#34D399]">
                <SpringNumber
                  value={spatialAnalysisSummary.validation.in_high_or_very_high_pct}
                  decimals={2}
                  suffix="%"
                />{' '}
                <span className="font-mono-tabular text-xs text-[#CBD5E1]">
                  ({spatialAnalysisSummary.validation.in_high_or_very_high_count}/
                  {spatialAnalysisSummary.validation.matched_within_study_grid} điểm)
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {spatialAnalysisSummary.risk_levels.map((lv) => (
              <div
                key={lv.risk_level}
                className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: lv.color }}
                  />
                  <div>
                    <div className="font-semibold text-[#F8FAFC]">
                      Cấp {lv.risk_level} — {lv.label_vi} ({lv.name})
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#64748B]">
                      {lv.cell_count} ô lưới · {lv.area_km2} km²
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="font-bold text-[#E2E8F0]">{lv.area_pct}%</div>
                  <div className="text-[11px] text-[#34D399]">
                    {lv.firms_hotspots_count} điểm FIRMS
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* GIS Architecture & Data Models Coverage Strip (Vector, Raster, TIN, PostGIS, QGIS) */}
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={staggerContainerVariants}
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <SpotlightCard>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#34D399]">
            <GitBranch className="h-4 w-4" />
            <span>Mô hình Dữ liệu: Vector · Raster · TIN</span>
          </div>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Kết hợp Vector (Điểm/Đường/Vùng), đặc tả Raster (DEM 30m, NDVI 10m) và lưới tam giác bất quy tắc{' '}
            <span className="font-mono-tabular text-[#E2E8F0]">
              TIN ({spatialAnalysisSummary.tin_triangles_count} tam giác Delaunay)
            </span>{' '}
            trên hệ lưới {spatialAnalysisSummary.total_cells} ô ({spatialAnalysisSummary.grid_cell_size_m}m).
          </p>
        </SpotlightCard>

        <SpotlightCard>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#34D399]">
            <Database className="h-4 w-4" />
            <span>CSDL Không gian PostgreSQL + PostGIS</span>
          </div>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Chuẩn hóa 11 bảng quan hệ trong <span className="font-mono-tabular text-[#E2E8F0]">database/schema.sql</span>{' '}
            với <span className="font-mono-tabular text-[#E2E8F0]">GEOMETRY(4326)</span>, chỉ mục{' '}
            <span className="font-mono-tabular text-[#E2E8F0]">GIST</span> và truy vấn khoảng cách thực tế{' '}
            <span className="font-mono-tabular text-[#E2E8F0]">EPSG:32648</span>.
          </p>
        </SpotlightCard>

        <SpotlightCard>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#34D399]">
            <Layers className="h-4 w-4" />
            <span>Tương thích QGIS & Python GIS Engine</span>
          </div>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Toàn bộ đầu ra GeoJSON (<span className="font-mono-tabular text-[#E2E8F0]">risk_zones_moc_chau.geojson</span>,{' '}
            <span className="font-mono-tabular text-[#E2E8F0]">tin_mesh_moc_chau.geojson</span>) mở trực tiếp trong QGIS kèm tài liệu hướng dẫn.
          </p>
        </SpotlightCard>
      </motion.div>
    </section>
  );
}
