import { useRef } from 'react';

export default function ScoreScale({ name, value, labels, onChange, tint = true }) {
  const buttonsRef = useRef([]);

  const selectByIndex = (nextIndex) => {
    const clamped = (nextIndex + labels.length) % labels.length;
    onChange(clamped + 1);
    buttonsRef.current[clamped]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectByIndex(index + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectByIndex(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectByIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectByIndex(labels.length - 1);
    }
  };

  return (
    <div className="score-scale" role="radiogroup" aria-label={name}>
      {labels.map((label, index) => {
        const score = index + 1;
        const isActive = value === score;
        return (
          <button
            key={score}
            ref={(el) => {
              buttonsRef.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            className={`score-option${isActive ? ' is-active' : ''}`}
            style={tint ? { '--score-tint': `var(--mood-${score})` } : undefined}
            onClick={() => onChange(score)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            <span className="score-value">{score}</span>
            <span className="score-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
