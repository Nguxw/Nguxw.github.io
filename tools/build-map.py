#!/usr/bin/env python3
"""Builds assets/china-map.js, the province outlines drawn behind the homepage story.

Source  DataV.GeoAtlas province boundaries (https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json),
        downloaded by hand: python3 tools/build-map.py <100000_full.json>
Output  window.CHINA_MAP with SVG path data in a 1000-unit-wide Albers projection, the South China Sea
        islands and the dashed line in an inset box, and the projected positions of the story's cities.
The page reads the file with a plain <script> tag, so it works from file:// as well.
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "china-map.js"

# Albers equal-area conic, the usual choice for maps of China.
LON0, LAT1, LAT2, LAT0 = 105.0, 25.0, 47.0, 0.0
_n = (math.sin(math.radians(LAT1)) + math.sin(math.radians(LAT2))) / 2
_c = math.cos(math.radians(LAT1)) ** 2 + 2 * _n * math.sin(math.radians(LAT1))
_rho0 = math.sqrt(_c - 2 * _n * math.sin(math.radians(LAT0))) / _n


def albers(lon, lat):
    rho = math.sqrt(_c - 2 * _n * math.sin(math.radians(lat))) / _n
    theta = _n * math.radians(lon - LON0)
    return rho * math.sin(theta), -(_rho0 - rho * math.cos(theta))  # y grows downward


CITIES = {
    "nanjing": (118.7969, 32.0603),
    "shenzhen": (114.0579, 22.5431),
    "hangzhou": (120.1551, 30.2741),
    "shanghai": (121.4737, 31.2304),
}
SOUTH_LIMIT = 17.5  # polygons wholly south of this latitude go to the inset
INSET_BOX = (106.0, 124.0, 3.0, 24.5)  # lon min, lon max, lat min, lat max
INSET_IDS = {"440000", "450000", "460000", "350000", "710000", "530000", "810000", "820000", "100000_JD"}


def rings_of(geometry):
    coords = geometry["coordinates"]
    polygons = coords if geometry["type"] == "MultiPolygon" else [coords]
    return polygons


def simplify(points, tolerance):
    """Douglas-Peucker on a closed ring of projected points."""
    if len(points) < 4:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    t2 = tolerance * tolerance
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        length2 = dx * dx + dy * dy
        best, index = -1.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            if length2 == 0:
                d2 = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length2))
                d2 = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2
            if d2 > best:
                best, index = d2, i
        if best > t2:
            keep[index] = True
            stack.append((a, index))
            stack.append((index, b))
    return [p for p, k in zip(points, keep) if k]


def area(points):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(points, points[1:] + points[:1]))) / 2


def path(rings):
    parts = []
    for ring in rings:
        if len(ring) < 3:
            continue
        x0, y0 = ring[0]
        out = [f"M{x0:.1f} {y0:.1f}l"]
        px, py = round(x0, 1), round(y0, 1)
        steps = []
        for x, y in ring[1:]:
            rx, ry = round(x, 1), round(y, 1)
            dx, dy = round(rx - px, 1), round(ry - py, 1)
            if dx == 0 and dy == 0:
                continue
            steps.append(f"{dx:g} {dy:g}")
            px, py = rx, ry
        if len(steps) < 2:
            continue
        parts.append(out[0] + " ".join(steps) + "z")
    return "".join(parts)


def main(source):
    data = json.loads(Path(source).read_text("utf8"))
    features = data["features"]

    # Main map: project, drop the far-south islands and tiny specks, then fit to 1000 units wide.
    main_rings = {}
    for feature in features:
        pid = str(feature["properties"]["adcode"])
        if pid == "100000_JD":
            continue
        kept = []
        for polygon in rings_of(feature["geometry"]):
            if all(lat < SOUTH_LIMIT for lon, lat in polygon[0]):
                continue
            kept.append([[albers(lon, lat) for lon, lat in ring] for ring in polygon])
        main_rings[pid] = (feature["properties"]["name"], kept)

    xs = [x for _, polys in main_rings.values() for poly in polys for ring in poly for x, _ in ring]
    ys = [y for _, polys in main_rings.values() for poly in polys for ring in poly for _, y in ring]
    min_x, max_x, min_y, max_y = min(xs), max(xs), min(ys), max(ys)
    scale = 1000 / (max_x - min_x)
    fit = lambda p: ((p[0] - min_x) * scale, (p[1] - min_y) * scale)
    height = (max_y - min_y) * scale

    provinces = []
    for pid, (name, polys) in main_rings.items():
        rings = []
        biggest = max((area([fit(p) for p in poly[0]]) for poly in polys), default=0)
        for poly in polys:
            outer = [fit(p) for p in poly[0]]
            a = area(outer)
            if a < 2.5 and a < biggest:
                continue
            for ring in poly:
                rings.append(simplify([fit(p) for p in ring], 0.9))
        provinces.append({"id": pid, "name": name, "d": path(rings)})

    # Inset: the South China Sea at its own scale, placed in the sea to the lower right.
    lon_a, lon_b, lat_a, lat_b = INSET_BOX
    corners = [albers(lon, lat) for lon in (lon_a, lon_b) for lat in (lat_a, lat_b)]
    ix0, ix1 = min(c[0] for c in corners), max(c[0] for c in corners)
    iy0, iy1 = min(c[1] for c in corners), max(c[1] for c in corners)
    inset_w = 128.0
    inset_scale = inset_w / (ix1 - ix0)
    inset_h = (iy1 - iy0) * inset_scale
    inset_x, inset_y = 1000 - inset_w - 6, height - inset_h + 40
    place = lambda p: (inset_x + (p[0] - ix0) * inset_scale, inset_y + (p[1] - iy0) * inset_scale)
    inset_paths, dash = [], ""
    for feature in features:
        pid = str(feature["properties"]["adcode"])
        if pid not in INSET_IDS:
            continue
        rings = []
        for polygon in rings_of(feature["geometry"]):
            for ring in polygon:
                if not any(lon_a - 2 <= lon <= lon_b + 2 and lat_a - 2 <= lat <= lat_b + 2 for lon, lat in ring):
                    continue
                rings.append(simplify([place(albers(lon, lat)) for lon, lat in ring], 0.35))
        d = path(rings)
        if pid == "100000_JD":
            dash = d
        elif d:
            inset_paths.append(d)

    cities = {key: [round(v, 1) for v in fit(albers(*lonlat))] for key, lonlat in CITIES.items()}
    payload = {
        "width": 1000,
        "height": round(inset_y + inset_h, 1),
        "provinces": provinces,
        "inset": {"x": round(inset_x, 1), "y": round(inset_y, 1), "w": inset_w, "h": round(inset_h, 1), "d": inset_paths, "dash": dash},
        "cities": cities,
    }
    header = ("/* Generated by tools/build-map.py from DataV.GeoAtlas province boundaries (100000_full.json).\n"
              "   Albers projection (lon 105, parallels 25/47), 1000 units wide; South China Sea in the inset. */\n")
    OUT.write_text(header + "window.CHINA_MAP = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n", "utf8")
    print(f"wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB, height {payload['height']}, cities {cities}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 tools/build-map.py <100000_full.json>")
    main(sys.argv[1])
