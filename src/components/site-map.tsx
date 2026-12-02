"use client";
import {useEffect,useRef} from "react";
import type {Map as LeafletMap, Marker} from "leaflet";
import "leaflet/dist/leaflet.css";
export default function SiteMap({latitude,longitude,onPick}:{latitude:number|null,longitude:number|null,onPick?:(lat:number,lon:number)=>void}){
 const node=useRef<HTMLDivElement>(null);
 const map=useRef<LeafletMap|null>(null);
 const marker=useRef<Marker|null>(null);
 const pick=useRef(onPick);pick.current=onPick;
 useEffect(()=>{
 let disposed=false;
 void import("leaflet").then(L=>{
 if(disposed||!node.current)return;
 const valid=latitude!==null&&longitude!==null;
 const m=L.map(node.current).setView(valid?[latitude!,longitude!]:[0,0],valid?16:2);map.current=m;
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(m);
 marker.current=L.marker(valid?[latitude!,longitude!]:[0,0],{icon:L.divIcon({className:"site-pin",html:"📍",iconSize:[30,30],iconAnchor:[15,30]})});
 if(valid)marker.current.addTo(m);
 m.on("click",e=>{if(pick.current)pick.current(e.latlng.lat,e.latlng.lng);});
 });
 return()=>{disposed=true;map.current?.remove();map.current=null;marker.current=null;};
 },[]);
 useEffect(()=>{if(map.current&&marker.current&&latitude!==null&&longitude!==null){marker.current.setLatLng([latitude,longitude]).addTo(map.current);map.current.setView([latitude,longitude],Math.max(map.current.getZoom(),15));}},[latitude,longitude]);
 return <div ref={node} style={{height:260,width:"100%",borderRadius:10,zIndex:0}} aria-label="Mapa de ubicación"/>;
}
