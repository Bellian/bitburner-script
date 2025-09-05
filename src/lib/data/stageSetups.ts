import { NS, Player, ResetInfo } from "@ns"
import { win } from "../helper";


interface Scale {
    compute(playerData: Player, reset: ResetInfo): number
}

class ConstantScale implements Scale {
    constructor(public scale: number) { }
    compute(playerData: Player, reset: ResetInfo): number {
        playerData
        return this.scale;
    }

}
class TimeScale implements Scale {
    constructor(public base: number, public target: number, public duration: number) { }
    compute(playerData: Player, reset: ResetInfo): number {
        const durationInRound = Date.now() - reset.lastAugReset;
        return this.base + (this.target - this.base) * (Math.max(0, this.duration - durationInRound) / this.duration);
    }
}
class FreeRamScale implements Scale {
    constructor(public base: number) { }
    compute(playerData: Player, reset: ResetInfo): number {
        return Math.max(0, Math.min(1, (this.base - win.__resource.getGlobalAvailableRam()) / this.base))
    }
}

export const STAGE_SCALES = {
    9: {
        sHacknet: new ConstantScale(1),
        pservers: new FreeRamScale(1024),
    },
    default: {
        sHacknet: new TimeScale(1, 0.2, 1000 * 60 * 60 * 3),
        pservers: new FreeRamScale(1024),
    }
}

