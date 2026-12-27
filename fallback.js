import * as T from 'three';
// A lightweight Canvas2D painter for devices that lack WebGL2. It uses
// the same Three.js scene transforms, camera, level geometry and game logic.
const cube=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const cubeFaces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
const oct=[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]];
const octFaces=[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]];
const tmp=new T.Vector3(),camPos=new T.Vector3(),light=new T.Vector3(-.4,.85,.5).normalize(),v1=new T.Vector3(),v2=new T.Vector3(),n=new T.Vector3(),col=new T.Color(),origin=new T.Vector3();
export class CanvasRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={};this.ratio=1;this.width=1;this.height=1;this.domElement.setAttribute('aria-label','AUREL compatible renderer');}
 setPixelRatio(r){this.ratio=Math.min(r,1.3);this.setSize(this.width,this.height)}
 setSize(w,h){this.width=w;this.height=h;this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio);this.ctx.setTransform(this.ratio,0,0,this.ratio,0,0)}
 project(p,camera){tmp.copy(p).project(camera);return {x:(tmp.x*.5+.5)*this.width,y:(.5-tmp.y*.5)*this.height,z:tmp.z}}
 render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);camera.getWorldPosition(camPos);const ctx=this.ctx,w=this.width,h=this.height;
 const sky=scene.background?.isColor?scene.background:new T.Color('#b6c8b7');const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,sky.clone().multiplyScalar(.82).getStyle());grad.addColorStop(.7,sky.getStyle());grad.addColorStop(1,sky.clone().lerp(new T.Color('#f5e8ce'),.4).getStyle());ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const faces=[];scene.traverseVisible(m=>{if(!m.isMesh||!m.material?.color)return;origin.setFromMatrixPosition(m.matrixWorld);const pp=this.project(origin,camera);if(pp.z>1||pp.z< -1||pp.x< -w*.7||pp.x>w*1.7||pp.y<-h||pp.y>h*2)return;
 const mat=m.material,geo=m.geometry,kind=geo.type;let vertices,indices;
 if(kind==='BoxGeometry'){vertices=cube;indices=cubeFaces}
 else if(kind==='OctahedronGeometry'){const r=geo.parameters.radius;vertices=oct.map(p=>p.map(x=>x*r));indices=octFaces}
 else if(kind==='CylinderGeometry'||kind==='ConeGeometry'){const top=geo.parameters.radiusTop??0,bot=geo.parameters.radiusBottom??geo.parameters.radius??1,hh=geo.parameters.height/2,N=7;vertices=[];indices=[];for(let i=0;i<N;i++){const a=i/N*Math.PI*2;vertices.push([Math.cos(a)*top,hh,Math.sin(a)*top],[Math.cos(a)*bot,-hh,Math.sin(a)*bot])}for(let i=0;i<N;i++){let j=(i+1)%N;indices.push([2*i,2*j,2*j+1,2*i+1])}if(top>0&&top!==.87)indices.push(Array.from({length:N},(_,i)=>2*i).reverse());indices.push(Array.from({length:N},(_,i)=>2*i+1))}
 if(vertices){const verts=vertices.map(p=>new T.Vector3(...p).applyMatrix4(m.matrixWorld));const projected=verts.map(p=>this.project(p,camera));for(const ids of indices){const a=verts[ids[0]],b=verts[ids[1]],c=verts[ids[2]];v1.subVectors(b,a);v2.subVectors(c,a);n.crossVectors(v1,v2).normalize();if(n.dot(tmp.subVectors(camPos,a))<-.05)continue;const points=ids.map(i=>projected[i]);const dist=ids.reduce((sum,i)=>sum+verts[i].distanceToSquared(camPos),0)/ids.length;const shade=.72+.35*Math.max(0,n.dot(light));col.copy(mat.color).multiplyScalar(shade);if(mat.emissiveIntensity)col.lerp(mat.emissive,Math.min(.5,mat.emissiveIntensity*.2));col.lerp(sky,Math.min(.7,Math.sqrt(dist)*.008));faces.push({dist,points,color:col.getStyle(),alpha:mat.opacity??1});}}
 else{const scale=new T.Vector3().setFromMatrixScale(m.matrixWorld);const rad=geo.parameters.radius??geo.parameters.radiusTop??(kind==='TorusGeometry'?1:.5);const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(Math.max(scale.x,scale.z)*rad).add(origin),up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(scale.y*(kind==='CapsuleGeometry'?rad+(geo.parameters.length??.4)/2:rad)).add(origin);const rx=Math.max(1,Math.abs(this.project(right,camera).x-pp.x)),ry=Math.max(1,Math.abs(this.project(up,camera).y-pp.y));if(rx>w*2||ry>h*2)return;const dist=origin.distanceToSquared(camPos);col.copy(mat.color).lerp(sky,Math.min(.7,Math.sqrt(dist)*.008));faces.push({dist,x:pp.x,y:pp.y,rx,ry,color:col.getStyle(),alpha:mat.opacity??1,kind});}
 });
 faces.sort((a,b)=>b.dist-a.dist);
 for(const f of faces){ctx.globalAlpha=f.alpha;ctx.fillStyle=f.color;ctx.beginPath();if(f.points){ctx.moveTo(f.points[0].x,f.points[0].y);for(let i=1;i<f.points.length;i++)ctx.lineTo(f.points[i].x,f.points[i].y);ctx.closePath();ctx.fill();ctx.strokeStyle=f.color;ctx.lineWidth=.6;ctx.stroke()}else if(f.kind==='TorusGeometry'){ctx.ellipse(f.x,f.y,Math.max(3,f.rx*.5),f.ry,0,0,Math.PI*2);ctx.strokeStyle=f.color;ctx.lineWidth=Math.max(2,f.ry*.12);ctx.stroke()}else{ctx.ellipse(f.x,f.y,f.rx,f.ry,0,0,Math.PI*2);ctx.fill();}}
 ctx.globalAlpha=1;
 }
}
