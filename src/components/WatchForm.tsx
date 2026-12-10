import { useState, useEffect } from "react";
import { brands, countries } from "../lib/dictionaries";
import { addWatch, updateWatch } from "../lib/db";
import { Watch, Spec } from "../types";
import ImageUploader from "./ImageUploader";
import Icon from "./Icon";
import { useToast } from "./Toast";

interface WatchFormProps {
  onSaved: () => void;
  initialWatch?: Watch;
  onCancel?: () => void;
}

export default function WatchForm({ onSaved, initialWatch, onCancel }: WatchFormProps) {
  const [brandIds, setBrandIds] = useState<string[]>([]);
  const [countryIds, setCountryIds] = useState<string[]>([]);
  const [model, setModel] = useState("");
  const [status, setStatus] = useState<"original" | "replica">("original");
  const [year, setYear] = useState("");
  const [specs, setSpecs] = useState<Spec[]>([]);
  const [photoBase64, setPhotoBase64] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (initialWatch) {
      setBrandIds(initialWatch.brandIds || []);
      setCountryIds(initialWatch.countryIds || []);
      setModel(initialWatch.model);
      setStatus(initialWatch.status);
      setYear(initialWatch.year);
      setSpecs(initialWatch.specs || []);
      setPhotoBase64(initialWatch.photoUrl || "");
    } else {
      setBrandIds([]);
      setCountryIds([]);
      setModel("");
      setStatus("original");
      setYear("");
      setSpecs([
        { key: "Циферблат", value: "", printOrder: 0 },
        { key: "Механизм", value: "", printOrder: 1 },
      ]);
      setPhotoBase64("");
    }
  }, [initialWatch]);

  const handleAddSpec = () => setSpecs([...specs, { key: "", value: "", printOrder: specs.length }]);
  const handleSpecChange = (index: number, field: "key" | "value", val: string) => {
    const newSpecs = [...specs];
    newSpecs[index][field] = val;
    setSpecs(newSpecs);
  };
  const handleRemoveSpec = (index: number) => setSpecs(specs.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (brandIds.length === 0 || countryIds.length === 0 || !model.trim()) {
      toast("Заполните бренд, страну и модель", "error");
      return;
    }

    setIsSaving(true);
    const watchData: Watch = { brandIds, countryIds, model, status, year, specs, photoUrl: photoBase64 };

    try {
      if (initialWatch?.id) await updateWatch(initialWatch.id, watchData);
      else await addWatch(watchData);
      onSaved();
    } catch (err) {
      toast("Ошибка при сохранении: " + err, "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>
        {initialWatch ? "Редактировать часы" : "Новые часы"}
      </h2>

      <div>
        <div style={{ fontWeight: "500", marginBottom: "8px", fontSize: "14px" }}>Фото:</div>
        <ImageUploader value={photoBase64} onChange={setPhotoBase64} aspect={4 / 3} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <label>
          Бренд (Ctrl+клик):
          <select multiple value={brandIds} onChange={(e) => setBrandIds(Array.from(e.target.selectedOptions, o => o.value))} required style={{ height: "80px" }}>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label>
          Страна (Ctrl+клик):
          <select multiple value={countryIds} onChange={(e) => setCountryIds(Array.from(e.target.selectedOptions, o => o.value))} required style={{ height: "80px" }}>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>

      <label>Модель: <input type="text" value={model} onChange={(e) => setModel(e.target.value)} required /></label>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <label>Статус:
          <select value={status} onChange={(e) => setStatus(e.target.value as "original" | "replica")}>
            <option value="original">Оригинал</option>
            <option value="replica">Реплика</option>
          </select>
        </label>
        <label>Год: <input type="text" value={year} onChange={(e) => setYear(e.target.value)} /></label>
      </div>

      <div>
        <div style={{ fontWeight: "500", marginBottom: "8px", fontSize: "14px", color: "var(--text-muted)" }}>Характеристики</div>
        {specs.map((spec, index) => (
          <div key={index} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <input type="text" placeholder="Ключ" value={spec.key} onChange={(e) => handleSpecChange(index, "key", e.target.value)} style={{ flex: 1 }} />
            <input type="text" placeholder="Значение" value={spec.value} onChange={(e) => handleSpecChange(index, "value", e.target.value)} style={{ flex: 2 }} />
                        <button type="button" onClick={() => handleRemoveSpec(index)} style={{ padding: "8px 12px" }} aria-label="Удалить характеристику">
                            <Icon name="close" />
                        </button>
          </div>
        ))}
        <button type="button" onClick={handleAddSpec} style={{ fontSize: "13px", padding: "6px 12px", marginTop: "4px" }}>+ Добавить</button>
      </div>

      <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
        <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isSaving}>
          {isSaving ? "Сохранение..." : initialWatch ? "Сохранить" : "Добавить"}
        </button>
        {onCancel && <button type="button" onClick={onCancel} style={{ flex: 1 }}>Отмена</button>}
      </div>
    </form>
  );
}