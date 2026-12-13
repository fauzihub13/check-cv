import type { ComponentProps } from 'react';

type FieldProps = ComponentProps<'input'> & {
  name: string;
  label: string;
  help?: string;
};

export default function InputField({ name, id = name, label, help, ...props }: FieldProps) {
  const helpId = help ? id + '-help' : undefined;
  return (
    <>
      <label className="field-label" htmlFor={id}>{label}</label>
      {help && <p className="field-help" id={helpId}>{help}</p>}
      <input name={name} id={id} aria-describedby={helpId} {...props} />
    </>
  );
}
