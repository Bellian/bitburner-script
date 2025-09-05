import { COLORS, React, win } from '../helper'
import { Debug } from './components/Debug';
import { HorizontalSplit } from './components/HorizontalSplit';
import { LaunchWorker } from './components/LaunchWorkerScript';
import { Section } from './components/Section';
import TabNavigation, { Tab } from './components/TabNavigation';
import { VerticalSplit } from './components/VerticalSplit';
import { MovableScreen } from './components/Window';

enum SortBy {
    ID = 'id',
    UsedRAM = 'usedRam',
    MaxRAM = 'maxRam',
    MoneyAvailable = 'moneyAvailable',
    MaxMoney = 'maxMoney',
}
enum Filter {
    All = 'all',
    External = 'external',
    Internal = 'internal',
    HackTarget = 'hackTarget',
    Hackable = 'hackable',
}
interface NodesProps {
}
export const Nodes = ({ }: NodesProps) => {
    const [sortBy, setSortBy] = React.useState<SortBy>(SortBy.MaxMoney)
    const [filterBy, setFilterBy] = React.useState<Filter>(Filter.Hackable)
    const [i, setI] = React.useState(0);
    React.useEffect(() => {
        const interval = win.__gi.setInterval(() => { setI((prev) => prev + 1); }, 1000);
        return () => { win.__gi.clearInterval(interval) };
    }, []);

    if (!win.__resource) {
        return <LaunchWorker />
    }

    const nodes = win.__resource.nodes.slice()
        .sort((a, b) => {
            switch (sortBy) {
                case SortBy.ID:
                    return a.id.localeCompare(b.id);
                case SortBy.UsedRAM:
                    return b.usedRam - a.usedRam;
                case SortBy.MaxRAM:
                    return b.maxRam - a.maxRam;
                case SortBy.MoneyAvailable:
                    return b.moneyAvailable - a.moneyAvailable;
                case SortBy.MaxMoney:
                    return b.maxMoney - a.maxMoney;
                default:
                    return 0;
            }
        }).filter(
            (node) => {
                switch (filterBy) {
                    case Filter.Internal:
                        return !node.isExternal
                    case Filter.External:
                        return node.isExternal
                    case Filter.HackTarget:
                        return node.isHackTarget
                    case Filter.Hackable:
                        return node.isHackable
                    case Filter.All:
                    default:
                        return true;
                }
            }
        );


    return (
        <VerticalSplit>
            <p style={{ display: 'none' }}>{i.toString()}</p>
            <HorizontalSplit>
                <div style={{ flex: '1', margin: '0.5rem 0.5rem 1rem 0.5rem' }}>
                    Sort: <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
                        {Object.values(SortBy).map((sortOption) => (
                            <option key={sortOption} value={sortOption}>
                                {sortOption}
                            </option>
                        ))}
                    </select>
                </div>
                <div style={{ flex: '1', margin: '0.5rem 0.5rem 1rem 0.5rem' }}>
                    Filter: <select value={filterBy} onChange={(e) => setFilterBy(e.target.value as Filter)}>
                        {Object.values(Filter).map((filterOption) => (
                            <option key={filterOption} value={filterOption}>
                                {filterOption}
                            </option>
                        ))}
                    </select>
                </div>
            </HorizontalSplit>
            <div style={{ fontSize: '10px' }}>
                <HorizontalSplit>
                    <div style={{ flex: '2' }}>Name</div>
                    <div style={{ textAlign: 'right' }}>Used Ram</div>
                    <div style={{ textAlign: 'right' }}>Money</div>
                    <div style={{ textAlign: 'right' }}>Security</div>
                    <div style={{ textAlign: 'right' }}>h ack</div>
                    <div style={{ textAlign: 'right' }}>weak</div>
                    <div style={{ textAlign: 'right' }}>grow</div>
                </HorizontalSplit>
            </div>

            <div style={{ flex: '1', overflowY: 'scroll', fontSize: '10px', contain: 'strict' }}>
                {nodes.map((node) => {
                    const resources = win.__hack.resources.get(node.id)
                    const growRatio = Math.min(2, resources && resources.growNodesNeeded ? (resources.growNodes) / (resources.growNodesNeeded) : 1);
                    const weakenRatio = Math.min(2, resources && resources.weakenNodesNeeded ? (resources.weakenNodes) / (resources.weakenNodesNeeded) : 1);
                    const hackRatio = Math.min(2, resources && resources.hackNodesNeeded ? (resources.hackNodes) / (resources.hackNodesNeeded) : 1);
                    const usedRamRatio = node.maxRam === 0 ? 0 : node.usedRam / node.maxRam;
                    const availableMoneyRatio = node.maxMoney === 0 ? 0 : node.moneyAvailable / node.maxMoney;
                    const securityDifference = (node.securityLevel - node.minSecurity);

                    return <HorizontalSplit key={node.id}>
                        <div style={{ flex: '2' }}>{node.id}</div>
                        <div style={{ textAlign: 'right', color: usedRamRatio > 0.9 ? COLORS.GREEN : 'red' }}>{win.__gi.ns.formatPercent(usedRamRatio)}</div>
                        <div style={{ textAlign: 'right', color: availableMoneyRatio > 0.9 ? COLORS.GREEN : 'red' }}>{win.__gi.ns.formatPercent(availableMoneyRatio)}</div>
                        <div style={{ textAlign: 'right', color: securityDifference < 5 ? COLORS.GREEN : 'red' }}>{(securityDifference.toFixed(2))}</div>
                        <div style={{ textAlign: 'right', color: hackRatio > 0.9 && hackRatio < 1.1 ? COLORS.GREEN : 'red' }}>{resources ? resources.hackNodes : 'N/A'}</div>
                        <div style={{ textAlign: 'right', color: weakenRatio > 0.9 && weakenRatio < 1.1 ? COLORS.GREEN : 'red' }}>{resources ? resources.weakenNodes : 'N/A'}</div>
                        <div style={{ textAlign: 'right', color: growRatio > 0.9 && growRatio < 1.1 ? COLORS.GREEN : 'red' }}>{resources ? resources.growNodes : 'N/A'}</div>
                    </HorizontalSplit>
                })}
            </div>
        </VerticalSplit>
    );
};