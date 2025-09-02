import { COLORS, React, win } from '../helper'
import TabNavigation, { Tab } from './components/TabNavigation';
import { MovableScreen } from './components/Window';
import { Dashboard } from './Dashboard';
import { Hacks } from './Hacks';
import { Nodes } from './Nodes';
import { Pools } from './Pools';


interface MainProps {
}

export const Main = ({ }: MainProps) => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
        <>
            {isOpen &&
                <MovableScreen onReload={() => {
                    win.__gi.call('exec', 'lib/modules/guiModule.tsx', 'home')
                }} onClose={() => setIsOpen(false)} name="Bellian's Tools">
                    <TabNavigation defaultIndex={0}>
                        <Tab title="Dashboard">
                            <Dashboard />
                        </Tab>
                        <Tab title="Nodes">
                            <Nodes />
                        </Tab>
                        <Tab title="Pools">
                            <Pools />
                        </Tab>
                    </TabNavigation>
                </MovableScreen>
            }
            <div className="fab">
                <button style={{ position: 'fixed', bottom: '16px', right: '16px', borderRadius: '50%', width: '56px', height: '56px', fontSize: '24px', color: COLORS.BACKGROUND, backgroundColor: COLORS.GREEN, border: 'none', cursor: 'pointer' }} onClick={() => { setIsOpen(!isOpen) }}>B+</button>
            </div>
        </>
    );
};