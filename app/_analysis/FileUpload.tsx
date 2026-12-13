import { useState, type DragEvent, type RefObject } from 'react';

type FileUploadProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  file: File | null;
  disabled: boolean;
  invalid: boolean;
  onSelect: (file: File | null, error?: string) => void;
};

export default function FileUpload({ inputRef, file, disabled, invalid, onSelect }: FileUploadProps) {
  const [dragging, setDragging] = useState(false);

  function select(files: FileList | null) {
    if (disabled || !files?.length) return;
    if (files.length > 1) {
      onSelect(file, 'Unggah satu file CV setiap kali.');
      return;
    }
    const candidate = files[0];
    if (!/\.(pdf|docx?)$/i.test(candidate.name) || !candidate.size || candidate.size > 5 * 1024 * 1024) {
      onSelect(null, 'Pilih file PDF, DOC, atau DOCX yang berisi data dan berukuran maksimal 5 MB.');
      return;
    }
    onSelect(candidate);
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    select(event.dataTransfer.files);
  }

  return (
    <>
      <label id="drop" htmlFor="cv" className={dragging ? 'drop over' : 'drop'}
        onDragOver={event => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
            setDragging(false);
          }
        }}
        onDrop={drop}>
        <input id="cv" name="cv" type="file" accept=".pdf,.doc,.docx" aria-label="File CV"
          aria-describedby="file-help" aria-invalid={invalid || undefined} disabled={disabled} ref={inputRef}
          onChange={event => {
            select(event.currentTarget.files);
            event.currentTarget.value = '';
          }} />
        <span className="papers" aria-hidden="true">
          <span className="resume"><i /></span>
          <span className="upload">
            <svg className="icon" viewBox="0 0 24 24"><path d="M12 18V5m-6 6 6-6 6 6" /></svg>
          </span>
        </span>
        <span className="drop-title">
          <span className="drag-label">Seret CV ke sini atau </span>
          <span className="pick">{file ? 'Ganti file CV' : 'Pilih file CV'}</span>
        </span>
        <span id="file-help">PDF, DOC, atau DOCX · Maks. 5 MB</span>
      </label>
      {file && (
        <div className="selected" id="selected">
          <span id="filename">{file.name}</span>
          <button type="button" className="plain-button" id="remove" disabled={disabled}
            onClick={() => {
              onSelect(null);
              inputRef.current?.focus();
            }}>Hapus file</button>
        </div>
      )}
    </>
  );
}
