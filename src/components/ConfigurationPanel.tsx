import '../styles/ConfigurationPanel.css';

interface ConfigurationPanelProps {
    setHoverText: React.Dispatch<React.SetStateAction<string | null>>;
    handleStackUp: () => void;
    handleStackSide: () => void;
    handleFlipTop: () => void;
    handleFlipSide: () => void;
    handleGroup: () => void;
    handleUngroup: () => void;
    handleDelete: () => void;
    canAdd: boolean;
    hasSelection: boolean;
    canGroup: boolean;
    canUngroup: boolean;
}
function ConfigurationPanel({ setHoverText, handleStackUp, handleStackSide, handleFlipTop, handleFlipSide, handleGroup, handleUngroup, handleDelete, canAdd, hasSelection, canGroup, canUngroup } : ConfigurationPanelProps) {
    return (
        <div className="configuration-panel" onMouseEnter={() => setHoverText("Configuration Panel")} onMouseLeave={() => setHoverText(null)}>
            <div className="config-header">
                <h3>Components</h3>
            </div>
            <div className='button-group'>
                <button onClick={handleStackUp} disabled={!canAdd}>Stack up</button>
                <button onClick={handleStackSide} disabled={!canAdd}>Stack side</button>
                <button onClick={handleFlipTop} disabled={!hasSelection}>Flip top</button>
                <button onClick={handleFlipSide} disabled={!hasSelection}>Flip side</button>
                <button onClick={handleGroup} disabled={!canGroup} title="Shift-click stools to select more than one">Group</button>
                <button onClick={handleUngroup} disabled={!canUngroup}>Ungroup</button>
                <button className="delete-button" onClick={handleDelete} disabled={!hasSelection}>Delete</button>
            </div>
        </div>
    )
}

export default ConfigurationPanel