import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, MapPin, Sliders } from 'lucide-react';
import {
  postPredict,
  REGION_OPTIONS,
  type PredictPayload,
  type PredictResult,
} from '../services/unifiedApi';

interface Props {
  analytics: Record<string, any> | null;
  selectedRegion: string | null;
  onFlyToRegion: (regionCode: string, reason: string) => void;
}

export function ForecastingStudioSection({ analytics, selectedRegion, onFlyToRegion }: Props) {
  const [payload, setPayload] = useState<PredictPayload>({
    region_code: 'Bac_Trung_Bo',
    month: 3,
    vn_hour: 13,
    T2M_MAX: 35.5,
    RH2M: 58,
    WS2M: 2.3,
    PRECTOTCORR: 0.0,
    brightness: 344.0,
    bright_t31: 298.0,
  });
  const [result, setResult] = useState<PredictResult | null>(null);
  const [loading, setLoading] = useState(false);

  // Đồng bộ vùng từ GlobalFilterBar / WebGIS nếu có chọn 1 vùng
  useEffect(() => {
    if (selectedRegion) {
      setPayload((prev) => ({ ...prev, region_code: selectedRegion }));
    }
  }, [selectedRegion]);

  // Gọi API dự báo real-time mỗi khi thay đổi kịch bản
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        const res = await postPredict(payload);
        if (active) setResult(res);
      } catch {
        if (active) setResult(null);
      } finally {
        if (active) setLoading(false);
      }
    }, 140);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [payload]);

  const d4b = analytics?.d4b;
  const modelsDict = d4b?.model_comparison_test_2024 ?? {};
  const topFeatures: any[] = (d4b?.top_10_features ?? []).slice(0, 7);

  return (
    <section id="forecasting-studio" className="relative z-10 mx-auto max-w-7xl px-6 py-16">
      <div className="mb-8">
        <p className="eyebrow-label mb-2">PHÂN HỆ DỰ BÁO TƯƠNG TÁC (D4b · RANDOM FOREST)</p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
          Mô phỏng Kịch bản Nguy cơ Cháy Nghiêm trọng Thời gian thực
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
          Điều chỉnh thông số khí tượng và vệ tinh để chạy suy luận trực tiếp trên mô hình Random Forest (đã loại bỏ hoàn toàn biến rò rỉ FRP, tối ưu ngưỡng chi phí 0,48).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái: Bộ điều khiển kịch bản What-if */}
        <div className="lg:col-span-7 glass-card border-white/[0.08] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <span className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
              <Sliders className="h-4 w-4 text-[#34D399]" />
              Tham số Kịch bản Mô phỏng
            </span>
            <button
              onClick={() => onFlyToRegion(payload.region_code, `Kịch bản dự báo tại ${payload.region_code}`)}
              className="obsidian-btn-active inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors hover:text-[#F8FAFC]"
            >
              <MapPin className="h-3.5 w-3.5" />
              Chiếu vùng lên Bản đồ
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Vùng sinh thái</label>
              <select
                value={payload.region_code}
                onChange={(e) => setPayload({ ...payload, region_code: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#020408]/52 px-3 py-2 text-xs text-[#F8FAFC]"
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r.code} value={r.code}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Tháng ({payload.month})</label>
              <input
                type="range" min={1} max={12} value={payload.month}
                onChange={(e) => setPayload({ ...payload, month: Number(e.target.value) })}
                className="w-full accent-[#34D399]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Khung giờ VN ({payload.vn_hour}:00)</label>
              <input
                type="range" min={0} max={23} value={payload.vn_hour}
                onChange={(e) => setPayload({ ...payload, vn_hour: Number(e.target.value) })}
                className="w-full accent-[#34D399]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#94A3B8]">Nhiệt độ tối đa (T2M_MAX)</span>
                <span className="font-mono-tabular text-[#F8FAFC]">{payload.T2M_MAX} °C</span>
              </div>
              <input
                type="range" min={15} max={44} step={0.5} value={payload.T2M_MAX}
                onChange={(e) => setPayload({ ...payload, T2M_MAX: Number(e.target.value) })}
                className="w-full accent-[#F97316]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#94A3B8]">Độ ẩm tương đối (RH2M)</span>
                <span className="font-mono-tabular text-[#F8FAFC]">{payload.RH2M}%</span>
              </div>
              <input
                type="range" min={25} max={98} step={1} value={payload.RH2M}
                onChange={(e) => setPayload({ ...payload, RH2M: Number(e.target.value) })}
                className="w-full accent-[#38BDF8]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#94A3B8]">Tốc độ gió 2m (WS2M)</span>
                <span className="font-mono-tabular text-[#F8FAFC]">{payload.WS2M} m/s</span>
              </div>
              <input
                type="range" min={0.1} max={8.0} step={0.1} value={payload.WS2M}
                onChange={(e) => setPayload({ ...payload, WS2M: Number(e.target.value) })}
                className="w-full accent-[#34D399]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#94A3B8]">Nhiệt độ sáng vệ tinh (brightness)</span>
                <span className="font-mono-tabular text-[#F8FAFC]">{payload.brightness} K</span>
              </div>
              <input
                type="range" min={305} max={367} step={0.5} value={payload.brightness}
                onChange={(e) => setPayload({ ...payload, brightness: Number(e.target.value) })}
                className="w-full accent-[#EF4444]"
              />
            </div>
          </div>

          {/* Kết quả suy luận real-time */}
          <div className="rounded-xl border border-white/10 bg-[#020408]/58 p-5">
            {result ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Xác suất Cháy Nghiêm trọng (Ngưỡng tối ưu = {result.threshold})
                  </p>
                  <div className="mt-1 flex items-center gap-3">
                    <span
                      className={`text-4xl font-bold font-mono-tabular ${
                        result.is_high_severity ? 'text-rose-400' : 'text-[#34D399]'
                      }`}
                    >
                      {result.probability_pct}%
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                        result.is_high_severity
                          ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                          : 'border-[#34D399]/40 bg-[#34D399]/15 text-[#34D399]'
                      }`}
                    >
                      {result.is_high_severity ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {result.risk_level}
                    </span>
                  </div>
                </div>
                <div className="text-right text-xs font-mono-tabular text-[#94A3B8] space-y-1">
                  <div>VPD tính toán: <span className="text-[#F8FAFC]">{result.computed_features.VPD} kPa</span></div>
                  <div>Độ chênh sáng: <span className="text-[#F8FAFC]">{result.computed_features.brightness_diff} K</span></div>
                  <div>{result.computed_features.region_name} · {result.computed_features.season}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#94A3B8]">
                {loading ? 'Đang chạy suy luận Random Forest...' : 'Khởi chạy FastAPI Backend (:8000) để kích hoạt mô phỏng dự báo thời gian thực.'}
              </p>
            )}
          </div>
        </div>

        {/* Cột phải: Đối chiếu 4 họ mô hình & Feature Importance */}
        <div className="lg:col-span-5 glass-card border-white/[0.08] p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
            <Cpu className="h-4 w-4 text-[#34D399]" />
            <span className="text-sm font-bold text-[#F8FAFC]">Đối chiếu 4 họ mô hình (Test 2024)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#64748B]">
                  <th className="py-2">Mô hình</th>
                  <th className="py-2 text-right">ROC-AUC</th>
                  <th className="py-2 text-right">PR-AUC</th>
                  <th className="py-2 text-right">F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-tabular">
                {Object.entries(modelsDict).map(([name, info]: [string, any]) => (
                  <tr key={name} className={name === 'RandomForest' ? 'bg-[#34D399]/10' : ''}>
                    <td className="py-2 font-sans font-semibold text-[#E2E8F0]">{name}</td>
                    <td className="py-2 text-right text-[#34D399] font-bold">{info.roc_auc}</td>
                    <td className="py-2 text-right text-[#CBD5E1]">{info.pr_auc}</td>
                    <td className="py-2 text-right text-[#CBD5E1]">{info.f1}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#CBD5E1] mb-2.5">Top thuộc tính ảnh hưởng (không rò rỉ FRP)</p>
            <div className="space-y-2">
              {topFeatures.map((f) => (
                <div key={f.feature} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-tabular">
                    <span className="text-[#CBD5E1]">{f.feature}</span>
                    <span className="text-[#34D399]">{(f.importance * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#34D399]"
                      style={{ width: `${Math.min(100, f.importance * 220)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
