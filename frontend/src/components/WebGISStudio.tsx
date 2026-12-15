import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Satellite,
  SlidersHorizontal,
} from 'lucide-react';
import {
  climateData,
  fireHotspots,
  fireHotspotsGeoJson,
  riskZonesGeoJson,
  roadsGeoJson,
  settlementRiskZonesGeoJson,
  settlementsGeoJson,
  studyAreaGeoJson,
  studyAreaSummary,
  tinMeshGeoJson,
} from '../data/wildfireData';
import type { FireHotspot } from '../types/gis';
import { SpringNumber } from './SpringNumber';

import { REGION_OPTIONS, type OverviewResponse } from '../services/unifiedApi';

export interface WebGISStudioProps {
  overview?: OverviewResponse | null;
  focusTarget?: { regionCode: string; reason: string; seq: number } | null;
  onSelectRegion?: (regionCode: string) => void;
}

type MapModeId = 'risk' | 'heatmap' | 'hotspots' | 'climate';

interface LayerState {
  id: 'zones' | 'hotspots' | 'heatmap' | 'infrastructure' | 'tin';
  label: string;
  visible: boolean;
  opacity: number;
  accent: string;
}

interface SelectedFeatureInfo {
  type: 'hotspot' | 'zone';
  title: string;
  lng: number;
  lat: number;
  hotspot?: FireHotspot;
  zone?: {
    name: string;
    place: string;
    population: number;
    buffer_risk_m: number;
    nearby_hotspots: number;
    risk_level: number;
  };
}

const MAP_MODES: Array<{ id: MapModeId; label: string }> = [
  { id: 'risk', label: 'Phân vùng Nguy cơ' },
  { id: 'heatmap', label: 'Mật độ Điểm nóng' },
  { id: 'hotspots', label: 'Điểm nhiệt & Hạ tầng' },
  { id: 'climate', label: 'Khí tượng Mùa khô' },
];

const TIMELINE_YEARS = ['ALL', 2021, 2022, 2023, 2024] as const;

const MOC_CHAU_CENTER: [number, number] = [104.735, 20.845];
const VIETNAM_CENTER: [number, number] = [106.2, 16.2];
const GLOBAL_CENTER: [number, number] = [105.0, 18.0];

type BaseMapStyle = 'satellite' | 'dark';
type MapScope = 'moc_chau' | 'vietnam' | 'global';

export function WebGISStudio({ overview, focusTarget, onSelectRegion }: WebGISStudioProps) {
  const studioRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pulseMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [activeMode, setActiveMode] = useState<MapModeId>('risk');
  const [selectedYear, setSelectedYear] = useState<(typeof TIMELINE_YEARS)[number]>('ALL');
  const [isPlaying, setIsPlaying] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [is3DPitch, setIs3DPitch] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [baseMap, setBaseMap] = useState<BaseMapStyle>('satellite');
  const [mapScope, setMapScope] = useState<MapScope>('vietnam');
  const [cursorCoords, setCursorCoords] = useState<{ lng: number; lat: number }>({
    lng: VIETNAM_CENTER[0],
    lat: VIETNAM_CENTER[1],
  });

  const [layers, setLayers] = useState<LayerState[]>([
    {
      id: 'zones',
      label: 'Phân vùng Nguy cơ AHP (332 ô)',
      visible: true,
      opacity: 85,
      accent: '#10B981',
    },
    {
      id: 'hotspots',
      label: 'Điểm nhiệt NASA FIRMS VIIRS',
      visible: true,
      opacity: 95,
      accent: '#EF4444',
    },
    {
      id: 'heatmap',
      label: 'Bản đồ Mật độ Nhiệt (Heatmap)',
      visible: false,
      opacity: 80,
      accent: '#F97316',
    },
    {
      id: 'infrastructure',
      label: 'Đường giao thông & Khu dân cư',
      visible: true,
      opacity: 90,
      accent: '#38BDF8',
    },
    {
      id: 'tin',
      label: 'Lưới tam giác TIN (Delaunay)',
      visible: false,
      opacity: 75,
      accent: '#A78BFA',
    },
  ]);

  const [selectedInfo, setSelectedInfo] = useState<SelectedFeatureInfo>(() => {
    const topHotspot = [...fireHotspots].sort((a, b) => b.frp - a.frp)[0];
    return {
      type: 'hotspot',
      title: `Điểm nhiệt VIIRS #${topHotspot.id}`,
      lng: topHotspot.longitude,
      lat: topHotspot.latitude,
      hotspot: topHotspot,
    };
  });

  const filteredHotspotsGeoJson = useMemo(() => {
    if (mapScope !== 'moc_chau' && overview?.hotspots_geojson?.features?.length) {
      const base = overview.hotspots_geojson.features;
      const features =
        selectedYear === 'ALL' ? base : base.filter((f) => f.properties.year === selectedYear);
      return {
        type: 'FeatureCollection' as const,
        features,
      };
    }
    const features =
      selectedYear === 'ALL'
        ? fireHotspotsGeoJson.features
        : fireHotspotsGeoJson.features.filter((f) => f.properties.year === selectedYear);
    return {
      type: 'FeatureCollection' as const,
      features,
    };
  }, [selectedYear, mapScope, overview]);

  // Đồng bộ khi Analytics Lab hoặc Forecasting Studio yêu cầu bay tới một vùng sinh thái
  useEffect(() => {
    if (!focusTarget || !mapRef.current) return;
    const reg = REGION_OPTIONS.find((r) => r.code === focusTarget.regionCode);
    if (!reg) return;
    setMapScope('vietnam');
    mapRef.current.flyTo({ center: [reg.lon, reg.lat], zoom: 7.4, duration: 1300 });
    setSelectedInfo({
      type: 'hotspot',
      title: `${reg.name} · ${focusTarget.reason}`,
      lng: reg.lon,
      lat: reg.lat,
    });
    setRightDrawerOpen(true);
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusTarget]);

  // Play timeline cycle animation
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSelectedYear((prev) => {
        const idx = TIMELINE_YEARS.indexOf(prev);
        return TIMELINE_YEARS[(idx + 1) % TIMELINE_YEARS.length];
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Switch preset layer visibility when changing Map Mode Tabs
  const handleModeChange = (mode: MapModeId) => {
    setActiveMode(mode);
    setLayers((prev) =>
      prev.map((layer) => {
        if (mode === 'risk') {
          if (layer.id === 'zones') return { ...layer, visible: true };
          if (layer.id === 'hotspots') return { ...layer, visible: true };
          if (layer.id === 'heatmap') return { ...layer, visible: false };
          if (layer.id === 'infrastructure') return { ...layer, visible: true };
        }
        if (mode === 'heatmap') {
          if (layer.id === 'zones') return { ...layer, visible: false };
          if (layer.id === 'hotspots') return { ...layer, visible: true };
          if (layer.id === 'heatmap') return { ...layer, visible: true };
          if (layer.id === 'infrastructure') return { ...layer, visible: false };
        }
        if (mode === 'hotspots') {
          if (layer.id === 'zones') return { ...layer, visible: false };
          if (layer.id === 'hotspots') return { ...layer, visible: true };
          if (layer.id === 'heatmap') return { ...layer, visible: false };
          if (layer.id === 'infrastructure') return { ...layer, visible: true };
        }
        if (mode === 'climate') {
          if (layer.id === 'zones') return { ...layer, visible: true };
          if (layer.id === 'hotspots') return { ...layer, visible: true };
          if (layer.id === 'heatmap') return { ...layer, visible: true };
          if (layer.id === 'infrastructure') return { ...layer, visible: false };
        }
        return layer;
      })
    );
  };

  // Initialize MapLibre GL JS
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'satellite-imagery': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 18,
            attribution: '© Esri, Maxar, Earthstar Geographics',
          },
          'carto-dark': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 16,
            attribution: '© Esri, HERE, Garmin',
          },
        },
        layers: [
          {
            id: 'background-space',
            type: 'background',
            paint: { 'background-color': '#050911' },
          },
          {
            id: 'satellite-imagery-layer',
            type: 'raster',
            source: 'satellite-imagery',
            layout: { visibility: 'visible' },
            paint: { 'raster-opacity': 0.96 },
          },
          {
            id: 'carto-dark-layer',
            type: 'raster',
            source: 'carto-dark',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.9 },
          },
        ],
      },
      center: VIETNAM_CENTER,
      zoom: 5.2,
      minZoom: 1.2,
      maxZoom: 18,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('mousemove', (e) => {
      setCursorCoords({
        lng: Number(e.lngLat.lng.toFixed(4)),
        lat: Number(e.lngLat.lat.toFixed(4)),
      });
    });

    map.on('load', () => {
      // 1. Study Area Boundary
      map.addSource('study-area', {
        type: 'geojson',
        data: studyAreaGeoJson,
      });
      map.addLayer({
        id: 'study-area-fill',
        type: 'fill',
        source: 'study-area',
        paint: {
          'fill-color': '#0D1524',
          'fill-opacity': 0.25,
        },
      });
      map.addLayer({
        id: 'study-area-outline',
        type: 'line',
        source: 'study-area',
        paint: {
          'line-color': '#34D399',
          'line-width': 2,
          'line-dasharray': [4, 2],
        },
      });

      // 2. AHP Risk Zones (332 cells from spatial_risk_analyzer.py, 5-level palette)
      map.addSource('risk-zones', {
        type: 'geojson',
        data: riskZonesGeoJson,
      });
      map.addLayer({
        id: 'zones-fill',
        type: 'fill',
        source: 'risk-zones',
        paint: {
          'fill-color': [
            'match',
            ['get', 'risk_level'],
            1, '#10B981',
            2, '#34D399',
            3, '#FBBF24',
            4, '#F97316',
            5, '#EF4444',
            '#10B981',
          ],
          'fill-opacity': 0.34,
        },
      });
      map.addLayer({
        id: 'zones-outline',
        type: 'line',
        source: 'risk-zones',
        paint: {
          'line-color': [
            'match',
            ['get', 'risk_level'],
            1, '#10B981',
            2, '#34D399',
            3, '#FBBF24',
            4, '#F97316',
            5, '#EF4444',
            '#34D399',
          ],
          'line-width': 0.8,
          'line-opacity': 0.55,
        },
      });

      // 2b. Delaunay TIN Mesh Layer
      map.addSource('tin-mesh', {
        type: 'geojson',
        data: tinMeshGeoJson,
      });
      map.addLayer({
        id: 'tin-mesh-line',
        type: 'line',
        source: 'tin-mesh',
        layout: { visibility: 'none' },
        paint: {
          'line-color': '#A78BFA',
          'line-width': 1.2,
          'line-opacity': 0.75,
        },
      });

      // 3. Infrastructure: Roads & Settlements
      map.addSource('roads', {
        type: 'geojson',
        data: roadsGeoJson,
      });
      map.addLayer({
        id: 'infrastructure-roads',
        type: 'line',
        source: 'roads',
        paint: {
          'line-color': [
            'match',
            ['get', 'highway'],
            'primary', '#38BDF8',
            'secondary', '#60A5FA',
            'tertiary', '#93C5FD',
            '#64748B',
          ],
          'line-width': ['match', ['get', 'highway'], 'primary', 2.6, 'secondary', 1.9, 1.3],
          'line-opacity': 0.85,
        },
      });

      map.addSource('settlements', {
        type: 'geojson',
        data: settlementsGeoJson,
      });
      map.addLayer({
        id: 'infrastructure-settlements',
        type: 'circle',
        source: 'settlements',
        paint: {
          'circle-radius': ['case', ['get', 'is_urban'], 6, 4.5],
          'circle-color': '#F8FAFC',
          'circle-stroke-color': '#38BDF8',
          'circle-stroke-width': 2,
          'circle-opacity': 0.9,
        },
      });

      // 4. Fire Hotspots Source (Heatmap + Glowing Circles)
      map.addSource('hotspots', {
        type: 'geojson',
        data: fireHotspotsGeoJson,
      });

      map.addLayer({
        id: 'heatmap-layer',
        type: 'heatmap',
        source: 'hotspots',
        layout: { visibility: 'none' },
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'frp'], 5, 0.2, 45, 1],
          'heatmap-intensity': 1.35,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(0,0,0,0)',
            0.2, 'rgba(251,191,36,0.45)',
            0.55, 'rgba(249,115,22,0.75)',
            1, 'rgba(239,68,68,0.95)',
          ],
          'heatmap-radius': 28,
          'heatmap-opacity': 0.8,
        },
      });

      map.addLayer({
        id: 'hotspots-glow',
        type: 'circle',
        source: 'hotspots',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'frp'], 5, 7, 45, 16],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'frp'],
            5, '#FBBF24',
            18, '#F97316',
            30, '#EF4444',
          ],
          'circle-blur': 0.45,
          'circle-opacity': 0.75,
        },
      });

      map.addLayer({
        id: 'hotspots-core',
        type: 'circle',
        source: 'hotspots',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'frp'], 5, 3.5, 45, 7.5],
          'circle-color': '#FEF2F2',
          'circle-stroke-color': '#EF4444',
          'circle-stroke-width': 1.5,
          'circle-opacity': 0.95,
        },
      });

      // Click handlers
      map.on('click', 'hotspots-core', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const props = feat.properties as unknown as FireHotspot & { region_code?: string; region_name?: string };
        const coords = (feat.geometry as GeoJSON.Point).coordinates as [number, number];
        if (props.region_code && onSelectRegion) {
          onSelectRegion(props.region_code);
        }
        setSelectedInfo({
          type: 'hotspot',
          title: props.region_name ? `${props.region_name} · VIIRS #${props.id}` : `Điểm nhiệt VIIRS #${props.id}`,
          lng: coords[0],
          lat: coords[1],
          hotspot: props,
        });
        setRightDrawerOpen(true);
        map.flyTo({ center: coords, zoom: Math.max(map.getZoom(), 9.8), duration: 1200 });
      });

      map.on('click', 'zones-fill', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const props = feat.properties as {
          name: string;
          place: string;
          population: number;
          buffer_risk_m: number;
          nearby_hotspots: number;
          risk_level: number;
          center_lng: number;
          center_lat: number;
        };
        setSelectedInfo({
          type: 'zone',
          title: props.name,
          lng: props.center_lng,
          lat: props.center_lat,
          zone: props,
        });
        setRightDrawerOpen(true);
        map.flyTo({
          center: [props.center_lng, props.center_lat],
          zoom: Math.max(map.getZoom(), 11.4),
          duration: 1200,
        });
      });

      ['hotspots-core', 'zones-fill'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      pulseMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch between Satellite Imagery (realistic) and Dark Orbital basemap
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const isSat = baseMap === 'satellite';
    map.setLayoutProperty('satellite-imagery-layer', 'visibility', isSat ? 'visible' : 'none');
    map.setLayoutProperty('carto-dark-layer', 'visibility', isSat ? 'none' : 'visible');
  }, [baseMap, mapReady]);

  const handleScopeChange = (scope: MapScope) => {
    setMapScope(scope);
    if (!mapRef.current) return;
    if (scope === 'moc_chau') {
      mapRef.current.flyTo({ center: MOC_CHAU_CENTER, zoom: 10.2, pitch: is3DPitch ? 48 : 0, duration: 1200 });
    } else if (scope === 'vietnam') {
      mapRef.current.flyTo({ center: VIETNAM_CENTER, zoom: 5.2, pitch: 0, duration: 1400 });
    } else {
      mapRef.current.flyTo({ center: GLOBAL_CENTER, zoom: 1.8, pitch: 0, duration: 1600 });
    }
  };

  // Update hotspot source when Timeline Year changes
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const source = mapRef.current.getSource('hotspots') as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData(filteredHotspotsGeoJson);
    }
  }, [filteredHotspotsGeoJson, mapReady]);

  // Update Pulse Marker at selected coordinate
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (pulseMarkerRef.current) {
      pulseMarkerRef.current.remove();
    }

    const el = document.createElement('div');
    el.className = 'relative flex items-center justify-center pointer-events-none';
    el.innerHTML = `
      <span class="absolute h-10 w-10 rounded-full border-2 border-[#34D399] animate-ping opacity-75"></span>
      <span class="h-3 w-3 rounded-full bg-[#34D399] shadow-[0_0_12px_#34D399]"></span>
    `;

    pulseMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([selectedInfo.lng, selectedInfo.lat])
      .addTo(mapRef.current);
  }, [selectedInfo, mapReady]);

  // Sync Layer visibility & opacity with MapLibre
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;

    layers.forEach((layer) => {
      const vis = layer.visible ? 'visible' : 'none';
      const alpha = layer.opacity / 100;

      if (layer.id === 'zones') {
        map.setLayoutProperty('zones-fill', 'visibility', vis);
        map.setLayoutProperty('zones-outline', 'visibility', vis);
        map.setPaintProperty('zones-fill', 'fill-opacity', 0.35 * alpha);
        map.setPaintProperty('zones-outline', 'line-opacity', 0.85 * alpha);
      } else if (layer.id === 'hotspots') {
        map.setLayoutProperty('hotspots-glow', 'visibility', vis);
        map.setLayoutProperty('hotspots-core', 'visibility', vis);
        map.setPaintProperty('hotspots-glow', 'circle-opacity', 0.75 * alpha);
        map.setPaintProperty('hotspots-core', 'circle-opacity', 0.95 * alpha);
      } else if (layer.id === 'heatmap') {
        map.setLayoutProperty('heatmap-layer', 'visibility', vis);
        map.setPaintProperty('heatmap-layer', 'heatmap-opacity', alpha);
      } else if (layer.id === 'infrastructure') {
        map.setLayoutProperty('infrastructure-roads', 'visibility', vis);
        map.setLayoutProperty('infrastructure-settlements', 'visibility', vis);
        map.setPaintProperty('infrastructure-roads', 'line-opacity', 0.85 * alpha);
        map.setPaintProperty('infrastructure-settlements', 'circle-opacity', 0.9 * alpha);
      } else if (layer.id === 'tin') {
        map.setLayoutProperty('tin-mesh-line', 'visibility', vis);
        map.setPaintProperty('tin-mesh-line', 'line-opacity', 0.85 * alpha);
      }
    });
  }, [layers, mapReady]);

  const toggleLayerVisibility = (id: LayerState['id']) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
  };

  const updateLayerOpacity = (id: LayerState['id'], opacity: number) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, opacity } : l)));
  };

  const handleFlyToZone = (name: string) => {
    const feat = settlementRiskZonesGeoJson.features.find((f) => f.properties.name === name);
    if (!feat || !mapRef.current) return;
    const { center_lng, center_lat } = feat.properties;
    setSelectedInfo({
      type: 'zone',
      title: feat.properties.name,
      lng: center_lng,
      lat: center_lat,
      zone: feat.properties,
    });
    mapRef.current.flyTo({ center: [center_lng, center_lat], zoom: 11.6, duration: 1200 });
  };

  const toggle3DPitch = () => {
    if (!mapRef.current) return;
    const next = !is3DPitch;
    setIs3DPitch(next);
    mapRef.current.easeTo({ pitch: next ? 48 : 0, duration: 700 });
  };

  const toggleFullscreen = async () => {
    if (!studioRef.current) return;
    if (!document.fullscreenElement) {
      await studioRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const resetView = () => {
    if (!mapRef.current) return;
    setIs3DPitch(false);
    setMapScope('moc_chau');
    mapRef.current.flyTo({ center: MOC_CHAU_CENTER, zoom: 10.2, pitch: 0, bearing: 0, duration: 1200 });
  };

  return (
    <section id="webgis-studio" className="relative z-10 mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label mb-2">INTERACTIVE WEBGIS COMMAND CENTER</p>
          <h2
            className="font-bold tracking-[-0.02em] text-[#F8FAFC]"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
          >
            Trạm Điều hành Bản đồ{' '}
            <span className="text-[#34D399]">Đa lớp Mộc Châu</span>
          </h2>
        </div>
        <div className="font-mono-tabular text-xs text-[#94A3B8]">
          WGS84 Cursor:{' '}
          <span className="text-[#34D399]">
            {cursorCoords.lat.toFixed(4)}°N, {cursorCoords.lng.toFixed(4)}°E
          </span>
        </div>
      </div>

      {/* Main WebGIS Viewport */}
      <div
        ref={studioRef}
        className={`relative w-full overflow-hidden rounded-[20px] border border-white/10 bg-[#050911] shadow-[0_24px_80px_rgba(0,0,0,0.75)] ${
          isFullscreen ? 'h-screen rounded-none' : 'min-h-[88vh] h-[88vh]'
        }`}
      >
        {/* MapLibre Canvas */}
        <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

        {/* TOP FLOATING HUD: Map Mode Tabs + Interactive Timeline */}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-3">
          {/* Map Mode Tabs with Framer Motion layoutId */}
          <div className="pointer-events-auto glass-drawer flex flex-wrap items-center gap-1 p-1.5">
            {MAP_MODES.map((mode) => {
              const active = activeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => handleModeChange(mode.id)}
                  className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active ? 'text-[#34D399]' : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="map-mode-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="obsidian-btn-active absolute inset-0 rounded-xl"
                    />
                  )}
                  <span className="relative z-10">{mode.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Timeline Bar */}
          <div className="pointer-events-auto obsidian-container flex items-center gap-2 rounded-2xl px-3 py-1.5">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              title="Phát chu kỳ theo năm"
              className="obsidian-btn-active flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isPlaying ? 'Tạm dừng' : 'Phát chu kỳ'}</span>
            </button>

            <div className="flex items-center gap-1 font-mono-tabular text-xs">
              {TIMELINE_YEARS.map((yr) => {
                const active = selectedYear === yr;
                return (
                  <button
                    key={String(yr)}
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedYear(yr);
                    }}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${
                      active ? 'obsidian-btn-active font-bold' : 'obsidian-btn-inactive'
                    }`}
                  >
                    {yr === 'ALL' ? '2021–24' : yr}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* LEFT FLOATING GIS LAYER DRAWER (290px) */}
        <div className="pointer-events-none absolute bottom-4 left-4 top-20 z-20 flex items-start">
          <AnimatePresence initial={false}>
            {leftDrawerOpen && (
              <motion.aside
                initial={{ x: -24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -24, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-auto glass-drawer flex max-h-full w-[290px] flex-col overflow-y-auto p-4"
              >
                <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#34D399]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                      Quản lý Lớp Bản đồ
                    </span>
                  </div>
                  <button
                    onClick={() => setLeftDrawerOpen(false)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                    title="Thu gọn bảng lớp"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                {/* Layer Visibility Toggles + Opacity Sliders */}
                <div className="space-y-3">
                  {layers.map((layer) => (
                    <div
                      key={layer.id}
                      className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: layer.accent }}
                          />
                          <span className="text-xs font-semibold text-[#E2E8F0]">{layer.label}</span>
                        </div>
                        <button
                          onClick={() => toggleLayerVisibility(layer.id)}
                          className={`rounded-md p-1 transition-colors ${
                            layer.visible
                              ? 'bg-[#34D399]/15 text-[#34D399]'
                              : 'bg-white/[0.04] text-[#64748B]'
                          }`}
                        >
                          {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        <span className="text-[10px] font-mono-tabular text-[#64748B]">Opacity</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={layer.opacity}
                          onChange={(e) => updateLayerOpacity(layer.id, Number(e.target.value))}
                          className="orbital-slider flex-1"
                        />
                        <span className="w-8 text-right text-[10px] font-mono-tabular text-[#CBD5E1]">
                          {layer.opacity}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick FlyTo Zone Selector */}
                <div className="mt-4 border-t border-white/[0.08] pt-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <Compass className="h-3.5 w-3.5 text-[#34D399]" />
                    Bay nhanh tới Khu vực (FlyTo)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {settlementRiskZonesGeoJson.features.map((f) => (
                      <button
                        key={f.properties.osm_id}
                        onClick={() => handleFlyToZone(f.properties.name)}
                        className="truncate rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-left text-[11px] text-[#CBD5E1] hover:border-[#34D399]/40 hover:text-[#34D399] transition-colors"
                      >
                        {f.properties.name.replace('Xã ', '').replace('Thị trấn ', 'TT ')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Risk Legend */}
                <div className="mt-4 border-t border-white/[0.08] pt-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Chú giải Phân tầng Nguy cơ
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {[
                      { color: '#10B981', label: 'Cấp 1 — Nguy cơ Thấp' },
                      { color: '#FBBF24', label: 'Cấp 2 — Nguy cơ Trung bình' },
                      { color: '#F97316', label: 'Cấp 3 — Nguy cơ Cao' },
                      { color: '#EF4444', label: 'Cấp 4 — Cực cao / Điểm nóng' },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-2 text-[#CBD5E1]">
                        <span
                          className="h-2.5 w-5 rounded-sm"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[11px]">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {!leftDrawerOpen && (
            <button
              onClick={() => setLeftDrawerOpen(true)}
              className="pointer-events-auto glass-drawer flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#34D399]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Lớp bản đồ
            </button>
          )}
        </div>

        {/* RIGHT FLOATING TELEMETRY INSPECTOR (330px) */}
        <div className="pointer-events-none absolute bottom-16 right-4 top-20 z-20 flex items-start">
          {!rightDrawerOpen && (
            <button
              onClick={() => setRightDrawerOpen(true)}
              className="pointer-events-auto glass-drawer flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#34D399]"
            >
              <ChevronLeft className="h-4 w-4" />
              Telemetry
            </button>
          )}

          <AnimatePresence initial={false}>
            {rightDrawerOpen && (
              <motion.aside
                initial={{ x: 24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 24, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-auto glass-drawer flex max-h-full w-[330px] flex-col overflow-y-auto p-4"
              >
                <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#EF4444]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                      Telemetry Inspector
                    </span>
                  </div>
                  <button
                    onClick={() => setRightDrawerOpen(false)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                    title="Thu gọn bảng phân tích"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Selected Feature Header */}
                <div className="rounded-xl border border-[#34D399]/20 bg-[#34D399]/[0.06] p-3">
                  <p className="eyebrow-label">Đối tượng đang chọn</p>
                  <h4 className="mt-1 text-base font-bold text-[#F8FAFC]">{selectedInfo.title}</h4>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#94A3B8]">
                    WGS84: {selectedInfo.lat.toFixed(4)}°N, {selectedInfo.lng.toFixed(4)}°E
                  </p>
                </div>

                {/* Hotspot Details */}
                {selectedInfo.type === 'hotspot' && selectedInfo.hotspot && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Công suất FRP
                      </span>
                      <div className="mt-1 text-xl font-bold text-[#EF4444]">
                        <SpringNumber value={selectedInfo.hotspot.frp} decimals={1} suffix=" MW" />
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Nhiệt độ sáng
                      </span>
                      <div className="mt-1 text-xl font-bold text-[#F97316]">
                        <SpringNumber
                          value={selectedInfo.hotspot.brightness}
                          decimals={1}
                          suffix=" K"
                        />
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Ngày phát hiện
                      </span>
                      <div className="mt-1 font-mono-tabular text-xs font-semibold text-[#F8FAFC]">
                        {selectedInfo.hotspot.acq_date}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Độ tin cậy
                      </span>
                      <div className="mt-1 font-mono-tabular text-xs font-bold uppercase text-[#34D399]">
                        {selectedInfo.hotspot.confidence} ({selectedInfo.hotspot.instrument})
                      </div>
                    </div>
                  </div>
                )}

                {/* Zone Details */}
                {selectedInfo.type === 'zone' && selectedInfo.zone && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Dân số khu vực
                      </span>
                      <div className="mt-1 text-lg font-bold text-[#F8FAFC]">
                        <SpringNumber value={selectedInfo.zone.population} />
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Điểm cháy lân cận
                      </span>
                      <div className="mt-1 text-lg font-bold text-[#F97316]">
                        <SpringNumber value={selectedInfo.zone.nearby_hotspots} suffix=" điểm" />
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Bán kính đệm
                      </span>
                      <div className="mt-1 font-mono-tabular text-xs font-semibold text-[#34D399]">
                        {selectedInfo.zone.buffer_risk_m} m
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748B]">
                        Phân cấp vùng
                      </span>
                      <div className="mt-1 font-mono-tabular text-xs font-bold text-[#FBBF24]">
                        Cấp {selectedInfo.zone.risk_level} / 4
                      </div>
                    </div>
                  </div>
                )}

                {/* Filtered Summary & Climatology Snapshot */}
                <div className="mt-4 border-t border-white/[0.08] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">Điểm nhiệt hiển thị:</span>
                    <span className="font-mono-tabular font-bold text-[#34D399]">
                      {filteredHotspotsGeoJson.features.length} / {fireHotspots.length} điểm
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">Diện tích vùng nghiên cứu:</span>
                    <span className="font-mono-tabular text-[#E2E8F0]">
                      {studyAreaSummary.area_km2} km²
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">Khí hậu cực đại (Tháng 4):</span>
                    <span className="font-mono-tabular text-[#FBBF24]">
                      {climateData.monthly_dry_season_summary[5].t2m_max}°C · RH{' '}
                      {climateData.monthly_dry_season_summary[5].rh2m_pct}%
                    </span>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>

        {/* BOTTOM-RIGHT GIS CONTROL CLUSTER + SCOPE & BASEMAP SWITCHER */}
        <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex flex-wrap items-center justify-end gap-2">
          {/* Scope Zoom Presets: Mộc Châu / Việt Nam / Toàn thế giới */}
          <div className="glass-drawer flex items-center gap-1 p-1 font-mono-tabular text-[11px]">
            {(
              [
                { id: 'moc_chau', label: 'Mộc Châu' },
                { id: 'vietnam', label: 'Việt Nam' },
                { id: 'global', label: 'Toàn cầu' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                onClick={() => handleScopeChange(sc.id)}
                className={`rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                  mapScope === sc.id ? 'obsidian-btn-active' : 'obsidian-btn-inactive'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* Basemap Switcher: Vệ tinh thực tế vs Bản đồ tối */}
          <button
            onClick={() => setBaseMap((b) => (b === 'satellite' ? 'dark' : 'satellite'))}
            className="glass-drawer flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#34D399]/40 transition-colors"
            title="Chuyển đổi nền Ảnh vệ tinh thực tế / Bản đồ tối"
          >
            <Satellite className="h-3.5 w-3.5 text-[#34D399]" />
            <span>{baseMap === 'satellite' ? 'Vệ tinh thực tế' : 'Bản đồ tối'}</span>
          </button>

          <div className="flex items-center gap-1.5 glass-drawer p-1.5">
            <button
              onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/[0.08] hover:text-[#34D399]"
              title="Phóng to"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/[0.08] hover:text-[#34D399]"
              title="Thu nhỏ"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={resetView}
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/[0.08] hover:text-[#34D399]"
              title="Đặt lại góc nhìn toàn cảnh"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={toggle3DPitch}
              className={`rounded-lg p-2 transition-colors ${
                is3DPitch
                  ? 'bg-[#34D399]/20 text-[#34D399]'
                  : 'text-[#CBD5E1] hover:bg-white/[0.08] hover:text-[#34D399]'
              }`}
              title="Bật/Tắt góc nghiêng 3D"
            >
              <Box className="h-4 w-4" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/[0.08] hover:text-[#34D399]"
              title="Toàn màn hình"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
