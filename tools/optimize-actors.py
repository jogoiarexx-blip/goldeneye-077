"""Run once against pre-2.2 actor GLBs. Preserve all non-image buffer views."""
from pathlib import Path
import struct, io, json, sys
from PIL import Image

def unpack(raw):
    length = struct.unpack_from('<I', raw, 12)[0]
    meta = json.loads(raw[20:20+length])
    binary = raw[28+length:]
    views = [binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
             for v in meta['bufferViews']]
    return meta, views

def pack(source, dest):
    raw = source.read_bytes()
    g, views = unpack(raw)
    images = {i['bufferView']:i for i in g['images']}
    assert len(images)==3 and len(g['buffers'])==1
    orm_idx = g['materials'][0]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']
    for texture in g['textures']:
        if 'EXT_texture_webp' in texture.get('extensions',{}):
            texture['source']=texture['extensions'].pop('EXT_texture_webp')['source']
            if not texture['extensions']:
                del texture['extensions']
    for key in ('extensionsUsed','extensionsRequired'):
        if key in g and 'EXT_texture_webp' in g[key]:
            g[key].remove('EXT_texture_webp')
            if not g[key]:
                del g[key]
    orm = g['images'][g['textures'][orm_idx]['source']]['bufferView']
    buf = bytearray()
    for idx, data in enumerate(views):
        if idx in images:
            image=Image.open(io.BytesIO(data))
            assert image.mode=='RGB'
            edge=512 if idx==orm else 1024
            image.thumbnail((edge,edge), Image.Resampling.LANCZOS)
            out=io.BytesIO()
            if idx==orm:
                image.save(out,'PNG',optimize=True)
                images[idx]['mimeType']='image/png'
            else:
                image.save(out,'JPEG',quality=92,subsampling=0,optimize=True)
                images[idx]['mimeType']='image/jpeg'
            data=out.getvalue()
        buf.extend(bytes(-len(buf)%4))
        g['bufferViews'][idx].update(byteOffset=len(buf),byteLength=len(data))
        buf.extend(data)
    buf.extend(bytes(-len(buf)%4))
    g['buffers'][0]['byteLength']=len(buf)
    doc=json.dumps(g,separators=(',',':')).encode()
    doc+=b' '*(-len(doc)%4)
    result=struct.pack('<4sIII4s',b'glTF',2,28+len(doc)+len(buf),len(doc),b'JSON')+doc+struct.pack('<I4s',len(buf),b'BIN\0')+buf
    meta, actual=unpack(result)
    assert all(actual[i]==v for i,v in enumerate(views) if i not in images)
    assert len(result)<len(raw)
    dest.write_bytes(result)
    print(source.name,len(raw),len(result))

if __name__=='__main__':
    src, out=map(Path,sys.argv[1:])
    for name in ['007','dra','scientist','Medica_Otimizada_Walk_Menos25MB']:
        pack(src/(name+'.glb'),out/(name+'.glb'))
