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

    const createCroppedImage = async () => {
        if (!croppedAreaPixels) return;
        try {
            const croppedImage = await getCroppedImg(image, croppedAreaPixels);
            onCropComplete(croppedImage);
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#000", zIndex: 2000, display: "flex", flexDirection: "column" }}>
            <div style={{ position: "relative", flex: 1 }}>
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
            <div style={{ padding: "20px", background: "#1e1e1e", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: "300px" }} />
                <div style={{ display: "flex", gap: "12px" }}>
                    <button onClick={onCancel} style={{ padding: "8px 16px" }}>Отмена</button>
                    <button onClick={createCroppedImage} className="btn-primary" style={{ padding: "8px 16px" }}>Применить</button>
                </div>
            </div>
        </div>
    );
}

async function getCroppedImg(imageSrc: string, pixelCrop: any): Promise<string> {
    try {
        // Загружаем картинку через fetch (надёжнее, чем new Image())
        const response = await fetch(imageSrc);
        const blob = await response.blob();
        const bitmap = await createImageBitmap(blob);

        const canvas = document.createElement("canvas");
        canvas.width = pixelCrop.width;
        canvas.height = pixelCrop.height;
        const ctx = canvas.getContext("2d");

        if (ctx) {
            ctx.drawImage(
                bitmap,
                pixelCrop.x,
                pixelCrop.y,
                pixelCrop.width,
                pixelCrop.height,
                0,
                0,
                pixelCrop.width,
                pixelCrop.height
            );
        }
        return canvas.toDataURL("image/jpeg", 0.8);
    } catch (e) {
        console.error("Ошибка кропа:", e);
        throw e;
    }
}