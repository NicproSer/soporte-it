"use client";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
export const alerts=Swal.mixin({customClass:{container:"support-alert-container"},confirmButtonColor:"#1456c0",cancelButtonColor:"#64748b",confirmButtonText:"Aceptar",cancelButtonText:"Cancelar"});

