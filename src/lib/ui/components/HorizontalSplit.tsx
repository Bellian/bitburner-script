import { COLORS, React } from '../../helper'

interface SectionProps {
    children?: React.JSX.Element | React.JSX.Element[];
    border?: boolean;
    wrap?: boolean;
}

export const HorizontalSplit = ({ children, border = false, wrap = false }: SectionProps) => {
    const childArray = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<{ style?: React.CSSProperties }>[];

    return (
        <div className='b-horizontal-split' style={{ padding: '0rem', display: 'flex', flexDirection: 'row', marginBottom: '0.25rem', flexWrap: wrap ? 'wrap' : 'nowrap' }}>
            {childArray.map((child, index) => (
                <div className='b-horizontal-split-container' data-flex={child.props.style?.flex ?? '-'} key={index} style={{ flex: child.props.style?.flex ?? '1', minWidth: 0, borderLeft: border && index > 0 ? `1px solid ${COLORS.BORDER}` : 'none' }}>

                    {child}
                </div>
            ))}
        </div>
    );
};