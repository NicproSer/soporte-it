"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
export default function PublicSummaryForm({uid,id,initial}:{uid:string,id:string,initial:string}){
 const [value,setValue]=useState(initial);const [message,setMessage]=useState("");const router=useRouter();
 return <form onSubmit={async e=>{e.preventDefault();try{const r=await fetch("/api/q/"+encodeURIComponent(uid)+"/historial",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,publicSummary:value})});setMessage(r.ok?"Resumen actualizado.":"No se pudo guardar.");if(r.ok)router.refresh();}catch{setMessage("Error de conexión.");}}}>
 <label>Resumen público (sin credenciales ni datos privados)<textarea maxLength={2000} value={value} onChange={e=>setValue(e.target.value)}/></label><button>Guardar resumen público</button><p role="status">{message}</p>
 </form>;
}
