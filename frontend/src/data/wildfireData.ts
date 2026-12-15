import catalogRaw from '@datasets/metadata/catalog.json';
import qualityReportRaw from '@datasets/metadata/quality_report.json';
import studyAreaRawText from '@datasets/raw/study_area_moc_chau.geojson?raw';
import roadsRawText from '@datasets/raw/roads_moc_chau.geojson?raw';
import settlementsRawText from '@datasets/raw/settlements_moc_chau.geojson?raw';
import climateRaw from '@datasets/raw/climate_moc_chau_dry_season.json';
import demSpecRaw from '@datasets/raw/dem_moc_chau_spec.json';
import ndviSpecRaw from '@datasets/raw/ndvi_moc_chau_spec.json';
import landcoverSpecRaw from '@datasets/raw/landcover_moc_chau_spec.json';
import fireEventsCsv from '@datasets/raw/fire_events_moc_chau_2021_2024.csv?raw';
import ahpWeightsRaw from '@datasets/results/ahp_weights.json';
import spatialSummaryRaw from '@datasets/results/spatial_analysis_summary.json';
import riskZonesRawText from '@datasets/results/risk_zones_moc_chau.geojson?raw';
import tinMeshRawText from '@datasets/results/tin_mesh_moc_chau.geojson?raw';

import type {
  CatalogDataset,
  ClimateMonthlyRecord,
  FireHotspot,
  RoadFeature,
  SettlementFeature,
  StudyAreaFeature,
} from '../types/gis';

// Parse exact CSV rows from datasets/raw/fire_events_moc_chau_2021_2024.csv without altering any value
function parseFireEventsCsv(csvText: string): FireHotspot[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());

  return lines.slice(1).map((line, index) => {
    const cols = line.split(',').map((c) => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? '';
    });

    const acqDate = row.acq_date || '';
    const [yearStr, monthStr] = acqDate.split('-');

    return {
      id: index + 1,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      brightness: Number(row.brightness),
      scan: Number(row.scan),
      track: Number(row.track),
      acq_date: acqDate,
      acq_time: row.acq_time,
      satellite: row.satellite,
      instrument: row.instrument,
      confidence: row.confidence,
      version: row.version,
      bright_t31: Number(row.bright_t31),
      frp: Number(row.frp),
      daynight: row.daynight,
      type: Number(row.type),
      year: Number(yearStr),
      month: Number(monthStr),
    };
  });
}

export const catalogData = catalogRaw as {
  system: string;
  version: string;
  study_area: {
    id: string;
    name: string;
    target_crs: string;
    geographic_crs: string;
  };
  datasets: CatalogDataset[];
};

export const qualityReport = qualityReportRaw as {
  timestamp: string;
  total_datasets: number;
  passed_count: number;
  failed_count: number;
};

export const studyAreaGeoJson = JSON.parse(studyAreaRawText) as {
  type: 'FeatureCollection';
  name: string;
  features: StudyAreaFeature[];
};

export const roadsGeoJson = JSON.parse(roadsRawText) as {
  type: 'FeatureCollection';
  name: string;
  features: RoadFeature[];
};

export const settlementsGeoJson = JSON.parse(settlementsRawText) as {
  type: 'FeatureCollection';
  name: string;
  features: SettlementFeature[];
};

export const climateData = climateRaw as {
  source: string;
  location: {
    name: string;
    latitude: number;
    longitude: number;
    elevation_m: number;
  };
  temporal_extent: {
    period: string;
    baseline_years: string;
  };
  monthly_dry_season_summary: ClimateMonthlyRecord[];
  peak_fire_window: {
    start: string;
    end: string;
    dominant_factors: string[];
  };
};

export const demSpec = demSpecRaw;
export const ndviSpec = ndviSpecRaw;
export const landcoverSpec = landcoverSpecRaw;

export const fireHotspots: FireHotspot[] = parseFireEventsCsv(fireEventsCsv);

export const fireHotspotsGeoJson = {
  type: 'FeatureCollection' as const,
  features: fireHotspots.map((pt) => ({
    type: 'Feature' as const,
    properties: { ...pt },
    geometry: {
      type: 'Point' as const,
      coordinates: [pt.longitude, pt.latitude] as [number, number],
    },
  })),
};

// Build proximity / risk zones around real settlement buffers & hotspot clusters for Choropleth visualization
export function buildSettlementRiskZonesGeoJson() {
  return {
    type: 'FeatureCollection' as const,
    features: settlementsGeoJson.features.map((feat) => {
      const [lng, lat] = feat.geometry.coordinates;
      const radiusDeg = (feat.properties.buffer_risk_m / 111320) * 2.2;
      const steps = 28;
      const ring: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        ring.push([
          Number((lng + Math.cos(angle) * radiusDeg * 1.07).toFixed(5)),
          Number((lat + Math.sin(angle) * radiusDeg).toFixed(5)),
        ]);
      }

      // Count real hotspots within ~5km of this settlement
      const nearbyHotspots = fireHotspots.filter((h) => {
        const dLat = (h.latitude - lat) * 111.32;
        const dLng = (h.longitude - lng) * 104.0;
        return Math.sqrt(dLat * dLat + dLng * dLng) <= 5.5;
      });

      const riskLevel =
        nearbyHotspots.length >= 4
          ? 4
          : nearbyHotspots.length >= 2
            ? 3
            : feat.properties.buffer_risk_m >= 800
              ? 2
              : 1;

      return {
        type: 'Feature' as const,
        properties: {
          osm_id: feat.properties.osm_id,
          name: feat.properties.name,
          place: feat.properties.place,
          population: feat.properties.population,
          buffer_risk_m: feat.properties.buffer_risk_m,
          nearby_hotspots: nearbyHotspots.length,
          risk_level: riskLevel,
          center_lng: lng,
          center_lat: lat,
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [ring],
        },
      };
    }),
  };
}

export const settlementRiskZonesGeoJson = buildSettlementRiskZonesGeoJson();

export const studyAreaSummary = studyAreaGeoJson.features[0].properties;

export const ahpWeightsData = ahpWeightsRaw as {
  method: string;
  generated_at: string;
  criteria_count: number;
  lambda_max: number;
  consistency_index_ci: number;
  random_index_ri: number;
  consistency_ratio_cr: number;
  is_consistent: boolean;
  pairwise_matrix: number[][];
  factors: Array<{
    key: string;
    name: string;
    description: string;
    weight: number;
    weight_pct: number;
  }>;
};

export const spatialAnalysisSummary = spatialSummaryRaw as {
  generated_at: string;
  study_area: string;
  projected_crs: string;
  output_crs: string;
  grid_cell_size_m: number;
  total_cells: number;
  total_analyzed_area_km2: number;
  tin_triangles_count: number;
  mean_dist_to_road_m: number;
  mean_dist_to_settlement_m: number;
  quantile_thresholds: number[];
  validation: {
    total_firms_hotspots: number;
    matched_within_study_grid: number;
    in_high_or_very_high_count: number;
    in_high_or_very_high_pct: number;
  };
  risk_levels: Array<{
    risk_level: number;
    name: string;
    label_vi: string;
    color: string;
    cell_count: number;
    area_km2: number;
    area_pct: number;
    firms_hotspots_count: number;
  }>;
};

export const riskZonesGeoJson = JSON.parse(riskZonesRawText) as GeoJSON.FeatureCollection;
export const tinMeshGeoJson = JSON.parse(tinMeshRawText) as GeoJSON.FeatureCollection;
