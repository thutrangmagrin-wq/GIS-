export interface CatalogDataset {
  dataset_id: string;
  name: string;
  category: string;
  description: string;
  data_source: string;
  data_type: string;
  file_format: string;
  crs: string;
  spatial_resolution: string;
  collection_date: string;
  upload_date: string;
  processing_status: string;
  file_path: string;
  license: string;
  metadata: Record<string, unknown>;
}

export interface FireHotspot {
  id: number;
  latitude: number;
  longitude: number;
  brightness: number;
  scan: number;
  track: number;
  acq_date: string;
  acq_time: string;
  satellite: string;
  instrument: string;
  confidence: 'high' | 'nominal' | 'low' | string;
  version: string;
  bright_t31: number;
  frp: number;
  daynight: string;
  type: number;
  year: number;
  month: number;
}

export interface ClimateMonthlyRecord {
  month: number;
  month_name: string;
  t2m_mean: number;
  t2m_max: number;
  t2m_min: number;
  rh2m_pct: number;
  precip_mm_month: number;
  wind_speed_ms: number;
  vpd_kpa: number;
  fire_danger_climatology: string;
}

export interface SettlementFeature {
  type: 'Feature';
  properties: {
    osm_id: number;
    name: string;
    place: string;
    population: number;
    is_urban: boolean;
    buffer_risk_m: number;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface RoadFeature {
  type: 'Feature';
  properties: {
    osm_id: number;
    name: string;
    highway: string;
    ref: string;
    surface: string;
    maxspeed: number;
    lanes: number;
    importance: number;
  };
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

export interface StudyAreaFeature {
  type: 'Feature';
  properties: {
    id: string;
    name: string;
    province: string;
    region: string;
    country: string;
    admin_level: number;
    gadm_id: string;
    area_km2: number;
    perimeter_km: number;
    elevation_mean_m: number;
    elevation_min_m: number;
    elevation_max_m: number;
    climate_zone: string;
    forest_area_ha: number;
    forest_coverage_pct: number;
    crs_native: string;
    created_at: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}
