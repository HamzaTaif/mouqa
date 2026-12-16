"""Combine per-object actions into one seamless four-second glTF animation."""
import struct,json
from pathlib import Path
def group_idle(path='Mauqa-Sparrow.glb'):
    f=Path(path)
    data=f.read_bytes()
    n=struct.unpack_from('<I',data,12)[0]
    gltf=json.loads(data[20:20+n])
    geom=bytearray(data[28+n:])
    merged={'name':'Pip_Idle','channels':[],'samplers':[]}
    access=set()
    for anim in gltf['animations']:
        for c in anim['channels']:
            c['sampler']+=len(merged['samplers'])
            merged['channels'].append(c)
        merged['samplers']+=anim['samplers']
        for s in anim['samplers']:
            access.add(s['input'])
    gltf['animations']=[merged]
    for ind in access:
        a=gltf['accessors'][ind]
        offset=gltf['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)
        assert a['componentType']==5126 and a['type']=='SCALAR' and a['count']==121
        struct.pack_into('<121f',geom,offset,*[t/30 for t in range(121)])
        a['min']=[0];a['max']=[4]
    payload=json.dumps(gltf,ensure_ascii=False,separators=(',',':')).encode()
    payload+=b' '*(-len(payload)%4)
    f.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(payload)+len(geom),len(payload),b'JSON')+payload+struct.pack('<I4s',len(geom),b'BIN\0')+geom)
if __name__=='__main__':group_idle()
