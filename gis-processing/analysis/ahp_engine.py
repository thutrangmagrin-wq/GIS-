#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Module: ahp_engine.py
Dự án: WILDFIRE INTELLIGENCE - GIS Processing Layer
Chức năng: Tính toán trọng số đa tiêu chí theo phương pháp AHP (Saaty, 1980)
           và kiểm tra tỷ số nhất quán (Consistency Ratio - CR < 0.10).
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
import numpy as np

# Bảng chỉ số ngẫu nhiên Saaty (Random Index - RI) theo kích thước ma trận n
SAATY_RI = {
    1: 0.00,
    2: 0.00,
    3: 0.58,
    4: 0.90,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
}

# 5 tiêu chí cốt lõi trong mô hình phân tích nguy cơ cháy rừng Mộc Châu
DEFAULT_FACTORS = [
    {
        "key": "vegetation_ndvi",
        "name": "Thảm thực vật & Độ khô (NDVI / Land Cover)",
        "description": "Phản ánh mức độ khô kiệt vật liệu cháy mùa khô từ Sentinel-2 L2A & ESA WorldCover",
    },
    {
        "key": "climate_dryness",
        "name": "Khí tượng mùa khô (Nhiệt độ & VPD)",
        "description": "Tác động của nhiệt độ cực đại, độ ẩm thấp (<50%) và gió phơn Tây Nam",
    },
    {
        "key": "dist_road",
        "name": "Khoảng cách đến Đường giao thông",
        "description": "Mức độ tiếp cận của con người dọc Quốc lộ 6, QL43, ĐT104 và đường lâm nghiệp",
    },
    {
        "key": "dist_settlement",
        "name": "Khoảng cách đến Khu dân cư",
        "description": "Hoạt động đốt nương làm rẫy và sinh hoạt gần các điểm dân cư, bản làng",
    },
    {
        "key": "terrain_topography",
        "name": "Địa hình & Độ dốc (DEM / TIN)",
        "description": "Ảnh hưởng của độ dốc và cao độ đến tốc độ lan truyền đám cháy",
    },
]

# Ma trận so sánh cặp Saaty (5x5) dựa trên cơ sở chuyên gia lâm nghiệp Tây Bắc:
# Thứ tự ưu tiên: Thực bì/NDVI > Khí hậu khô > Khoảng cách đường > Khoảng cách dân cư > Địa hình
DEFAULT_PAIRWISE_MATRIX = [
    [1.0,   2.0,   3.0,   4.0,   5.0],    # vegetation_ndvi
    [0.5,   1.0,   2.0,   3.0,   4.0],    # climate_dryness
    [1/3,   0.5,   1.0,   2.0,   3.0],    # dist_road
    [0.25,  1/3,   0.5,   1.0,   2.0],    # dist_settlement
    [0.2,   0.25,  1/3,   0.5,   1.0],    # terrain_topography
]


def compute_ahp(matrix: list[list[float]], factors: list[dict]) -> dict:
    """Tính vector trọng số AHP, lambda_max, CI và kiểm định CR < 0.10."""
    A = np.array(matrix, dtype=np.float64)
    n = A.shape[0]
    if A.shape != (n, n) or n != len(factors):
        raise ValueError("Ma trận so sánh cặp phải là ma trận vuông khớp số lượng tiêu chí.")

    # Bước 1: Chuẩn hóa theo tổng từng cột
    col_sums = A.sum(axis=0)
    normalized_matrix = A / col_sums

    # Bước 2: Vector trọng số ưu tiên (trung bình theo hàng)
    weights = normalized_matrix.mean(axis=1)

    # Bước 3: Tính trị riêng cực đại (lambda_max)
    weighted_sum = A @ weights
    lambda_max = float(np.mean(weighted_sum / weights))

    # Bước 4: Chỉ số nhất quán (CI) và Tỷ số nhất quán (CR)
    ci = (lambda_max - n) / (n - 1) if n > 1 else 0.0
    ri = SAATY_RI.get(n, 1.45)
    cr = ci / ri if ri > 0 else 0.0

    is_consistent = bool(cr < 0.10)
    if not is_consistent:
        raise ValueError(f"Ma trận AHP không đạt tính nhất quán: CR = {cr:.4f} (>= 0.10)")

    factor_results = []
    for idx, f in enumerate(factors):
        factor_results.append({
            "key": f["key"],
            "name": f["name"],
            "description": f["description"],
            "weight": round(float(weights[idx]), 6),
            "weight_pct": round(float(weights[idx] * 100), 2),
        })

    return {
        "method": "AHP (Saaty Analytic Hierarchy Process)",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "criteria_count": n,
        "lambda_max": round(lambda_max, 6),
        "consistency_index_ci": round(float(ci), 6),
        "random_index_ri": ri,
        "consistency_ratio_cr": round(float(cr), 6),
        "is_consistent": is_consistent,
        "pairwise_matrix": [[round(float(val), 4) for val in row] for row in A],
        "factors": factor_results,
    }


if __name__ == "__main__":
    root_dir = Path(__file__).resolve().parent.parent.parent
    out_path = root_dir / "datasets" / "results" / "ahp_weights.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    result = compute_ahp(DEFAULT_PAIRWISE_MATRIX, DEFAULT_FACTORS)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print(f"[AHP] Lambda_max = {result['lambda_max']} | CI = {result['consistency_index_ci']} | CR = {result['consistency_ratio_cr']} (< 0.10: {result['is_consistent']})")
    for item in result["factors"]:
        print(f"  - {item['key']}: {item['weight']} ({item['weight_pct']}%)")
    print(f"[AHP] Saved -> {out_path}")
    sys.exit(0)
