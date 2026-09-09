import '../styles/ConfigurationPanel.css';

interface ConfigurationPanelProps {
    setHoverText: React.Dispatch<React.SetStateAction<string | null>>;
    handleStackUp: () => void;
    handleStackSide: () => void;
    handleFlipTop: () => void;
    handleFlipSide: () => void;
    hasSelection: boolean;
}
function ConfigurationPanel({ setHoverText, handleStackUp, handleStackSide, handleFlipTop, handleFlipSide, hasSelection } : ConfigurationPanelProps) {
    return (
        <div className="configuration-panel" onMouseEnter={() => setHoverText("Configuration Panel")} onMouseLeave={() => setHoverText(null)}>
            <div className="config-header">
                <h3>Components</h3>
            </div>
            <div className='button-group'>
                <button onClick={handleStackUp}>Stack up</button>
                <button onClick={handleStackSide}>Stack side</button>
                <button onClick={handleFlipTop} disabled={!hasSelection}>Flip top</button>
                <button onClick={handleFlipSide} disabled={!hasSelection}>Flip side</button>

            </div>
        </div>
    )
}

export default ConfigurationPanel