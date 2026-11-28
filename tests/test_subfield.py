import numpy as np

from cropews.subfield import anomaly_zones, downsample, mask_quality, zone_cells


def _field(h=20, w=20):
    scl = np.full((h, w), 4)
    interior = np.zeros((h, w), bool)
    interior[2:-2, 2:-2] = True
    ndvi = np.full((h, w), 0.6)
    return ndvi, scl, interior


def test_zones_find_contiguous_low_patch() -> None:
    ndvi, scl, interior = _field()
    ndvi[5:9, 5:9] = 0.2  # 4x4 patch well below the field median
    zones = anomaly_zones(ndvi, scl, interior)
    assert len(zones) == 1
    assert zones[0]["pixels"] == 16
    assert zones[0]["area_ha"] == 0.64
    assert zones[0]["mean_delta"] > 0.15


def test_zones_ignore_tiny_and_edge_patches() -> None:
    ndvi, scl, interior = _field()
    ndvi[5, 5] = 0.1  # below min_px
    ndvi[0, 0] = 0.1  # outside interior
    assert anomaly_zones(ndvi, scl, interior) == []


def test_zones_ignore_clouded_pixels() -> None:
    ndvi, scl, interior = _field()
    ndvi[5:9, 5:9] = 0.2
    scl[5:9, 5:9] = 8  # cloud
    assert anomaly_zones(ndvi, scl, interior) == []


def test_mask_quality_flags_unstable_view() -> None:
    ndvi, scl, interior = _field()
    scl[:, :10] = 3  # cloud shadow over half the view
    q = mask_quality(scl, interior)
    assert q["unstable"] is False or q["cloud_shadow"] > 0
    scl[:] = 8
    assert mask_quality(scl, interior)["unstable"] is True


def test_downsample_and_zone_cells() -> None:
    ndvi, _, interior = _field(56, 56)
    grid = downsample(ndvi, interior, max_size=28)
    assert grid.shape == (28, 28)
    cells = zone_cells({"row": 8, "col": 8, "height": 8, "width": 8}, (56, 56), (28, 28))
    assert (4, 4) in [tuple(c) for c in cells]


def test_assessment_requires_clear_coverage_and_enough_finite_pixels() -> None:
    from cropews.subfield import assess_patches

    ndvi, scl, interior = _field()
    assert assess_patches(ndvi, scl, interior)["status"] == "none_detected"
    ndvi[5:9, 5:9] = 0.2
    assert assess_patches(ndvi, scl, interior)["status"] == "detected"
    scl[:, :10] = 8
    assert assess_patches(ndvi, scl, interior)["status"] == "insufficient"
    scl[:] = 0
    assert assess_patches(ndvi, scl, interior)["status"] == "insufficient"
    scl[:] = 4
    ndvi[:] = np.nan
    ndvi[3, 3] = 0.4
    assert assess_patches(ndvi, scl, interior)["status"] == "insufficient"
    assert assess_patches(*_field(6, 6))["status"] == "insufficient"


def test_assessment_clear_coverage_boundary_includes_missing_pixels() -> None:
    from cropews.subfield import assess_patches

    ndvi = np.full((10, 10), 0.5)
    scl = np.full((10, 10), 4)
    inside = np.ones((10, 10), dtype=bool)
    scl.flat[:20] = 0
    assert assess_patches(ndvi, scl, inside)["status"] == "none_detected"
    scl.flat[20] = 3
    assert assess_patches(ndvi, scl, inside)["status"] == "insufficient"


def test_field_grid_preserves_georeferencing(monkeypatch):
    from datetime import datetime
    from types import SimpleNamespace

    from cropews.subfield import field_subfield

    ndvi, scl, interior = _field(56, 60)
    georef = {"epsg": 32632, "transform": [20, 0, 400000, 0, -20, 5700000]}
    monkeypatch.setattr(
        "cropews.data.sentinel2.field_index_map",
        lambda *args: {"ndvi": ndvi, "scl": scl, "interior": interior, "georef": georef},
    )
    result = field_subfield(None, None, SimpleNamespace(datetime=datetime(2026, 11, 24)))
    assert result["georef"] == {**georef, "step_r": 2, "step_c": 3}
    assert result["grid"]["h"] == 28
    assert result["grid"]["w"] == 20
