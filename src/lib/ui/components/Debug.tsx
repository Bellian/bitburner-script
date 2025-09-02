import { COLORS, React } from '../../helper'

interface SectionProps {
    message?: any;
}

export const Debug = ({ message }: SectionProps) => {

    return (
        <section style={{ padding: '0.25rem', borderBottom: `1px solid ${COLORS.BORDER}`, fontSize: '0.6rem', whiteSpace: 'pre' }}>
            {JSON.stringify(message, null, 2)}
        </section>
    );
};