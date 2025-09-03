import { React, win } from '../helper'
import { HorizontalSplit } from './components/HorizontalSplit';
import { Section } from './components/Section';
import { VerticalSplit } from './components/VerticalSplit';

export const Pools = () => {


    const pools = [...win.__resource.memoryPools.values()];
    const totalPoolShares = pools.reduce((acc, pool) => acc + pool.shareAmount, 0);

    const [i, setI] = React.useState(0);
    React.useEffect(() => {
        const interval = win.__gi.setInterval(() => { setI((prev) => prev + 1); }, 1000);
        return () => { win.__gi.clearInterval(interval) };
    }, []);

    return (
        <Section title={'Memory Management'}>
            <p style={{ display: 'none' }}>{i.toString()}</p>
            <VerticalSplit>
                {pools.map(pool => (
                    <HorizontalSplit key={pool.id}>
                        <div style={{ flex: '0 0 auto', width: 16, height: 16, marginRight: 16, backgroundColor: pool.color }} />
                        <div>{pool.id}</div>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            defaultValue={pool.shareAmount}
                            onChange={e => {
                                pool.shareAmount = Number(e.target.value);
                                win.__resource.memoryPools.set(pool.id, pool);
                                setI((i) => i + 1);
                                // Force update if needed, e.g. via a state or win trigger
                            }}
                            style={{ flex: '3', width: '100%' }}
                        />
                        <div style={{ flex: '0 0 40px', textAlign: 'right' }}>{pool.shareAmount}</div>
                        <div style={{ flex: '0 0 70px', textAlign: 'right' }}>{win.__gi.ns.formatRam(pool.totalMemory)}</div>
                        <div style={{ flex: '0 0 70px', textAlign: 'right' }}>{win.__gi.ns.formatRam(pool.usedMemory)}</div>
                    </HorizontalSplit>
                ))}
            </VerticalSplit>
            <p>Memory Pools: {pools.length}</p>
            <HorizontalSplit>
                {pools.map(pool => (
                    <div key={pool.id} style={{ flex: pool.shareAmount, backgroundColor: pool.color, height: 20 }} />
                ))}
            </HorizontalSplit>
        </Section>
    );
};