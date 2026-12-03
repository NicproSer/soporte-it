export const VISIT_TIME_ZONE = "America/Caracas";
export function venezuelaInput(date = new Date()): string {
 const parts = new Intl.DateTimeFormat("en-CA",{timeZone:VISIT_TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
 const p=(type:string)=>parts.find(x=>x.type===type)?.value;
 return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}
// Current Venezuelan civil time is UTC-04:00. Inputs are wall-clock values, not browser-local times.
export function venezuelaToISO(value:string):string {
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error("Fecha y hora inválidas.");
 const date=new Date(value+"-04:00");
 if(!Number.isFinite(date.getTime())||venezuelaInput(date)!==value)throw new Error("Fecha y hora inválidas.");
 return date.toISOString();
}
