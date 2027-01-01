import { useEffect, useRef } from 'react';
import { PiDownloadSimpleBold } from 'react-icons/pi';
import { drawPicture, toFileName } from '../savePicture';
import '../styles/SaveDialog.css';

interface SaveDialogProps {
    design: HTMLCanvasElement;
    stoolCount: number;
    name: string;
    setName: (name: string) => void;
    onClose: () => void;
}

function SaveDialog({ design, stoolCount, name, setName, onClose }: SaveDialogProps) {
    const previewRef = useRef<HTMLCanvasElement>(null);
    const trimmedName = name.trim();

    useEffect(() => {
        if (previewRef.current) drawPicture(previewRef.current, design, trimmedName, stoolCount);
    }, [design, trimmedName, stoolCount]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!trimmedName) return;

        previewRef.current?.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = toFileName(trimmedName);
            link.href = url;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            onClose();
        }, 'image/png');
    };

    return (
        <form className="save-dialog" role="dialog" aria-modal="true" aria-labelledby="save-dialog-title" onSubmit={handleSubmit}>
            <h2 id="save-dialog-title">Save configuration</h2>
            <label className="save-dialog-field">
                Name
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="My stapler stool"
                    maxLength={60}
                    autoFocus
                />
            </label>
            <canvas className="save-dialog-preview" ref={previewRef} role="img" aria-label="Preview of the picture" />
            <div className="save-dialog-actions">
                <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={!trimmedName}>
                    <PiDownloadSimpleBold />
                    Download picture
                </button>
            </div>
        </form>
    );
}

export default SaveDialog;
