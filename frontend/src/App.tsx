import { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { ArrowUpRight, Orbit } from 'lucide-react';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { OrbitalEarthCanvas } from './components/OrbitalEarthCanvas';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FeatureGridSection } from './components/FeatureGridSection';
import { SplitShowcaseSection } from './components/SplitShowcaseSection';
import { KpiStripSection } from './components/KpiStripSection';
import { GlobalFilterBar } from './components/GlobalFilterBar';
import { WebGISStudio } from './components/WebGISStudio';
import { AnalyticsLabSection } from './components/AnalyticsLabSection';
import { AnalysisLabSection } from './components/AnalysisLabSection';
import { ForecastingStudioSection } from './components/ForecastingStudioSection';
import { DataCatalogSection } from './components/DataCatalogSection';
import { revealItemVariants } from './utils/motion';
import { studyAreaSummary } from './data/wildfireData';
import {
  fetchAnalytics,
  fetchOverview,
  type OverviewResponse,
  type UnifiedFilters,
} from './services/unifiedApi';

export default function App() {
  const [filters, setFilters] = useState<UnifiedFilters>({
    years: [2019, 2020, 2021, 2022, 2023, 2024],
    regions: [],
    season: 'ALL',
    onlySevere: false,
  });

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [analytics, setAnalytics] = useState<Record<string, any> | null>(null);
  const [apiOnline, setApiOnline] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ regionCode: string; reason: string; seq: number } | null>(null);

  useEffect(() => {
    fetchAnalytics()
      .then((data) => {
        setAnalytics(data);
        setApiOnline(true);
      })
      .catch(() => {
        setApiOnline(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchOverview(filters)
      .then((data) => {
        if (active) {
          setOverview(data);
          setApiOnline(true);
        }
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const handleFocusRegion = (regionCode: string, reason: string) => {
    setFilters((prev) => ({ ...prev, regions: [regionCode] }));
    setFocusTarget((prev) => ({ regionCode, reason, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleSelectRegionFromMap = (regionCode: string) => {
    setFilters((prev) => ({ ...prev, regions: [regionCode] }));
  };

  const selectedSingleRegion = filters.regions.length === 1 ? filters.regions[0] : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden">
        {/* Fixed Non-Blocking Background Layers */}
        <StarfieldCanvas />
        <OrbitalEarthCanvas />

        {/* Sticky Glass Navigation */}
        <Navbar />

        {/* Main Content Flow */}
        <main className="relative z-10">
          <HeroSection />
          <FeatureGridSection />
          <SplitShowcaseSection />

          <GlobalFilterBar
            filters={filters}
            onChange={setFilters}
            apiOnline={apiOnline}
            totalMatched={overview?.kpis.total_fires ?? null}
          />

          <KpiStripSection overview={overview} />

          <WebGISStudio
            overview={overview}
            focusTarget={focusTarget}
            onSelectRegion={handleSelectRegionFromMap}
          />

          <AnalyticsLabSection
            analytics={analytics}
            overview={overview}
            selectedRegion={selectedSingleRegion}
            onFocusRegionFromAnalytics={handleFocusRegion}
          />

          <ForecastingStudioSection
            analytics={analytics}
            selectedRegion={selectedSingleRegion}
            onFlyToRegion={handleFocusRegion}
          />

          <AnalysisLabSection />

          <DataCatalogSection />

          {/* Bottom Orbital CTA Card */}
          <section className="relative z-10 mx-auto max-w-5xl px-6 py-24 text-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealItemVariants}
              className="glass-card p-10 sm:p-14"
            >
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#34D399]/15 border border-[#34D399]/30">
                <Orbit className="h-5 w-5 text-[#34D399]" />
              </div>
              <p className="eyebrow-label mb-3">WILDFIRE INTELLIGENCE · UNIFIED VIETNAM AI &amp; WEBGIS</p>
              <h2
                className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
              >
                Sẵn sàng Phân tích &amp; Dự báo Toàn quốc từ{' '}
                <span className="text-[#34D399]">{studyAreaSummary.name}</span> đến 8 Vùng Sinh thái
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#94A3B8]">
                Hợp nhất 353.353 điểm nhiệt NASA FIRMS (2019–2024), khí tượng NASA POWER và hạ tầng WebGIS chuẩn{' '}
                <span className="font-mono-tabular text-[#E2E8F0]">EPSG:4326</span>.
              </p>
              <div className="mt-8 flex justify-center">
                <a
                  href="#webgis-studio"
                  className="obsidian-btn-active inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all hover:text-[#F8FAFC]"
                >
                  Quay lại Trạm Bản đồ
                  <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
                </a>
              </div>
            </motion.div>
          </section>
        </main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-white/[0.08] bg-[#04070D]/80 py-8 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#64748B]">
            <span className="font-semibold text-[#94A3B8]">
              WILDFIRE INTELLIGENCE — Unified Geospatial &amp; Data Science Platform
            </span>
            <span className="font-mono-tabular">
              Sources: NASA FIRMS · NASA POWER · Copernicus Sentinel-2 · NASA SRTM · OpenStreetMap
            </span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
