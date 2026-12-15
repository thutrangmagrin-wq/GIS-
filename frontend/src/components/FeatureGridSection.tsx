import { motion } from 'framer-motion';
import {
  Compass,
  Database,
  Flame,
  Layers,
  MapPin,
  ThermometerSun,
} from 'lucide-react';
import { SpotlightCard } from './SpotlightCard';
import { staggerContainerVariants, revealItemVariants } from '../utils/motion';
import {
  climateData,
  demSpec,
  fireHotspots,
  landcoverSpec,
  ndviSpec,
  roadsGeoJson,
  settlementsGeoJson,
  studyAreaSummary,
} from '../data/wildfireData';

const modules = [
  {
    icon: Compass,
    eyebrow: '01 · Địa hình',
    title: 'Phân tích Địa hình SRTM 30m',
    description: `Cao độ biến thiên từ ${demSpec.statistics.min_elevation_m}m đến ${demSpec.statistics.max_elevation_m}m (trung bình ${demSpec.statistics.mean_elevation_m}m), lưới ${demSpec.raster_dimensions.width}×${demSpec.raster_dimensions.height} px trích xuất độ dốc & hướng phơi.`,
  },
  {
    icon: Layers,
    eyebrow: '02 · Thảm thực vật',
    title: 'Chỉ số NDVI & Lớp phủ 10m',
    description: `Sentinel-2 L2A ngày ${ndviSpec.acquisition_date} (NDVI TB ${ndviSpec.statistics.mean_ndvi}, mây ${ndviSpec.cloud_cover_pct}%) kết hợp ${Object.keys(landcoverSpec.class_legend).length} nhóm lớp phủ ESA WorldCover.`,
  },
  {
    icon: ThermometerSun,
    eyebrow: '03 · Khí tượng',
    title: 'Chuỗi Khí hậu Mùa khô',
    description: `${climateData.temporal_extent.period} (${climateData.temporal_extent.baseline_years}): Độ ẩm cực tiểu giảm xuống 48.6%, nhiệt độ cực đại 33.2°C và VPD đạt 1.68 kPa.`,
  },
  {
    icon: Flame,
    eyebrow: '04 · Điểm nhiệt',
    title: 'Kiểm định NASA FIRMS VIIRS',
    description: `Theo dõi ${fireHotspots.length} điểm phát nhiệt thực địa giai đoạn 2021–2024 trên địa bàn ${studyAreaSummary.name} với công suất bức xạ FRP lên tới 44.5 MW.`,
  },
  {
    icon: MapPin,
    eyebrow: '05 · Nhân sinh',
    title: 'Hạ tầng & Vùng đệm Dân cư',
    description: `Tích hợp ${roadsGeoJson.features.length} tuyến đường trục chính (QL6, QL43, ĐT104) và ${settlementsGeoJson.features.length} cụm dân cư để đánh giá khoảng cách phát sinh nguồn lửa.`,
  },
  {
    icon: Database,
    eyebrow: '06 · Quản trị SDI',
    title: 'Kiểm định Chất lượng Tự động',
    description: `Hệ thống Data Catalog chuẩn hóa ${studyAreaSummary.crs_native} / EPSG:4326, kiểm tra Topology, Bounding Box và NoData (${demSpec.raster_dimensions.nodata}) trước phân tích.`,
  },
];

export function FeatureGridSection() {
  return (
    <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-24">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={revealItemVariants}
        className="mb-14 max-w-2xl"
      >
        <p className="eyebrow-label mb-3">KIẾN TRÚC MÔ-ĐUN ĐA LỚP</p>
        <h2
          className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
          style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
        >
          Hệ sinh thái Dữ liệu &{' '}
          <span className="text-[#34D399]">Phân tích Không gian</span>
        </h2>
        <p className="mt-3 text-[#94A3B8] text-base">
          Mỗi lớp dữ liệu được chuẩn hóa từ nguồn mở chính thống, đối soát qua bộ kiểm định trước khi đưa vào không gian bản đồ WebGIS.
        </p>
      </motion.div>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={staggerContainerVariants}
        className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
      >
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <SpotlightCard key={mod.title}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#34D399]/12 border border-[#34D399]/25">
                  <Icon className="h-4 w-4 text-[#34D399]" />
                </div>
                <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#64748B]">
                  {mod.eyebrow}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">{mod.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{mod.description}</p>
            </SpotlightCard>
          );
        })}
      </motion.div>
    </section>
  );
}
