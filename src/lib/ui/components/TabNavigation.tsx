import { COLORS, React, win } from '../../helper'

interface TabProps {
    title: string;
    children?: React.JSX.Element | React.JSX.Element[];
}

interface TabsProps {
    children?: React.ReactNode;
    defaultIndex?: number;
    onChange?: (index: number) => void;
}

export const Tab = ({ children }: TabProps) => {
    // marker wrapper — content is rendered by TabNavigation
    return <>{children}</>;
};

export const TabNavigation = ({ children, defaultIndex = 0, onChange }: TabsProps) => {
    const childArray = React.Children.toArray(children)
        .filter(React.isValidElement) as React.ReactElement<{ title?: string }>[];

    const [active, setActive] = React.useState(Math.max(0, Math.min(parseInt(win.localStorage.getItem('activeTab') ?? defaultIndex.toString()), childArray.length - 1)));

    React.useEffect(() => {
        // keep active within bounds if children change
        if (active > childArray.length - 1) setActive(Math.max(0, childArray.length - 1));
    }, [childArray.length]);

    const handleSelect = (index: number) => {
        setActive(index);
        onChange?.(index);
        win.localStorage.setItem('activeTab', index.toString());
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            handleSelect(Math.min(childArray.length - 1, active + 1));
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            handleSelect(Math.max(0, active - 1));
        }
    };

    return (
        <div className='b-tab-navigation' style={{ display: 'flex', flexDirection: 'column', backgroundColor: COLORS.BACKGROUND, color: COLORS.FOREGROUND, flex: '1 1' }}>
            <div className='b-tab-list' role="tablist" aria-orientation="horizontal" onKeyDown={onKeyDown} style={{ display: 'flex', gap: '0.25rem', borderBottom: `1px solid ${COLORS.BORDER}`, padding: '0.25rem' }}>
                {childArray.map((child, idx) => {
                    const title = (child.props && child.props.title) || `Tab ${idx + 1}`;
                    const selected = idx === active;
                    return (
                        <button
                            key={idx}
                            role="tab"
                            aria-selected={selected}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => handleSelect(idx)}
                            style={{
                                background: selected ? COLORS.WINDOW_HEADER : 'transparent',
                                color: COLORS.FOREGROUND,
                                border: 'none',
                                padding: '0.4rem 0.6rem',
                                cursor: 'pointer',
                                borderRadius: '4px 4px 0 0',
                            }}
                        >
                            {title}
                        </button>
                    );
                })}
            </div>

            <div className='b-tab-content' style={{ padding: '0.5rem', minHeight: '2rem', overflow: 'auto', flex: '1 1', display: 'flex', flexDirection: 'column' }}>
                {childArray[active] || null}
            </div>
        </div>
    );
};

export default TabNavigation;
