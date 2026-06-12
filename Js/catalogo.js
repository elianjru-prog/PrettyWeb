// ===========================
// PRETTY ROOM - CATALOGO.JS
// ===========================

// --- DATOS DE PRODUCTOS ---
// Para AGREGAR un producto: copia un bloque { ... } y cambia los datos.
// id: identificador único SIN espacios (se usa en la URL de la página de producto)
// categoria: "solar" | "acne" | "hidratacion" | "limpieza" | "serums"
// imagen: pega aquí la URL de la imagen del producto (con fondo blanco preferiblemente)
// agotado: true / false
const PRODUCTOS = [
  {
    "id": "anthelios-uvmune-400",
    "nombre": "Anthelios UVMune 400 Invisible Fluid SPF50+",
    "marca": "La Roche-Posay",
    "precio": 1500,
    "categoria": "solar",
    "imagen": "",
    "badge": "Top ventas",
    "estrellas": 5,
    "reviews": 98,
    "agotado": false,
    "descripcion": "Protector solar facial con tecnología UVMune 400 que protege contra los rayos UVA ultra largos. Textura fluida invisible, no deja residuo blanco. Resistente al agua y al sudor. Ideal para todo tipo de piel, incluso sensible."
  },
  {
    "id": "panoxyl-foaming-wash",
    "nombre": "Acne Foaming Wash 5.5 oz",
    "marca": "PanOxyl",
    "precio": 1100,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 74,
    "agotado": false,
    "descripcion": "Limpiador facial en espuma con 10% de peróxido de benzoilo, la máxima concentración disponible sin receta. Combate el acné desde la raíz eliminando las bacterias que lo causan. Úsalo sobre piel húmeda, deja actuar y enjuaga."
  },
  {
    "id": "rilastil-acnestil-mousse",
    "nombre": "Acnestil Gel en Mousse Limpiador",
    "marca": "Rilastil",
    "precio": 1274,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4,
    "reviews": 45,
    "agotado": false,
    "descripcion": "Limpiador espumoso que elimina sebo e impurezas sin resecar; se usa mañana y noche con enjuague, indicado para piel grasa o con acné."
  },
  {
    "id": "martiderm-acniover-nocturno",
    "nombre": "Acniover Renovador Nocturno",
    "marca": "Martiderm",
    "precio": 2750,
    "categoria": "acne",
    "imagen": "",
    "badge": "Nuevo",
    "estrellas": 5,
    "reviews": 31,
    "agotado": false,
    "descripcion": "Tratamiento renovador de uso nocturno para pieles con imperfecciones. Ayuda a renovar la piel mientras duermes."
  },
  {
    "id": "martiderm-active-body-spf50",
    "nombre": "Active Body Lotion SPF 50 — 200 ml",
    "marca": "Martiderm",
    "precio": 2100,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 22,
    "agotado": false,
    "descripcion": "Loción corporal con protección solar SPF 50. Protege e hidrata la piel del cuerpo. Presentación de 200 ml."
  },
  {
    "id": "martiderm-active-d-hydra",
    "nombre": "Active D Hydra Gel 50 ml",
    "marca": "Martiderm",
    "precio": 1950,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Gel hidratante facial con vitamina D. Hidratación ligera de rápida absorción. Presentación de 50 ml."
  },
  {
    "id": "martiderm-acniover-spray",
    "nombre": "Acniover Corporal Spray 150 ml",
    "marca": "Martiderm",
    "precio": 2750,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 5,
    "reviews": 27,
    "agotado": false,
    "descripcion": "Spray corporal para tratar imperfecciones en zonas como espalda y pecho. Formato en spray de fácil aplicación. 150 ml."
  },
  {
    "id": "panoxyl-treatment-bar",
    "nombre": "Acne Treatment Bar 1.5 oz",
    "marca": "PanOxyl",
    "precio": 500,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 53,
    "agotado": false,
    "descripcion": "Ayuda a combatir el acné en rostro y cuerpo, eliminar grasa y destapar poros. Úsala sobre piel húmeda, masajea suavemente y enjuaga bien."
  },
  {
    "id": "rilastil-acnestil-attiva",
    "nombre": "Acnestil Attiva",
    "marca": "Rilastil",
    "precio": 0,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4,
    "reviews": 12,
    "agotado": true,
    "descripcion": "Tratamiento antiacné que reduce imperfecciones e inflamación y ayuda a prevenir marcas."
  },
  {
    "id": "rilastil-acnestil-purificante",
    "nombre": "Acnestil Gel Purificante 400 ml",
    "marca": "Rilastil",
    "precio": 0,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4,
    "reviews": 9,
    "agotado": true,
    "descripcion": "Gel limpiador seborregulador que ayuda a prevenir brotes."
  },
  {
    "id": "rilastil-acnestil-pb-serum",
    "nombre": "Acnestil PB Serum",
    "marca": "Rilastil",
    "precio": 0,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": true,
    "descripcion": "Sérum concentrado que reduce granos y marcas postacné."
  },
  {
    "id": "rilastil-acnestil-spray",
    "nombre": "Acnestil Spray Corporal Antiacné",
    "marca": "Rilastil",
    "precio": 0,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4,
    "reviews": 7,
    "agotado": true,
    "descripcion": "Tratamiento en spray para acné corporal (espalda, pecho)."
  },
  {
    "id": "avene-agua-thermale-300ml",
    "nombre": "Agua Thermale Avène 300ml",
    "marca": "Avène",
    "precio": 0,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": true,
    "descripcion": "Spray calmante e hidratante para rostro y cuerpo; se aplica libremente sin enjuagar, apto para todo tipo de piel."
  },
  {
    "id": "avene-cleanance-aqua-gel",
    "nombre": "Avene Cleanance Aqua Gel",
    "marca": "Avène",
    "precio": 0,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": true,
    "descripcion": "Hidratante en gel para pieles con tendencia acneica. Ligero y de rápida absorción."
  },
  {
    "id": "avene-cleanance-serum",
    "nombre": "Avene Cleanance Serum",
    "marca": "Avène",
    "precio": 2000,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum exfoliante con AHA y BHA que reduce imperfecciones, marcas y poros visibles. Ideal para piel grasa o acneica."
  },
  {
    "id": "avene-fluide-teinte-spf-50plus",
    "nombre": "Avène Fluide Teinté SPF 50+",
    "marca": "Avène",
    "precio": 1860,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Fotoprotector facial con color y acabado mate. Protege, unifica el tono y controla brillo. Ideal para piel mixta a grasa."
  },
  {
    "id": "avene-cicalfate-crema-40-ml",
    "nombre": "Avène Cicalfate Crema 40 ml",
    "marca": "Avène",
    "precio": 850,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema reparadora multireparadora que calma, regenera y purifica la piel sensible o irritada."
  },
  {
    "id": "avene-cicalfateplus-solar",
    "nombre": "Avène Cicalfate+ Solar",
    "marca": "Avène",
    "precio": 1400,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Protector solar reparador que protege la piel sensible o tras procedimientos dermatológicos."
  },
  {
    "id": "avene-cleanance-comedomed-peeling",
    "nombre": "Avène Cleanance Comedomed Peeling",
    "marca": "Avène",
    "precio": 1450,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Tratamiento peeling antiimperfecciones que reduce granos y marcas postacné. Ideal para piel grasa."
  },
  {
    "id": "avene-cleanance-gel-limpiador-200ml",
    "nombre": "Avène Cleanance Gel Limpiador 200ml",
    "marca": "Avène",
    "precio": 1200,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Gel limpiador purificante que elimina sebo e impurezas. Indicado para piel grasa o acneica."
  },
  {
    "id": "avene-cleanance-limpiador-400-ml",
    "nombre": "Avène Cleanance Limpiador 400 ml",
    "marca": "Avène",
    "precio": 2000,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpiador purificante en formato grande para piel grasa o con tendencia acneica."
  },
  {
    "id": "avene-hyaluron-activ-b3-serum",
    "nombre": "Avène Hyaluron Activ B3 Serum",
    "marca": "Avène",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum antiedad celular con ácido hialurónico y vitamina B3 que rellena y reactiva la piel."
  },
  {
    "id": "avene-hydrance-boost-serum",
    "nombre": "Avène Hydrance Boost Serum",
    "marca": "Avène",
    "precio": 1600,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum concentrado de hidratación intensa para piel deshidratada. Refresca y aporta luminosidad."
  },
  {
    "id": "avene-ultra-fluid-spf-50plus",
    "nombre": "Avène Ultra Fluid SPF 50+",
    "marca": "Avène",
    "precio": 1850,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Protector solar facial ultra ligero, invisible y resistente al agua. Apto para piel sensible."
  },
  {
    "id": "babe-agua-micelar",
    "nombre": "Agua Micelar Babé",
    "marca": "Babé",
    "precio": 1100,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Solución limpiadora que elimina maquillaje e impurezas sin irritar; se usa con algodón mañana y/o noche sin enjuagar, apta para todo tipo de piel, incluso sensible."
  },
  {
    "id": "babe-kit-de-viaje",
    "nombre": "Babé Kit de Viaje",
    "marca": "Babé",
    "precio": 2000,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Kit Viaje BABÉ Travel Size: Jabón de Aceite, Loción Urea 10%, Gel Íntimo y Gel Micelar. Tus esenciales de cuidado dermatológico en formato mini, ideales para llevar en tu maleta a donde vayas."
  },
  {
    "id": "babe-gel-higiene-intimo",
    "nombre": "Gel Higiene Íntimo Babé",
    "marca": "Babé",
    "precio": 750,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Limpiador suave para la zona íntima que respeta el pH y previene irritaciones; se usa a diario en la ducha, indicado para piel/mucosa sensible."
  },
  {
    "id": "babe-purifying-cleansing-gel",
    "nombre": "Purifying Cleansing Gel Babé",
    "marca": "Babé",
    "precio": 950,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Gel limpiador purificante que elimina exceso de sebo e impurezas; se usa mañana y noche con enjuague, indicado para piel grasa o acneica."
  },
  {
    "id": "babe-super-fluid-protector-matificante",
    "nombre": "Super Fluid Protector Matificante Babé",
    "marca": "Babé",
    "precio": 1370,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Protector solar fluido de acabado mate que controla brillo; se usa cada mañana con reaplicación, ideal para piel mixta a grasa."
  },
  {
    "id": "bioderma-pigmentbio-areas-sensibles",
    "nombre": "Bioderma Pigmentbio Áreas Sensibles",
    "marca": "Bioderma",
    "precio": 3650,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Tratamiento despigmentante suave para zonas delicadas que aclara y unifica el tono sin irritar; se aplica 1–2 veces al día sobre piel limpia, ideal para piel sensible con hiperpigmentación localizada."
  },
  {
    "id": "bioderma-hydrabio-gel-crème",
    "nombre": "Hydrabio Gel-Crème Bioderma",
    "marca": "Bioderma",
    "precio": 3700,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Hidratante en gel-crema que aporta agua y luminosidad sin sensación pesada; se aplica mañana y/o noche tras el sérum, ideal para piel normal a mixta deshidratada o apagada."
  },
  {
    "id": "biretix-limpiador-purificante-piel-grasa",
    "nombre": "Biretix Limpiador Purificante Piel Grasa",
    "marca": "Biretix",
    "precio": 1450,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Gel limpiador que elimina sebo e impurezas sin resecar; se usa mañana y noche con enjuague, indicado para piel grasa o con tendencia acneica."
  },
  {
    "id": "biretix-mascarilla-seborreguladora-piel-grasa",
    "nombre": "Biretix Mascarilla Seborreguladora Piel Grasa",
    "marca": "Biretix",
    "precio": 1600,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Mascarilla purificante que absorbe grasa, desobstruye poros y reduce brillo; se usa 1–2 veces/semana, ideal para piel grasa o acneica."
  },
  {
    "id": "biretix-tri-active-gel-anti-imperfecciones",
    "nombre": "Biretix Tri-Active Gel Anti Imperfecciones",
    "marca": "Biretix",
    "precio": 1450,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Tratamiento antiimperfecciones que reduce granos, marcas y textura irregular; se aplica 1–2 veces al día en zonas afectadas, ideal para piel grasa o con acné."
  },
  {
    "id": "cerave-facial-moisturizing-lotion-am",
    "nombre": "Facial Moisturizing Lotion Cerave AM",
    "marca": "CeraVe",
    "precio": 1200,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "La Facial Moisturizing Lotion AM de CeraVe hidrata, protege con SPF y ayuda a fortalecer la barrera cutánea. Aplícala cada mañana sobre la piel limpia."
  },
  {
    "id": "cerave-facial-moisturizing-lotion-pm",
    "nombre": "Facial Moisturizing Lotion Cerave PM",
    "marca": "CeraVe",
    "precio": 1200,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "La Facial Moisturizing Lotion PM de CeraVe hidrata, ayuda a reparar la barrera cutánea y calma la piel durante la noche. Aplícala sobre la piel limpia antes de dormir."
  },
  {
    "id": "cerave-foaming-facial-cleanser-3-oz",
    "nombre": "Foaming Facial Cleanser Cerave 3 oz",
    "marca": "CeraVe",
    "precio": 600,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "Ayuda a limpiar exceso de grasa, suciedad y maquillaje sin resecar. Úsalo sobre piel húmeda, masajea suavemente y enjuaga mañana y noche."
  },
  {
    "id": "cerave-hydrating-cleanser-3-oz",
    "nombre": "Hydrating Cleanser Cerave 3 oz",
    "marca": "CeraVe",
    "precio": 600,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "Ayuda a limpiar e hidratar la piel sin alterar la barrera cutánea. Úsalo sobre piel húmeda, masajea suavemente y enjuaga mañana y noche."
  },
  {
    "id": "cerave-moisturizing-cream-189-oz",
    "nombre": "Moisturizing Cream Cerave 1.89 oz",
    "marca": "CeraVe",
    "precio": 600,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "La Moisturizing Cream de CeraVe hidrata profundamente, ayuda a reparar la barrera cutánea y calma la resequedad sin sensación grasosa. Aplícala en rostro y cuerpo sobre la piel limpia según necesidad."
  },
  {
    "id": "cerave-retinol-serum",
    "nombre": "Retinol Serum Cerave",
    "marca": "CeraVe",
    "precio": 1500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 35,
    "agotado": false,
    "descripcion": "El Retinol Serum de CeraVe ayuda a mejorar textura, manchas, poros y líneas finas mientras hidrata la piel. Úsalo de noche sobre piel limpia, comenzando 2-3 veces por semana."
  },
  {
    "id": "darrow-actine-fps50-tono-medio-40ml",
    "nombre": "DW Actine FPS50 Tono Medio 40ml",
    "marca": "Darrow",
    "precio": 1300,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Protector solar con color que unifica tono y controla brillo. Ideal para piel grasa/mixta. Aplicar en la mañana y reaplicar."
  },
  {
    "id": "darrow-actine-fps50-tono-oscuro-40ml",
    "nombre": "DW Actine FPS50 Tono Oscuro 40ml",
    "marca": "Darrow",
    "precio": 1300,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Protector solar con color que protege y mejora apariencia de la piel. Ideal para piel mixta a grasa. Usar como último paso en la mañana."
  },
  {
    "id": "darrow-actine-gel-140ml",
    "nombre": "DW Actine Gel 140ml",
    "marca": "Darrow",
    "precio": 800,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Gel limpiador que controla grasa y previene brotes. Ideal para piel grasa/acneica. Usar mañana y noche sobre piel húmeda."
  },
  {
    "id": "darrow-actine-solar-one-fps50-40ml",
    "nombre": "DW Actine Solar One FPS50 40ml",
    "marca": "Darrow",
    "precio": 1500,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Protector solar ligero que controla grasa y protege de rayos UV. Ideal para piel grasa/acneica. Usar diariamente y reaplicar."
  },
  {
    "id": "ducray-keracnyl-gel-limpiador",
    "nombre": "Ducray Keracnyl Gel Limpiador",
    "marca": "Ducray",
    "precio": 1050,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpiador purificante que ayuda a reducir imperfecciones y controlar brillo. Ideal para piel acneica. Usar dos veces al día."
  },
  {
    "id": "ducray-keracnyl-serum",
    "nombre": "Ducray Keracnyl Serum",
    "marca": "Ducray",
    "precio": 1800,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum antiacné que reduce imperfecciones y marcas. Ideal para piel grasa/acneica. Usar de noche."
  },
  {
    "id": "elta-uv-daily-spf40-tinted",
    "nombre": "EltaMD UV Daily SPF40 Tinted",
    "marca": "EltaMD",
    "precio": 2100,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 5,
    "reviews": 22,
    "agotado": false,
    "descripcion": "Protector solar con color que hidrata, protege y unifica el tono. Ideal para piel normal/mixta. Aplicar en la mañana como base ligera."
  },
  {
    "id": "eucerin-antipigment-contorno-de-ojos",
    "nombre": "Eucerin Antipigment Contorno de Ojos",
    "marca": "Eucerin",
    "precio": 2150,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Tratamiento específico para ojeras hiperpigmentadas y tono desigual periocular; se aplica mañana y noche en pequeña cantidad alrededor del ojo, indicado para piel sensible del contorno."
  },
  {
    "id": "eucerin-antipigment-crema-de-manos",
    "nombre": "Eucerin Antipigment Crema de Manos",
    "marca": "Eucerin",
    "precio": 1300,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Crema despigmentante para manos que aclara manchas y protege del fotoenvejecimiento; se usa varias veces al día según necesidad, ideal para todo tipo de piel de manos con hiperpigmentación."
  },
  {
    "id": "eucerin-antipigment-crema-facial-de-dia",
    "nombre": "Eucerin Antipigment Crema Facial de Día",
    "marca": "Eucerin",
    "precio": 2200,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Crema despigmentante de día que reduce manchas y previene su reaparición con Thiamidol, mientras su SPF30 protege del sol y evita que se oscurezcan."
  },
  {
    "id": "eucerin-antipigment-gel-limpiador-400-ml",
    "nombre": "Eucerin Antipigment Gel Limpiador 400 ml",
    "marca": "Eucerin",
    "precio": 1550,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Limpiador antimanchas en formato grande que elimina impurezas mientras ayuda a mejorar la uniformidad del tono. Apto para todo tipo de piel."
  },
  {
    "id": "eucerin-antipigment-gel-limpiador-antimanchas-200-ml",
    "nombre": "Eucerin Antipigment Gel Limpiador Antimanchas 200 ml",
    "marca": "Eucerin",
    "precio": 1200,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Limpiador que elimina impurezas mientras ayuda a mejorar la uniformidad del tono; se usa mañana y noche, apto para todo tipo de piel con manchas."
  },
  {
    "id": "eucerin-antipigment-ultra-light-serum",
    "nombre": "Eucerin Antipigment Ultra Light Serum",
    "marca": "Eucerin",
    "precio": 1915,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Sérum antimanchas de textura ligera que corrige hiperpigmentación y unifica el tono sin sensación pesada; se usa mañana y/o noche antes de la crema."
  },
  {
    "id": "eucerin-aquaphor-labios",
    "nombre": "Eucerin Aquaphor Labios",
    "marca": "Eucerin",
    "precio": 500,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Bálsamo reparador labial que nutre y protege labios secos o agrietados. Ideal para uso diario."
  },
  {
    "id": "eucerin-aquaphor-pomada-reparadora",
    "nombre": "Eucerin Aquaphor Pomada Reparadora",
    "marca": "Eucerin",
    "precio": 800,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "La Eucerin Aquaphor Pomada Reparadora es un ungüento reparador intensivo que se usa para proteger, hidratar y ayudar a regenerar la piel dañada o muy seca."
  },
  {
    "id": "eucerin-aquaphor-spray-corporal-reparador",
    "nombre": "Eucerin Aquaphor Spray Corporal Reparador",
    "marca": "Eucerin",
    "precio": 1100,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "El Aquaphor Spray de Eucerin es un ungüento reparador en spray que se usa principalmente para hidratar, calmar y reparar la piel muy seca, irritada o agrietada."
  },
  {
    "id": "eucerin-crema-corporal-anti-pigment",
    "nombre": "Eucerin Crema Corporal Anti-Pigment",
    "marca": "Eucerin",
    "precio": 1350,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Crema despigmentante para zonas del cuerpo con manchas (brazos, escote, piernas); se aplica 1–2 veces al día sobre piel limpia, apta para todo tipo de piel corporal con hiperpigmentación."
  },
  {
    "id": "eucerin-dermatoclean-limpiador-piel-seca",
    "nombre": "Eucerin Dermatoclean Limpiador Piel Seca",
    "marca": "Eucerin",
    "precio": 1150,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Limpiador facial suave para piel seca o sensible que limpia sin alterar la barrera cutánea. Uso mañana y noche."
  },
  {
    "id": "eucerin-dermopure-crema-corporal-triple-effect",
    "nombre": "Eucerin Dermopure Crema Corporal Triple Effect",
    "marca": "Eucerin",
    "precio": 2200,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Crema corporal con triple acción para piel con tendencia acneica corporal. Hidrata y ayuda a reducir imperfecciones."
  },
  {
    "id": "eucerin-dual-serum-facial-antipigment",
    "nombre": "Eucerin Dual Serum Facial Antipigment",
    "marca": "Eucerin",
    "precio": 2280,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Sérum antimanchas de doble acción que reduce manchas y aporta hidratación/luminosidad; se aplica mañana y noche antes de la crema, ideal para todo tipo de piel con hiperpigmentación o tono desigual."
  },
  {
    "id": "eucerin-oil-control-tono-claro-spf-50",
    "nombre": "Eucerin Oil Control Tono Claro SPF 50",
    "marca": "Eucerin",
    "precio": 1400,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Protector solar facial con color tono claro y acabado mate para piel grasa o con tendencia acneica."
  },
  {
    "id": "eucerin-oil-control-tono-medio-spf-50",
    "nombre": "Eucerin Oil Control Tono Medio SPF 50",
    "marca": "Eucerin",
    "precio": 1400,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Protector solar facial con color tono medio y acabado mate para piel grasa o con tendencia acneica."
  },
  {
    "id": "eucerin-gel-limpiador-post-imperfecciones-2-400-ml",
    "nombre": "Eucerin Gel Limpiador Post-Imperfecciones 2% 400 ml",
    "marca": "Eucerin",
    "precio": 1650,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Gel limpiador con ácido salicílico al 2% en formato grande para piel con imperfecciones. Limpia profundamente sin resecar."
  },
  {
    "id": "eucerin-gel-limpiador-post-imperfecciones-2",
    "nombre": "Eucerin Gel Limpiador Post-Imperfecciones 2%",
    "marca": "Eucerin",
    "precio": 1300,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Gel limpiador con ácido salicílico al 2% para piel con imperfecciones. Limpia profundamente sin resecar."
  },
  {
    "id": "eucerin-hyaluron-filler-plus-elasticity",
    "nombre": "Eucerin Hyaluron Filler + Elasticity",
    "marca": "Eucerin",
    "precio": 3360,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Crema antiedad con ácido hialurónico y bioxilift que mejora arrugas profundas y firmeza de la piel madura."
  },
  {
    "id": "eucerin-hyaluron-filler-gel-hidratante",
    "nombre": "Eucerin Hyaluron Filler Gel Hidratante",
    "marca": "Eucerin",
    "precio": 1700,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Hidratante en gel con ácido hialurónico que aporta agua y frescura sin grasa; se aplica mañana y noche tras el sérum, ideal para piel mixta a grasa o deshidratada que busca hidratación ligera."
  },
  {
    "id": "eucerin-locion-urea-10-corporal",
    "nombre": "Eucerin Loción Urea 10% Corporal",
    "marca": "Eucerin",
    "precio": 1400,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Hidratante corporal con urea al 10% que suaviza, alisa y repara la piel, ayudando en descamación leve o queratosis pilaris; se aplica 1–2 veces al día sobre la piel limpia."
  },
  {
    "id": "eucerin-oil-control-protector-solar",
    "nombre": "Eucerin Oil Control Protector Solar",
    "marca": "Eucerin",
    "precio": 1300,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Protector solar facial de alta protección que controla el exceso de grasa, deja un acabado mate sin brillo y ayuda a prevenir brotes, mientras protege la piel del daño solar."
  },
  {
    "id": "eucerin-pigment-control-protector-solar",
    "nombre": "Eucerin Pigment Control Protector Solar",
    "marca": "Eucerin",
    "precio": 1300,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Protector solar facial antimanchas que protege y ayuda a prevenir hiperpigmentación. Para piel con tendencia a manchas."
  },
  {
    "id": "eucerin-serum-corporal-antipigment-areas-sensibles",
    "nombre": "Eucerin Serum Corporal Antipigment Áreas Sensibles",
    "marca": "Eucerin",
    "precio": 1250,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Sérum despigmentante suave para zonas delicadas (axilas, entrepierna, bikini), ayuda a aclarar y unificar el tono sin irritar; se aplica 1–2 veces al día sobre piel limpia y seca."
  },
  {
    "id": "eucerin-triple-effect-serum",
    "nombre": "Eucerin Triple Effect Serum",
    "marca": "Eucerin",
    "precio": 1550,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 25,
    "agotado": false,
    "descripcion": "Sérum que reduce manchas, ilumina y suaviza líneas; se usa mañana y/o noche antes de la crema (de día con SPF), apto para todo tipo de piel con hiperpigmentación o primeros signos de edad."
  },
  {
    "id": "heliocare-body-glow",
    "nombre": "Heliocare Body Glow",
    "marca": "Heliocare",
    "precio": 2250,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector corporal con efecto luminoso que protege del sol mientras aporta un brillo sutil a la piel."
  },
  {
    "id": "heliocare-gel-oil-free-beige",
    "nombre": "Heliocare Gel Oil Free Beige",
    "marca": "Heliocare",
    "precio": 1900,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector facial con color que protege del sol, controla brillo y unifica el tono; se aplica cada mañana como último paso y se reaplica cada 2–3 h, ideal para piel mixta a grasa."
  },
  {
    "id": "heliocare-gel-oil-free-bronze",
    "nombre": "Heliocare Gel Oil Free Bronze",
    "marca": "Heliocare",
    "precio": 1900,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Protector solar con color tono bronce que protege y aporta cobertura ligera efecto buena cara; uso diario con reaplicación, indicado para piel mixta a grasa."
  },
  {
    "id": "heliocare-gel-oil-free-bronze-intense",
    "nombre": "Heliocare Gel Oil Free Bronze Intense",
    "marca": "Heliocare",
    "precio": 1900,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector con color más profundo que protege y unifica en pieles medias a oscuras; se usa cada mañana y reaplica, ideal para piel mixta/grasa."
  },
  {
    "id": "heliocare-gel-oil-free",
    "nombre": "Heliocare Gel Oil Free",
    "marca": "Heliocare",
    "precio": 1700,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Protector solar en gel oil-free sin color que protege y controla sebo; se aplica a diario con reaplicación, indicado para piel grasa o acneica."
  },
  {
    "id": "heliocare-spf-50-spray-200-ml",
    "nombre": "Heliocare SPF 50 Spray 200 ml",
    "marca": "Heliocare",
    "precio": 1850,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Protector solar corporal en spray de fácil aplicación. Protección amplia para todo el cuerpo."
  },
  {
    "id": "heliocare-invisible-spray-corporal",
    "nombre": "Heliocare Invisible Spray Corporal",
    "marca": "Heliocare",
    "precio": 1770,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector corporal en spray transparente de rápida absorción; se aplica generosamente antes del sol y se reaplica cada 2 h, apto para todo tipo de piel."
  },
  {
    "id": "heliocare-mineral-fluido-protector-solar",
    "nombre": "Heliocare Mineral Fluido Protector Solar",
    "marca": "Heliocare",
    "precio": 1700,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Protector solar 100% mineral fluido que protege piel sensible o intolerante; se aplica cada mañana con reaplicación, ideal para piel sensible o post-procedimientos."
  },
  {
    "id": "heliocare-pigment-solution-fluid-protector-solar",
    "nombre": "Heliocare Pigment Solution Fluid Protector Solar",
    "marca": "Heliocare",
    "precio": 1800,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector fluido antimanchas que protege y ayuda a prevenir hiperpigmentación; uso diario con reaplicación, indicado para piel con manchas."
  },
  {
    "id": "heliocare-stick-protector-solar",
    "nombre": "Heliocare Stick Protector Solar",
    "marca": "Heliocare",
    "precio": 1700,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector en barra para zonas específicas (labios, nariz, contorno, cicatrices); se aplica directamente y reaplica con facilidad, apto para todo tipo de piel."
  },
  {
    "id": "heliocare-sensation-protector-solar",
    "nombre": "Heliocare Sensation Protector Solar",
    "marca": "Heliocare",
    "precio": 2200,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector facial avanzado con tecnología Fernblock® para protección integral. Apto para todo tipo de piel."
  },
  {
    "id": "heliocare-water-gel-protector-solar",
    "nombre": "Heliocare Water Gel Protector Solar",
    "marca": "Heliocare",
    "precio": 1700,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 30,
    "agotado": false,
    "descripcion": "Fotoprotector en gel acuoso hidratante y ligero; se aplica cada mañana y reaplica, ideal para piel normal a mixta o deshidratada."
  },
  {
    "id": "isispharma-glyco-a-body",
    "nombre": "Isispharma Glyco A Body",
    "marca": "Isispharma",
    "precio": 2100,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Crema/peeling nocturno con ácido glicólico que exfolia, renueva la piel y mejora manchas, textura y foliculitis; se aplica por la noche en capa fina sobre piel limpia."
  },
  {
    "id": "isispharma-neotone-body",
    "nombre": "Isispharma Neotone Body",
    "marca": "Isispharma",
    "precio": 1850,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Loción corporal despigmentante que reduce manchas oscuras en zonas sensibles; se aplica 1–2 veces al día sobre piel limpia, ideal para todo tipo de piel corporal con manchas corporales."
  },
  {
    "id": "laroche-effaclar-serum",
    "nombre": "Effaclar Serum La Roche-Posay",
    "marca": "La Roche-Posay",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Effaclar Sérum: exfolia, reduce acné, marcas y poros. Con ácidos salicílico, glicólico y LHA. Úsalo de noche en piel grasa o acneica."
  },
  {
    "id": "laroche-effaclar-medicated-gel-cleanser-169-fl-oz",
    "nombre": "La Roche Effaclar Medicated Gel Cleanser 1.69 fl oz",
    "marca": "La Roche-Posay",
    "precio": 500,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "(Travel Size) Limpia profundamente, reduce grasa y ayuda a combatir el acné. Con ácido salicílico 2%. Úsalo mañana y noche en piel grasa o acneica."
  },
  {
    "id": "laroche-anthelios-uv-sunscreen-spf-50",
    "nombre": "La Roche-Posay Anthelios UV Sunscreen SPF 50",
    "marca": "La Roche-Posay",
    "precio": 2800,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Anthelios UV SPF 50: protector solar ligero de amplio espectro que protege contra rayos UVA/UVB, previene manchas y fotoenvejecimiento. Ideal para piel sensible. Uso diario."
  },
  {
    "id": "laroche-effaclar-gel",
    "nombre": "La Roche-Posay Effaclar Gel",
    "marca": "La Roche-Posay",
    "precio": 1150,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "Gel limpiador purificante que controla el sebo y previene imperfecciones. Para piel grasa o acneica."
  },
  {
    "id": "laroche-effaclar-medicated-gel-cleanser-34-oz",
    "nombre": "La Roche-Posay Effaclar Medicated Gel Cleanser 3.4 oz",
    "marca": "La Roche-Posay",
    "precio": 1550,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Effaclar Medicated Gel Cleanser: limpia profundamente, reduce grasa y ayuda a combatir el acné. Con ácido salicílico 2%. Úsalo mañana y noche en piel grasa o acneica."
  },
  {
    "id": "laroche-lipikar-applus-triple-repair",
    "nombre": "La Roche-Posay Lipikar AP+ Triple Repair",
    "marca": "La Roche-Posay",
    "precio": 1500,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Lipikar AP+ Triple Repair: hidrata hasta 48h, calma resequedad y repara la barrera cutánea. Ideal para piel seca, sensible o con tendencia atópica. Uso diario."
  },
  {
    "id": "laroche-mela-b3-serum",
    "nombre": "Mela B3 Serum La Roche-Posay",
    "marca": "La Roche-Posay",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Mela B3 Sérum: corrige manchas, unifica el tono y aporta luminosidad. Con Melasyl™ y niacinamida B3. Úsalo mañana y noche en piel con hiperpigmentación o tono desigual."
  },
  {
    "id": "laroche-retinol-b3-serum",
    "nombre": "Retinol B3 Serum La Roche-Posay",
    "marca": "La Roche-Posay",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Retinol B3 Sérum: reduce arrugas, manchas y textura irregular. Con retinol y vitamina B3. Úsalo de noche, ideal para piel con signos de edad o fotoenvejecimiento."
  },
  {
    "id": "laroche-serum-acido-hialuronico",
    "nombre": "Serum Ácido Hialurónico La Roche-Posay",
    "marca": "La Roche-Posay",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Hyalu B5 Sérum: hidrata, rellena y mejora elasticidad. Con ácido hialurónico y vitamina B5. Úsalo mañana y noche en todo tipo de piel, incluso sensible."
  },
  {
    "id": "laroche-toleriane-double-repair-face-moisturizer",
    "nombre": "Toleriane Double Repair Face Moisturizer",
    "marca": "La Roche-Posay",
    "precio": 1500,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Toleriane Double Repair Moisturizer: hidrata, repara la barrera cutánea y calma. Con ceramidas y niacinamida. Úsala mañana y noche en piel sensible o deshidratada."
  },
  {
    "id": "laroche-vitamina-cg-serum",
    "nombre": "Vitamina Cg Serum La Roche-Posay",
    "marca": "La Roche-Posay",
    "precio": 2500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 40,
    "agotado": false,
    "descripcion": "La Roche-Posay Vitamina Cg Sérum: ilumina, unifica y suaviza líneas finas. Con Vitamina Cg y ácido salicílico. Úsalo mañana/noche en piel opaca o sensible."
  },
  {
    "id": "martiderm-cremigel-activo-acniover",
    "nombre": "Martiderm Cremigel Activo Acniover",
    "marca": "Martiderm",
    "precio": 2500,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Tratamiento antiacné que reduce granos, sebo e inflamación y previene marcas; se aplica 1–2 veces al día en zonas afectadas, ideal para piel grasa o acneica."
  },
  {
    "id": "martiderm-gel-micelar-limpiador-200-ml",
    "nombre": "Martiderm Gel Micelar Limpiador 200 ml",
    "marca": "Martiderm",
    "precio": 1800,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Gel micelar limpiador que retira impurezas y maquillaje sin resecar. Ideal para todo tipo de piel."
  },
  {
    "id": "martiderm-gel-purificante-piel-grasa",
    "nombre": "Martiderm Gel Purificante Piel Grasa",
    "marca": "Martiderm",
    "precio": 2000,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Limpiador que elimina exceso de sebo e impurezas sin resecar; se usa mañana y noche con enjuague, indicado para piel grasa o con acné."
  },
  {
    "id": "martiderm-hyaluronic-firm",
    "nombre": "Martiderm Hyaluronic Firm",
    "marca": "Martiderm",
    "precio": 2700,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Sérum/ampolla con ácido hialurónico que hidrata intensamente y mejora firmeza y elasticidad; se aplica mañana y/o noche antes de la crema, ideal para piel deshidratada o con flacidez."
  },
  {
    "id": "martiderm-proteos-hydra-plus-sp",
    "nombre": "Martiderm Proteos Hydra Plus SP",
    "marca": "Martiderm",
    "precio": 1850,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Ampolla hidratante con vitamina C y protección solar que ilumina y protege; se usa por la mañana antes del SPF/crema, ideal para piel normal a seca o apagada."
  },
  {
    "id": "martiderm-proteos-screen-protector-solar",
    "nombre": "Martiderm Proteos Screen Protector Solar",
    "marca": "Martiderm",
    "precio": 1985,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Fotoprotector facial de alta protección con tecnología antiedad. Apto para todo tipo de piel."
  },
  {
    "id": "martiderm-proteos-screen-spf50plus-fluid-cream",
    "nombre": "Martiderm Proteos Screen SPF50+ Fluid Cream",
    "marca": "Martiderm",
    "precio": 1985,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Fotoprotector facial hidratante que protege y previene fotoenvejecimiento; se aplica cada mañana y se reaplica, apto para todo tipo de piel."
  },
  {
    "id": "martiderm-solucion-micelar-limpiadora-300-ml",
    "nombre": "Martiderm Solución Micelar Limpiadora 300 ml",
    "marca": "Martiderm",
    "precio": 1500,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 20,
    "agotado": false,
    "descripcion": "Solución micelar que limpia y desmaquilla suavemente sin enjuague. Apta para todo tipo de piel, incluso sensible."
  },
  {
    "id": "noreva-strivadiame-antiestrias-125ml",
    "nombre": "Noreva Strivadiame Antiestrías 125ml",
    "marca": "Noreva",
    "precio": 1750,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 10,
    "agotado": false,
    "descripcion": "Strivadiame Cuidado Concentrado Antiestrías, una crema de uso diario diseñada específicamente para prevenir y corregir la apariencia de las estrías."
  },
  {
    "id": "panoxyl-antimicrobial-purifying-mist",
    "nombre": "PanOxyl Antimicrobial Purifying Mist",
    "marca": "PanOxyl",
    "precio": 1200,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Ayuda a calmar rojeces, reducir bacterias y refrescar la piel sin resecar. Rocía sobre piel limpia y deja secar; úsalo durante el día según necesidad."
  },
  {
    "id": "panoxyl-overnight-spot-patches",
    "nombre": "PanOxyl Overnight Spot Patches",
    "marca": "PanOxyl",
    "precio": 800,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Ayudan a reducir granitos, absorber impurezas y proteger la zona mientras duermes. Colócalos sobre la piel limpia y seca durante toda la noche."
  },
  {
    "id": "rilastil-xerolact-gel-pieles-secas-750-ml",
    "nombre": "Rilastil Xerolact Gel Pieles Secas 750 ml",
    "marca": "Rilastil",
    "precio": 1784,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Gel limpiador nutritivo que limpia sin resecar y calma tirantez; uso diario en ducha, ideal para piel seca o muy seca."
  },
  {
    "id": "rilastil-xerolact-balsamo-hidratante-corporal",
    "nombre": "Rilastil Xerolact Bálsamo Hidratante Corporal",
    "marca": "Rilastil",
    "precio": 2708,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 12,
    "agotado": false,
    "descripcion": "Bálsamo corporal reparador que nutre intensamente y reduce sequedad/descamación; se aplica 1–2 veces al día, ideal para piel seca a muy seca o con queratosis."
  },
  {
    "id": "sensilis-agua-micelar",
    "nombre": "Sensilis Agua Micelar",
    "marca": "Sensilis",
    "precio": 1250,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpia y desmaquilla suavemente sin irritar; se usa con algodón mañana y/o noche sin enjuagar, ideal para todo tipo de piel, incluso sensible."
  },
  {
    "id": "sensilis-contorno-de-ojos-detox-y-rellenador",
    "nombre": "Sensilis Contorno de Ojos Detox y Rellenador",
    "marca": "Sensilis",
    "precio": 2745,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Hidrata, descongestiona y suaviza líneas del contorno; se aplica mañana y noche, ideal para ojeras y primeras arrugas."
  },
  {
    "id": "sensilis-invisible-y-light-protector-solar-corporal",
    "nombre": "Sensilis Invisible & Light Protector Solar Corporal",
    "marca": "Sensilis",
    "precio": 2020,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Fotoprotector corporal ligero e invisible; se aplica antes del sol y reaplica cada 2 h, apto para todo tipo de piel."
  },
  {
    "id": "sensilis-juicy-glow-cream",
    "nombre": "Sensilis Juicy Glow Cream",
    "marca": "Sensilis",
    "precio": 3150,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema iluminadora que aporta luminosidad y aspecto jugoso; se usa mañana y/o noche, ideal para piel apagada o normal-seca."
  },
  {
    "id": "sensilis-serum-antioxidante-y-antipolucion",
    "nombre": "Sensilis Serum Antioxidante y Antipolución",
    "marca": "Sensilis",
    "precio": 3387,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum antioxidante con vitamina C que protege del estrés oxidativo y contaminación, mejorando luminosidad; se aplica antes de la crema mañana y/o noche, para todo tipo de piel."
  },
  {
    "id": "sensilis-skin-glow-beyond-c-serum",
    "nombre": "Sensilis Skin Glow Beyond C Serum",
    "marca": "Sensilis",
    "precio": 3150,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum con vitamina C que ilumina y unifica tono; se usa mañana (y/o noche) antes de la crema y SPF, ideal para piel con manchas o apagada."
  },
  {
    "id": "sensilis-skin-glow-glycolic-gel",
    "nombre": "Sensilis Skin Glow Glycolic Gel",
    "marca": "Sensilis",
    "precio": 3450,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Gel renovador con ácido glicólico que mejora textura y luminosidad; se aplica preferible de noche, ideal para piel mixta/normal con manchas o poros."
  },
  {
    "id": "sensilis-the-cool-rescue-bruma",
    "nombre": "Sensilis The Cool Rescue Bruma",
    "marca": "Sensilis",
    "precio": 1446,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Bruma calmante que hidrata y refresca piel sensible o irritada; se aplica en cualquier momento sin enjuagar, apta para piel sensible."
  },
  {
    "id": "sensilis-upgrade-crema-antiarrugas-calma-rojeces",
    "nombre": "Sensilis Upgrade Crema Antiarrugas Calma Rojeces",
    "marca": "Sensilis",
    "precio": 3863,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema antiedad que reafirma, suaviza arrugas y reduce rojeces; se usa mañana y/o noche, ideal para piel sensible con signos de edad."
  },
  {
    "id": "sesderma-azelac-ru-serum",
    "nombre": "Sesderma Azelac RU Serum",
    "marca": "Sesderma",
    "precio": 3370,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Sérum despigmentante que reduce manchas y unifica el tono. Apto para todo tipo de piel. Usar mañana y/o noche sobre piel limpia; en el día siempre acompañar con protector solar."
  },
  {
    "id": "sesderma-repaskin-silk-touch-spf-50",
    "nombre": "Sesderma Repaskin Silk Touch SPF 50",
    "marca": "Sesderma",
    "precio": 1800,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Fotoprotector facial con acabado seda que protege e hidrata. Apto para todo tipo de piel."
  },
  {
    "id": "sesderma-sesbalance-serum-seborregulador-30ml",
    "nombre": "Sesderma Sesbalance Serum Seborregulador 30ml",
    "marca": "Sesderma",
    "precio": 2470,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Sérum seborregulador que controla el exceso de grasa y equilibra la piel. Ideal para piel grasa o mixta."
  },
  {
    "id": "sesderma-acglicolic-classic",
    "nombre": "Sesderma Acglicolic Classic",
    "marca": "Sesderma",
    "precio": 3450,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Tratamiento renovador con ácido glicólico que mejora textura, luminosidad y manchas. Para piel madura o apagada."
  },
  {
    "id": "sesderma-liposomal-serum",
    "nombre": "Sesderma Liposomal Serum",
    "marca": "Sesderma",
    "precio": 3500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 18,
    "agotado": false,
    "descripcion": "Sérum con tecnología liposomal que potencia la absorción de activos. Para una piel renovada y luminosa."
  },
  {
    "id": "tanit-serum-despigmentante",
    "nombre": "Tanit Serum Despigmentante",
    "marca": "Tanit",
    "precio": 1500,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 10,
    "agotado": false,
    "descripcion": "Sérum despigmentante que ayuda a reducir manchas y unificar el tono de la piel. Uso diario en piel limpia."
  },
  {
    "id": "uriage-age-lift-serum",
    "nombre": "Uriage Age Lift Serum",
    "marca": "Uriage",
    "precio": 2300,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum antiedad que combate signos del envejecimiento. Reafirma, suaviza arrugas y aporta luminosidad."
  },
  {
    "id": "uriage-balsamo-de-labios-hidratante",
    "nombre": "Uriage Bálsamo de Labios Hidratante",
    "marca": "Uriage",
    "precio": 780,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Bálsamo que nutre y repara labios secos o agrietados; se usa varias veces al día, apto para labios sensibles."
  },
  {
    "id": "uriage-bariederm-cica",
    "nombre": "Uriage Bariéderm-CICA",
    "marca": "Uriage",
    "precio": 1250,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpiador suave para piel irritada o sensible que limpia sin resecar, calma y ayuda a reducir bacterias gracias al cobre y zinc."
  },
  {
    "id": "uriage-bariesun-protector-solar-en-spray-corporal",
    "nombre": "Uriage Bariésun Protector Solar en Spray Corporal",
    "marca": "Uriage",
    "precio": 1250,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Fotoprotector corporal en spray de fácil aplicación que protege de UV; se aplica antes del sol y se reaplica cada 2 h, para todo tipo de piel."
  },
  {
    "id": "uriage-bariesun-protector-solar",
    "nombre": "Uriage Bariésun Protector Solar",
    "marca": "Uriage",
    "precio": 1250,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Protector solar facial que previene daño y manchas; se usa cada mañana con reaplicación, apto para todo tipo de piel."
  },
  {
    "id": "uriage-bruma-de-cuidado-intimo",
    "nombre": "Uriage Bruma de Cuidado Íntimo",
    "marca": "Uriage",
    "precio": 750,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Spray refrescante que calma y protege la zona íntima externa; se aplica según necesidad, ideal para mucosa sensible."
  },
  {
    "id": "uriage-contorno-de-ojos-hidratante",
    "nombre": "Uriage Contorno de Ojos Hidratante",
    "marca": "Uriage",
    "precio": 1000,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema ligera que hidrata y suaviza líneas del contorno; se usa mañana y noche, apta para piel sensible periocular."
  },
  {
    "id": "uriage-crema-pruriced-hidratante-y-calmante",
    "nombre": "Uriage Crema Pruriced Hidratante y Calmante",
    "marca": "Uriage",
    "precio": 1750,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema que alivia picor e irritación y repara la barrera; se aplica 1–2 veces al día, ideal para piel seca, sensible o con prurito."
  },
  {
    "id": "uriage-depiderm-protector-solar",
    "nombre": "Uriage Dépiderm Protector Solar",
    "marca": "Uriage",
    "precio": 2100,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Protector solar antimanchas que protege y ayuda a prevenir hiperpigmentación. Apto para piel con manchas."
  },
  {
    "id": "uriage-desodorante",
    "nombre": "Uriage Desodorante",
    "marca": "Uriage",
    "precio": 1000,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Desodorante suave que controla el mal olor sin irritar. Ideal para piel sensible. Aplicar diariamente en axilas limpias."
  },
  {
    "id": "uriage-esencia-de-acido-hialuronico",
    "nombre": "Uriage Esencia de Ácido Hialurónico",
    "marca": "Uriage",
    "precio": 1200,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Esencia hidratante que aporta agua y relleno superficial; se usa antes de la crema mañana y/o noche, para todo tipo de piel deshidratada."
  },
  {
    "id": "uriage-exfoliante-corporal",
    "nombre": "Uriage Exfoliante Corporal",
    "marca": "Uriage",
    "precio": 1650,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Exfoliante que elimina células muertas y suaviza textura; se usa 1–2 veces/semana en la ducha, apto para todo tipo de piel corporal."
  },
  {
    "id": "uriage-gel-higiene-intimo",
    "nombre": "Uriage Gel Higiene Íntimo",
    "marca": "Uriage",
    "precio": 750,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpiador suave que respeta pH y previene irritación; uso diario en ducha, ideal para mucosa sensible."
  },
  {
    "id": "uriage-gel-irritaciones-intimo",
    "nombre": "Uriage Gel Irritaciones Íntimo",
    "marca": "Uriage",
    "precio": 670,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Gel calmante que alivia picor o irritación íntima externa; se aplica según necesidad, para mucosa sensible o irritada."
  },
  {
    "id": "uriage-hyseac-limpiador-piel-grasa",
    "nombre": "Uriage Hyseac Limpiador Piel Grasa",
    "marca": "Uriage",
    "precio": 1250,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Gel que limpia y reduce exceso de sebo; se usa mañana y noche, indicado para piel grasa o acneica."
  },
  {
    "id": "uriage-hyseac-protector-matificante-spf-50plus",
    "nombre": "Uriage Hyseac Protector Matificante SPF 50+",
    "marca": "Uriage",
    "precio": 1400,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Fotoprotector facial matificante para piel grasa o con tendencia acneica. Acabado mate sin brillo."
  },
  {
    "id": "uriage-kit-hidratacion-travel-size",
    "nombre": "Uriage Kit Hidratación Travel Size",
    "marca": "Uriage",
    "precio": 1500,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Kit de viaje con esenciales de hidratación Uriage en formato mini. Ideal para viajes."
  },
  {
    "id": "uriage-kit-gyn-phy",
    "nombre": "Uriage Kit GYN PHY",
    "marca": "Uriage",
    "precio": 2250,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "El kit Gyn-Phy de Uriage es un cuidado íntimo que limpia suavemente sin alterar el pH; se usa a diario en la zona externa y ayuda a mantener el equilibrio, calmar y prevenir irritaciones."
  },
  {
    "id": "uriage-limpiador-piel-seca-corporal",
    "nombre": "Uriage Limpiador Piel Seca Corporal",
    "marca": "Uriage",
    "precio": 1755,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Limpiador corporal nutritivo que limpia sin resecar; uso diario en ducha, ideal para piel seca."
  },
  {
    "id": "uriage-oferta-hyseac-3-regul-plus-gel-hyseac-gratis",
    "nombre": "Uriage Oferta Hyseac 3-Regul + Gel Hyseac Gratis",
    "marca": "Uriage",
    "precio": 1200,
    "categoria": "acne",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Pack especial Hyseac: tratamiento antiimperfecciones 3-Regul + gel limpiador de regalo."
  },
  {
    "id": "uriage-roseliane-crema-piel-sensible",
    "nombre": "Uriage Roseliane Crema Piel Sensible",
    "marca": "Uriage",
    "precio": 1350,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema calmante que reduce rojez y refuerza barrera; se aplica mañana y/o noche, ideal para piel sensible o con rosácea."
  },
  {
    "id": "uriage-serum-acido-hialuronico",
    "nombre": "Uriage Serum Ácido Hialurónico",
    "marca": "Uriage",
    "precio": 1700,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum hidratante que rellena y suaviza líneas finas; se usa antes de la crema mañana y/o noche, para todo tipo de piel deshidratada."
  },
  {
    "id": "uriage-age-lift-ojos",
    "nombre": "Uriage Age Lift Ojos",
    "marca": "Uriage",
    "precio": 2400,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Contorno de ojos antiedad que reduce arrugas y bolsas. Apto para piel madura."
  },
  {
    "id": "uriage-agua-termal-300-ml",
    "nombre": "Uriage Agua Termal 300 ml",
    "marca": "Uriage",
    "precio": 1050,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Spray calmante e hidratante para rostro/cuerpo; se aplica libremente sin enjuagar, apto para todo tipo de piel."
  },
  {
    "id": "uriage-kit-de-verano-travel-size",
    "nombre": "Uriage Kit de Verano Travel Size",
    "marca": "Uriage",
    "precio": 1800,
    "categoria": "solar",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Kit de viaje con esenciales solares Uriage en formato mini. Ideal para vacaciones."
  },
  {
    "id": "uriage-oferta-2-desodorantes",
    "nombre": "Uriage Oferta 2 Desodorantes",
    "marca": "Uriage",
    "precio": 1700,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "El desodorante de Uriage controla el mal olor sin irritar, ideal para piel sensible; se aplica a diario en axilas limpias y ofrece protección duradera con efecto calmante."
  },
  {
    "id": "uriage-vitamina-c-serum",
    "nombre": "Uriage Vitamina C Serum",
    "marca": "Uriage",
    "precio": 2450,
    "categoria": "serums",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Sérum antioxidante que ilumina y mejora tono; se usa mañana (y/o noche) antes de la crema y SPF, ideal para piel con manchas o signos de fatiga."
  },
  {
    "id": "uriage-water-cream",
    "nombre": "Uriage Water Cream",
    "marca": "Uriage",
    "precio": 1300,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Crema hidratante ligera que aporta agua y frescura. Ideal para piel normal a mixta deshidratada."
  },
  {
    "id": "uriage-waterproof-eye-makeup-remover",
    "nombre": "Uriage Waterproof Eye Makeup Remover",
    "marca": "Uriage",
    "precio": 1000,
    "categoria": "limpieza",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Desmaquillante bifásico ideal para ojos sensibles que elimina maquillaje resistente al agua sin irritar; retira incluso máscara waterproof y calma la zona gracias a su agua termal."
  },
  {
    "id": "uriage-xemose-pso",
    "nombre": "Uriage Xémose PSO",
    "marca": "Uriage",
    "precio": 1350,
    "categoria": "hidratacion",
    "imagen": "",
    "badge": "",
    "estrellas": 4.5,
    "reviews": 15,
    "agotado": false,
    "descripcion": "Tratamiento calmante para piel muy seca con tendencia a psoriasis; se aplica 1–2 veces al día en las zonas afectadas y ayuda a reducir picor, descamación y enrojecimiento."
  }
,
  {"id": "isispharma-isorepair", "nombre": "Isorepair", "marca": "Isispharma", "precio": 1800, "categoria": "acne", "imagen": "", "badge": "", "estrellas": 4.5, "reviews": 14, "agotado": false, "descripcion": "Crema reparadora que calma, hidrata y restaura la barrera en piel sensibilizada por tratamientos antiacné; se aplica 1–2 veces al día, ideal para piel acneica irritada o en tratamiento."}
];

// Hacer PRODUCTOS accesible globalmente (para producto.js y buscar.js)
window.PRODUCTOS = PRODUCTOS;

// --- ESTADO DE LOS FILTROS ---
let filtroActivo = { categoria: "todos", marca: "todos" };

// --- GENERAR ESTRELLAS ---
function generarEstrellas(cantidad) {
  let html = "";
  const llenas = Math.floor(cantidad);
  const media = cantidad % 1 !== 0;
  for (let i = 0; i < llenas; i++) html += '<i class="ti ti-star-filled"></i>';
  if (media) html += '<i class="ti ti-star-half-filled"></i>';
  const vacias = 5 - llenas - (media ? 1 : 0);
  for (let i = 0; i < vacias; i++) html += '<i class="ti ti-star"></i>';
  return html;
}

// --- FORMATEAR PRECIO ---
function formatearPrecio(precio) {
  return "RD$" + precio.toLocaleString("es-DO");
}

// --- IMAGEN PLACEHOLDER si no tiene URL ---
function imagenProducto(p) {
  if (p.imagen) {
    return `<img src="${p.imagen}" alt="${p.marca} ${p.nombre}" loading="lazy" />`;
  }
  // Placeholder elegante mientras no haya imagen
  return `<div class="img-placeholder"><i class="ti ti-photo"></i><span>${p.marca}</span></div>`;
}

// --- CARGAR PRODUCTOS DESDE FIREBASE Y FUSIONAR ---
async function cargarProductosFirebase() {
  // 1) Recuperar imágenes guardadas en la colección vieja "imagenesProductos"
  if (typeof window.obtenerImagenesViejas === 'function') {
    try {
      const mapaImg = await window.obtenerImagenesViejas();
      PRODUCTOS.forEach(p => {
        if (mapaImg[p.id] && !p.imagen) p.imagen = mapaImg[p.id];
      });
    } catch (e) { console.error(e); }
  }

  // 2) Cargar productos completos de Firebase (estos sobrescriben)
  if (typeof window.obtenerProductos !== 'function') return;
  try {
    const productosFB = await window.obtenerProductos();
    if (productosFB.length > 0) {
      const mapaFB = {};
      productosFB.forEach(p => { mapaFB[p.id] = p; });

      for (let i = 0; i < PRODUCTOS.length; i++) {
        if (mapaFB[PRODUCTOS[i].id]) {
          PRODUCTOS[i] = { ...PRODUCTOS[i], ...mapaFB[PRODUCTOS[i].id] };
          delete mapaFB[PRODUCTOS[i].id];
        }
      }
      Object.values(mapaFB).forEach(p => PRODUCTOS.push(p));
    }

    // 3) Aplicar lógica de stock: si stock <= 0 → agotado
    PRODUCTOS.forEach(p => {
      if (typeof p.stock === 'number') {
        p.agotado = p.stock <= 0;
      }
    });

    window.PRODUCTOS = PRODUCTOS;

    if (document.getElementById("catalogoGrid")) {
      renderProductos();
    }
    document.dispatchEvent(new Event("productos-cargados"));
  } catch (e) {
    console.error("Error cargando productos de Firebase:", e);
  }
}

// --- CREAR TARJETA DE PRODUCTO ---
function crearTarjeta(p) {
  const badgeHtml = p.badge ? `<div class="product-badge">${p.badge}</div>` : "";
  const agotadoHtml = p.agotado ? `<div class="product-badge agotado-badge">Agotado</div>` : "";
  // Casi agotado: tiene stock definido y queda 1 o menos (pero no 0)
  const casiAgotadoHtml = (!p.agotado && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 1)
    ? `<div class="product-badge casi-agotado-badge">¡Último!</div>`
    : "";

  const botonHtml = p.agotado
    ? `<button class="btn-add-cart btn-agotado" disabled>No disponible</button>`
    : `<button class="btn-add-cart">Agregar al carrito</button>`;

  const precioHtml = p.agotado
    ? `<span class="price price-agotado">Agotado</span>`
    : `<span class="price">${formatearPrecio(p.precio)}</span>`;

  return `
    <div class="product-card ${p.agotado ? "card-agotada" : ""}"
         data-id="${p.id}"
         data-nombre="${p.nombre}"
         data-marca="${p.marca}"
         data-precio="${p.precio}"
         data-imagen="${p.imagen}">
      ${p.agotado ? agotadoHtml : (casiAgotadoHtml || badgeHtml)}
      <button class="fav-btn" data-fav-id="${p.id}" onclick="manejarFavorito(event, '${p.id}')" aria-label="Favorito">
        <i class="ti ti-heart"></i>
      </button>
      <a href="producto.html?id=${p.id}" class="product-img-link">
        <div class="product-img">
          ${imagenProducto(p)}
        </div>
      </a>
      <div class="product-info">
        <span class="product-brand">${p.marca}</span>
        <h3><a href="producto.html?id=${p.id}" class="product-name-link">${p.nombre}</a></h3>
        <div class="product-stars">
          ${generarEstrellas(p.estrellas)}<span>(${p.reviews})</span>
        </div>
        <div class="product-price">${precioHtml}</div>
        ${botonHtml}
      </div>
    </div>
  `;
}

// --- RENDERIZAR PRODUCTOS SEGÚN FILTROS ---
function renderProductos() {
  const grid = document.getElementById("catalogoGrid");
  const sinResultados = document.getElementById("sinResultados");
  const contador = document.getElementById("contadorProductos");

  const filtrados = PRODUCTOS.filter(p => {
    const okCategoria = filtroActivo.categoria === "todos" || p.categoria === filtroActivo.categoria;
    const okMarca = filtroActivo.marca === "todos" || p.marca === filtroActivo.marca;
    return okCategoria && okMarca;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = "";
    sinResultados.style.display = "flex";
    contador.textContent = "0 productos";
    return;
  }

  sinResultados.style.display = "none";
  grid.innerHTML = filtrados.map(crearTarjeta).join("");
  contador.textContent = filtrados.length + (filtrados.length === 1 ? " producto" : " productos");

  if (typeof window.conectarBotonesCarrito === "function") {
    window.conectarBotonesCarrito();
  }
}

// --- MANEJAR CLICKS EN LOS FILTROS ---
function initFiltros() {
  // Llenar dinámicamente los chips de marcas con TODAS las marcas disponibles
  const grupoMarca = document.getElementById('filtrosMarca');
  if (grupoMarca) {
    const marcas = [...new Set(PRODUCTOS.map(p => p.marca))].sort();
    grupoMarca.innerHTML = `<button class="chip ${filtroActivo.marca==='todos'?'active':''}" data-filtro="marca" data-valor="todos">Todas</button>` +
      marcas.map(m => `<button class="chip ${filtroActivo.marca===m?'active':''}" data-filtro="marca" data-valor="${m}">${m}</button>`).join('');
  }

  const chips = document.querySelectorAll(".chip");
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      const tipo = chip.dataset.filtro;
      const valor = chip.dataset.valor;
      document.querySelectorAll(`.chip[data-filtro="${tipo}"]`).forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      filtroActivo[tipo] = valor;
      renderProductos();
    });
  });
}

// --- RESET FILTROS ---
window.resetFiltros = function() {
  filtroActivo = { categoria: "todos", marca: "todos" };
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  document.querySelectorAll('.chip[data-valor="todos"]').forEach(c => c.classList.add("active"));
  renderProductos();
};

// --- INICIAR (solo si estamos en la página de catálogo) ---
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("catalogoGrid")) {
    // Leer filtros desde la URL (?categoria=solar&marca=Avène)
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('categoria');
    const marcaParam = params.get('marca');
    if (catParam) filtroActivo.categoria = catParam;
    if (marcaParam) filtroActivo.marca = marcaParam;

    initFiltros();

    // Activar los chips visualmente según el filtro de la URL
    if (catParam) {
      document.querySelectorAll('.chip[data-filtro="categoria"]').forEach(c => c.classList.remove('active'));
      const chip = document.querySelector(`.chip[data-filtro="categoria"][data-valor="${catParam}"]`);
      if (chip) chip.classList.add('active');
    }
    if (marcaParam) {
      document.querySelectorAll('.chip[data-filtro="marca"]').forEach(c => c.classList.remove('active'));
      const chip = document.querySelector(`.chip[data-filtro="marca"][data-valor="${marcaParam}"]`);
      if (chip) chip.classList.add('active');
    }

    renderProductos();
  }
  setTimeout(cargarProductosFirebase, 800);
});