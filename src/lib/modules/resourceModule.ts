import { BitNodeMultipliers, MoneySources, Player, ResetInfo } from "@ns";
import { BaseModule } from "../globalContext";
import { HashCommand, NSFunctionNames, ResourceSchedule, delay, promote, win } from "../helper";
import { STAGE_SCALES } from "../data/stageSetups";
import { HACK_SERVER_FUNCTIONS } from "../data/functionsLists";
import { HacknetModule } from "./hacknetModule";


const PURCHASE_SERVER_PREFIX = 'pserv-'

export class ResourceModule extends BaseModule {

    staticlyBlockedRam = /* default ram cost for new script */ 1.6 + /* execution cost of low level commands */ 1
    nodes: Node[] = []
    private blockedFunds = 0
    private funds = 0;
    nodesLoaded = false;
    player!: PlayerStats;
    schedules: ResourceSchedule[] = [];
    memoryPools: Map<string, MemoryPool> = new Map();

    scaleCalculator = STAGE_SCALES.default;
    resourceScales = {
        sHacknet: 0,
        pservers: 0,
    }
    neighbors!: Map<string, string[]>;
    resetInfo!: ResetInfo;

    persistentData: {
        lastReset: number,
        hasThorAccess: boolean
    } | undefined;
    moneySources!: MoneySources;
    bitnodeMultipliers?: BitNodeMultipliers;

    hashCommands = {
        money: { type: 'Sell for Money', priority: 0, lastRun: Date.now() } as HashCommand,
        serverMoney: { type: 'Increase Maximum Money', priority: 0, arg: 'foodnstuff', lastRun: Date.now() } as HashCommand,
        serverSecurity: { type: 'Reduce Minimum Security', priority: 0, arg: 'foodnstuff', lastRun: Date.now() } as HashCommand
    }

    async init() {
        promote('__resource', this)
        promote('__gi', this.gi)

        this.persistentData = this.gi.getPersistentData(`resourceModule`);
        this.resetInfo = await this.call('getResetInfo');
        this.moneySources = await this.call('getMoneySources');

        console.log(this.resetInfo.currentNode);
        console.log(STAGE_SCALES[this.resetInfo.currentNode]);

        if (STAGE_SCALES[this.resetInfo.currentNode]) {
            this.scaleCalculator = STAGE_SCALES[this.resetInfo.currentNode];
        }

        if (!this.persistentData || !this.persistentData.lastReset) {
            this.persistentData = {
                lastReset: Math.max(this.resetInfo.lastAugReset ?? 0, this.resetInfo.lastNodeReset ?? 0),
                hasThorAccess: false
            };
            this.gi.storePersistentData(`resourceModule`, this.persistentData);
            this.gi.savePersistentData();
        } else {
            if (this.persistentData.lastReset !== Math.max(this.resetInfo.lastAugReset ?? 0, this.resetInfo.lastNodeReset ?? 0)) {
                // a reset happened! reset the persistent data.
                this.gi.persistentDataStore = {};
                this.persistentData.lastReset = Math.max(this.resetInfo.lastAugReset ?? 0, this.resetInfo.lastNodeReset ?? 0);
                this.gi.storePersistentData(`resourceModule`, this.persistentData);
                this.gi.savePersistentData();
            }
        }

        this.player = await PlayerStats.create();
        await Node.create('home');
        this.nodesLoaded = true;
        this.createRamPool('sharePool', 0, 'gray');

        this.gi.setTimeout(() => {
            // init rest of nodes
            this.buildNodes();
        }, 100);

    }

    async update() {
        this.freeFunds();
        this.funds = await this.call('getServerMoneyAvailable', 'home');
        this.resetInfo = await this.call('getResetInfo');
        this.moneySources = await this.call('getMoneySources');


        if (this.canUseCommand('getBitNodeMultipliers') && this.getGlobalTotalRam(1, false) > 16) {
            this.bitnodeMultipliers = await this.call('getBitNodeMultipliers', this.resetInfo.currentNode, (this.resetInfo.ownedSF[this.resetInfo.currentNode.toString()] ?? 0) + 1);
        }

        this.resourceScales = {
            sHacknet: this.scaleCalculator.sHacknet.compute(this.player.player, this.resetInfo),
            pservers: this.scaleCalculator.pservers.compute(this.player.player, this.resetInfo)
        }

        let totalShares = 0;
        this.memoryPools.forEach(pool => {
            totalShares += pool.shareAmount;
        });
        this.memoryPools.forEach(pool => pool.update(totalShares));

        await this.doPurchaseServer();


        const sharePool = this.memoryPools.get('sharePool')
        const ramPerShare = 1.6 + 2.4;
        if (sharePool) {
            const threads = Math.floor((sharePool.freeMemory) / (ramPerShare));
            if (threads > 0) {
                sharePool.block(threads * ramPerShare);
                this.callThreaded('share', threads, true).finally(() => {
                    sharePool.free(threads * ramPerShare);
                })
            }
        }
        await this.buyThorAccess();
        await this.doHashCommandProcess();
        this.tryBackdoor();
    }

    doHashCommandProcess() {
        if (!this.getModuleByName<HacknetModule>('HacknetModule')) {
            // hacknet module not yet initialized
            return;
        }
        // ensure Hash Commands are added
        for (let hashCommand in this.hashCommands) {
            if (!this.getModuleByName<HacknetModule>('HacknetModule').hashesPriorityQueue?.includes(this.hashCommands[hashCommand])) {
                this.getModuleByName<HacknetModule>('HacknetModule').hashesPriorityQueue?.push(this.hashCommands[hashCommand]);
            }
        }
        // figure out Hash Commands boosted Node
        const targetHackingLevel = 100 * ((this.bitnodeMultipliers?.HackExpGain ?? 1) * this.player.player.mults.hacking_exp) * ((this.bitnodeMultipliers?.HackingLevelMultiplier ?? 1) * this.player.player.mults.hacking);
        const boostNode = this.nodes.reduce((a, b) => {
            const difA = a.requiredHackingLevel - targetHackingLevel;
            const difB = b.requiredHackingLevel - targetHackingLevel;
            if (difA < 0 && difB < 0) {
                return difA > difB ? a : b
            }
            if (difA < 0 && difB > 0) {
                return b
            }
            if (difA > 0 && difB < 0) {
                return a
            }
            return difA > difB ? b : a
        });
        this.hashCommands.serverMoney.arg = boostNode.id;
        this.hashCommands.serverSecurity.arg = boostNode.id;

        const now = Date.now();
        // Hash Commands priorities
        this.hashCommands.serverMoney.priority = /* TimeScale once a minute is target */ Math.min(1, (now - this.hashCommands.serverMoney.lastRun) / (1000 * 60));
        this.hashCommands.serverSecurity.priority = /* TimeScale once a minute is target */ Math.min(1, (now - this.hashCommands.serverSecurity.lastRun) / (1000 * 60));
        // const timeSinceReset = now - Math.max(this.resetInfo.lastAugReset, this.resetInfo.lastNodeReset);
        // const minutesSinceReset = timeSinceReset / (1000 * 60);
        // const expectedMoney = 1000000 * (minutesSinceReset + 1)
        // this.hashCommands.money.priority = /* TimeScale money demand bypassed time */ (expectedMoney - this.funds) / (expectedMoney / 2);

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
                if (!this.getNode(nodeName)) {
                    const node = await Node.create(nodeName);
                    this.nodes.push(node);
                    this.ns.toast("Purchased private server " + nodeName);
                }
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
        nodes.filter(n => !this.getNode(n)).map(n => Node.create(n));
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

    getGlobalAvailableRam(units: number = 1, withReserved: boolean = true) {
        return this.nodes.reduce((total, node) => total + (Math.floor(node.getFreeRam(withReserved) / units) * units), 0);
    }

    getGlobalTotalRam(units: number = 1, withReserved: boolean = true) {
        return this.nodes.reduce((total, node) => total + (Math.floor(node.getRam(withReserved) / units) * units), 0);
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

    hasSFOrLevel(num: number) {
        return this.resetInfo.ownedSF.has(num) || this.resetInfo.currentNode === num;
    }
    hasSF(num: number) {
        return this.resetInfo.ownedSF.has(num);
    }

    canUseCommand(command: keyof NSFunctionNames) {
        if (!this.resetInfo) {
            return false;
        }
        command = 'stanek.acceptGift'
        const parts = (command as string).split('.');
        switch (parts[0]) {
            case 'getBitNodeMultipliers': return this.hasSFOrLevel(5);
            case 'hacknet': return !HACK_SERVER_FUNCTIONS.includes(command as string) || this.hasSFOrLevel(9);
            case 'singularity': return this.hasSFOrLevel(4);
            case 'bladeburner': return this.hasSFOrLevel(7);
            case 'gang': return this.hasSFOrLevel(2);
            case 'sleeve': return this.hasSFOrLevel(10);
            case 'grafting': return this.hasSF(10);
            default:
                console.warn("Unknown command for canUseCommand:", command);
                return true;
        }
    }


    createRamPool(id: string, shareAmount: number, color: string) {
        if (this.memoryPools.has(id)) {
            throw new Error("Memory pool with id " + id + " already exists");
        }
        return new MemoryPool(id, shareAmount, color, this);
    }

    async buyThorAccess() {
        if (!this.persistentData!.hasThorAccess && this.availableFunds > 200000 && win.__dom) {
            await win.__dom.buyThor();
            this.persistentData!.hasThorAccess = true;
        }
    }

    doingBackdoor = false;
    async tryBackdoor() {
        if (this.doingBackdoor) {
            return;
        }
        this.doingBackdoor = true;
        for (const node of this.nodes.sort((a, b) => a.maxMoney - b.maxMoney)) {
            try {
                if (
                    !node.persistentData.backdoorInstalled &&
                    node.isExternal &&
                    node.nodeHasRootAccess &&
                    node.requiredHackingLevel <= (this.player.player?.skills.hacking ?? 0) &&
                    this.canUseCommand('singularity.installBackdoor')
                ) {
                    const path = this.getPathToNode('home', node.id);
                    if (!path) {
                        console.log('no path');
                        return
                    };
                    for (let hop of path) {
                        const success = await this.call('singularity.connect', hop);
                        if (!success) {
                            await this.call('singularity.connect', 'home');
                            continue;
                        }
                    }
                    await this.call('singularity.installBackdoor');
                    node.persistentData.backdoorInstalled = true;
                    node.store();
                    this.ns.toast('Backdoored: ' + node.id)
                    await this.call('singularity.connect', 'home');
                    break;
                }
            } catch (e) {
                console.error(e);
            }
        }
        this.doingBackdoor = false;
    }
}

export class PlayerStats extends BaseModule {
    static registerModule = false;
    static timeout = 2000;

    player!: Player;

    async init() {
        await this.update();
    }

    async update() {
        this.player = await this.call('getPlayer');
    }
}

export class Node extends BaseModule {
    static registerModule = false;
    static timeout = 1000;

    persistentData!: {
        backdoorInstalled: boolean;
        initialSecurityLevel: number;
    };
    baseSecurity: number = 0;
    growth: number = 0;
    maxRam: number = 0;
    initialSecurityLevel: number = 0;
    maxMoney: number = 0;
    minSecurity: number = 0;
    requiredHackingLevel: number = 0;
    usedRam: number = 0;
    nodeHasRootAccess: boolean = false;
    numPorts: number = 0;

    securityLevel: number = 0;
    moneyAvailable: number = 0;
    blockedRam: number = 0;
    reservedRam: number = 0;
    sortOrder: number = 0;
    hackingSuccessChance: number = 1;

    constructor(public id: string) {
        super();
    }

    async init() {
        this.persistentData = this.gi.getPersistentData(`resourceModule_${this.id}`);
        if (!this.persistentData) {
            this.persistentData = {
                backdoorInstalled: false,
                initialSecurityLevel: await this.call('getServerSecurityLevel', this.id),
            };
            this.store();
        }
        // this.persistentData.backdoorInstalled = false;

        this.baseSecurity = await this.call('getServerBaseSecurityLevel', this.id);
        this.growth = await this.call('getServerGrowth', this.id);
        this.maxRam = await this.call('getServerMaxRam', this.id);
        this.maxMoney = await this.call('getServerMaxMoney', this.id);
        this.minSecurity = await this.call('getServerMinSecurityLevel', this.id);
        this.requiredHackingLevel = await this.call('getServerRequiredHackingLevel', this.id);
        this.usedRam = await this.call('getServerUsedRam', this.id);
        this.nodeHasRootAccess = await this.call('hasRootAccess', this.id);
        this.numPorts = await this.call('getServerNumPortsRequired', this.id);

        this.hackingSuccessChance = await this.callCached('hackAnalyzeChance', this.id);
        this.securityLevel = await this.call('getServerSecurityLevel', this.id);
        this.moneyAvailable = await this.call('getServerMoneyAvailable', this.id);
        this.usedRam = await this.call('getServerUsedRam', this.id);

        this.sortOrder = (this.maxMoney * this.hackingSuccessChance) / (this.baseSecurity * this.initialSecurityLevel);

        // copy the caller script to all nodes
        if (!this.isHome) {
            await this.copyCaller();
        }
        this.reservedRam = Math.min(Math.max(4, this.maxRam * 0.1), 1024);

        this.gi.setTimeout(() => {
            this.gi.getModuleByName<ResourceModule>('ResourceModule').nodes.push(this);
        }, 100);
    }

    async copyCaller() {
        if (this.nodeHasRootAccess) {
            await this.call('scp', this.gi.CALLERS.GENERIC, this.id, 'home');
        }
    }

    getFreeRam(withReserved: boolean = true) {
        if (this.isHacknetServer) {
            return (this.maxRam * 0.1 - this.usedRam - this.blockedRam - (withReserved ? this.reservedRam : 0));
        }
        if (this.nodeHasRootAccess) {
            return this.maxRam - this.usedRam - this.blockedRam - (withReserved ? this.reservedRam : 0);
        }
        return 0;
    }

    getRam(withReserved: boolean = true) {
        if (this.isHacknetServer) {
            return this.maxRam * 0.1 - (withReserved ? this.reservedRam : 0);
        }
        if (this.isExecutable) {
            return this.maxRam - (withReserved ? this.reservedRam : 0);
        }
        return 0;
    }

    getName() {
        return 'Node_' + this.id;
    }

    async update() {
        // update all the dynamic values
        if (!this.nodeHasRootAccess) {
            this.securityLevel = await this.call('getServerSecurityLevel', this.id);
            this.hackingSuccessChance = await this.callCached('hackAnalyzeChance', this.id);
            this.moneyAvailable = await this.call('getServerMoneyAvailable', this.id);
            this.usedRam = await this.call('getServerUsedRam', this.id);
            this.blockedRam = 0;
        }

        this.sortOrder = (this.maxMoney * this.hackingSuccessChance) / (this.baseSecurity * this.initialSecurityLevel);

        if (this.isHacknetServer) {
            // do nothing
        } else if (this.isExternal) {
            this.tryNuke();
        } else if (this.isPrivateServer) {
            // check for updating private server max 5 rounds to fast update servers
            let upgraded = false;
            for (let i = 0; i < 5; i++) {
                const cost = await this.call('getPurchasedServerUpgradeCost', this.id, this.maxRam * 2);
                if (cost < this.getModuleByName<ResourceModule>('ResourceModule').availableFunds * this.getModuleByName<ResourceModule>('ResourceModule').resourceScales.pservers) {
                    this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
                    const success = await this.call('upgradePurchasedServer', this.id, this.maxRam * 2);
                    if (success) {
                        this.maxRam *= 2;
                        upgraded = true;
                    }
                } else {
                    break;
                }
            }
            if (upgraded) {
                this.ns.toast("Upgraded private server " + this.id + " to " + this.maxRam + "GB RAM");
            }
        } else if (this.isHome) {
            // TODO: check for updating home
        }
    }

    async tryNuke() {
        if (this.nodeHasRootAccess) {
            return;
        }
        const open = await this.openPorts();
        if (!open) {
            return;
        }
        const nuked = await this.call('nuke', this.id).catch(() => false);
        if (nuked) {
            this.nodeHasRootAccess = true;
            await this.copyCaller();
            this.store();
            this.ns.toast(`Nuked server ${this.id}.`)
        }
    }

    store() {
        this.gi.storePersistentData(`resourceModule_${this.id}`, this.persistentData);
    }

    async openPorts() {
        switch (this.numPorts) {
            default:
                return false;
            case 5:
                if (!await this.callCached('fileExists', 'SQLInject.exe', 'home')) {
                    return false;
                }
                await this.call('sqlinject', this.id);
            case 4:
                if (!await this.callCached('fileExists', 'HTTPWorm.exe', 'home')) {
                    return false;
                }
                await this.call('httpworm', this.id);
            case 3:
                if (!await this.callCached('fileExists', 'relaySMTP.exe', 'home')) {
                    return false;
                }
                await this.call('relaysmtp', this.id);
            case 2:
                if (!await this.callCached('fileExists', 'FTPCrack.exe', 'home')) {
                    return false;
                }
                await this.call('ftpcrack', this.id);
            case 1:
                if (!await this.callCached('fileExists', 'BruteSSH.exe', 'home')) {
                    return false;
                }
                await this.call('brutessh', this.id);
            case 0:
                break;
        }
        return true;
    }

    get isExternal() {
        return this.id !== 'home' && !this.isPrivateServer && !this.isHacknetServer;
    }

    get isExecutable() {
        return this.maxRam > 0 && this.nodeHasRootAccess;
    }

    get isHackTarget() {
        return this.maxMoney > 0 && this.isExternal && this.nodeHasRootAccess;
    }

    get isHackable() {
        return this.maxMoney > 0 && this.isExternal && this.nodeHasRootAccess && (this.gi.getModuleByName<ResourceModule>('ResourceModule')?.player?.player?.skills.hacking ?? 0) >= this.requiredHackingLevel;
    }

    get isPrivateServer() {
        return this.id.startsWith(PURCHASE_SERVER_PREFIX);
    }

    get isHacknetServer() {
        return this.id.startsWith('hacknet-server-');
    }

    get isHome() {
        return this.id === 'home';
    }

}

export class MemoryPool {
    totalMemory: number = 0;
    usedMemory: number = 0;

    constructor(public id: string, public shareAmount: number, public color: string, public resourceModule: ResourceModule) {
        this.resourceModule = resourceModule;
        this.resourceModule.memoryPools.set(this.id, this);
    }

    update(totalShares: number) {
        this.totalMemory = Math.floor(this.resourceModule.getGlobalTotalRam(4) * (this.shareAmount / totalShares));
        if (!Number.isFinite(this.totalMemory)) {
            this.totalMemory = 0;
        }
    }

    block(ram: number) {
        if (this.totalMemory < this.usedMemory + ram) {
            throw new Error("Not enough memory available");
        }
        this.usedMemory += ram;
    }

    free(ram: number) {
        if (this.usedMemory - ram < 0) {
            throw new Error("Try to free more ram than blocked");
        }
        this.usedMemory = Math.max(0, this.usedMemory - ram);
    }

    get freeMemory() {
        return this.totalMemory - this.usedMemory;
    }
}