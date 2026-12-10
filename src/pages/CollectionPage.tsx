import { useEffect, useState } from "react";
import WatchForm from "../components/WatchForm";
import { getAllWatches, deleteWatch } from "../lib/db";
import { getBrandById, getCountryById } from "../lib/dictionaries";
import { Watch, CardPreset } from "../types";
import "./CollectionPage.css"; // <-- импорт стилей

interface CollectionPageProps {
  selectedPreset: CardPreset | null;
}

export default function CollectionPage({ selectedPreset }: CollectionPageProps) {
  const [watches, setWatches] = useState<Watch[]>([]);
  const [editingWatch, setEditingWatch] = useState<Watch | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadWatches = async () => {
    try {
      const data = await getAllWatches();
      setWatches(data);
    } catch (err) {
      console.error("Ошибка при загрузке:", err);
    }
  };

  useEffect(() => {
    loadWatches();
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Вы уверены, что хотите удалить эти часы?")) {
      await deleteWatch(id);
      loadWatches();
    }
  };

  const openAddModal = () => {
    setEditingWatch(undefined);
    setIsModalOpen(true);
  };

  const openEditModal = (watch: Watch) => {
    setEditingWatch(watch);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingWatch(undefined);
  };

  const handlePrint = (watchesToPrint: Watch[]) => {
    if (!selectedPreset) {
      alert("Выберите размер карточки в Настройках!");
      return;
    }

    const { widthMm, heightMm } = selectedPreset;

    // Генерируем HTML для всех карточек
    const cardsHtml = watchesToPrint.map(watch => {
      const brand = getBrandById(watch.brandIds);
      const country = getCountryById(watch.countryId);

      return `
        <div class="card" style="width: ${widthMm}mm; height: ${heightMm}mm;">
          <div class="header">
            <div class="brand">${brand ? `<img src="/brands/${brand.svg}" />` : ''}</div>
            <div class="flag">${country ? `<img src="/flags/${country.svg}" />` : ''}</div>
          </div>
          <div class="model">${watch.model}</div>
          <div class="status">${watch.status === "original" ? "✓ Original" : "✕ Replica"}</div>
          <div class="year">${watch.year}</div>
          <div class="specs">${watch.specs.map(s => `<div class="spec"><span class="spec-key">${s.key}:</span> ${s.value}</div>`).join('')}</div>
        </div>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            /* Используем надежный рукописный шрифт (если Excalifont нет, будет Caveat) */
            @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&display=swap');
            
            /* Настройка листа А4 */
            @page { size: A4 portrait; margin: 10mm; }
            body { 
              margin: 0; padding: 0; 
              -webkit-print-color-adjust: exact; print-color-adjust: exact;
              font-family: 'Caveat', cursive; 
            }
            
            /* Сетка для раскладки карточек */
            .grid {
              display: flex;
              flex-wrap: wrap;
              gap: 4mm; /* Отступы между карточками */
              align-content: flex-start;
            }

            .card {
              box-sizing: border-box;
              border: 2px solid #000; border-radius: 12px; padding: 4mm;
              display: flex; flex-direction: column;
              overflow: hidden; background: #fff; color: #000;
              page-break-inside: avoid; /* Не разрывать карточку между страницами */
            }
            .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2mm; }
            .header img { max-height: 6mm; max-width: 18mm; object-fit: contain; }
            .flag img { width: 8mm; height: 5mm; object-fit: cover; border: 1px solid #ccc; }
            .model { font-size: 12pt; font-weight: 600; line-height: 1.1; margin-bottom: 2mm; word-wrap: break-word; }
            .status { font-size: 10pt; margin-bottom: 0.5mm; }
            .year { font-size: 10pt; margin-bottom: 2mm; }
            .specs { font-size: 9pt; line-height: 1.2; }
            .spec { margin-bottom: 0.5mm; }
            .spec-key { font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="grid">
            ${cardsHtml}
          </div>
          <script>window.onload = () => { window.print(); }</script>
        </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.left = '-9999px';
    iframe.style.width = '210mm'; // Ширина A4
    iframe.style.height = '297mm'; // Высота A4
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
      }, 500);
    }
  };

  return (
    <div className="collection-container">
      <div className="collection-header">
        <h2>Коллекция ({watches.length})</h2>
        <button className="btn-primary" onClick={openAddModal}>+ Добавить часы</button>
      </div>

      {watches.length === 0 && <p className="empty-state">Пока ничего нет. Добавьте первые часы!</p>}

      <div className="watches-grid">
        {watches.map((w) => (
          <div key={w.id} className="watch-item-card">
            <div className="watch-image-container">
              {w.photoUrl ? (
                <img src={w.photoUrl} alt={w.model} />
              ) : (
                <span className="no-photo">Нет фото</span>
              )}
            </div>

            <div className="watch-info">
              <div className="watch-title">
                {w.brandIds.map(id => getBrandById(id)?.name || id).join(" × ")} — {w.model}
              </div>
              <div className="watch-meta">
                {w.countryIds.map(id => getCountryById(id)?.name || id).join(", ")} • {w.year || "—"} • {w.status === "original" ? "✓ Оригинал" : "✕ Реплика"}
              </div>

              <div
                className="watch-specs"
                style={{ cursor: "pointer" }}
                onClick={() => setExpandedId(expandedId === w.id ? null : w.id!)}
              >
                {expandedId === w.id ? (
                  // Показываем все
                  w.specs.map((s, i) => (
                    <li key={i}><strong>{s.key}:</strong> {s.value}</li>
                  ))
                ) : (
                  // Показываем первые 3
                  <>
                    {w.specs.slice(0, 3).map((s, i) => (
                      <li key={i}><strong>{s.key}:</strong> {s.value}</li>
                    ))}
                    {w.specs.length > 3 && <li className="more-specs">Показать все ({w.specs.length})</li>}
                  </>
                )}
              </div>

              <div className="watch-actions">
                <button className="btn-icon" onClick={() => openEditModal(w)} title="Редактировать">
                  ✎
                </button>
                <button className="btn-icon btn-danger" onClick={() => handleDelete(w.id!)} title="Удалить">
                  ✕
                </button>
                <button className="btn-icon" onClick={() => handlePrint([w])} title="Печать">⎙</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Модальное окно */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>✕</button>
            <WatchForm
              onSaved={() => { closeModal(); loadWatches(); }}
              initialWatch={editingWatch}
              onCancel={closeModal}
            />
          </div>
        </div>
      )}
    </div>
  );
}