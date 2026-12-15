-- ============================================================================
-- Seed Data & Spatial Query Examples for Moc Chau Study Area (PostGIS)
-- ============================================================================

INSERT INTO users (full_name, email, password_hash, role)
VALUES
    ('Administrator GIS', 'admin@wildfire-gis.vn', '$2b$12$example_hash_admin', 'admin'),
    ('Chuyên viên Phân tích GIS', 'analyst@wildfire-gis.vn', '$2b$12$example_hash_analyst', 'analyst')
ON CONFLICT (email) DO NOTHING;

-- Ví dụ truy vấn không gian PostGIS (Spatial Query):
-- 1. Tìm tất cả điểm cháy VIIRS nằm trong bán kính 2km quanh Quốc lộ 6 (chuyển hệ mét EPSG:32648)
/*
SELECT f.id, f.acq_date, f.frp, f.confidence,
       ROUND(ST_Distance(ST_Transform(f.geom, 32648), ST_Transform(r.geom, 32648))::numeric, 1) AS dist_to_ql6_m
FROM fire_events f
JOIN road_networks r ON r.name = 'Quốc lộ 6'
WHERE ST_DWithin(ST_Transform(f.geom, 32648), ST_Transform(r.geom, 32648), 2000)
ORDER BY f.frp DESC;
*/
