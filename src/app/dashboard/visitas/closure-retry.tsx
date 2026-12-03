"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {alerts} from "@/lib/alerts";
export default function ClosureRetry({visitId,status}:{visitId:string;status:string}){
 const [busy,setBusy]=useState(false);const router=useRouter();
 const labels:Record<string,string>={PENDING:"Pendiente",SENDING:"Enviando",FAILED:"Fallido",SENT:"Enviado a SMTP",SKIPPED:"No solicitado",NO_RECIPIENT:"Sin destinatario válido"};
 async function retry(){setBusy(true);try{const r=await fetch("/api/tickets/cerrar/reintentar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitId})});if(!r.ok)throw Error("No se pudo programar el reintento.");await alerts.fire({icon:"success",title:"Reintento programado",text:"Actualiza el panel para consultar el resultado."});router.refresh();}catch{await alerts.fire({icon:"error",title:"No se pudo reintentar"});}finally{setBusy(false);}}
 return <div><span className="item-sub">Correo de cierre: {labels[status]??status}</span>{["FAILED","PENDING"].includes(status)&&<button type="button" className="propose-button" disabled={busy} onClick={retry}>Reintentar correo</button>}</div>;
}
