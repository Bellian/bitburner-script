import { GlobalContext } from "./globalContext";

export function delay(ms: number): Promise<void> {
    return new Promise((resolve) => GlobalContext.setTimeout(resolve, ms));
}