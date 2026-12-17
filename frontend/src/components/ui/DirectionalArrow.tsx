interface DirectionalArrowProps {
  direction?: 'forward' | 'back';
  className?: string;
}

/**
 * Renders a directional arrow that automatically mirrors in Arabic RTL.
 */
export function DirectionalArrow({
  direction = 'forward',
  className = '',
}: DirectionalArrowProps) {
  const symbol = direction === 'forward' ? '→' : '←';
  return (
    <span aria-hidden="true" className={`inline-block rtl:rotate-180 ${className}`.trim()}>
      {symbol}
    </span>
  );
}
