"use client";
import {useEffect,useRef,useState} from "react";
import type {Map as LeafletMap,Marker} from "leaflet";
import "leaflet/dist/leaflet.css";
export default function SiteMap({latitude,longitude,onPick}:{latitude:number|null,longitude:number|null,onPick?:(lat:number,lon:number)=>void}){
 const node=useRef<HTMLDivElement>(null),map=useRef<LeafletMap|null>(null),marker=useRef<Marker|null>(null);
 const latest=useRef({latitude,longitude,onPick});latest.current={latitude,longitude,onPick};
 const [error,setError]=useState("");
 const sync=()=>{const m=map.current,k=marker.current,{latitude:a,longitude:b}=latest.current;if(!m||!k)return;if(a!==null&&b!==null&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180){k.setLatLng([a,b]).addTo(m);m.setView([a,b],Math.max(m.getZoom(),15));}else{k.remove();}};
 useEffect(()=>{let disposed=false;let observer:ResizeObserver|undefined;
 void import("leaflet").then(L=>{if(disposed||!node.current)return;
 const m=L.map(node.current).setView([0,0],2);map.current=m;
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).on("tileerror",()=>setError("No se pudieron cargar algunas teselas. Puedes introducir las coordenadas manualmente.")).addTo(m);
 marker.current=L.marker([0,0],{icon:L.divIcon({className:"site-pin",html:"📍",iconSize:[30,30],iconAnchor:[15,30]})});
 m.on("click",e=>latest.current.onPick?.(e.latlng.lat,((e.latlng.lng+180)%360+360)%360-180));
 sync();observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(node.current);
 }).catch(()=>{if(!disposed)setError("No se pudo inicializar el mapa.");});
 return()=>{disposed=true;observer?.disconnect();map.current?.remove();map.current=null;marker.current=null;};
 },[]);
 useEffect(()=>{sync();},[latitude,longitude]);
 return <div><div ref={node} style={{height:260,width:"100%",borderRadius:10,zIndex:0}} aria-label="Mapa de ubicación"/>{error&&<p role="status" className="muted">{error}</p>}</div>;
}
