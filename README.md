# Burj Al Waha — private residences
A cinematic property concept inspired by the owner's architectural reference video, with a Russian-language property presentation and independent residence catalog. 

- index.html: property overview, five filterable residences, architecture, lobby, and viewing preferences.
- explore.html: independent plans for 5A, 8B, 11B, 18B, PH20 and ground-level lobby/arrival; interactive room markers, thumbnails, interior visualizations and lighting.
- model.html: the earlier procedural WebGL prototype.

The 11B and PH20 visuals and exterior are derived from supplied reference footage; 5A, 8B, 18B and lobby plans/interiors are newly generated conceptual illustrations. For rooms without full interior camera imagery, the tour displays a labeled detail of the plan. Lighting for 11B uses captured day/night frames; other layouts use color/brightness simulation. This is not a continuous freely rotatable 3D scan, a verified development, or a property sale offer. No booking requests or contact information are transmitted. No backend, secrets or dependencies required.

## 3D walkthrough

- walk-free.html: freely navigable first-person 3D interiors on floors 1–20 plus ground-floor lobby. One concept residence per floor, in five families, with room positioning, collision, perspective lighting, day/night, touch joystick, keyboard and floor-plan navigation. Uses procedurally generated real 3D meshes, no external dependency; WebGL with perspective Canvas/SVG fallbacks. Floors, partitions and furniture are conceptual, not certified architectural plans or exact scans of the reference.

## Photorealistic panorama tour

- walk.html: generated photo-style equirectangular architectural concept panoramas, interactive view direction and zoom, room hotspots, floor selection and linked room plans. The tour moves between fixed camera positions rather than free continuous 3D movement. Some concept panoramas are shared across residence types/floors. The separate freely navigable geometry mode remains at walk-free.html.
