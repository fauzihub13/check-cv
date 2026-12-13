type ScoreProps = {
  score: number;
  label: string;
  source?: string;
};

export function Score({ score, label, source }: ScoreProps) {
  return (
    <>
      <div className="score-row">
        <p className="score"><strong id={source ? 'score' : undefined}>{score}</strong> / 100</p>
        {source && <p id="source" className="source">{source}</p>}
      </div>
      <meter id={source ? 'score-meter' : undefined} min={0} max={100} value={score} aria-label={label} />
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
