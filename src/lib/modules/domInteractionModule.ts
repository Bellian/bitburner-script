import { LocationName } from "@ns";
import { delay, doc, win } from "../helper";

const DEFAULT_DELAY = 50;

export class DomInteractionModule {
    static doesUpdate = false

    async init() {
        console.log("DOM Interaction Module initialized", DEFAULT_DELAY);
        win.__dom = this;
    }

    async wait(time: number = DEFAULT_DELAY) {
        if (!this.getOverviewExpandButton()) {
            throw new Error('Won the game!');
        }
        await delay(time);
    }

    // OVERPAYS

    isBlockingWindowPresent() {
        return !!this.getOutOfFocusButton()
    }

    private getOutOfFocusButton() {
        return this.getElementIfMatchesContent<HTMLButtonElement>('button', 'Do something else simultaneously');
    }

    isWorkingWindowPresent() {
        return this.getElementIfMatchesContent('h6', 'You are currently working') !== null;
    }

    removeOverlays() {
        this.getElementsIfExists('.MuiBackdrop-root.MuiModal-backdrop').forEach(el => el.click())
    }

    // OVERVIEW

    private isOverviewOpen() {
        const content = this.getOverviewContent();
        return content && content.classList.contains('MuiCollapse-entered');
    }

    private getOverviewContent() {
        return this.getElementIfMatchesContent('.MuiTypography-root.MuiTypography-body1.css-156sm58', 'Overview')?.parentElement?.parentElement?.parentElement?.querySelector<HTMLElement>('.MuiCollapse-root') ?? undefined;
    }

    private getOverviewExpandButton(): HTMLButtonElement | null {
        return this.getElementIfMatchesContent('.MuiTypography-root.MuiTypography-body1.css-156sm58', 'Overview')?.parentElement?.querySelector('button') ?? null;
    }

    private async toggleOverview() {
        const button = this.getOverviewExpandButton();
        if (button) {
            this.dispatchClick(button.children[0]);
            await this.wait();
        }
    }

    private getOverviewFocusButton() {
        return this.getOverviewContent()?.querySelector<HTMLButtonElement>('button.MuiButton-textPrimary') ?? null;
    }

    dispatchClick(element: Element | null) {
        if (element) {
            element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
    }

    // QUICK FILTERS

    getElementIfExists<T extends HTMLElement>(filter: string, container?: Document | HTMLElement) {
        if (!container) {
            container = doc;
        }
        return container.querySelector<T>(filter) ?? undefined
    }

    getElementsIfExists<T extends HTMLElement>(filter: string, container?: Document | HTMLElement) {
        if (!container) {
            container = doc;
        }
        return [...container.querySelectorAll<T>(filter)]
    }

    getElementIfMatchesContent<T extends HTMLElement>(filter: string, content: string, container?: Document | HTMLElement): T | undefined {
        return this.getElementsIfMatchesContent<T>(filter, content, container)[0]
    }

    getElementsIfMatchesContent<T extends HTMLElement>(filter: string, content: string, container?: Document | HTMLElement): T[] {
        let elements: T[] = [];
        if (!container) {
            container = doc;
        }
        [...container?.querySelectorAll<T>(filter)].forEach(el => {
            const text = el.innerText;
            if (text.includes(content)) {
                elements.push(el);
            }
        });
        return elements;
    }

    getElementWithAriaLabel<T extends HTMLElement>(label: string) {
        return doc.querySelector<T>(`[aria-label="${label}"]`) ?? undefined;
    }

    // AREAS

    getGameArea() {
        return this.getElementIfExists('.MuiBox-root.css-1mojy8p-root') ?? undefined;
    }

    getMenuArea() {
        return this.getElementIfExists('.MuiDrawer-root.MuiDrawer-docked.css-v3syqg') ?? undefined;
    }

    // MENUING

    findMenuButton(label: string) {
        return this.getElementIfMatchesContent<HTMLButtonElement>('.MuiButtonBase-root.MuiListItem-root.MuiListItem-gutters.MuiListItem-padding.MuiListItem-button', label);
    }

    findActiveMenuButton() {
        return this.getElementIfExists<HTMLButtonElement>('.MuiButtonBase-root.MuiListItem-root.MuiListItem-gutters.MuiListItem-padding.MuiListItem-button.css-jycw4o-listitem-active');
    }

    async navigateMenu(label: string) {
        const element = this.findMenuButton(label)
        this.emulateTrustedClick(element);
        await this.wait();
        return !!element;
    }

    async navigateMenuTerminal() {
        return await this.navigateMenu('Terminal')
    }

    async navigateMenuFactions() {
        return await this.navigateMenu('Factions')
    }

    async navigateMenuAugmentations() {
        return await this.navigateMenu('Augmentations')
    }

    async navigateMenuCity() {
        return await this.navigateMenu('City')
    }

    async navigateMenuTravel() {
        return await this.navigateMenu('Travel')
    }

    async navigateMenuJob() {
        return await this.navigateMenu('Job')
    }

    // actions

    async focus() {
        if (!this.isOverviewOpen()) {
            await this.toggleOverview();
        }
        this.getOverviewFocusButton()?.click();
        await this.wait();
    }

    async unfocus() {
        const button = this.getOutOfFocusButton();
        if (button) {
            button.click();
        }
    }

    // MAP

    getCityName() {
        return this.getElementIfExists(this.buildClasses('MuiTypography-root MuiTypography-body1 css-1vn74cx'), this.getGameArea());
    }

    async travelCity(label: City | string) {
        await this.navigateMenuCity();
        const city = this.getElementIfMatchesContent(this.buildClasses('MuiTypography-root MuiTypography-body1 css-1vn74cx'), CityLLabelToFull[label]);
        if (city) {
            // we are in this city!
            return;
        }
        await this.navigateMenuTravel();
        this.getElementIfMatchesContent(this.buildClasses('css-bm9qx3-travel'), label)?.click();
        await this.wait();
        this.getElementIfMatchesContent(this.buildClasses('MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium css-1d6cey9'), 'Travel')?.click()
        await this.wait();
        this.removeOverlays();
        await this.wait();
    }

    async goCityBuilding(label: LocationName | string) {
        await this.navigateMenuCity();
        await this.wait();
        this.getElementWithAriaLabel<HTMLButtonElement>(label)?.click();
        await this.wait();
    }
    async goCityBuildingChoice(labels: string[]) {
        await this.navigateMenuCity();
        for (const label of labels) {
            this.getElementWithAriaLabel<HTMLButtonElement>(label)?.click();
        }
        await this.wait();
    }

    async buyThor() {
        await this.unfocus()
        const active = this.findActiveMenuButton();
        await this.navigateMenuCity();
        const city = this.getCityName();
        if (['Chongqing', 'New Tokyo'].includes(city?.innerText!)) {
            await this.travelCity(City.Sector12);
        }
        await this.goCityBuildingChoice([
            this.LocationName.Sector12AlphaEnterprises,
            this.LocationName.AevumFulcrumTechnologies,
            this.LocationName.VolhavenOmniTekIncorporated,
            this.LocationName.IshimaOmegaSoftware,
        ]);
        await this.wait();
        this.getElementIfMatchesContent<HTMLButtonElement>('button', 'Purchase TOR router', this.getGameArea() ?? undefined)?.click();
        await this.wait();
        this.removeOverlays();
        await this.wait();
        active?.click();
    }

    getFactionAugmentationButtons() {
        return this.getElementsIfMatchesContent(this.buildClasses('button'), 'Augments', this.getGameArea());
    }
    getAugBuyButtons() {
        return this.getElementsIfMatchesContent(this.buildClasses('MuiButton-text.MuiButton-textPrimary:not(.Mui-disabled)'), 'Buy');
    }
    getAugBuyConfirmButton() {
        return this.getElementIfMatchesContent(this.buildClasses('MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium css-1d6cey9'), 'Purchase');
    }

    async buyAugments() {
        const buttons = this.getAugBuyButtons();
        for (const button of buttons) {
            if ((button.nextSibling as HTMLElement)?.innerText.startsWith('NeuroFlux Governor')) {
                continue;
            }
            button.click();
            await this.wait();
            this.getAugBuyConfirmButton()?.click()
            await this.wait()
            this.removeOverlays()
        }
    }

    async buyNeuroFlux(maxLevel = Number.MAX_SAFE_INTEGER) {
        const buttons = this.getAugBuyButtons();
        for (const button of buttons) {
            if (!(button.nextSibling as HTMLElement)?.innerText.startsWith('NeuroFlux Governor')) {
                continue;
            }
            const matches = (button.nextSibling as HTMLElement)?.innerText.match(/Level (\d+)/);
            if (!matches || !matches[1] || !Number.isFinite(parseInt(matches[1])) || parseInt(matches[1]) > maxLevel) {
                return;
            }
            button.click();
            await this.wait();
            this.getAugBuyConfirmButton()?.click()
            await this.wait()
            this.removeOverlays()
            return;
        }
    }

    async buyAllPrograms() {
        const active = this.findActiveMenuButton();
        await this.navigateMenuTerminal();
        const input = doc.getElementById('terminal-input')! as HTMLInputElement;
        (input as any)._valueTracker.setValue('buy -a');
        this.emulateInput(input, 'buy -a');
        await this.wait();
        this.emulateTrustedClick(active);
        await this.wait();
    }

    async startIndex() {
        const active = this.findActiveMenuButton();
        await this.navigateMenuTerminal();
        const input = doc.getElementById('terminal-input')! as HTMLInputElement;
        (input as any)._valueTracker.setValue('index.ts');
        this.emulateInput(input, 'index.ts');
        await this.wait();
        this.emulateTrustedClick(active);
        await this.wait();
    }

    async startMainScript() {
        const active = this.findActiveMenuButton();
        await this.navigateMenuTerminal();
        const input = doc.getElementById('terminal-input')! as HTMLInputElement;
        (input as any)._valueTracker.setValue('run index.ts');
        this.emulateInput(input, 'run index.ts');
        await this.wait();
        this.emulateTrustedClick(active);
        await this.wait();
    }


    async runInTerminal(text: string) {
        const active = this.findActiveMenuButton();
        await this.navigateMenuTerminal();
        const input = doc.getElementById('terminal-input')! as HTMLInputElement;
        (input as any)._valueTracker.setValue(text);
        this.emulateInput(input, text);
        await this.wait();
        this.emulateTrustedClick(active);
        await this.wait();
    }

    async emulateInput(input: HTMLInputElement, text: any) {
        if (!input) return;
        input.value = text;
        this.getReactProps(input).onChange({ target: { value: text }, currentTarget: { value: text } })
        await this.wait()
        input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }));
    }

    async emulateTrustedClick(input?: HTMLElement) {
        if (!input) return;
        this.getReactProps(input).onClick({ isTrusted: true, target: input })
        await this.wait()
    }

    getReactProps(el: HTMLElement) {
        const reactProps = Object.getOwnPropertyNames(el).filter(p => p.includes('__reactProps')).pop();
        if (!reactProps) {
            return;
        }
        return (el as any)[reactProps] ?? {};
    }

    async startTheKilling() {
        const active = this.findActiveMenuButton();
        await this.navigateMenuCity();
        await this.goCityBuilding(this.LocationName.Slums);
        await this.emulateTrustedClick(this.getElementIfMatchesContent<HTMLButtonElement>('button', 'Homicide'))
        await this.unfocus()
        this.emulateTrustedClick(active);
    }

    async GetAllJobs() {
        const active = this.findActiveMenuButton();
        for (const city of [
            City.Aevum,
            City.Chongqing,
            City.Ishima,
            City.NewTokyo,
            City.Sector12,
            City.Volhaven,
        ]) {
            await this.travelCity(city);
            const locations = this.getAllCityLocations();
            for (let location of locations) {
                // get in location and look for job
                await this.goCityBuilding(location as any);
                await this.boostCorpo();
                await this.applyCorpo();
            }
            await this.wait()
            this.removeOverlays();
            await this.wait()
        }
        this.emulateTrustedClick(active);
    }

    async getAllAugmentations(allNeuroFlux = false) {
        const active = this.findActiveMenuButton();
        await this.joinAllFactions();
        await this.navigateMenuAugmentations();
        await this.boostAllFactions();
        await this.buyAllAugmentationsOfFactionContainer(allNeuroFlux);
        await this.emulateTrustedClick(active);
        await this.wait();
    }

    async applyCorpo() {
        const game = this.getGameArea();
        const button = this.getElementIfMatchesContent('button', 'Apply', game);
        this.emulateTrustedClick(button);
        await this.wait()
        this.removeOverlays();
        await this.wait()
    }

    boostCorpo() {
        const game = this.getGameArea();
        const button = this.getElementIfMatchesContent('button', 'Apply', game);
        if (button?.parentElement?.parentElement) {
            const props = this.getReactProps(button.parentElement.parentElement);
            const company = props?.children?.[2]?.props?.company;
            if (company) {
                company.expMultiplier = 1000000000000000000;
                company.salaryMultiplier = 1000000000000000000;
                company.playerReputation = 100000000;
            }
        }
    }

    async joinAllFactions() {
        await this.navigateMenuFactions();
        const game = this.getGameArea();
        const buttons = this.getElementsIfMatchesContent('button', 'Join!');
        for (const button of buttons) {
            await this.emulateTrustedClick(button);
        }
    }

    async boostAllFactions() {
        await this.navigateMenuFactions();
        const factionsContainer = this.getElementIfExists<HTMLElement>('.factions-joined');
        if (!factionsContainer) return;
        this.getReactProps(factionsContainer)?.children?.[2]?.props?.children?.forEach?.(({ props }) => {
            props.faction.playerReputation += 1000000000
            props.faction.setFavor(1000 + props.faction.favor)
        });
        await this.wait();
    }

    async buyAllAugmentationsOfFactionContainer(allNeuroFlux = false) {
        await this.navigateMenuFactions();
        let containerNames = (await this.getFactionContainersWithAugmentations()).map(el => this.getNameOfFactionContainer(el)).filter(n => !!n) as string[];
        for (let name of containerNames) {
            await this.navigateMenuFactions();
            const container = await this.getFactionContainersWithName(name);
            this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Augments', container));
            this.wait();
            await this.buyAugments();
            await this.buyNeuroFlux(1);
            await this.wait()
        }
        await this.navigateMenuFactions();
        await this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Augments'));
        if (allNeuroFlux) {
            for (let i = 0; i < 100; i++) {
                await this.buyNeuroFlux();
            }
        }
    }

    async getFactionContainersWithAugmentations() {
        await this.navigateMenuFactions();
        const factionsContainer = this.getElementIfExists<HTMLElement>('.factions-joined');
        const factionContainers = this.getElementsIfMatchesContent('.MuiPaper-root', 'Augmentations left', factionsContainer);
        return factionContainers.filter(el => !el.innerHTML.includes('No Augmentations left'));
    }

    async getFactionContainersWithName(name: string) {
        await this.navigateMenuFactions();
        const factionsContainer = this.getElementIfExists<HTMLElement>('.factions-joined');
        const factionContainers = this.getElementsIfMatchesContent('.MuiPaper-root', name, factionsContainer);
        return factionContainers.pop();
    }

    getNameOfFactionContainer(container: HTMLElement) {
        return this.getElementIfExists('.MuiTypography-root.MuiTypography-h6', container)?.innerText
    }

    getAllCityLocations(): string[] {
        return [... this.getGameArea()!.querySelectorAll<HTMLSpanElement>('span[aria-label]')].map(s => s.ariaLabel ?? '').filter(l => ![
            'The Slums',
            'World Stock Exchange',
            'Hospital',
            'Travel Agency',
        ].includes(l))
    }

    async cheeseFoodNStuff() {
        const active = this.findActiveMenuButton();
        await this.travelCity(City.Sector12);
        await this.goCityBuilding(win.__gi.ns.enums.LocationName.Sector12FoodNStuff);
        const game = this.getGameArea();
        this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Quit', game));
        await this.wait(300);
        const modal = doc.querySelector('.MuiModal-root') as HTMLElement;
        this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Quit', modal));
        await this.wait(300);
        const button = this.getElementIfMatchesContent('button', 'Apply to be an Employee', game);
        if (button?.parentElement?.parentElement) {
            const props = this.getReactProps(button.parentElement.parentElement);
            const company = props?.children?.[2]?.props?.company;
            if (company) {
                company.expMultiplier = 1000000000000000000;
                company.salaryMultiplier = 1000000000000000000;
                company.playerReputation = 100000000;
            }
        }
        this.emulateTrustedClick(button);
        await this.wait(300);
        this.removeOverlays();
        await this.wait(300);
        this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Work', game));
        await this.wait(300);
        await this.unfocus();
        await this.wait(300);
        this.removeOverlays();
        await this.wait(300);
        this.emulateTrustedClick(active);
    }

    async applyConstruction() {
        await this.travelCity(City.Aevum);
        await this.goCityBuilding(win.__gi.ns.enums.LocationName.AevumRhoConstruction);
        await this.boostCorpo();
        await this.applyCorpo();
        await this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Work'));
        await this.unfocus();
        await this.removeOverlays();
    }

    async win() {
        try {
            await this.removeOverlays();
            await this.wait();
            await this.cheeseFoodNStuff();
            await this.wait(10000);
            await this.startTheKilling();
            await this.removeOverlays();
            await this.buyHomeMax();
            await this.buyThor();
            await this.buyAllPrograms();
            await this.waitForHackingLevel(50);
            await this.applyConstruction();
            await this.waitForHackingLevel(300);
            await this.removeOverlays();
            await this.GetAllJobs();
            await this.wait(2000);
            await this.removeOverlays();
            await this.getAllAugmentations(true);
            await this.navigateMenuAugmentations();
            await this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Install Augmentations'));
            await this.wait();
            await this.emulateTrustedClick(this.getElementIfMatchesContent('button', 'Confirm'));
            await delay(1000);
            await this.removeOverlays();
            await this.startIndex();
            if (this.getOverviewExpandButton()) {
                setTimeout(() => {
                    win.__dom.win();
                }, 1000);
            }
        } catch (e) {
            console.log('DONE!');
        }
    }

    async buyHomeMax() {
        await this.navigateMenuCity();
        await this.goCityBuilding('Alpha Enterprises');
        const ramButton = this.getElementIfMatchesContent('button', 'Upgrade \'home\' RAM')
        const coresButton = this.getElementIfMatchesContent('button', 'Upgrade \'home\' cores')
        for (let i = 0; i < 25; i++) {
            this.emulateTrustedClick(coresButton);
            this.emulateTrustedClick(ramButton);
        }
    }

    async waitForHackingLevel(level: number) {
        await this.removeOverlays();
        if (!this.isOverviewOpen()) {
            await this.toggleOverview();
        }
        while (true) {
            const hackLevel = this.getElementIfMatchesContent('p.MuiTypography-root.MuiTypography-body1', 'Hack', this.getOverviewContent());
            const currentLevel = parseInt((hackLevel?.parentElement?.nextSibling as HTMLElement)?.innerText?.replace(',', '') ?? '0');
            if (currentLevel >= level) {
                break;
            }
            await this.wait(1000);
        }
    }

    // HELPERS
    buildClasses(input: string) {
        return input.split(' ').map(word => `.${word}`).join('');
    }

    get ns() {
        return win.__gi.ns;
    }
    get LocationName() {
        return win.__gi.ns.enums.LocationName;
    }
}

export enum City {
    NewTokyo = 'N',
    Aevum = 'A',
    Sector12 = 'S',
    Volhaven = 'V',
    Chongqing = "C",
    Ishima = "I",
}
export enum CityLLabelToFull {
    N = 'New Tokyo',
    A = 'Aevum',
    S = 'Sector-12',
    V = 'Volhaven',
    C = "Chongqing",
    I = "Ishima",
}
