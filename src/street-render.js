scene.traverse(o=>{if(o.isMesh&&!o.material?.transparent){o.castShadow=true;o.receiveShadow=true;}});
// Batch moving meshes by geometry and material to keep dense crowds affordable.
// brakeLampVehicles is positionally aligned with the brake-lamp bucket: the walk below pushes one entry per
// lamp mesh, so instance index i is the lamp mesh owned by brakeLampVehicles[i]. The two lists agree only
// because they come from the same traversal order. A lamp on a different material, a different lamp count per
// car, or a reordered lamp creation desynchronises them silently and lights the wrong car.
const dynamicBuckets=new Map(),brakeLampVehicles=[];
for(const entity of [...traffic,...peds]){
 entity.g.updateMatrixWorld(true);
 entity.g.traverse(o=>{
  if(!o.isMesh)return;
  const key=o.geometry.type+JSON.stringify(o.geometry.parameters)+o.material.uuid;
  if(!dynamicBuckets.has(key))dynamicBuckets.set(key,{geometry:o.geometry,material:o.material,items:[]});
  dynamicBuckets.get(key).items.push(o);
  if(o.material===brakeLampMaterial)brakeLampVehicles.push(entity);
 });
 entity.g.visible=false;
}
for(const b of dynamicBuckets.values()){b.mesh=new T.InstancedMesh(b.geometry,b.material,b.items.length);b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);b.mesh.frustumCulled=false;b.mesh.castShadow=!b.material.transparent&&b.material!==brakeLampMaterial;b.mesh.receiveShadow=true;scene.add(b.mesh);}
const brakeLampMesh=[...dynamicBuckets.values()].find(b=>b.material===brakeLampMaterial).mesh;
const brakeLampStates=new Uint8Array(brakeLampVehicles.length);
for(let i=0;i<brakeLampStates.length;i++)brakeLampMesh.setColorAt(i,brakeLampColors[0]);
brakeLampMesh.instanceColor.setUsage(T.DynamicDrawUsage);
function syncBrakeLamps(){
 let changed=false;
 // i is a lamp instance index in that bucket, not a vehicle index. Every car contributes two lamp meshes, so
 // the same vehicle appears twice here and its lamps share one brakeTime.
 for(let i=0;i<brakeLampStates.length;i++){
  const vehicle=brakeLampVehicles[i];
  const state=vehicle.brakeTime>0&&!vehicle.recycling&&vehicle.parkingState!=='PARKED'?1:0;
  if(state===brakeLampStates[i])continue;
  brakeLampStates[i]=state;
  brakeLampMesh.setColorAt(i,brakeLampColors[state]);
  changed=true;
 }
 if(changed)brakeLampMesh.instanceColor.needsUpdate=true;
}
function syncStreetInstances(){for(const e of [...traffic,...peds])e.g.updateMatrixWorld(true);for(const b of dynamicBuckets.values()){b.items.forEach((o,i)=>b.mesh.setMatrixAt(i,o.matrixWorld));b.mesh.instanceMatrix.needsUpdate=true;}syncBrakeLamps();}
