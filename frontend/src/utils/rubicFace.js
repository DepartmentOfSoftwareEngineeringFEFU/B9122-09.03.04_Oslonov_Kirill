const RUBIK_COLORS = {
  B: '#0000ff',
  R: '#ff0000',
  O: '#ff5800',
  Y: '#ffd500',
  W: '#ffffff',
  G: '#00aa00',
};

const RubikFace = ({ pattern, size = 32 }) => {
  if (!pattern || pattern.length !== 9) return null;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(3, ${size}px)`,
        gridTemplateRows: `repeat(3, ${size}px)`,
        gap: 4,
      }}
    >
      {[...pattern].map((letter, i) => (
        <div
          key={i}
          style={{
            width: size,
            height: size,
            backgroundColor: RUBIK_COLORS[letter],
            border: '2px solid #000',
            boxSizing: 'border-box',
          }}
        />
      ))}
    </div>
  );
};

export default RubikFace;