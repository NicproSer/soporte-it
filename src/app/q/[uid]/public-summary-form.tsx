"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {Pencil,Save} from "lucide-react";
import {alerts} from "@/lib/alerts";
export default function PublicSummaryForm({uid,id,initial}:{uid:string,id:string,initial:string}){
 const [value,setValue]=useState(initial);const [editing,setEditing]=useState(false);const [busy,setBusy]=useState(false);const router=useRouter();
 return <div style={{marginTop:12}}>{!editing?<button type="button" className="btn" style={{color:"#1456c0",background:"#eaf1fb",border:0,borderRadius:9,padding:9}} onClick={()=>{setValue(initial);setEditing(true)}}><Pencil size={14}/> Editar resumen público</button>:<form onSubmit={async e=>{e.preventDefault();setBusy(true);try{const r=await fetch("/api/q/"+encodeURIComponent(uid)+"/historial",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,publicSummary:value})});if(!r.ok)throw Error("No se pudo guardar.");router.refresh();setEditing(false);await alerts.fire({icon:"success",title:"Resumen actualizado"});}catch{await alerts.fire({icon:"error",title:"No se pudo guardar el resumen"});}finally{setBusy(false)}}}>
 <label><span className="field-label">Resumen público (sin datos privados)</span><textarea style={{width:"100%",border:"1px solid #cbd5e1",borderRadius:10,padding:12,marginTop:6}} rows={4} maxLength={2000} value={value} onChange={e=>setValue(e.target.value)}/></label><p className="muted">{value.length}/2000 · Vacío retira el resumen.</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button disabled={busy} style={{background:"#1456c0",color:"white",border:0,borderRadius:9,padding:10}}><Save size={14}/> Guardar</button><button type="button" disabled={busy} onClick={()=>setEditing(false)}>Cancelar</button></div>
 </form>}</div>
}
