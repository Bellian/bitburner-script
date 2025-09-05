import { COLORS, React, win } from '../helper'
import { Button } from './components/Button';
import { Debug } from './components/Debug';
import { HorizontalSplit } from './components/HorizontalSplit';
import { LaunchWorker } from './components/LaunchWorkerScript';
import { Section } from './components/Section';
import { VerticalSplit } from './components/VerticalSplit';


interface DashboardProps {

}

export const Dashboard = ({ }: DashboardProps) => {
    if (!win.__resource) {
        return <LaunchWorker />
    }

    const ramTotal = win.__resource.getGlobalTotalRam(1, false);
    const ramAvailable = Math.max(0, win.__resource.getGlobalAvailableRam(1, false));
    const sinceInstall = win.__resource.moneySources.sinceInstall;
    const sinceStart = win.__resource.moneySources.sinceStart;

    const [i, setI] = React.useState(0);
    React.useEffect(() => {
        const interval = win.__gi.setInterval(() => { setI((prev) => prev + 1); }, 1000);
        return () => { win.__gi.clearInterval(interval) };
    }, []);

    return (
        <VerticalSplit>
            <p style={{ display: 'none' }}>{i.toString()}</p>
            <Section title="Resources">
                <HorizontalSplit>
                    <VerticalSplit>
                        <span style={{ flex: '1' }}>Total RAM:</span>
                        <span>{win.__gi.ns.formatRam(ramTotal)}</span>
                    </VerticalSplit>
                    <VerticalSplit>
                        <span style={{ flex: '1' }}>Used RAM:</span>
                        <span>{win.__gi.ns.formatRam(ramTotal - ramAvailable)} ({win.__gi.ns.formatPercent((ramTotal - ramAvailable) / ramTotal)})</span>
                    </VerticalSplit>
                </HorizontalSplit>
                <HorizontalSplit>
                    <VerticalSplit>
                        <span style={{ flex: '1' }}>Free RAM:</span>
                        <span>{win.__gi.ns.formatRam(ramAvailable)} ({win.__gi.ns.formatPercent((ramAvailable / ramTotal))})</span>
                    </VerticalSplit>
                    <VerticalSplit>
                        <span style={{ flex: '1' }}>Money:</span>
                        <span>${win.__gi.ns.formatNumber(win.__resource.availableFunds)}</span>
                    </VerticalSplit>
                </HorizontalSplit>
                <HorizontalSplit>
                    <VerticalSplit>
                        <span style={{ flex: '1' }}>Messages per second:</span>
                        <span>{win.__gi.messagesPerSec | 0}</span>
                    </VerticalSplit>
                </HorizontalSplit>
            </Section>
            <Section title="Scales">
                <HorizontalSplit>
                    <span style={{ flex: '1' }}>Hacknet:</span>
                    <span>{win.__gi.ns.formatPercent(win.__resource.resourceScales.sHacknet)}</span>
                </HorizontalSplit>
                <HorizontalSplit>
                    <span style={{ flex: '1' }}>P-Servers:</span>
                    <span>{win.__gi.ns.formatPercent(win.__resource.resourceScales.pservers)}</span>
                </HorizontalSplit>
                <HorizontalSplit>
                    <span style={{ flex: '1' }}>Event Throttling:</span>
                    <span>{win.__gi.ns.formatPercent(1 / win.__gi.eventLoopThrottle)}</span>
                </HorizontalSplit>
            </Section>

            <Section title="Costs">
                <VerticalSplit>
                    <HorizontalSplit>

                        {/*
                        "sinceInstall": {
                            "augmentations": 0
                        }
                        */}

                        <Section title="Since Last Install" border={false}>
                            <VerticalSplit>
                                <div style={{ color: COLORS.GREEN }}>
                                    Total: {win.__gi.ns.formatNumber(sinceInstall.total)}
                                </div>
                                <div style={{ color: (sinceInstall['hack' + 'net'] + sinceInstall.hacknet_expenses) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hacknet: {win.__gi.ns.formatNumber(sinceInstall['hack' + 'net'] + sinceInstall.hacknet_expenses)}
                                </div>
                                <div style={{ color: (sinceInstall.hacking + sinceInstall.servers) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hacking: {win.__gi.ns.formatNumber(sinceInstall.hacking + sinceInstall.servers)}
                                </div>
                                <div style={{ color: (sinceInstall.gang + sinceInstall.gang_expenses) < 0 ? 'red' : COLORS.GREEN }}>
                                    Gang: {win.__gi.ns.formatNumber(sinceInstall.gang + sinceInstall.gang_expenses)}
                                </div>
                                <div style={{ color: (sinceInstall.crime) < 0 ? 'red' : COLORS.GREEN }}>
                                    Crime: {win.__gi.ns.formatNumber(sinceInstall.crime)}
                                </div>
                                <div style={{ color: (sinceInstall.corporation) < 0 ? 'red' : COLORS.GREEN }}>
                                    Corporation: {win.__gi.ns.formatNumber(sinceInstall.corporation)}
                                </div>
                                <div style={{ color: (sinceInstall.sleeves) < 0 ? 'red' : COLORS.GREEN }}>
                                    Sleeves: {win.__gi.ns.formatNumber(sinceInstall.sleeves)}
                                </div>
                                <div style={{ color: (sinceInstall.bladeburner) < 0 ? 'red' : COLORS.GREEN }}>
                                    Bladeburner: {win.__gi.ns.formatNumber(sinceInstall.bladeburner)}
                                </div>
                                <div style={{ color: (sinceInstall.stock) < 0 ? 'red' : COLORS.GREEN }}>
                                    Stock: {win.__gi.ns.formatNumber(sinceInstall.stock)}
                                </div>
                                <div style={{ color: (sinceInstall.codingcontract) < 0 ? 'red' : COLORS.GREEN }}>
                                    Codingcontract: {win.__gi.ns.formatNumber(sinceInstall.codingcontract)}
                                </div>
                                <div style={{ color: (sinceInstall.class) < 0 ? 'red' : COLORS.GREEN }}>
                                    Class: {win.__gi.ns.formatNumber(sinceInstall.class)}
                                </div>
                                <div style={{ color: (sinceInstall.casino) < 0 ? 'red' : COLORS.GREEN }}>
                                    Casino: {win.__gi.ns.formatNumber(sinceInstall.casino)}
                                </div>
                                <div style={{ color: (sinceInstall.infiltration) < 0 ? 'red' : COLORS.GREEN }}>
                                    Infiltration: {win.__gi.ns.formatNumber(sinceInstall.infiltration)}
                                </div>
                                <div style={{ color: (sinceInstall.work) < 0 ? 'red' : COLORS.GREEN }}>
                                    Work: {win.__gi.ns.formatNumber(sinceInstall.work)}
                                </div>
                                <div style={{ color: (sinceInstall.hospitalization) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hospitalization: {win.__gi.ns.formatNumber(sinceInstall.hospitalization)}
                                </div>
                                <div style={{ color: (sinceInstall.augmentations) < 0 ? 'red' : COLORS.GREEN }}>
                                    Augmentations: {win.__gi.ns.formatNumber(sinceInstall.augmentations)}
                                </div>
                                <div style={{ color: (sinceInstall.other) < 0 ? 'red' : COLORS.GREEN }}>
                                    Other: {win.__gi.ns.formatNumber(sinceInstall.other)}
                                </div>
                            </VerticalSplit>
                        </Section>
                        <Section title="Since Start" border={false}>
                            <VerticalSplit>

                                <div style={{ color: COLORS.GREEN }}>
                                    Total: {win.__gi.ns.formatNumber(sinceStart.total)}
                                </div>
                                <div style={{ color: (sinceStart['hack' + 'net'] + sinceStart.hacknet_expenses) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hacknet: {win.__gi.ns.formatNumber(sinceStart['hack' + 'net'] + sinceStart.hacknet_expenses)}
                                </div>
                                <div style={{ color: (sinceStart.hacking + sinceStart.servers) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hacking: {win.__gi.ns.formatNumber(sinceStart.hacking + sinceStart.servers)}
                                </div>
                                <div style={{ color: (sinceStart.gang + sinceStart.gang_expenses) < 0 ? 'red' : COLORS.GREEN }}>
                                    Gang: {win.__gi.ns.formatNumber(sinceStart.gang + sinceStart.gang_expenses)}
                                </div>
                                <div style={{ color: (sinceStart.crime) < 0 ? 'red' : COLORS.GREEN }}>
                                    Crime: {win.__gi.ns.formatNumber(sinceStart.crime)}
                                </div>
                                <div style={{ color: (sinceStart.corporation) < 0 ? 'red' : COLORS.GREEN }}>
                                    Corporation: {win.__gi.ns.formatNumber(sinceStart.corporation)}
                                </div>
                                <div style={{ color: (sinceStart.sleeves) < 0 ? 'red' : COLORS.GREEN }}>
                                    Sleeves: {win.__gi.ns.formatNumber(sinceStart.sleeves)}
                                </div>
                                <div style={{ color: (sinceStart.bladeburner) < 0 ? 'red' : COLORS.GREEN }}>
                                    Bladeburner: {win.__gi.ns.formatNumber(sinceStart.bladeburner)}
                                </div>
                                <div style={{ color: (sinceStart.stock) < 0 ? 'red' : COLORS.GREEN }}>
                                    Stock: {win.__gi.ns.formatNumber(sinceStart.stock)}
                                </div>
                                <div style={{ color: (sinceStart.codingcontract) < 0 ? 'red' : COLORS.GREEN }}>
                                    Codingcontract: {win.__gi.ns.formatNumber(sinceStart.codingcontract)}
                                </div>
                                <div style={{ color: (sinceStart.class) < 0 ? 'red' : COLORS.GREEN }}>
                                    Class: {win.__gi.ns.formatNumber(sinceStart.class)}
                                </div>
                                <div style={{ color: (sinceStart.casino) < 0 ? 'red' : COLORS.GREEN }}>
                                    Casino: {win.__gi.ns.formatNumber(sinceStart.casino)}
                                </div>
                                <div style={{ color: (sinceStart.infiltration) < 0 ? 'red' : COLORS.GREEN }}>
                                    Infiltration: {win.__gi.ns.formatNumber(sinceStart.infiltration)}
                                </div>
                                <div style={{ color: (sinceStart.work) < 0 ? 'red' : COLORS.GREEN }}>
                                    Work: {win.__gi.ns.formatNumber(sinceStart.work)}
                                </div>
                                <div style={{ color: (sinceStart.hospitalization) < 0 ? 'red' : COLORS.GREEN }}>
                                    Hospitalization: {win.__gi.ns.formatNumber(sinceStart.hospitalization)}
                                </div>
                                <div style={{ color: (sinceStart.augmentations) < 0 ? 'red' : COLORS.GREEN }}>
                                    Augmentations: {win.__gi.ns.formatNumber(sinceStart.augmentations)}
                                </div>
                                <div style={{ color: (sinceStart.other) < 0 ? 'red' : COLORS.GREEN }}>
                                    Other: {win.__gi.ns.formatNumber(sinceStart.other)}
                                </div>
                            </VerticalSplit>
                        </Section>
                    </HorizontalSplit>
                </VerticalSplit>

            </Section>

            <Debug message={win.__resource.player.player} />
            <Debug message={win.__resource.resetInfo} />
        </VerticalSplit>
    );
};