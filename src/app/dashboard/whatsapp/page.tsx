import {redirect} from "next/navigation";
import {getSession} from "@/lib/auth";
import NotificationPreferences from "@/components/notification-preferences";
import Connection from "./connection";
import TestMessage from "./test-message";
import TemplateEditor from "./template-editor";
export const dynamic="force-dynamic";
export default async function WhatsAppPage(){
 const session=await getSession();
 if(!session)redirect("/login");
 if(session.role!=="ADMIN")redirect("/dashboard");
 return <main className="main"><div className="eyebrow">Configuración</div><h1 className="h1">WhatsApp</h1><section className="card"><h2 className="section-title">Vinculación del dispositivo</h2><Connection/><p className="muted">Los envíos automáticos aún no están disponibles. El correo y el contacto manual son independientes.</p></section><section className="card"><h2 className="section-title">Configuración global de notificaciones</h2><NotificationPreferences scope="global" id="global"/></section><TemplateEditor/><TestMessage/></main>;
}
