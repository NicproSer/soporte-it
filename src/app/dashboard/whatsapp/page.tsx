import {redirect} from "next/navigation";
import {MessageCircle} from "lucide-react";
import {getSession} from "@/lib/auth";
import {whatsappStatus} from "@/lib/whatsapp/gateway";
export const dynamic="force-dynamic";
const labels={DISABLED:"Desactivado",UNCONFIGURED:"Configuración incompleta",UNAVAILABLE:"Servicio no disponible",DISCONNECTED:"Desconectado",CONNECTING:"Conectando",CONNECTED:"Conectado"};
export default async function WhatsAppPage(){
 const session=await getSession();
 if(!session)redirect("/login");
 if(session.role!=="ADMIN")redirect("/dashboard");
 const state=await whatsappStatus();
 return <main className="main"><div className="eyebrow">Configuración</div><h1 className="h1">WhatsApp</h1><section className="card"><div className="section-head"><h2 className="section-title"><MessageCircle size={20}/> Estado del servicio</h2><span className="pill">{labels[state]}</span></div><p className="muted">Integración en preparación. Los envíos automáticos y la vinculación QR aún no están disponibles. El contacto manual y el correo siguen funcionando de forma independiente.</p><a className="btn-ghost" href="/dashboard/whatsapp">Actualizar estado</a></section></main>;
}
