import { useState } from 'react';
import { Activity, Layers, Link2, MapPin, Sparkles } from 'lucide-react';
import type { OverviewResponse } from '../services/unifiedApi';

interface Props {
  analytics: Record<string, any> | null;
  overview: OverviewResponse | null;
  selectedRegion: string | null;
  onFocusRegionFromAnalytics: (regionCode: string, reason: string) => void;
}

type LabTab = 'rules' | 'clusters' | 'timeseries';

const CLUSTER_COLORS = ['#34D399', '#FBBF24', '#F97316', '#EF4444'];

export function AnalyticsLabSection({
  analytics,
  overview,
  selectedRegion,
  onFocusRegionFromAnalytics,
}: Props) {
  const [tab, setTab] = useState<LabTab>('rules');
  const [activeCluster, setActiveCluster] = useState<number | null>(null);

  const d4a = analytics?.d4a;
  const d4c = analytics?.d4c;
  const tsMonthly: any[] = analytics?.timeseries_monthly ?? [];
  const clusterProfiles: any[] = analytics?.cluster_profiles ?? [];

  const handleRuleClick = (antecedents: string) => {
    const match = antecedents.match(/Vung=([A-Za-z0-9_]+)/);
    if (match && match[1]) {
      onFocusRegionFromAnalytics(match[1], `Luật kết hợp: ${antecedents}`);
    }
  };

  // Chuỗi thời gian lọc theo overview nếu người dùng đang lọc vùng/năm
  const liveSeries = overview?.monthly_series ?? [];

  return (
    <section id="analytics-lab" className="relative z-10 mx-auto max-w-7xl px-6 py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label mb-2">PHÒNG THÍ NGHIỆM PHÂN TÍCH (D4a – D4c)</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Khai phá Tri thức, Phân cụm & Chuỗi thời gian
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
            Bấm vào bất kỳ luật kết hợp vùng miền hoặc cụm nguy cơ nào bên dưới để đồng bộ trực tiếp lên Trạm Bản đồ WebGIS.
          </p>
        </div>

        <div className="obsidian-container flex flex-wrap gap-2 rounded-xl p-1.5">
          <button
            onClick={() => setTab('rules')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === 'rules' ? 'obsidian-btn-active' : 'obsidian-btn-inactive'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Luật kết hợp (D4a)
          </button>
          <button
            onClick={() => setTab('clusters')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === 'clusters' ? 'obsidian-btn-active' : 'obsidian-btn-inactive'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Phân cụm K-Means (D4c)
          </button>
          <button
            onClick={() => setTab('timeseries')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === 'timeseries' ? 'obsidian-btn-active' : 'obsidian-btn-inactive'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Chuỗi thời gian & Dự báo (D4c)
          </button>
        </div>
      </div>

      {!analytics ? (
        <div className="glass-card p-8 text-center text-sm text-[#94A3B8]">
          Đang chờ kết nối FastAPI Backend tại <code className="text-[#34D399]">http://127.0.0.1:8000</code> để nạp kết quả D4a–D4c...
        </div>
      ) : (
        <div className="glass-card border-white/[0.08] p-6">
          {/* TAB 1: LUẬT KẾT HỢP D4a */}
          {tab === 'rules' && d4a && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Apriori tự cài (NumPy)</p>
                  <p className="mt-1 text-2xl font-bold text-[#34D399] font-mono-tabular">
                    {d4a.runtime_comparison_sec?.custom_apriori}s
                  </p>
                  <p className="text-xs text-[#94A3B8]">Khớp 100% mlxtend ({d4a.runtime_comparison_sec?.mlxtend_apriori}s)</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Tập mục phổ biến</p>
                  <p className="mt-1 text-2xl font-bold text-[#F8FAFC] font-mono-tabular">
                    {d4a.verification_vs_mlxtend?.vs_mlxtend_apriori?.custom_count?.toLocaleString('en-US')}
                  </p>
                  <p className="text-xs text-[#94A3B8]">Tại min_sup = 0,05 (353.353 giao dịch)</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Luật giả đã loại (Lift ≤ 1)</p>
                  <p className="mt-1 text-2xl font-bold text-amber-300 font-mono-tabular">
                    {d4a.rules_overview?.misleading_rules_lift_le_1}
                  </p>
                  <p className="text-xs text-[#94A3B8]">Trên tổng {d4a.rules_overview?.total_strong_rules} luật mạnh</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Luật cháy nghiêm trọng</p>
                  <p className="mt-1 text-2xl font-bold text-rose-400 font-mono-tabular">
                    {d4a.rules_overview?.severe_fire_targeted_rules}
                  </p>
                  <p className="text-xs text-[#94A3B8]">Lift &gt; 1,15 &amp; χ² &gt; 3,84</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[#64748B] uppercase tracking-wider">
                      <th className="py-3 pr-4">Điều kiện tiền đề (Bấm để đồng bộ lên Bản đồ)</th>
                      <th className="py-3 px-3 text-right">Support</th>
                      <th className="py-3 px-3 text-right">Confidence</th>
                      <th className="py-3 px-3 text-right">Lift</th>
                      <th className="py-3 px-3 text-right">Kulczynski</th>
                      <th className="py-3 pl-3 text-right">IR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {(d4a.top_10_severe_fire_rules ?? []).map((r: any, idx: number) => {
                      const hasRegion = /Vung=([A-Za-z0-9_]+)/.test(r.antecedents);
                      return (
                        <tr
                          key={idx}
                          onClick={() => hasRegion && handleRuleClick(r.antecedents)}
                          className={`transition-colors ${
                            hasRegion ? 'cursor-pointer hover:bg-[#34D399]/10' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="py-3 pr-4 font-medium text-[#E2E8F0]">
                            <div className="flex items-center gap-2">
                              {hasRegion && <MapPin className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />}
                              <span>{r.antecedents}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#CBD5E1]">{(r.support * 100).toFixed(2)}%</td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#34D399] font-semibold">
                            {(r.confidence * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-rose-300 font-semibold">{r.lift}</td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#CBD5E1]">{r.kulczynski}</td>
                          <td className="py-3 pl-3 text-right font-mono-tabular text-[#94A3B8]">{r.imbalance_ratio}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: PHÂN CỤM K-MEANS D4c */}
          {tab === 'clusters' && d4c && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#F8FAFC]">
                    Chân dung 4 Cụm Chế độ Nguy cơ (K-Means, Silhouette = {d4c.clustering?.algorithm_comparison?.KMeans?.silhouette})
                  </h3>
                  {activeCluster !== null && (
                    <button
                      onClick={() => setActiveCluster(null)}
                      className="text-xs text-[#34D399] hover:underline"
                    >
                      Hiện tất cả cụm
                    </button>
                  )}
                </div>
                {(d4c.clustering?.cluster_portraits ?? []).map((c: any) => {
                  const isSel = activeCluster === c.cluster_kmeans;
                  return (
                    <button
                      key={c.cluster_kmeans}
                      onClick={() => setActiveCluster(isSel ? null : c.cluster_kmeans)}
                      className={`w-full text-left rounded-xl border p-4 transition-all ${
                        isSel
                          ? 'border-[#34D399] bg-[#34D399]/10'
                          : 'border-white/10 bg-[#020408]/48 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-bold text-[#F8FAFC]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: CLUSTER_COLORS[c.cluster_kmeans % 4] }}
                          />
                          {c.cluster_label}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#94A3B8]">{c.n_region_months} hồ sơ</span>
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-2 text-[11px] font-mono-tabular text-[#CBD5E1]">
                        <span>Cháy TB: {c.avg_fire_count}/th</span>
                        <span>Nặng: {c.avg_severe_rate_pct}%</span>
                        <span>Tmax: {c.avg_T2M_MAX}°C</span>
                        <span>VPD: {c.avg_VPD}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                <p className="text-xs font-semibold text-[#CBD5E1] mb-2">
                  Không gian PCA 2D (PC1: {d4c.clustering?.pca_2d_explained_variance_pct?.[0]}% | PC2:{' '}
                  {d4c.clustering?.pca_2d_explained_variance_pct?.[1]}%) — Click điểm để bay tới vùng
                </p>
                <svg viewBox="-4.2 -3.6 8.4 7.2" className="h-[320px] w-full rounded-lg bg-[#04070D]/80">
                  <line x1="-4" y1="0" x2="4" y2="0" stroke="rgba(255,255,255,0.08)" strokeWidth="0.03" />
                  <line x1="0" y1="-3.4" x2="0" y2="3.4" stroke="rgba(255,255,255,0.08)" strokeWidth="0.03" />
                  {clusterProfiles.map((pt, i) => {
                    const dimmed =
                      (activeCluster !== null && pt.cluster_kmeans !== activeCluster) ||
                      (selectedRegion && pt.region_code !== selectedRegion);
                    return (
                      <circle
                        key={i}
                        cx={pt.pc1}
                        cy={-pt.pc2}
                        r={Math.min(0.22, Math.max(0.06, Math.sqrt(pt.fire_count) * 0.004))}
                        fill={CLUSTER_COLORS[pt.cluster_kmeans % 4]}
                        fillOpacity={dimmed ? 0.12 : 0.78}
                        className="cursor-pointer transition-opacity"
                        onClick={() =>
                          onFocusRegionFromAnalytics(
                            pt.region_code,
                            `Cụm ${pt.cluster_kmeans} (${pt.region_name} ${pt.month}/${pt.year})`
                          )
                        }
                      >
                        <title>{`${pt.region_name} (${pt.month}/${pt.year}): ${pt.fire_count} điểm | ${pt.cluster_label}`}</title>
                      </circle>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* TAB 3: CHUỖI THỜI GIAN & DỰ BÁO D4c */}
          {tab === 'timeseries' && d4c && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Dự báo Holt-Winters 2024</p>
                  <p className="mt-1 text-2xl font-bold text-[#34D399] font-mono-tabular">
                    {d4c.time_series?.holt_winters_forecast_2024?.forecast_total_2024?.toLocaleString('en-US')} điểm
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    Thực tế 2024: {d4c.time_series?.holt_winters_forecast_2024?.actual_total_2024?.toLocaleString('en-US')} điểm
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Sai số dự báo (sMAPE / MAE)</p>
                  <p className="mt-1 text-2xl font-bold text-[#F8FAFC] font-mono-tabular">
                    {d4c.time_series?.holt_winters_forecast_2024?.sMAPE_pct}%
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    MAE = {d4c.time_series?.holt_winters_forecast_2024?.MAE} điểm/tháng
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Đỉnh lịch sử (2019–2024)</p>
                  <p className="mt-1 text-2xl font-bold text-rose-400 font-mono-tabular">
                    {d4c.time_series?.peak_fire_month_historical?.fire_count?.toLocaleString('en-US')}
                  </p>
                  <p className="text-xs text-[#94A3B8]">Tháng {d4c.time_series?.peak_fire_month_historical?.month}</p>
                </div>
              </div>

              {/* Biểu đồ SVG chuỗi thời gian + dự báo */}
              {tsMonthly.length > 0 && (() => {
                const maxVal = Math.max(...tsMonthly.map((d) => Math.max(d.fire_count || 0, d.hw_forecast_2024 || 0)), 1);
                const w = 900;
                const h = 230;
                const ptsActual = tsMonthly
                  .map((d, i) => `${(i / (tsMonthly.length - 1)) * w},${h - (d.fire_count / maxVal) * (h - 24)}`)
                  .join(' ');
                const ptsForecast = tsMonthly
                  .map((d, i) =>
                    d.hw_forecast_2024 !== null && d.hw_forecast_2024 !== undefined
                      ? `${(i / (tsMonthly.length - 1)) * w},${h - (d.hw_forecast_2024 / maxVal) * (h - 24)}`
                      : null
                  )
                  .filter(Boolean)
                  .join(' ');

                return (
                  <div className="rounded-xl border border-white/10 bg-[#020408]/52 p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#CBD5E1]">
                      <span className="font-semibold">
                        Chuỗi thời gian 72 tháng (2019–2024) &amp; Đường dự báo Holt-Winters 2024
                        {liveSeries.length > 0 && selectedRegion ? ` (Đang lọc theo vùng: ${selectedRegion})` : ''}
                      </span>
                      <div className="flex items-center gap-4 text-[11px]">
                        <span className="flex items-center gap-1.5"><span className="h-2 w-4 bg-[#38BDF8] inline-block" /> Thực tế</span>
                        <span className="flex items-center gap-1.5"><span className="h-2 w-4 bg-[#F97316] inline-block" /> Dự báo 2024</span>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" /> Bất thường (|Z| ≥ 2)</span>
                      </div>
                    </div>
                    <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full overflow-visible">
                      <polyline fill="none" stroke="#38BDF8" strokeWidth="2.2" points={ptsActual} />
                      {ptsForecast && <polyline fill="none" stroke="#F97316" strokeWidth="2.5" strokeDasharray="6 4" points={ptsForecast} />}
                      {tsMonthly.map((d, i) =>
                        d.is_anomaly === 1 ? (
                          <circle
                            key={i}
                            cx={(i / (tsMonthly.length - 1)) * w}
                            cy={h - (d.fire_count / maxVal) * (h - 24)}
                            r="5"
                            fill="#EF4444"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          >
                            <title>{`Bất thường ${String(d.ym).slice(0, 7)}: ${d.fire_count} điểm (Z=${d.resid_zscore})`}</title>
                          </circle>
                        ) : null
                      )}
                    </svg>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(d4c.time_series?.anomalies_detected_z_ge_2 ?? []).map((a: any) => (
                        <span
                          key={a.ym}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-[11px] font-mono-tabular text-rose-300"
                        >
                          <Sparkles className="h-3 w-3" />
                          {a.ym}: {a.fire_count.toLocaleString('en-US')} (Z = {a.resid_zscore})
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
