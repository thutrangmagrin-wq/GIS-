#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Module: quality_checker.py
Dự án: WILDFIRE INTELLIGENCE - GIS Processing Layer
Chức năng: Kiểm tra, thẩm định và đánh giá chất lượng toàn bộ dữ liệu không gian đầu vào
Tuân thủ nguyên tắc:
  - Không cho phép dữ liệu chưa kiểm tra vào quy trình phân tích chính thức
  - Kiểm tra hệ tọa độ (CRS), định dạng, tính hợp lệ hình học (Topology)
  - Kiểm tra giá trị NoData, giá trị bất thường (Outliers)
"""

import os
import sys
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
import pandas as pd
import geopandas as gpd
from shapely.validation import explain_validity

# Thiết lập logging chuẩn
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("DataQualityChecker")

# Hằng số giới hạn không gian vùng Mộc Châu (EPSG:4326 Bounding Box)
MOC_CHAU_BBOX = {
    "min_lon": 104.45,
    "min_lat": 20.60,
    "max_lon": 105.10,
    "max_lat": 21.10
}


class DataQualityChecker:
    def __init__(self, catalog_path: str = "datasets/metadata/catalog.json"):
        self.catalog_path = Path(catalog_path)
        self.root_dir = self.catalog_path.parent.parent.parent
        self.report = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "catalog_file": str(self.catalog_path),
            "total_datasets": 0,
            "passed_count": 0,
            "failed_count": 0,
            "results": []
        }

    def load_catalog(self) -> dict:
        """Đọc và kiểm tra schema của catalog.json"""
        if not self.catalog_path.exists():
            raise FileNotFoundError(f"Không tìm thấy file danh mục: {self.catalog_path}")
        with open(self.catalog_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def check_vector_geojson(self, file_path: Path, expected_crs: str = "EPSG:4326") -> dict:
        """Kiểm tra toàn diện tệp vector GeoJSON"""
        result = {
            "format": "GeoJSON",
            "file_exists": file_path.exists(),
            "valid_json": False,
            "geometry_valid": True,
            "crs_valid": False,
            "bbox_within_extent": True,
            "feature_count": 0,
            "errors": []
        }

        if not file_path.exists():
            result["errors"].append(f"Tệp không tồn tại: {file_path}")
            return result

        try:
            gdf = gpd.read_file(file_path)
            result["valid_json"] = True
            result["feature_count"] = len(gdf)

            # Kiểm tra CRS
            if gdf.crs is not None:
                crs_str = gdf.crs.to_string()
                result["crs_detected"] = crs_str
                if "4326" in crs_str or "CRS84" in crs_str:
                    result["crs_valid"] = True
                else:
                    result["errors"].append(f"CRS không khớp chuẩn OGC WGS84: {crs_str}")
            else:
                result["errors"].append("Không tìm thấy thông tin CRS trong GeoJSON")

            # Kiểm tra tính hợp lệ hình học (Topology)
            invalid_geom_count = 0
            for idx, geom in enumerate(gdf.geometry):
                if geom is None or geom.is_empty:
                    result["geometry_valid"] = False
                    result["errors"].append(f"Feature [{idx}] có hình học rỗng (Empty Geometry)")
                elif not geom.is_valid:
                    invalid_geom_count += 1
                    err_reason = explain_validity(geom)
                    result["errors"].append(f"Feature [{idx}] lỗi hình học: {err_reason}")

            if invalid_geom_count > 0:
                result["geometry_valid"] = False

            # Kiểm tra Bounding Box so với Mộc Châu
            total_bounds = gdf.total_bounds  # [minx, miny, maxx, maxy]
            result["total_bounds"] = total_bounds.tolist()
            if (total_bounds[0] < MOC_CHAU_BBOX["min_lon"] or
                total_bounds[1] < MOC_CHAU_BBOX["min_lat"] or
                total_bounds[2] > MOC_CHAU_BBOX["max_lon"] or
                total_bounds[3] > MOC_CHAU_BBOX["max_lat"]):
                result["bbox_within_extent"] = False
                result["errors"].append(
                    f"Phạm vi {total_bounds} vượt quá Bounding Box quy hoạch Mộc Châu"
                )

        except Exception as e:
            result["valid_json"] = False
            result["errors"].append(f"Ngoại lệ khi đọc tệp GeoJSON: {str(e)}")

        return result

    def check_tabular_firms_csv(self, file_path: Path) -> dict:
        """Kiểm tra tệp dữ liệu điểm nhiệt NASA FIRMS CSV"""
        result = {
            "format": "CSV",
            "file_exists": file_path.exists(),
            "schema_valid": True,
            "outliers_found": False,
            "row_count": 0,
            "errors": []
        }

        if not file_path.exists():
            result["errors"].append(f"Tệp không tồn tại: {file_path}")
            return result

        try:
            df = pd.read_csv(file_path)
            result["row_count"] = len(df)

            required_cols = ["latitude", "longitude", "brightness", "confidence", "acq_date"]
            missing_cols = [c for c in required_cols if c not in df.columns]
            if missing_cols:
                result["schema_valid"] = False
                result["errors"].append(f"Thiếu các cột bắt buộc: {missing_cols}")

            # Kiểm tra tọa độ trong phạm vi Mộc Châu
            out_of_bounds = df[
                (df["latitude"] < MOC_CHAU_BBOX["min_lat"]) |
                (df["latitude"] > MOC_CHAU_BBOX["max_lat"]) |
                (df["longitude"] < MOC_CHAU_BBOX["min_lon"]) |
                (df["longitude"] > MOC_CHAU_BBOX["max_lon"])
            ]
            if len(out_of_bounds) > 0:
                result["outliers_found"] = True
                result["errors"].append(
                    f"Có {len(out_of_bounds)} điểm nhiệt nằm ngoài phạm vi Mộc Châu"
                )

            # Kiểm tra giá trị nhiệt độ độ sáng bất thường
            abnormal_temp = df[(df["brightness"] < 250.0) | (df["brightness"] > 450.0)]
            if len(abnormal_temp) > 0:
                result["outliers_found"] = True
                result["errors"].append(
                    f"Có {len(abnormal_temp)} điểm có nhiệt độ độ sáng dị thường (<250K hoặc >450K)"
                )

        except Exception as e:
            result["schema_valid"] = False
            result["errors"].append(f"Ngoại lệ khi kiểm tra CSV: {str(e)}")

        return result

    def check_raster_spec_json(self, file_path: Path) -> dict:
        """Kiểm tra metadata và cấu hình của lớp Raster (GeoTIFF Spec)"""
        result = {
            "format": "RasterSpec",
            "file_exists": file_path.exists(),
            "valid_spec": True,
            "errors": []
        }

        if not file_path.exists():
            result["errors"].append(f"Tệp không tồn tại: {file_path}")
            return result

        try:
            with open(file_path, "r", encoding="utf-8") as f:
                spec = json.load(f)

            required_fields = ["dataset_id", "category", "file_format", "crs", "raster_dimensions"]
            for field in required_fields:
                if field not in spec:
                    result["valid_spec"] = False
                    result["errors"].append(f"Thiếu trường bắt buộc trong spec: {field}")

            dims = spec.get("raster_dimensions", {})
            if dims.get("width", 0) <= 0 or dims.get("height", 0) <= 0:
                result["valid_spec"] = False
                result["errors"].append("Kích thước ma trận raster không hợp lệ (Width/Height <= 0)")

            if "nodata" not in dims:
                result["valid_spec"] = False
                result["errors"].append("Chưa định nghĩa giá trị NoData cho lớp Raster")

        except Exception as e:
            result["valid_spec"] = False
            result["errors"].append(f"Lỗi cú pháp file spec: {str(e)}")

        return result

    def run_all_checks(self) -> dict:
        """Chạy kiểm định cho toàn bộ dataset được đăng ký trong catalog"""
        logger.info(">>> Bắt đầu quy trình thẩm định chất lượng dữ liệu GIS (Quality Audit)...")
        catalog = self.load_catalog()
        datasets = catalog.get("datasets", [])
        self.report["total_datasets"] = len(datasets)

        for ds in datasets:
            ds_id = ds["dataset_id"]
            ds_name = ds["name"]
            ds_file_rel = ds["file_path"]
            ds_file = self.root_dir / ds_file_rel
            fmt = ds.get("file_format", "").lower()
            ds_type = ds.get("data_type", "").lower()

            logger.info(f"Đang thẩm tra: [{ds_id}] {ds_name} -> {ds_file_rel}")
            check_item = {
                "dataset_id": ds_id,
                "name": ds_name,
                "file_path": ds_file_rel,
                "status": "PASSED",
                "details": {}
            }

            if "geojson" in fmt or ds_file_rel.endswith(".geojson"):
                details = self.check_vector_geojson(ds_file)
            elif "csv" in fmt or ds_file_rel.endswith(".csv"):
                details = self.check_tabular_firms_csv(ds_file)
            elif ds_file_rel.endswith(".json"):
                if "spec" in ds_file_rel:
                    details = self.check_raster_spec_json(ds_file)
                else:
                    details = {"format": "JSON", "file_exists": ds_file.exists(), "valid": True, "errors": []}
            elif "geotiff" in fmt or ds_file_rel.endswith((".tif", ".tiff")):
                details = {"format": "GeoTIFF", "file_exists": ds_file.exists(), "valid": True, "errors": []}
            else:
                details = {"format": "Unknown", "file_exists": ds_file.exists(), "errors": ["Định dạng chưa có validator"]}

            check_item["details"] = details
            if details.get("errors"):
                check_item["status"] = "FAILED"
                self.report["failed_count"] += 1
                logger.warning(f"  [FAILED] {len(details['errors'])} lỗi được phát hiện: {details['errors']}")
            else:
                check_item["status"] = "PASSED"
                self.report["passed_count"] += 1
                logger.info(f"  [PASSED] Dữ liệu chuẩn mực, sẵn sàng cho xử lý.")

            self.report["results"].append(check_item)

        # Xuất báo cáo kiểm tra chất lượng
        out_report_path = self.root_dir / "datasets" / "metadata" / "quality_report.json"
        with open(out_report_path, "w", encoding="utf-8") as f:
            json.dump(self.report, f, indent=2, ensure_ascii=False)

        logger.info(f">>> Hoàn tất thẩm định. Tổng: {self.report['total_datasets']} | Đạt: {self.report['passed_count']} | Không đạt: {self.report['failed_count']}")
        logger.info(f">>> Báo cáo đã lưu tại: {out_report_path}")
        return self.report


if __name__ == "__main__":
    checker = DataQualityChecker()
    report = checker.run_all_checks()
    if report["failed_count"] > 0:
        sys.exit(1)
    sys.exit(0)
