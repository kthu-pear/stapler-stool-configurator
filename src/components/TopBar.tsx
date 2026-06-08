import { toPng } from 'html-to-image';

import '../styles/TopBar.css'

// Icons
import { PiExportBold } from "react-icons/pi";
import { PiInfo } from "react-icons/pi";

interface TopBarProps {
    setIsDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
    workspaceRef: React.RefObject<HTMLDivElement | null>;
}
function TopBar ({ setIsDialogOpen, workspaceRef } : TopBarProps) {
    const handleExport = async () => {
        if (workspaceRef.current === null) return;

        try {
        // 1. Convert the DOM element to a PNG data URL
        const dataUrl = await toPng(workspaceRef.current, { cacheBust: true });

        // 2. Create a temporary download link
        const link = document.createElement('a');
        link.download = 'Stapler-stool-configuration.png';
        link.href = dataUrl;

        // 3. Trigger the file download
        link.click();
        } catch (error) {
        console.error('Oops, something went wrong!', error);
        }
    };
    return (
        <div className="box-wrapper" ref={workspaceRef}>
            <div className="button-group">
                <button className="btn btn-secondary" 
                    onClick={() => setIsDialogOpen(true)}
                >
                    <PiInfo />
                    Guide
                </button>
                
            </div>
            <button className="btn btn-secondary" onClick={handleExport}>
                <PiExportBold />
                Export
            </button>
        </div>
    )
}

export default TopBar