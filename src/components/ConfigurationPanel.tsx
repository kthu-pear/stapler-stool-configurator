import '../styles/ConfigurationPanel.css';

interface ConfigurationPanelProps {
    setHoverText: React.Dispatch<React.SetStateAction<string | null>>;
    handleDuplicate: () => void;
    handleRemove: () => void;
}
function ConfigurationPanel({ setHoverText, handleDuplicate, handleRemove } : ConfigurationPanelProps) {
    return (
        <div className="configuration-panel" onMouseEnter={() => setHoverText("Configuration Panel")} onMouseLeave={() => setHoverText(null)}>
            <div className="config-header">
                <h3>Components</h3>
            </div>
            <div className='button-group'>
                <button onClick={handleRemove}>-</button>
                <button>{}</button>
                <button onClick={handleDuplicate}>+</button>

            </div>
        </div>
    )
}

export default ConfigurationPanel