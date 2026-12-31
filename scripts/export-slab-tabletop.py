"""Export the approved texture-scale preview as a 36-inch-wide viewer GLB.

blender -b --python scripts/export-slab-tabletop.py -- [preview.blend] [output.glb]
The default source is the retained local review copy; source files are never overwritten.
"""
import bpy, sys, json
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
repo = Path(__file__).resolve().parents[1]
source = Path(args[0]) if args else repo.parent / 'output/slab-texture-review/untrimmed-slab-walnut-texture-plus15.blend'
output = Path(args[1]) if len(args) > 1 else repo / 'assets/models/contract/tabletop-slab-wood-36in.glb'
bpy.ops.wm.open_mainfile(filepath=str(source))
slab = bpy.data.objects.get('Untrimmed slab — textured preview')
if not slab:
    raise RuntimeError('Expected only the reviewed slab mesh as export input')
points = [slab.matrix_world @ vertex.co for vertex in slab.data.vertices]
low = Vector([min(p[i] for p in points) for i in range(3)])
high = Vector([max(p[i] for p in points) for i in range(3)])
size = high - low
center = (low + high) * .5
planar_scale = (36 * .0254) / size.y
length_inches = size.x * planar_scale / .0254
slab.matrix_world.identity()
for vertex, point in zip(slab.data.vertices, points):
    p = point - center
    # Blender X=width/Y=-length/Z=up exports to glTF X=width/Y=up/Z=length.
    vertex.co = Vector((p.y * planar_scale, -p.x * planar_scale, p.z + size.z / 2))
slab.name = 'tabletop-slab-wood'
slab.data.name = 'tabletop-slab-wood-mesh'
slab.data.materials[0].name = 'tabletop-slab-walnut'
slab.data.update()
bpy.ops.object.select_all(action='DESELECT')
slab.select_set(True)
bpy.context.view_layer.objects.active = slab
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True,
    export_yup=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=90,
    export_image_quality=90, export_animations=False, export_cameras=False, export_lights=False)
print('SLAB_EXPORT', json.dumps({'asset': str(output), 'widthInches': 36,
    'lengthInches': length_inches, 'thicknessInches': size.z / .0254,
    'vertices': len(slab.data.vertices), 'faces': len(slab.data.polygons)}), flush=True)
# Re-import only the exported deliverable to verify physical bounds and content.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output))
meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
assert len(meshes) == 1, f'Unexpected exported mesh count: {len(meshes)}'
points = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
bounds = [max(p[i] for p in points) - min(p[i] for p in points) for i in range(3)]
# glTF importer converts Y-up to Blender Z-up, hence X=width/Y=length/Z=thickness.
for actual, expected in zip(bounds, [36 * .0254, length_inches * .0254, .0508]):
    assert abs(actual - expected) < 1e-5, (bounds, expected)
assert meshes[0].data.uv_layers, 'UV mapping was not exported'
assert any(image.packed_file for image in bpy.data.images), 'Missing embedded texture'
print('SLAB_VERIFIED', json.dumps({'blenderBoundsMetres': bounds, 'meshes': [o.name for o in meshes], 'bytes': output.stat().st_size}), flush=True)
