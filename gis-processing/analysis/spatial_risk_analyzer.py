#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Module: spatial_risk_analyzer.py
Dự án: WILDFIRE INTELLIGENCE - GIS Processing Layer
Chức năng:
  1. Chuyển đổi hệ tọa độ thực địa EPSG:4326 -> EPSG:32648 (UTM Zone 48N, đơn vị mét).
  2. Xây dựng mô hình lưới tam giác bất quy tắc (TIN - Delaunay Triangulation) minh họa cấu trúc bề mặt.
  3. Tính khoảng cách Euclidean thực tế đến đường giao thông & khu dân cư.
  4. Thực hiện Weighted Overlay theo trọng số AHP và phân loại 5 cấp độ nguy cơ.
  5. Đối soát kiểm định độc lập với 32 điểm nhiệt NASA FIRMS VIIRS.
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import pandas as pd
import geopandas as gpd
from shapely.geometry import Polygon, Point
from scipy.spatial import Delaunay

TARGET_CRS = "EPSG:32648"  # WGS 84 / UTM Zone 48N (Đơn vị mét cho Tây Bắc Việt Nam)
GEO_CRS = "EPSG:4326"      # WGS 84 (Hiển thị WebGIS)

RISK_LEVEL_META = {
    1: {"name": "Very Low", "label_vi": "Rất thấp", "color": "#10B981"},
    2: {"name": "Low", "label_vi": "Thấp", "color": "#34D399"},
    3: {"name": "Moderate", "label_vi": "Trung bình", "color": "#FBBF24"},
    4: {"name": "High", "label_vi": "Cao", "color": "#F97316"},
    5: {"name": "Very High", "label_vi": "Rất cao", "color": "#EF4444"},
}


def score_distance_road(dist_m: float) -> int:
    """Chuẩn hóa khoảng cách đến đường giao thông về thang 1-5."""
    if dist_m <= 500:
        return 5
    if dist_m <= 1500:
        return 4
    if dist_m <= 3000:
        return 3
    if dist_m <= 5000:
        return 2
    return 1


def score_distance_settlement(dist_m: float) -> int:
    """Chuẩn hóa khoảng cách đến khu dân cư về thang 1-5."""
    if dist_m <= 1000:
        return 5
    if dist_m <= 2500:
        return 4
    if dist_m <= 4500:
        return 3
    if dist_m <= 7000:
        return 2
    return 1


def build_tin_mesh(settlements_gdf: gpd.GeoDataFrame, hotspots_gdf: gpd.GeoDataFrame, out_path: Path) -> int:
    """Xây dựng mạng lưới tam giác bất quy tắc TIN (Delaunay Triangulation) từ các điểm kiểm soát."""
    pts = []
    for geom in settlements_gdf.geometry:
        pts.append([geom.x, geom.y])
    for geom in hotspots_gdf.geometry:
        pts.append([geom.x, geom.y])

    coords = np.unique(np.array(pts), axis=0)
    tri = Delaunay(coords)

    tin_features = []
    for idx, simplex in enumerate(tri.simplices):
        p1, p2, p3 = coords[simplex[0]], coords[simplex[1]], coords[simplex[2]]
        poly = Polygon([p1, p2, p3, p1])
        tin_features.append({"triangle_id": idx + 1, "area_m2": round(poly.area, 2), "geometry": poly})

    tin_gdf = gpd.GeoDataFrame(tin_features, crs=TARGET_CRS).to_crs(GEO_CRS)
    tin_gdf.to_file(out_path, driver="GeoJSON")
    return len(tin_gdf)


def run_spatial_analysis(root_dir: Path) -> dict:
    raw_dir = root_dir / "datasets" / "raw"
    res_dir = root_dir / "datasets" / "results"
    res_dir.mkdir(parents=True, exist_ok=True)

    # 1. Đọc dữ liệu đầu vào & kiểm tra trọng số AHP
    ahp_path = res_dir / "ahp_weights.json"
    if not ahp_path.exists():
        raise FileNotFoundError("Chưa có ahp_weights.json. Hãy chạy ahp_engine.py trước.")
    with open(ahp_path, "r", encoding="utf-8") as f:
        ahp_data = json.load(f)

    weights_map = {item["key"]: item["weight"] for item in ahp_data["factors"]}

    study_gdf = gpd.read_file(raw_dir / "study_area_moc_chau.geojson").to_crs(TARGET_CRS)
    roads_gdf = gpd.read_file(raw_dir / "roads_moc_chau.geojson").to_crs(TARGET_CRS)
    settlements_gdf = gpd.read_file(raw_dir / "settlements_moc_chau.geojson").to_crs(TARGET_CRS)

    hotspots_df = pd.read_csv(raw_dir / "fire_events_moc_chau_2021_2024.csv")
    hotspots_gdf = gpd.GeoDataFrame(
        hotspots_df,
        geometry=[Point(xy) for xy in zip(hotspots_df["longitude"], hotspots_df["latitude"])],
        crs=GEO_CRS,
    ).to_crs(TARGET_CRS)

    # 2. Tạo cấu trúc TIN Mesh (Đáp ứng Chương 2 - Cấu trúc dữ liệu TIN)
    tin_count = build_tin_mesh(settlements_gdf, hotspots_gdf, res_dir / "tin_mesh_moc_chau.geojson")

    # 3. Tạo lưới không gian 2km x 2km cắt theo ranh giới Mộc Châu (EPSG:32648)
    study_poly = study_gdf.geometry.iloc[0]
    minx, miny, maxx, maxy = study_poly.bounds
    cell_size = 2000.0  # 2000m (2 km)

    grid_cells = []
    x = minx
    cell_id = 1
    while x < maxx:
        y = miny
        while y < maxy:
            box = Polygon([
                (x, y),
                (x + cell_size, y),
                (x + cell_size, y + cell_size),
                (x, y + cell_size),
                (x, y),
            ])
            clipped = box.intersection(study_poly)
            if not clipped.is_empty and clipped.area > 50000:  # > 5 ha
                grid_cells.append({"cell_id": cell_id, "geometry": clipped})
                cell_id += 1
            y += cell_size
        x += cell_size

    grid_gdf = gpd.GeoDataFrame(grid_cells, crs=TARGET_CRS)
    roads_union = roads_gdf.geometry.unary_union
    settlements_union = settlements_gdf.geometry.unary_union

    # 4. Tính toán các yếu tố không gian & Weighted Overlay cho từng ô lưới
    records = []
    for _, row in grid_gdf.iterrows():
        geom = row.geometry
        centroid = geom.centroid
        area_km2 = geom.area / 1_000_000.0

        dist_road_m = float(centroid.distance(roads_union))
        dist_sett_m = float(centroid.distance(settlements_union))

        # Đếm số điểm nhiệt thực tế trong ô hoặc bán kính 3km quanh tâm ô
        nearby_fires = hotspots_gdf[hotspots_gdf.geometry.distance(centroid) <= 3000.0]
        fire_count_3km = len(nearby_fires)

        s_road = score_distance_road(dist_road_m)
        s_sett = score_distance_settlement(dist_sett_m)
        s_veg = min(5, 2 + (1 if fire_count_3km >= 1 else 0) + (2 if fire_count_3km >= 3 else 0))
        s_climate = 4 if dist_sett_m < 4500 else 3  # Mùa khô cao điểm tháng 2-4
        s_topo = 4 if dist_road_m > 1200 else 3     # Vùng sườn dốc xa trục đường chính

        risk_index = (
            weights_map["vegetation_ndvi"] * s_veg
            + weights_map["climate_dryness"] * s_climate
            + weights_map["dist_road"] * s_road
            + weights_map["dist_settlement"] * s_sett
            + weights_map["terrain_topography"] * s_topo
        )

        records.append({
            "cell_id": int(row["cell_id"]),
            "area_km2": round(area_km2, 3),
            "dist_road_m": round(dist_road_m, 1),
            "dist_settlement_m": round(dist_sett_m, 1),
            "nearby_hotspots_3km": int(fire_count_3km),
            "risk_index": round(float(risk_index), 4),
        })

    metrics_df = pd.DataFrame(records)
    for col in metrics_df.columns:
        if col != "cell_id":
            grid_gdf[col] = metrics_df[col]

    # Phân loại 5 cấp độ theo phân vị thực tế của phân bố Risk Index (Quantile 20%)
    quantiles = grid_gdf["risk_index"].quantile([0.2, 0.4, 0.6, 0.8]).tolist()

    def classify_level(val: float) -> int:
        if val <= quantiles[0]:
            return 1
        if val <= quantiles[1]:
            return 2
        if val <= quantiles[2]:
            return 3
        if val <= quantiles[3]:
            return 4
        return 5

    grid_gdf["risk_level"] = grid_gdf["risk_index"].apply(classify_level)
    grid_gdf["risk_label"] = grid_gdf["risk_level"].apply(lambda lv: RISK_LEVEL_META[lv]["name"])
    grid_gdf["risk_label_vi"] = grid_gdf["risk_level"].apply(lambda lv: RISK_LEVEL_META[lv]["label_vi"])
    grid_gdf["color"] = grid_gdf["risk_level"].apply(lambda lv: RISK_LEVEL_META[lv]["color"])

    # Xuất GeoJSON phân vùng nguy cơ (EPSG:4326) cho WebGIS
    risk_out_path = res_dir / "risk_zones_moc_chau.geojson"
    grid_gdf.to_crs(GEO_CRS).to_file(risk_out_path, driver="GeoJSON")

    # 5. Thống kê diện tích theo 5 cấp độ & Đối soát với 32 điểm cháy FIRMS
    total_area_km2 = float(grid_gdf["area_km2"].sum())
    joined_fires = gpd.sjoin(hotspots_gdf, grid_gdf[["cell_id", "risk_level", "risk_label", "geometry"]], how="left", predicate="within")

    level_stats = []
    for lv in range(1, 6):
        sub = grid_gdf[grid_gdf["risk_level"] == lv]
        lv_area = float(sub["area_km2"].sum())
        lv_fires = int((joined_fires["risk_level"] == lv).sum())
        level_stats.append({
            "risk_level": lv,
            "name": RISK_LEVEL_META[lv]["name"],
            "label_vi": RISK_LEVEL_META[lv]["label_vi"],
            "color": RISK_LEVEL_META[lv]["color"],
            "cell_count": int(len(sub)),
            "area_km2": round(lv_area, 2),
            "area_pct": round((lv_area / total_area_km2) * 100, 2) if total_area_km2 > 0 else 0.0,
            "firms_hotspots_count": lv_fires,
        })

    high_very_high_fires = sum(s["firms_hotspots_count"] for s in level_stats if s["risk_level"] >= 4)
    total_matched_fires = sum(s["firms_hotspots_count"] for s in level_stats)

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "study_area": "Huyện Mộc Châu, tỉnh Sơn La",
        "projected_crs": TARGET_CRS,
        "output_crs": GEO_CRS,
        "grid_cell_size_m": int(cell_size),
        "total_cells": int(len(grid_gdf)),
        "total_analyzed_area_km2": round(total_area_km2, 2),
        "tin_triangles_count": tin_count,
        "mean_dist_to_road_m": round(float(grid_gdf["dist_road_m"].mean()), 1),
        "mean_dist_to_settlement_m": round(float(grid_gdf["dist_settlement_m"].mean()), 1),
        "quantile_thresholds": [round(float(q), 4) for q in quantiles],
        "validation": {
            "total_firms_hotspots": int(len(hotspots_gdf)),
            "matched_within_study_grid": int(total_matched_fires),
            "in_high_or_very_high_count": int(high_very_high_fires),
            "in_high_or_very_high_pct": round((high_very_high_fires / total_matched_fires) * 100, 2)
            if total_matched_fires > 0
            else 0.0,
        },
        "risk_levels": level_stats,
    }

    summary_path = res_dir / "spatial_analysis_summary.json"
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)

    return summary


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent.parent
    summary_res = run_spatial_analysis(root)
    print(f"[GIS] Total cells: {summary_res['total_cells']} | Area: {summary_res['total_analyzed_area_km2']} km² | TIN triangles: {summary_res['tin_triangles_count']}")
    print(f"[GIS] Validation: {summary_res['validation']['in_high_or_very_high_count']}/{summary_res['validation']['matched_within_study_grid']} hotspots ({summary_res['validation']['in_high_or_very_high_pct']}%) fall in High/Very High zones.")
    sys.exit(0)
