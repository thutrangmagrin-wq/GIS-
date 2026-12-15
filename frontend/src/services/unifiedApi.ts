export const API_BASE = 'http://127.0.0.1:8000/api';

export interface UnifiedFilters {
  years: number[];
  regions: string[];
  season: 'ALL' | 'Mua_Kho' | 'Mua_Mua';
  onlySevere: boolean;
}

export interface OverviewResponse {
  kpis: {
    total_fires: number;
    severe_fires: number;
    severe_pct: number;
    median_frp: number;
    avg_t2m_max: number;
    roc_auc: number;
  };
  regions: Array<{
    region_code: string;
    region_name: string;
    macro_region: string;
    lat: number;
    lon: number;
    total: number;
    severe: number;
    severe_pct: number;
    median_frp: number;
    avg_t2m_max: number;
    avg_rh2m: number;
    avg_vpd: number;
  }>;
  monthly_series: Array<{
    ym: string;
    total: number;
    severe: number;
  }>;
  hotspots_geojson: {
    type: 'FeatureCollection';
    features: Array<{
      type: 'Feature';
      properties: {
        id: number;
        region_code: string;
        region_name: string;
        vn_date: string;
        year: number;
        month: number;
        vn_hour: number;
        season: string;
        time_slot: string;
        frp: number;
        brightness: number;
        bright_t31: number;
        is_high_severity: number;
        T2M_MAX: number;
        RH2M: number;
        VPD: number;
      };
      geometry: {
        type: 'Point';
        coordinates: [number, number];
      };
    }>;
  };
}

export interface PredictPayload {
  region_code: string;
  month: number;
  vn_hour: number;
  T2M_MAX: number;
  RH2M: number;
  WS2M: number;
  PRECTOTCORR: number;
  brightness: number;
  bright_t31: number;
}

export interface PredictResult {
  probability: number;
  probability_pct: number;
  threshold: number;
  is_high_severity: boolean;
  risk_level: string;
  computed_features: {
    region_name: string;
    lat: number;
    lon: number;
    season: string;
    VPD: number;
    dryness_index: number;
    brightness_diff: number;
  };
}

export const REGION_OPTIONS = [
  { code: 'Tay_Bac', name: 'Tây Bắc', lat: 21.15, lon: 104.2 },
  { code: 'Dong_Bac', name: 'Đông Bắc', lat: 21.85, lon: 106.4 },
  { code: 'DB_Song_Hong', name: 'Đồng bằng Sông Hồng', lat: 20.95, lon: 105.9 },
  { code: 'Bac_Trung_Bo', name: 'Bắc Trung Bộ', lat: 18.8, lon: 105.2 },
  { code: 'Duyen_Hai_Nam_Trung_Bo', name: 'Duyên hải Nam Trung Bộ', lat: 14.15, lon: 108.9 },
  { code: 'Tay_Nguyen', name: 'Tây Nguyên', lat: 13.3, lon: 108.1 },
  { code: 'Dong_Nam_Bo', name: 'Đông Nam Bộ', lat: 11.45, lon: 107.05 },
  { code: 'DB_Song_Cuu_Long', name: 'Đồng bằng Sông Cửu Long', lat: 9.8, lon: 105.5 },
];

export async function fetchOverview(filters: UnifiedFilters): Promise<OverviewResponse> {
  const params = new URLSearchParams();
  if (filters.years.length > 0 && filters.years.length < 6) {
    params.set('years', filters.years.join(','));
  }
  if (filters.regions.length > 0 && filters.regions.length < 8) {
    params.set('regions', filters.regions.join(','));
  }
  if (filters.season !== 'ALL') {
    params.set('season', filters.season);
  }
  if (filters.onlySevere) {
    params.set('only_severe', 'true');
  }
  params.set('max_points', '4500');

  const res = await fetch(`${API_BASE}/overview?${params.toString()}`);
  if (!res.ok) throw new Error(`API /overview error: ${res.status}`);
  return res.json();
}

export async function fetchAnalytics(): Promise<Record<string, any>> {
  const res = await fetch(`${API_BASE}/analytics`);
  if (!res.ok) throw new Error(`API /analytics error: ${res.status}`);
  return res.json();
}

export async function postPredict(payload: PredictPayload): Promise<PredictResult> {
  const res = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`API /predict error: ${res.status}`);
  return res.json();
}
