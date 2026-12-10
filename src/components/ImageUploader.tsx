import { useRef, useState } from "react";
import ImageCropper from "./ImageCropper";
import Icon from "./Icon";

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

    const pickFile = () => fileInputRef.current?.click();

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {value ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%", maxWidth: "200px" }}>
                    <div style={{ position: "relative" }}>
                        <img src={value} alt="preview" style={{ width: "100%", borderRadius: "8px", display: "block", objectFit: "cover" }} />
                        <button
                            type="button"
                            onClick={() => onChange("")}
                            aria-label="Удалить фото"
                            title="Удалить фото"
                            className="image-uploader-remove"
                        >
                            <Icon name="close" size={14} />
                        </button>
                    </div>
                    <button type="button" onClick={pickFile} disabled={isLoading} className="image-uploader-replace">
                        <Icon name="image" size={14} />
                        {isLoading ? "Загрузка..." : "Заменить фото"}
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={pickFile}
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