import sqlite3,struct,json,sys
def geom(b):
    env={0:0,1:32,2:48,3:48,4:64}[(b[3]>>1)&7]; o=8+env
    def rd(o):
        e='<' if b[o] else '>'; t,=struct.unpack_from(e+'I',b,o+1); o+=5; dim=2+(1 if t//1000 in(1,2) or t&0x80000000 else 0); t%=1000; t&=0xff
        if t==3:
            n,=struct.unpack_from(e+'I',b,o); o+=4; R=[]
            for _ in range(n):
                k,=struct.unpack_from(e+'I',b,o); o+=4; v=struct.unpack_from(e+'%dd'%(k*dim),b,o); o+=8*k*dim
                R.append([[v[i],v[i+1]] for i in range(0,len(v),dim)])
            return R,o
        n,=struct.unpack_from(e+'I',b,o); o+=4; P=[]
        for _ in range(n): p,o=rd(o); P.append(p)
        return P,o
    return rd(o)[0]
S=[('Continente/Continente_CAOP2025.gpkg','cont',3763),('RAA/ArqAcores_GCentral_GOriental_CAOP2025.gpkg','raa_cen_ori',5015),('RAA/ArqAcores_GOcidental_CAOP2025.gpkg','raa_oci',5014),('RAM/ArqMadeira_CAOP2025.gpkg','ram',5016)]
for f,p,srs in S:
    c=sqlite3.connect(f)
    for t,cols in (('municipios','dtmn,municipio,distrito_ilha'),('freguesias','dtmnfr,designacao_simplificada,municipio')):
        fs=[{"type":"Feature","properties":{"id":r[1],"n":r[2],"d":r[3]},"geometry":{"type":"MultiPolygon","coordinates":geom(r[0])}} for r in c.execute(f'select geom,{cols} from {p}_{t}')]
        json.dump({"type":"FeatureCollection","features":fs},open(f'{p}_{t}.json','w'),ensure_ascii=False); print(p,t,len(fs))
