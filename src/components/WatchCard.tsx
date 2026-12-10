// import { Watch } from "../types";
// import { getBrandById, getCountryById } from "../lib/dictionaries";

// interface WatchCardProps {
//     watch: Partial<Watch>;
//     widthMm: number;
//     heightMm: number;
// }

// export default function WatchCard({ watch, widthMm, heightMm }: WatchCardProps) {
//     const brand = watch.brandId ? getBrandById(watch.brandId) : null;
//     const country = watch.countryId ? getCountryById(watch.countryId) : null;

//     // Масштабируем шрифты в зависимости от размера карточки, чтобы они не "плыли"
//     const baseFontSize = Math.max(10, widthMm / 5);

//     return (
//         <div
//             style={{
//                 width: `${widthMm}mm`,
//                 height: `${heightMm}mm`,
//                 border: "2px solid #000",
//                 borderRadius: "3mm",
//                 padding: "4mm",
//                 backgroundColor: "#fff",
//                 color: "#000",
//                 fontFamily: "'Caveat', cursive",
//                 display: "flex",
//                 flexDirection: "column",
//                 overflow: "hidden",
//                 boxSizing: "border-box",
//                 boxShadow: "0 10px 30px rgba(0,0,0,0.5)", // Тень для красоты в интерфейсе
//             }}
//         >
//             {/* Шапка */}
//             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2mm", minHeight: `${baseFontSize * 1.5}px` }}>
//                 <div style={{ maxHeight: "6mm", maxWidth: "18mm" }}>
//                     {brand && <img src={`/brands/${brand.svg}`} alt={brand.name} style={{ height: "100%", objectFit: "contain" }} />}
//                 </div>
//                 <div style={{ width: "8mm", height: "5mm", border: "1px solid #ccc" }}>
//                     {country && <img src={`/flags/${country.svg}`} alt={country.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
//                 </div>
//             </div>

//             {/* Модель */}
//             <div style={{ fontSize: `${baseFontSize * 1.5}px`, fontWeight: 600, lineHeight: 1.1, marginBottom: "2mm", wordBreak: "break-word" }}>
//                 {watch.model || "Название модели"}
//             </div>

//             {/* Статус и год */}
//             <div style={{ fontSize: `${baseFontSize}px`, marginBottom: "0.5mm" }}>
//                 {watch.status === "replica" ? "✕ Replica" : "✓ Original"}
//             </div>
//             <div style={{ fontSize: `${baseFontSize}px`, marginBottom: "2mm" }}>
//                 {watch.year || "Год"}
//             </div>

//             {/* Характеристики */}
//             <div style={{ fontSize: `${baseFontSize * 0.9}px`, lineHeight: 1.3 }}>
//                 {watch.specs?.map((spec, i) => (
//                     spec.key.trim() || spec.value.trim() ? (
//                         <div key={i} style={{ marginBottom: "0.5mm" }}>
//                             <span style={{ fontWeight: 600 }}>{spec.key}:</span> {spec.value}
//                         </div>
//                     ) : null
//                 ))}
//             </div>
//         </div>
//     );
// }