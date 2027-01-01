import '../styles/TopBar.css'

// Icons
import { PiDownloadSimpleBold } from "react-icons/pi";
import { PiInfo } from "react-icons/pi";

interface TopBarProps {
    setIsDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
    handleSave: () => void;
    canSave: boolean;
}
function TopBar ({ setIsDialogOpen, handleSave, canSave } : TopBarProps) {
    return (
        <div className="box-wrapper">
            <div className="button-group">
                <button className="btn btn-secondary" 
                    onClick={() => setIsDialogOpen(true)}
                >
                    <PiInfo />
                    Guide
                </button>
                
            </div>
            <button className="btn btn-secondary" onClick={handleSave} disabled={!canSave}>
                <PiDownloadSimpleBold />
                Save configuration
            </button>
        </div>
    )
}

export default TopBar
