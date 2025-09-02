import { COLORS, React } from '../../helper'

interface SectionProps {
    children?: React.JSX.Element | React.JSX.Element[];
    border?: boolean;
}

export const VerticalSplit = ({ children, border = false }: SectionProps) => {
    const childArray = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<{ style?: React.CSSProperties }>[];
    return (
        <div className='b-vertical-split' style={{ flex: 1, padding: '0rem', display: 'flex', flexDirection: 'column', marginBottom: '0.25rem' }}>
            {childArray.map((child, index) => (
                <div
                    className='b-vertical-split-container'
                    key={index}
                    style={{
                        flex: child.props.style?.flex ?? '0',
                        borderBottom: border ? `1px solid ${COLORS.BORDER}` : 'none',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                    {child}
                </div>
            ))}
        </div>
    );
};