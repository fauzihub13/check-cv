type ScoreProps = {
  score: number;
  label: string;
  source?: string;
};

const SEGMENTS = 20;

export function Score({ score, label, source }: ScoreProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const activeCount = clamped > 0 ? Math.max(1, Math.round((clamped / 100) * SEGMENTS)) : 0;

  return (
    <>
      <div className="score-row">
        <p className="score"><strong id={source ? 'score' : undefined}>{score}</strong> / 100</p>
        {source && <p id="source" className="source">{source}</p>}
      </div>
      <meter id={source ? 'score-meter' : undefined} className="sr-only" min={0} max={100} value={clamped} aria-label={label} />
      <div className="pixel-meter" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, index) => {
          const filled = index < activeCount;
          const head = filled && index === activeCount - 1;
          return (
            <span
              key={index}
              className={head ? 'pixel-cell filled head' : filled ? 'pixel-cell filled' : 'pixel-cell'}
            />
          );
        })}
      </div>
    </>
  );
}

export function Keywords({
  title,
  words,
  variant,
}: {
  title: string;
  words: string[];
  variant?: 'matched' | 'missing';
}) {
  return (
    <div className={variant ? 'keyword-group keyword-' + variant : 'keyword-group'}>
      <h4>{title}</h4>
      {words.length ? (
        <ul className="chips">{words.map(word => <li key={word}>{word}</li>)}</ul>
      ) : <p>Tidak ada.</p>}
    </div>
  );
}
