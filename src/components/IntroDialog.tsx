import simpleAssembly from '../assets/simple_assembly.png'
import '../styles/IntroDialog.css'

function IntroDialog({ setIsDialogOpen} : { isDialogOpen: boolean, setIsDialogOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
    const handleClose = () => {
        setIsDialogOpen(false)
    }

    return (
        <div className='intro-dialog'>
            <div className='dialog-column'>
                <div className='dialog-content'>
                    <h2>Welcome to the Stapler Stool Configurator</h2>
                    <p>The stapler stool is inspired from stapler pins - a stationery item. 
                        On its own, it functions as a single stool; when combined with more 
                        stools and secured with steel pins, it becomes a seat system.  
                    </p>
                    <p>Read more about the concept <a href="https://drive.google.com/file/d/1ini7A5AnHqvQC1ASjzPNy8PltEqTAWyn/view?usp=drive_link">here</a>.</p>
                    <p>This configurator helps you visualize your own stapler stool.</p>
                </div>
                <button className='btn btn-primary' onClick={handleClose}>Start configuring</button>
            </div>
            <div className='dialog-column'>
                <img className='dialog-image'src={simpleAssembly} alt="Simple Assembly" />
            </div>
        </div>
    )
}

export default IntroDialog