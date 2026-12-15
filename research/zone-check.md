# Bangkok 2013 demo-plot zoning check

| Demo polygon | 2013 land-use subzone | Official BMA sheet |
| --- | --- | --- |
| Sukhumvit Soi 12 default | **พ.5-4 (Por.5-4), commercial** | [Khlong Toei district sheet 1033, page 1](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1033.pdf#page=1) |
| Sukhumvit Soi 31 office | **ย.10-4 (Yor.10-4), high-density residential** | [Watthana district sheet 1039, page 1](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1) |

I used the BMA’s May 2013 district sheets (1:15,000) and matched the WGS84 plot outlines against the street and canal boundaries in the statutory map annex. The checks below use approximate distances to OpenStreetMap road carriageways and canal centerlines for orientation. The legal offsets are measured from the named right-of-way or bank. The GIS service listed by the government catalog did not respond, so the classifications use the published sheets and written boundaries. [BMA map index](https://webportal.bangkok.go.th/public/cpud/page/sub/22628), [2013 BMA land-use polygon catalog](https://data.go.th/en/dataset/lup_polygon).

## Sukhumvit Soi 12

The five vertices are roughly **111–164 m south of the mapped Sukhumvit carriageway**, and the entire outline is east of the Chaloem Maha Nakhon Expressway and west of Ratchadaphisek. The statutory description places this side of Sukhumvit in **พ.5-4**. In this sector, the boundary with **ย.10-6** follows the line 200 m south of Sukhumvit’s southern right-of-way. Even the farthest vertex is within 200 m of the road carriageway, so the default is on the commercial side of that line. Use a replacement before presenting it as a Y.10 example. [Khlong Toei sheet 1033](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1033.pdf#page=1), [statutory annex for ย.10-6](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=173), [statutory annex for พ.5-4](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=196).

## Sukhumvit Soi 31

The four supplied corners are **591–639 m east of mapped Asok Montri carriageways**, north of Sukhumvit, south of Khlong Saen Saep and west of the Soi 49 / Thong Lo side of the subzone. The western edge runs approximately 5 m east of the mapped Soi 31 centerline. The outline lies well east of the **พ.5-3** corridor, whose boundary in this part of Watthana follows the 200 m offset from Asok Montri’s eastern right-of-way. The whole example falls in **ย.10-4**. The fixture uses side 1 (engine edge 0) and treats the 11 m right-of-way and station proximity as scenario inputs. [Watthana sheet 1039](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1), [statutory annex for ย.10-4](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=173), [statutory annex for พ.5-3](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=196).

The lead’s original tower floor areas were **8,753 m²** at 11 m with no station assumption and **10,450 m²** with either the station box ticked or a 12 m road. The deployed engine at `582d5c2` gives approximately **9,521 / 12,002 / 12,002 m²** for the same three inputs. The fixture retains the original numbers as minimum regression baselines and checks that only the exception cases exceed 10,000 m².

## Replacement default in ย.10-4

Use this approximately **1,736 m²** demo outline, about **0.6 km northeast** of the Soi 12 default and inside the existing offline snapshot. Paste the four WGS84 vertices in `[longitude, latitude]` order. Side 1 runs along a mapped local street, about 5 m north of its centerline. The polygon is 275–320 m east of Asok Montri’s mapped carriageways, north of Sukhumvit, south of Khlong Saen Saep and west of Soi 49. The road width, cadastral boundary and overlay clearance remain separate inputs or checks. [Watthana sheet 1039](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1), [statutory annex for ย.10-4](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=173), [OSM frontage geometry](https://www.openstreetmap.org/way/24910685).

```json
[
  [100.564300, 13.738295],
  [100.564690, 13.738242],
  [100.564720, 13.738610],
  [100.564330, 13.738663]
]
```

### Clearance from the commercial boundary

The annex for **พ.5-3**, immediately north of Sukhumvit and west of this plot, reads:

> ด้านตะวันออก จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนอโศกมนตรี ฟากตะวันออก มหาวิทยาลัยศรีนครินทรวิโรฒ ประสานมิตร และโรงเรียนสาธิตมหาวิทยาลัยศรีนครินทรวิโรฒ ประสานมิตร
>
> ด้านใต้ จดถนนสุขุมวิท ฟากเหนือ

Its eastern boundary follows the line **200 m east of Asok Montri’s eastern right-of-way** and the named university and demonstration school. Its southern boundary is **the north side of Sukhumvit**. The ย.10-4 annex describes the same common boundary from the other side. The 200 m offset from Sukhumvit itself applies to the south-side sector discussed above. [Annex, พ.5-3, printed p. 94](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=196) · [Annex, ย.10-4, printed p. 71](https://webportal.bangkok.go.th/public/user_files_editor/354/aboutcpud/2556/4law.pdf#page=173) · [Watthana sheet 1039](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1)

The replacement’s closest corner is **357 m from the mapped northern Sukhumvit carriageway centreline** and **351 m from the mapped north-side sidewalk segment**. The sidewalk puts the distance from Sukhumvit’s northern right-of-way at **roughly 350 m** for this map check. The public sources provide a sidewalk trace and the zoning sheet, with no surveyed right-of-way line at the measurement point. [Sukhumvit carriageway](https://www.openstreetmap.org/way/452046129) · [North-side sidewalk](https://www.openstreetmap.org/way/1356720737)

The relevant commercial clearance is eastward. The shortest distance to a mapped Asok Montri carriageway is **275 m**. An eastward adjustment of **25 m** from that carriageway towards the plot, used as a sensitivity check for the right-of-way location, still leaves about **50 m** beyond the statutory 200 m line. The official sheet places the whole polygon on the ย.10-4 side, south of the named campus boundaries. The replacement has sufficient map margin at its existing coordinates. [Asok carriageway near the closest point](https://www.openstreetmap.org/way/766072322) · [Watthana sheet 1039](https://webportal.bangkok.go.th/public/user_files_editor/354/DISTRICT_CPD/2556/1039.pdf#page=1)
