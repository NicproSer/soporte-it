import {z} from "zod";
const coord=(max:number)=>z.preprocess(v=>typeof v==="string"?(v.trim()===""?null:Number(v)):v,z.number().finite().min(-max).max(max).nullable());
export const siteSchema=z.object({name:z.string().trim().min(1).max(160),address:z.string().trim().min(1).max(500),latitude:coord(90),longitude:coord(180),directions:z.string().trim().max(1000).optional().nullable()}).refine(v=>(v.latitude===null)===(v.longitude===null),{message:"Introduce ambas coordenadas o ninguna."});
