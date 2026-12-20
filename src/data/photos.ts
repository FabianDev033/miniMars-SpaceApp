/**
 * Fotos reales de Curiosity que se pueden ganar en el juego.
 * Las comunes son imágenes crudas de Navcam/Hazcam del repo; las raras,
 * épicas y la legendaria, las fotos de los nodos (NASA/JPL Photojournal).
 */
export type Rarity = "comun" | "rara" | "epica" | "legendaria";

export type MarsPhoto = {
  id: string;
  src: string;
  title: string;
  credit: string;
  rarity: Rarity;
};

export const PHOTOS: MarsPhoto[] = [
  { id: "raw-4527-799383126", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04527_opgs_edr_ncam_NRB_799383126EDR_D1151980TRAV01397M_.JPG", title: "Navcam · Sol 4527", credit: "NASA/JPL-Caltech · Navcam · Sol 4527", rarity: "comun" },
  { id: "raw-4527-799384323", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04527_opgs_edr_ncam_NRB_799384323EDR_D1152106TRAV01397M_.JPG", title: "Navcam · Sol 4527", credit: "NASA/JPL-Caltech · Navcam · Sol 4527", rarity: "comun" },
  { id: "raw-4527-799385581", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04527_opgs_edr_ncam_NRB_799385581EDR_D1152226TRAV01397M_.JPG", title: "Navcam · Sol 4527", credit: "NASA/JPL-Caltech · Navcam · Sol 4527", rarity: "comun" },
  { id: "raw-4744-818634586", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04744_opgs_edr_fcam_FRB_818634586EDR_F1200232FHAZ00337M_.JPG", title: "Hazcam · Sol 4744", credit: "NASA/JPL-Caltech · Hazcam · Sol 4744", rarity: "comun" },
  { id: "raw-4744-818631220", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04744_opgs_edr_ncam_NRB_818631220EDR_S1200232NCAM00594M_.JPG", title: "Navcam · Sol 4744", credit: "NASA/JPL-Caltech · Navcam · Sol 4744", rarity: "comun" },
  { id: "raw-4747-818900417", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04747_opgs_edr_ncam_NLB_818900417EDR_S1200232NCAM00593M_.JPG", title: "Navcam · Sol 4747", credit: "NASA/JPL-Caltech · Navcam · Sol 4747", rarity: "comun" },
  { id: "raw-4748-818993153", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NLB_818993153EDR_D1200232TRAV01462M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4748-818995614", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NLB_818995614EDR_F1200346NCAM00272M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4748-818995698", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NLB_818995698EDR_F1200346NCAM00272M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4748-818995729", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NLB_818995729EDR_F1200346NCAM00272M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4748-818990523", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NRB_818990523EDR_S1200232NCAM00594M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4748-818996184", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04748_opgs_edr_ncam_NRB_818996184EDR_S1200346NCAM00273M_.JPG", title: "Navcam · Sol 4748", credit: "NASA/JPL-Caltech · Navcam · Sol 4748", rarity: "comun" },
  { id: "raw-4750-819166412", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NLB_819166412EDR_S1200346NCAM00593M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166672", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NLB_819166672EDR_S1200346NCAM00593M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819154723", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819154723EDR_M1200346NCAM00579M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819154802", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819154802EDR_M1200346NCAM00579M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819155345", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819155345EDR_S1200346NCAM00567M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166672-r", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819166672EDR_S1200346NCAM00593M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166730", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819166730EDR_M1200346NCAM00579M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166802", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819166802EDR_M1200346NCAM00579M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166828", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819166828EDR_M1200346NCAM00579M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819166988", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819166988EDR_S1200346NCAM00567M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "raw-4750-819167066", src: "/imagenes/_mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_04750_opgs_edr_ncam_NRB_819167066EDR_S1200346NCAM00567M_.JPG", title: "Navcam · Sol 4750", credit: "NASA/JPL-Caltech · Navcam · Sol 4750", rarity: "comun" },
  { id: "pia26552", src: "/imagenes/video_ia/1_escena1_PIA26552_HD.jpg", title: "Rampa de entrada al boxwork", credit: "NASA/JPL-Caltech · Mastcam · PIA26552", rarity: "rara" },
  { id: "pia26364", src: "/imagenes/video_ia/2_escena2_PIA26364_HD.jpg", title: "Talud con bloques fracturados", credit: "NASA/JPL-Caltech · Mastcam · PIA26364", rarity: "rara" },
  { id: "pia26558", src: "/imagenes/video_ia/3_escena4_PIA26558_HD.jpg", title: "Crestas minerales boxwork", credit: "NASA/JPL-Caltech · Mastcam · PIA26558", rarity: "rara" },
  { id: "pia26697", src: "/imagenes/4_muestreo_nodulos_PIA26697.jpg", title: "Nódulos de cerca", credit: "NASA/JPL-Caltech · MAHLI · PIA26697", rarity: "epica" },
  { id: "pia26552-pano", src: "/imagenes/album/pano_PIA26552.jpg", title: "Panorámica de Mount Sharp", credit: "NASA/JPL-Caltech · Mastcam · PIA26552", rarity: "legendaria" },
];

export const PHOTO_BY_ID = Object.fromEntries(PHOTOS.map((p) => [p.id, p]));

export const PHOTO_POOL: Record<Rarity, string[]> = {
  comun: PHOTOS.filter((p) => p.rarity === "comun").map((p) => p.id),
  rara: PHOTOS.filter((p) => p.rarity === "rara").map((p) => p.id),
  epica: PHOTOS.filter((p) => p.rarity === "epica").map((p) => p.id),
  legendaria: PHOTOS.filter((p) => p.rarity === "legendaria").map((p) => p.id),
};
