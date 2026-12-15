-- ============================================================================
-- WILDFIRE INTELLIGENCE - PostgreSQL + PostGIS Spatial Database Schema
-- Khu vực nghiên cứu: Huyện Mộc Châu, tỉnh Sơn La (EPSG:4326 & EPSG:32648)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Quản lý người dùng & Phân quyền (RBAC)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'analyst', 'viewer')),
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Khu vực nghiên cứu (Polygon Geometry)
CREATE TABLE IF NOT EXISTS study_areas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    province VARCHAR(100) NOT NULL,
    description TEXT,
    crs_native VARCHAR(32) NOT NULL DEFAULT 'EPSG:3405',
    area_km2 DOUBLE PRECISION NOT NULL,
    forest_area_ha DOUBLE PRECISION,
    boundary GEOMETRY(MultiPolygon, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_areas_boundary_gist
    ON study_areas USING GIST (boundary);

-- 3. Quản lý nguồn dữ liệu không gian (Data Catalog)
CREATE TABLE IF NOT EXISTS datasets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dataset_code VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    source VARCHAR(180) NOT NULL,
    category VARCHAR(40) NOT NULL CHECK (
        category IN ('boundary', 'terrain', 'vegetation', 'climate', 'infrastructure', 'fire_history')
    ),
    data_type VARCHAR(40) NOT NULL,
    file_format VARCHAR(32) NOT NULL,
    crs VARCHAR(32) NOT NULL,
    spatial_resolution VARCHAR(64),
    collection_date VARCHAR(64),
    processing_status VARCHAR(32) NOT NULL DEFAULT 'raw',
    file_path TEXT NOT NULL,
    license VARCHAR(120),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Lớp dữ liệu bản đồ (Map Layers)
CREATE TABLE IF NOT EXISTS map_layers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(160) NOT NULL,
    description TEXT,
    layer_type VARCHAR(32) NOT NULL CHECK (layer_type IN ('vector', 'raster', 'heatmap', 'tin')),
    dataset_id UUID REFERENCES datasets(id) ON DELETE CASCADE,
    study_area_id UUID REFERENCES study_areas(id) ON DELETE CASCADE,
    style_config JSONB DEFAULT '{}'::jsonb,
    visibility BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hạ tầng giao thông & Điểm dân cư (Vector LineString & Point)
CREATE TABLE IF NOT EXISTS road_networks (
    id SERIAL PRIMARY KEY,
    osm_id BIGINT UNIQUE,
    name VARCHAR(150),
    highway VARCHAR(40),
    surface VARCHAR(40),
    study_area_id UUID REFERENCES study_areas(id) ON DELETE CASCADE,
    geom GEOMETRY(LineString, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_road_networks_geom_gist
    ON road_networks USING GIST (geom);

CREATE TABLE IF NOT EXISTS settlements (
    id SERIAL PRIMARY KEY,
    osm_id BIGINT UNIQUE,
    name VARCHAR(150) NOT NULL,
    place VARCHAR(40),
    population INTEGER DEFAULT 0,
    buffer_risk_m INTEGER DEFAULT 500,
    study_area_id UUID REFERENCES study_areas(id) ON DELETE CASCADE,
    geom GEOMETRY(Point, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_settlements_geom_gist
    ON settlements USING GIST (geom);

-- 6. Điểm nhiệt cháy rừng lịch sử (NASA FIRMS VIIRS / MODIS)
CREATE TABLE IF NOT EXISTS fire_events (
    id SERIAL PRIMARY KEY,
    source VARCHAR(64) NOT NULL DEFAULT 'NASA_FIRMS_VIIRS',
    satellite VARCHAR(16),
    instrument VARCHAR(24),
    acq_date DATE NOT NULL,
    acq_time VARCHAR(8),
    brightness DOUBLE PRECISION NOT NULL,
    bright_t31 DOUBLE PRECISION,
    frp DOUBLE PRECISION NOT NULL,
    confidence VARCHAR(24) NOT NULL,
    study_area_id UUID REFERENCES study_areas(id) ON DELETE SET NULL,
    geom GEOMETRY(Point, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fire_events_geom_gist
    ON fire_events USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_fire_events_acq_date
    ON fire_events (acq_date);

-- 7. Mô hình phân tích AHP & Tác vụ xử lý bất đồng bộ
CREATE TABLE IF NOT EXISTS analysis_models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(180) NOT NULL,
    method VARCHAR(64) NOT NULL DEFAULT 'AHP_WEIGHTED_OVERLAY',
    description TEXT,
    consistency_ratio DOUBLE PRECISION CHECK (consistency_ratio < 0.10),
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(24) NOT NULL DEFAULT 'active',
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analysis_factors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id UUID NOT NULL REFERENCES analysis_models(id) ON DELETE CASCADE,
    factor_name VARCHAR(64) NOT NULL,
    dataset_id UUID REFERENCES datasets(id) ON DELETE SET NULL,
    weight DOUBLE PRECISION NOT NULL CHECK (weight >= 0 AND weight <= 1),
    normalization_method VARCHAR(64) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS analysis_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id UUID NOT NULL REFERENCES analysis_models(id) ON DELETE CASCADE,
    study_area_id UUID NOT NULL REFERENCES study_areas(id) ON DELETE CASCADE,
    status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error_message TEXT
);

-- 8. Kết quả phân vùng nguy cơ & Thống kê diện tích
CREATE TABLE IF NOT EXISTS risk_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
    study_area_id UUID NOT NULL REFERENCES study_areas(id) ON DELETE CASCADE,
    result_layer_path TEXT NOT NULL,
    classification_method VARCHAR(64) NOT NULL DEFAULT '5_LEVEL_NATURAL_BREAKS',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS risk_statistics (
    id SERIAL PRIMARY KEY,
    result_id UUID NOT NULL REFERENCES risk_results(id) ON DELETE CASCADE,
    risk_level INTEGER NOT NULL CHECK (risk_level BETWEEN 1 AND 5),
    level_name VARCHAR(40) NOT NULL,
    area_km2 DOUBLE PRECISION NOT NULL,
    percentage DOUBLE PRECISION NOT NULL
);

-- 9. Nhật ký hệ thống (Audit Logs)
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(64) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
