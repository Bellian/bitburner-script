import { Player } from "@ns";
import { BaseModule } from "../globalContext";
import { HackingParams, NSFunctionNames, ResourceSchedule } from "../helper";


const PURCHASE_SERVER_PREFIX = 'pserv-'

function promote(name: string, val: any) {
    (self as unknown as any)[name] = val
}

export class ResourceModule extends BaseModule {

    staticlyBlockedRam = /* default ram cost for new script */ 1.6 + /* execution cost of low level commands */ 1
    nodes: Node[] = []
    private blockedFunds = 0
    private funds = 0;
    nodesLoaded = false;
    player!: PlayerStats;
    schedules: ResourceSchedule[] = [];

    resourceScales = {
        sHacknet: 0.5,
        pservers: 0.8
    }
    neighbors!: Map<string, string[]>;

    async init() {
        promote('resource', this)
        promote('gi', this.gi)

        this.nodes.push(await Node.create('home'));
        this.player = await PlayerStats.create();
        this.nodesLoaded = true;

        this.gi.setTimeout(() => {
            // init rest of nodes
            this.buildNodes();
        }, 100);
    }

    getPathToNode(from: string, to: string): string[] | null {
        const visited = new Set<string>();
        const queue: [string, string[]][] = [[from, []]];

        while (queue.length > 0) {
            const [current, path] = queue.shift()!;
            if (current === to) {
                path.push(current);
                return path;
            }
            if (!visited.has(current)) {
                visited.add(current);
                const neighbors = this.neighbors.get(current) || [];
                for (const neighbor of neighbors) {
                    if (!visited.has(neighbor)) {
                        queue.push([neighbor, [...path, current]]);
                    }
                }
            }
        }
        return null;
    }

    async update() {
        this.freeFunds();
        this.funds = await this.call('getServerMoneyAvailable', 'home');

        await this.doPurchaseServer();
    }

    async doPurchaseServer() {
        const servers = await this.call('getPurchasedServers');
        const max = await this.call('getPurchasedServerLimit');
        const cost = await this.call('getPurchasedServerCost', 2);
        if (max > servers.length && cost < (this.availableFunds * this.resourceScales.pservers)) {
            this.blockFunds(cost);
            const nodeName = await this.call('purchaseServer', PURCHASE_SERVER_PREFIX + (servers.length + 1), 2).catch((e) => {
                console.error("Error purchasing server:", e);
                return null;
            });
            if (nodeName) {
                const node = await Node.create(nodeName);
                this.nodes.push(node);
                this.ns.toast("Purchased private server " + nodeName);
            }

        }
    }

    get availableFunds() {
        return this.funds - this.blockedFunds;
    }

    freeFunds() {
        this.blockedFunds = 0;
    }

    blockFunds(amount: number) {
        this.blockedFunds += amount
    }

    private async searchNodes(from: string) {
        var todo = new Set<string>();
        var visited = new Set<string>();
        var neighbors = new Map<string, string[]>();
        todo.add(from);

        while (todo.size > 0) {
            const curr = todo.values().next().value!;
            todo.delete(curr);
            visited.add(curr);
            const nodes = await this.call('scan', curr);
            neighbors.set(curr, nodes);
            nodes.forEach(host => {
                if (!visited.has(host)) {
                    todo.add(host);
                }
            });
        }
        return { nodes: Array.from(visited), neighbors };
    }

    private async buildNodes() {
        let { nodes, neighbors } = await this.searchNodes('home');
        this.nodes.push(
            ... await Promise.all(nodes.filter(n => !this.getNode(n)).map(n => Node.create(n)))
        )
        this.neighbors = neighbors;
    }

    getNode(id: string) {
        return this.nodes.find(n => n.id === id);
    }

    getNodeWithFreeRam(minRam: number, withReserved: boolean = true, threaded = false) {
        if (threaded) {
            // get the node with the most free ram left.
            return this.nodes.reduce((prev, curr) => {
                const currFreeRam = curr.getFreeRam(withReserved);
                const prevFreeRam = prev.getFreeRam(withReserved);
                return currFreeRam > prevFreeRam ? curr : prev;
            });
        } else {
            return this.nodes.find(n => n.getFreeRam(withReserved) >= minRam);
        }
    }

    getHackableNodes() {
        return this.nodes.filter(n => n.isHackTarget).sort((a, b) => {
            return b.sortOrder - a.sortOrder;
        });
    }

    getGlobalAvailableRam(units: number = 1) {
        return this.nodes.reduce((total, node) => total + (Math.floor(node.getFreeRam() / units) * units), 0);
    }

    getGlobalAvailableTaskSpace(singleTaskSize: number = 1) {
        return this.nodes.reduce((total, node) => {
            const freeRam = node.getFreeRam();
            const taskCount = Math.floor(freeRam / singleTaskSize);

            return total + taskCount;
        }, 0) * singleTaskSize;
    }

    getFreeRamBetween(start: number, end: number) {
        start = start | 0; // ensure int
        end = end | 0; // ensure int
        const totalRam = this.getGlobalAvailableRam();
        const schedules = this.schedules.filter(s => s.end >= start && s.start <= end)
        let max = 0;
        let events = [[start, 0]];
        for (const schedule of schedules) {
            events.push([schedule.start, schedule.cost]);
            events.push([schedule.end, -schedule.cost]);
        }
        events.sort((a, b) => a[0] - b[0]);
        let value = 0;
        for (let i = 0; i < events.length; i++) {
            const [_, change] = events[i];
            value += change;
            max = Math.max(max, value);
        }
        return totalRam - max;
    }

    canUseCommand(command: keyof NSFunctionNames) {
        // this.canUseCommand('singularity.applyToCompany')
        // const parts = (command as string).split('.');
        // switch (parts[0]) {
        //     case 'singularity': this.ns.bladeburner.getActionAutolevel
        // }
    }
}

export class PlayerStats extends BaseModule {
    static registerModule = false;
    static timeout = 1000;

    player?: Player;

    async update() {
        this.player = await this.call('getPlayer');
    }
}

export class Node extends BaseModule {
    static registerModule = false;
    static timeout = 10000;

    persistentData!: {
        open: boolean;
        baseSecurity: number;
        growth: number;
        maxRam: number;
        initialSecurityLevel: number;
        maxMoney: number;
        minSecurity: number;
        requiredHackingLevel: number;
        usedRam: number;
        nodeHasRootAccess: boolean;
        numPorts: number;
    };

    securityLevel: number = 0;
    usedRam: number = 0;
    moneyAvailable: number = 0;
    blockedRam: number = 0;
    reservedRam: number = 0;
    sortOrder: number = 0;

    constructor(public id: string) {
        super();
        if (this.isHome) {
            this.reservedRam = 10;
        }
    }

    async init() {
        this.persistentData = this.gi.getPersistentData(`resourceModule_${this.id}`);
        if (!this.persistentData) {
            this.persistentData = {
                open: false,
                baseSecurity: await this.call('getServerBaseSecurityLevel', this.id),
                growth: await this.call('getServerGrowth', this.id),
                maxRam: await this.call('getServerMaxRam', this.id),
                initialSecurityLevel: await this.call('getServerSecurityLevel', this.id),
                maxMoney: await this.call('getServerMaxMoney', this.id),
                minSecurity: await this.call('getServerMinSecurityLevel', this.id),
                requiredHackingLevel: await this.call('getServerRequiredHackingLevel', this.id),
                usedRam: await this.call('getServerUsedRam', this.id),
                nodeHasRootAccess: await this.call('hasRootAccess', this.id),
                numPorts: await this.call('getServerNumPortsRequired', this.id),
            };
            this.store();
        }
        if (this.isHome) {
            this.reservedRam = Math.max(Math.max(4, this.persistentData.maxRam * 0.1), 1024);
        }


        this.securityLevel = await this.call('getServerSecurityLevel', this.id);
        this.moneyAvailable = await this.call('getServerMoneyAvailable', this.id);
        this.usedRam = await this.call('getServerUsedRam', this.id);

        this.sortOrder = this.persistentData.maxMoney / (this.persistentData.baseSecurity * this.persistentData.initialSecurityLevel);

        // copy the caller script to all nodes
        if (!this.isHome) {
            if (this.persistentData.nodeHasRootAccess) {
                await this.call('scp', this.gi.CALLERS.GENERIC, this.id, 'home');
            }
        }
    }

    getFreeRam(withReserved: boolean = true) {
        if (this.persistentData.nodeHasRootAccess) {
            return this.persistentData.maxRam - this.usedRam - this.blockedRam - (withReserved ? this.reservedRam : 0);
        }
        return 0;
    }

    async update() {
        // update all the dynamic values
        this.moneyAvailable = await this.call('getServerMoneyAvailable', this.id);
        this.usedRam = await this.call('getServerUsedRam', this.id);
        this.blockedRam = 0;

        if (this.isExternal) {
            this.tryNuke()
        } else if (this.isPrivateServer) {
            // check for updating private server
            const cost = await this.call('getPurchasedServerUpgradeCost', this.id, this.persistentData.maxRam * 2);
            if (cost < this.getModule(ResourceModule).availableFunds * this.getModule(ResourceModule).resourceScales.pservers) {
                this.getModule(ResourceModule).blockFunds(cost);
                const success = await this.call('upgradePurchasedServer', this.id, this.persistentData.maxRam * 2);
                if (success) {
                    this.persistentData.maxRam *= 2;
                    this.store();
                    this.ns.toast("Upgraded private server " + this.id + " to " + this.persistentData.maxRam + "GB RAM");
                }
            }
        } else if (this.isHome) {
            // TODO: check for updating home
        }
    }

    async tryNuke() {
        if (this.persistentData.nodeHasRootAccess) {
            return;
        }
        const open = await this.openPorts();
        if (!open) {
            return;
        }
        const nuked = await this.call('nuke', this.id).catch(() => false);
        if (nuked) {
            this.persistentData.nodeHasRootAccess = true;
            this.store();
            this.ns.toast(`Nuked server ${this.id}.`)
        }
    }

    store() {
        this.gi.storePersistentData(`resourceModule_${this.id}`, this.persistentData);
    }

    async openPorts() {
        if (this.persistentData.open) {
            return true;
        }
        switch (this.persistentData.numPorts) {
            default:
                return false;
            case 5:
                if (!await this.callCached('fileExists', 'SQLInject.exe', 'home')) {
                    return false;
                }
                this.call('sqlinject', this.id);
            case 4:
                if (!await this.callCached('fileExists', 'HTTPWorm.exe', 'home')) {
                    return false;
                }
                this.call('httpworm', this.id);
            case 3:
                if (!await this.callCached('fileExists', 'relaySMTP.exe', 'home')) {
                    return false;
                }
                this.call('relaysmtp', this.id);
            case 2:
                if (!await this.callCached('fileExists', 'FTPCrack.exe', 'home')) {
                    return false;
                }
                this.call('ftpcrack', this.id);
            case 1:
                if (!await this.callCached('fileExists', 'BruteSSH.exe', 'home')) {
                    return false;
                }
                this.call('brutessh', this.id);
            case 0:
                break;
        }
        this.persistentData.open = true;
        return true;
    }

    get isExternal() {
        return this.id !== 'home' && !this.isPrivateServer;
    }

    get isHackTarget() {
        return this.persistentData.maxMoney > 0 && this.isExternal && this.persistentData.nodeHasRootAccess;
    }
    get isHackable() {
        return this.persistentData.maxMoney > 0 && this.isExternal && this.persistentData.nodeHasRootAccess && (this.gi.getModule(ResourceModule)?.player?.player?.skills.hacking ?? 0) >= this.persistentData.requiredHackingLevel;
    }

    get isPrivateServer() {
        return this.id.startsWith(PURCHASE_SERVER_PREFIX);
    }

    get isHome() {
        return this.id === 'home';
    }

}