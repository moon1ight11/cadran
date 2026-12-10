import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";

interface ImageCropperProps {
    image: string;
    onCropComplete: (croppedImage: string) => void;
    onCancel: () => void;
    aspect: number;
}

export default function ImageCropper({ image, onCropComplete, onCancel, aspect }: ImageCropperProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

    const onCropChange = (crop: { x: number; y: number }) => setCrop(crop);
    const onZoomChange = (zoom: number) => setZoom(zoom);

    const handleCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const [error, setError] = useState<string | null>(null);

    const createCroppedImage = async () => {
        if (!croppedAreaPixels) return;
        try {
            const croppedImage = await getCroppedImg(image, croppedAreaPixels);
            onCropComplete(croppedImage);
        } catch (e) {
            console.error(e);
            setError(e instanceof Error ? e.message : "Не удалось обрезать фото");
        }
    };

    return (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#000", zIndex: 2000, display: "flex", flexDirection: "column" }}>
            <div style={{ position: "relative", flex: 1, background: "var(--bg-inset)" }}>
                <Cropper
                    image={image}
                    crop={crop}
                    zoom={zoom}
                    aspect={aspect}
                    onCropChange={onCropChange}
                    onCropComplete={handleCropComplete}
                    onZoomChange={onZoomChange}
                />
            </div>
            <div style={{ padding: "20px", background: "var(--bg-surface)", display: "flex", flexDirection: "column", gap: "12px" }}>
                {error && <div style={{ color: "var(--accent-danger)", fontSize: "13px" }}>{error}</div>}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: "300px" }} />
                    <div style={{ display: "flex", gap: "12px" }}>
                        <button onClick={onCancel} style={{ padding: "8px 16px" }}>Отмена</button>
                        <button onClick={createCroppedImage} className="btn-primary" style={{ padding: "8px 16px" }}>Применить</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Больше этого размера фото не нужно: оно раздувает БД и замедляет карточки
const MAX_PHOTO_SIDE = 1600;

interface CropArea {
    x: number;
    y: number;
    width: number;
    height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Не удалось прочитать изображение"));
        img.src = src;
    });
}

async function getCroppedImg(imageSrc: string, pixelCrop: CropArea): Promise<string> {
    // data:-URL грузим через <img>, а не fetch: так одинаково работает в браузере и в Tauri-вебвью
    const image = await loadImage(imageSrc);

    const sx = Math.max(0, Math.round(pixelCrop.x));
    const sy = Math.max(0, Math.round(pixelCrop.y));
    const sw = Math.min(Math.round(pixelCrop.width), image.naturalWidth - sx);
    const sh = Math.min(Math.round(pixelCrop.height), image.naturalHeight - sy);

    if (sw <= 0 || sh <= 0) {
        throw new Error("Область обрезки выходит за границы изображения");
    }

    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas недоступен");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // Белая подложка: печатная карточка светлая, а PNG может быть с прозрачностью
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", 0.85);
}