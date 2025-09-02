import { COLORS, React } from '../../helper'

interface SectionProps {
    children?: React.JSX.Element | React.JSX.Element[];
    title: String;
    border?: boolean;
}

export const Section = ({ children, title, border = true }: SectionProps) => {

    return (
        <section style={{ padding: '1rem', borderBottom: border ? `1px solid ${COLORS.BORDER}` : 'none', fontSize: '0.8rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 'bold', margin: '0.25rem 0', padding: 0, color: COLORS.GREEN }}>{title}</h2>
            {children}
        </section>
    );
};