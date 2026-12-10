import { useRef, useState } from "react";
import ImageCropper from "./ImageCropper";

interface ImageUploaderProps {
    value: string;
    onChange: (base64: string) => void;
    aspect?: number;
}

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export default function ImageUploader({ value, onChange, aspect = 1 }: ImageUploaderProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [tempImage, setTempImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        // Сбрасываем input, иначе повторный выбор того же файла не вызовет onChange
        e.target.value = "";
        if (file) {
            setIsLoading(true);
            try {
                const base64 = await fileToBase64(file);
                setTempImage(base64);
            } catch {
                alert("Ошибка загрузки фото");
            } finally {
                setIsLoading(false);
            }
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {value ? (
                <div style={{ position: "relative", width: "100%", maxWidth: "200px" }}>
                    <img src={value} alt="preview" style={{ width: "100%", borderRadius: "8px", display: "block", objectFit: "cover" }} />
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: "50%", width: 24, height: 24, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                        ✕
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    style={{ padding: "20px", border: "1px dashed var(--border-color)", background: "transparent", width: "100%", color: "var(--text-muted)" }}
                >
                    {isLoading ? "Загрузка..." : "+ Выбрать фото"}
                </button>
            )}
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} style={{ display: "none" }} />

            {tempImage && (
                <ImageCropper
                    image={tempImage}
                    aspect={aspect}
                    onCropComplete={(cropped) => {
                        onChange(cropped);
                        setTempImage(null);
                    }}
                    onCancel={() => setTempImage(null)}
                />
            )}
        </div>
    );
}