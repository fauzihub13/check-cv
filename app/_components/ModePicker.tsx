import type { ReactNode } from 'react';
import type { Mode } from '../_analysis/types';

type ModePickerProps = {
  name: 'mode' | 'example';
  labels: Record<Mode, ReactNode>;
  value: Mode;
  disabled?: boolean;
  onChange: (mode: Mode) => void;
};

export default function ModePicker({ name, labels, value, disabled, onChange }: ModePickerProps) {
  const example = name === 'example';
  const modes: Mode[] = ['review', 'match'];

  return (
    <fieldset className={example ? 'example-picker' : 'mode-group'} disabled={disabled}
      aria-label={example ? 'Pilih contoh laporan' : 'Jenis analisis'}>
      {modes.map(mode => (
        <label key={mode} className={example ? undefined : 'mode'}>
          <input type="radio" name={name} value={mode} checked={mode === value}
            aria-controls={example ? 'sample-' + mode : undefined}
            onChange={() => onChange(mode)} />
          <span>{labels[mode]}</span>
        </label>
      ))}
    </fieldset>
  );
}
