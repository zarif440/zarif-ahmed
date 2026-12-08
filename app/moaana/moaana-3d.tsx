"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Mood="idle"|"walk"|"sit"|"sleep"|"eat"|"play";
export default function Moaana3D({fed=false,onFeed}:{fed?:boolean;onFeed?:()=>void}){
 const host=useRef<HTMLDivElement>(null), [mood,setMood]=useState<Mood>("idle"), [ready,setReady]=useState(false);
 const moodRef=useRef<Mood>("idle");
 useEffect(()=>{moodRef.current=mood},[mood]);
 useEffect(()=>{
  const root=host.current;if(!root)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color("#11182a");scene.fog=new THREE.Fog("#11182a",9,22);
  const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(0,3.3,8.5);camera.lookAt(0,1,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;root.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc8d9ff,0x533b35,2));
  const key=new THREE.DirectionalLight(0xffd8ad,3.2);key.position.set(4,7,5);key.castShadow=true;scene.add(key);
  const rim=new THREE.PointLight(0x9d8aff,20,12);rim.position.set(-4,3,-3);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(8,64),new THREE.MeshStandardMaterial({color:"#20243d",roughness:.88}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.3,.18,64),new THREE.MeshStandardMaterial({color:"#4b426d",metalness:.45,roughness:.35}));platform.position.y=.05;platform.receiveShadow=true;scene.add(platform);
  const cat=new THREE.Group();scene.add(cat);cat.position.y=.18;
  const orange=new THREE.MeshStandardMaterial({color:"#e88b38",roughness:.82});const cream=new THREE.MeshStandardMaterial({color:"#ffd5a0",roughness:.9});const pink=new THREE.MeshStandardMaterial({color:"#d97879",roughness:.65});const dark=new THREE.MeshStandardMaterial({color:"#30202a",roughness:.4});const eyeMat=new THREE.MeshStandardMaterial({color:"#79bd86",roughness:.25,emissive:"#23472d",emissiveIntensity:.25});
  function ball(parent:THREE.Object3D,mat:THREE.Material,pos:[number,number,number],scale:[number,number,number]){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  ball(cat,orange,[0,.72,0],[.78,.7,.62]);
  ball(cat,cream,[0,.48,.53],[.43,.43,.17]);
  const head=new THREE.Group();head.position.set(0,1.48,.08);cat.add(head);
  ball(head,orange,[0,0,0],[.77,.68,.62]);
  const earGeo=new THREE.ConeGeometry(.28,.58,4);
  for(const x of [-.49,.49]){const ear=new THREE.Mesh(earGeo,orange);ear.position.set(x,.52,-.01);ear.rotation.z=x<0?.25:-.25;ear.scale.set(1,1,.65);ear.castShadow=true;head.add(ear);const inner=new THREE.Mesh(new THREE.ConeGeometry(.14,.34,4),pink);inner.position.set(x,.52,.12);inner.rotation.z=x<0?.25:-.25;inner.scale.set(1,1,.45);head.add(inner);}
  ball(head,cream,[0,-.27,.49],[.49,.29,.2]);
  for(const x of [-.27,.27]){ball(head,eyeMat,[x,.06,.565],[.095,.13,.045]);ball(head,dark,[x,.055,.603],[.027,.075,.018]);}
  ball(head,pink,[0,-.19,.68],[.09,.06,.04]);
  for(const x of [-.17,.17])ball(head,cream,[x,-.3,.65],[.22,.13,.12]);
  const tail=new THREE.Group();tail.position.set(0,.62,-.48);cat.add(tail);
  const tailCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.25,.15,-.35),new THREE.Vector3(.52,.55,-.4),new THREE.Vector3(.35,.85,-.18)]);
  const tailMesh=new THREE.Mesh(new THREE.TubeGeometry(tailCurve,32,.105,12,false),orange);tailMesh.castShadow=true;tail.add(tailMesh);ball(tail,orange,[.35,.85,-.18],[.15,.15,.15]);
  const legs:THREE.Mesh[]=[];for(const x of [-.43,.43])for(const z of [-.34,.38])legs.push(ball(cat,orange,[x,.22,z],[.22,.34,.23]));
  const whiskers=new THREE.Group();head.add(whiskers);
  for(const side of [-1,1])for(let i=0;i<3;i++){const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(side*.25,-.25,.68),new THREE.Vector3(side*.55,-.23+i*.04,.7),new THREE.Vector3(side*.85,-.18+i*.13,.62));whiskers.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,.008,5,false),cream));}
  const stars=new THREE.Group();for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const star=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),new THREE.MeshBasicMaterial({color:i%2?"#c5b8ff":"#ffe0a8"}));star.position.set(Math.cos(a)*3,Math.sin(a*2)*.25+1.1,Math.sin(a)*2.3);stars.add(star);}scene.add(stars);
  let dragging=false,lastX=0,rotation=0,frame=0;const resize=()=>{const w=root.clientWidth,h=root.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();};resize();const ro=new ResizeObserver(resize);ro.observe(root);
  const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)};const move=(e:PointerEvent)=>{if(!dragging)return;rotation+=(e.clientX-lastX)*.008;lastX=e.clientX};const up=()=>dragging=false;
  renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);
  const clock=new THREE.Clock();let raf=0;
  const animate=()=>{raf=requestAnimationFrame(animate);const t=clock.getElapsedTime(),m=moodRef.current;frame++;
   cat.rotation.y=rotation+Math.sin(t*.35)*.08;
   cat.position.x=m==="walk"?Math.sin(t*3)*.55:Math.sin(t*.55)*.12;
   cat.position.y=.18+(m==="sleep"?Math.sin(t*1.5)*.025:m==="eat"?Math.abs(Math.sin(t*9))*.045:m==="walk"?Math.abs(Math.sin(t*6))*.12:Math.sin(t*1.8)*.035);
   head.rotation.x=m==="eat"?Math.sin(t*9)*.13:m==="sleep"?.22:Math.sin(t*1.1)*.025;
   head.rotation.z=m==="play"?Math.sin(t*3)*.18:Math.sin(t*.7)*.025;
   tail.rotation.x=Math.sin(t*2.3)*.32;tail.rotation.z=Math.sin(t*1.8)*.3;
   legs.forEach((leg,i)=>{leg.position.y=m==="walk"?.22+Math.sin(t*7+i*Math.PI)*.13:.22;});
   if(m==="sleep"){head.rotation.x=.35;cat.rotation.z=.04;}
   else cat.rotation.z=0;
   stars.rotation.y=t*.12;renderer.render(scene,camera);
  };animate();setReady(true);
  return()=>{cancelAnimationFrame(raf);ro.disconnect();renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);renderer.dispose();root.removeChild(renderer.domElement);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mat=o.material;if(Array.isArray(mat))mat.forEach(m=>m.dispose());else mat.dispose();}});};
 },[]);
 const action=(m:Mood)=>{setMood(m);if(m==="eat")onFeed?.()};
 return <section className="moaana-3d-game">
  <div className="moaana-3d-label"><span className="online-pulse"/> MOAANA · 3D COMPANION <small>{ready?"LIVE SCENE":"LOADING 3D WORLD"}</small></div>
  <div className="moaana-3d-canvas" ref={host}><div className="moaana-3d-hint">DRAG TO ROTATE · REAL-TIME 3D</div></div>
  <div className="moaana-3d-actions">
   <button onClick={()=>action("walk")}>🚶 WALK</button><button onClick={()=>action("sit")}>🐾 SIT</button><button onClick={()=>action("play")}>✨ PLAY</button><button onClick={()=>action("sleep")}>🌙 SLEEP</button><button onClick={()=>action("eat")} disabled={fed}>🥣 {fed?"FULL":"FEED"}</button><button onClick={()=>action("idle")}>↻ IDLE</button>
  </div>
 </section>;
}
