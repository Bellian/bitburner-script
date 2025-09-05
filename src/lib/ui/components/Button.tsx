
import { COLORS, React } from '../../helper';

interface ButtonProps {
    onClick: (ev) => void
    children?: React.JSX.Element | React.JSX.Element[] | string;
}
export const Button = ({ onClick, children }: ButtonProps) => {
    return <button
        style={{ flex: '0 0 33%', width: 'calc(100% - 1rem)', padding: '0.5rem', margin: '0.5rem', cursor: 'pointer', background: COLORS.BACKGROUND, color: COLORS.FOREGROUND, border: `1px solid ${COLORS.GREEN}` }}
        tabIndex={0}
        type="button"
        onClick={onClick}
    >
        {children}
    </button>
}