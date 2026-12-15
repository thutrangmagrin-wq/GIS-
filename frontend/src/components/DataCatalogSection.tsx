import { motion } from 'framer-motion';
import { CheckCircle2, FileCode2 } from 'lucide-react';
import { catalogData } from '../data/wildfireData';
import { revealItemVariants } from '../utils/motion';

export function DataCatalogSection() {
  return (
    <section id="catalog" className="relative z-10 mx-auto max-w-7xl px-6 py-20">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={revealItemVariants}
        className="mb-8 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="eyebrow-label mb-2">GEOSPATIAL DATA CATALOG · {catalogData.version}</p>
          <h2
            className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
          >
            Danh mục Nguồn dữ liệu{' '}
            <span className="text-[#34D399]">Đầu vào Chuẩn hóa</span>
          </h2>
        </div>
        <div className="font-mono-tabular text-xs text-[#94A3B8]">
          CRS Mục tiêu: <span className="text-[#34D399]">{catalogData.study_area.target_crs}</span> · Địa lý:{' '}
          <span className="text-[#E2E8F0]">{catalogData.study_area.geographic_crs}</span>
        </div>
      </motion.div>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={revealItemVariants}
        className="glass-card overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-mono-tabular uppercase tracking-wider text-[#94A3B8]">
                <th className="px-5 py-4">Dataset ID</th>
                <th className="px-5 py-4">Tên lớp dữ liệu</th>
                <th className="px-5 py-4">Nguồn</th>
                <th className="px-5 py-4">Định dạng / CRS</th>
                <th className="px-5 py-4">Độ phân giải</th>
                <th className="px-5 py-4">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {catalogData.datasets.map((ds) => (
                <tr key={ds.dataset_id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#34D399]">
                    {ds.dataset_id}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#F8FAFC]">{ds.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#64748B]">
                      <FileCode2 className="h-3 w-3" />
                      {ds.file_path}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#CBD5E1]">{ds.data_source}</td>
                  <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#94A3B8]">
                    {ds.file_format} · {ds.crs}
                  </td>
                  <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#CBD5E1]">
                    {ds.spatial_resolution}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-0.5 text-[11px] font-mono-tabular text-[#34D399]">
                      <CheckCircle2 className="h-3 w-3" />
                      {ds.processing_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </section>
  );
}
