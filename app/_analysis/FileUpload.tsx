import { useState, type DragEvent, type RefObject } from 'react';

type FileUploadProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  file: File | null;
  disabled: boolean;
  invalid: boolean;
  onSelect: (file: File | null, error?: string) => void;
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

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
        <span className="upload-emblem" aria-hidden="true">
          <svg className="icon" viewBox="0 0 24 24">
            <path d="M12 16V4m0 0-4 4m4-4 4 4" />
            <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
          </svg>
        </span>
        <span className="drop-copy">
          <span className="drop-title">
            <span className="drag-label">Seret CV ke sini atau </span>
            <span className="pick">{file ? 'Ganti file CV' : 'Pilih file CV'}</span>
          </span>
          <span id="file-help">PDF, DOC, atau DOCX · Maks. 5 MB</span>
        </span>
      </label>
      {file && (
        <div className="selected" id="selected">
          <div className="selected-file">
            <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M6 2.75h8l5 5V20a1.25 1.25 0 0 1-1.25 1.25H6A1.25 1.25 0 0 1 4.75 20V4A1.25 1.25 0 0 1 6 2.75ZM14 3v5h5" />
            </svg>
            <div className="selected-meta">
              <span id="filename">{file.name}</span>
              <span className="file-size">{formatFileSize(file.size)}</span>
            </div>
          </div>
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
