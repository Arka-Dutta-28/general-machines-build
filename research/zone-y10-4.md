# T1 · ย.10-4 boundary trace

[Download the GeoJSON](../public/zone-y10-4.geojson). It is one GeoJSON Feature with a closed, counterclockwise Polygon in WGS84 longitude/latitude order. It represents the ย.10-4 subzone in the **2013** Bangkok Comprehensive Plan. The boundary is a map trace for the drawn-plot warning. Road edges and some joins use the approximations below, so the warning has map-level accuracy near the line.

## Boundary segments

The sequence below goes clockwise from the canal at the university campus. The GeoJSON exterior ring uses counterclockwise winding. The land-use annex gives the boundary on **printed p. 71, PDF p. 173**. The coloured statutory land-use map and BMA’s Watthana sheet show the same subzone. [Land-use annex, p. 71][annex] · [Statutory land-use map, PDF p. 101][map] · [Watthana sheet 1039, p. 1][sheet]

| Segment | Definition and trace | Source |
| --- | --- | --- |
| North, campus to Soi 49 | South bank of Khlong Saen Saep. Followed the mapped canal bends, placing the bank 10 m south of the centreline as a map-scale proxy. Joined the extended west-side alignment of Soi 49 to the bank across the short gap at its mapped northern end. | [Land-use annex, p. 71][annex] · [Canal reference east of the campus](https://www.openstreetmap.org/way/836466771) · [Canal reference west of Soi 49](https://www.openstreetmap.org/way/156591242) |
| East, Soi 49 north of the Kh 41 alignment | West side of Soi Sukhumvit 49, from the canal to the junction with Soi 49/11. Used 4 m west of the mapped centreline up to the widening transition. | [Land-use annex, p. 71][annex] · [Soi 49 geometry](https://www.openstreetmap.org/way/156261451) |
| East, Kh 41 (ข ๔๑) | West side along Soi 49 from 49/11 to 49/4, then south side along Soi 49/4 and its connection to Thong Lo (currently also mapped as Thong Lo 13 at that end). Used an 8 m offset toward the zone, half the 16 m planned right-of-way, assuming symmetric widening. Soi 49/11 west of this junction is part of the road project but lies inside the subzone. | [Land-use annex, p. 71][annex] · [Transport annex, printed p. 12, PDF p. 260][transport] · [Regulation p. 75, road classes][width] · [Soi 49](https://www.openstreetmap.org/way/973299118) · [Soi 49/4](https://www.openstreetmap.org/way/27650316) · [Link to Thong Lo](https://www.openstreetmap.org/way/25044208) |
| East, Thong Lo | West side of Soi Sukhumvit 55 from the Kh 41 junction south to Sukhumvit Road. Used 6 m west of the mapped western carriageway centreline. | [Land-use annex, p. 71][annex] · [Soi 55 upper segment](https://www.openstreetmap.org/way/1415146682) · [Soi 55 lower segment](https://www.openstreetmap.org/way/684694019) |
| South, Thong Lo to the Asok parallel | North side of Sukhumvit Road. Followed the northern carriageway, using a 9 m north-side offset as a right-of-way proxy. | [Land-use annex, p. 71][annex] · [Sukhumvit western reference](https://www.openstreetmap.org/way/452046129) · [Sukhumvit eastern reference](https://www.openstreetmap.org/way/459784945) |
| West, Sukhumvit to the campus | Parallel line **200 m east of Asok Montri’s eastern right-of-way**. Used the east-side sidewalk as the roadside reference plus 2 m toward the adjoining land to approximate the right-of-way edge. The shared limit is also stated under พ.5-3. | [Land-use annex, p. 71][annex] · [พ.5-3 annex, printed p. 94, PDF p. 196][commercial] · [Asok east-side sidewalk](https://www.openstreetmap.org/way/1255297910) |
| Northwest, campus to the canal | Eastern and southern edges of Srinakharinwirot University’s Prasarnmit campus and the Prasarnmit Demonstration School. Clipped out the mapped campus and traced the additional southern projection of the blue ส.-48 institutional area from the statutory map. Closed the institutional edge at the south bank. | [Land-use annex, p. 71][annex] · [ส.-48 entry, printed p. 119, PDF p. 221][institution] · [Statutory land-use map][map] · [Campus footprint](https://www.openstreetmap.org/way/329745926) |

Offsets and intersections were computed in WGS84 / UTM zone 47N (EPSG:32647). The statutory map was aligned locally against the Asok–Sukhumvit and Kh 41 junctions for comparison and to trace the school projection. The ring was simplified by 1 m and rounded to six decimal places for serialization. This rounding describes the file precision. The canal-bank, right-of-way, and campus proxies are the limiting sources of positional accuracy. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [BMA land-use GIS catalogue](https://data.go.th/th/dataset/lup_polygon)

## Verification

The serialized geometry is valid, covers about 2.80 km², and contains both the full deployed demo plot and the full Soi 31 office fixture. The old Soi 12 default, the university campus, and sample locations across the canal, Asok offset, and eastern road boundary are outside. A sample plot that straddles Sukhumvit is only partly covered. For the UI, check coverage of the entire drawn polygon because this zone boundary is concave.

[annex]: https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=173
[map]: https://download.asa.or.th/03media/04law/cpa/mr56-bma-full.pdf#page=101
[sheet]: https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1
[transport]: https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=260
[width]: https://download.asa.or.th/03media/04law/cpa/mr56-bma-full.pdf#page=75
[commercial]: https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=196
[institution]: https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=221
