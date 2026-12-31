"""Da un .blend con IK a posizioni e rotazioni nel mondo, 60 al secondo, stesso formato di estrai.mjs (glTF: x destra-sinistra, y su)."""
import bpy,sys,json
from mathutils import Matrix
f,a,*nomi=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False)
sc=bpy.context.scene; print('fps',sc.render.fps)
A=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
print([ (o.name,o.type,o.parent and o.parent.name,o.parent_bone) for o in bpy.data.objects])
M={'pelvis':'spine','spine_01':'spine.001','spine_02':'spine.002','spine_03':'spine.003','neck_01':'spine.004','head':'spine.006'}
for k,K in (('l','L'),('r','R')):
    for n,x in dict(clavicle='shoulder',upperarm='upper_arm',lowerarm='forearm',hand='hand',thigh='thigh',calf='shin',foot='foot',ball='toe',middle_01='Palm',middle_02='Palm.%s.001',thumb_01='Thumb').items(): M[n+'_'+k]= x%K if '%s' in x else x+'.'+K
FERRI={k:v for k,v in (('ferro_r','Longsword'),('ferro_l','Longsword.001')) if v in bpy.data.objects}      # la raccolta a mani nude non ne ha
C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
def riga(m): m=C@m; t=m.to_translation(); q=m.to_quaternion(); return [round(v,5) for v in (*t,q.x,q.y,q.z,q.w)]
W=A.matrix_world
print([b.name for b in A.pose.bones if b.constraints],W)
rip={k:(lambda r:dict(t=r[:3],q=r[3:]))(riga(W@A.data.bones[v].matrix_local)) for k,v in M.items()}
out=dict(riposo=rip,fps=60,clip={})
if A.animation_data is None: A.animation_data_create()
for t in list(A.animation_data.nla_tracks): t.mute=True
for ac in bpy.data.actions:
    if nomi and ac.name not in nomi: continue
    for b in A.pose.bones: b.matrix_basis.identity()
    A.animation_data.action=ac
    try:
        if ac.slots: A.animation_data.action_slot=ac.slots[0]
    except Exception as e: pass
    i,j=map(int,ac.frame_range); R={k:[] for k in [*M,*FERRI]}
    for fr in range(i,j+1):
        sc.frame_set(fr); 
        for k,v in M.items(): R[k].append(riga(W@A.pose.bones[v].matrix))
        dg=bpy.context.evaluated_depsgraph_get()
        for k,v in FERRI.items(): R[k].append(riga(bpy.data.objects[v].evaluated_get(dg).matrix_world.normalized()))
    n=j-i+1; out['clip'][ac.name]=dict(durata=(n-1)/60,n=n,ossa=R)
json.dump(out,open(a,'w')); print(len(out['clip']))
