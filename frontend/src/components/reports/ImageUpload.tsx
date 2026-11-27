import { ImagePlus, LoaderCircle, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { validateImage } from "../../utils/reportForm";
export function ImageUpload({
  file,
  onChange,
  error,
  onError,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  onError: (error: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const sequence = useRef(0);
  const [preview, setPreview] = useState("");
  const [validating, setValidating] = useState(false);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(
    () => () => {
      sequence.current++;
    },
    [],
  );
  async function select(candidate?: File) {
    if (!candidate) return;
    const token = ++sequence.current;
    onChange(null);
    onError("");
    setValidating(true);
    try {
      const problem = await validateImage(candidate);
      if (token !== sequence.current) return;
      if (problem) onError(problem);
      else onChange(candidate);
    } catch {
      if (token === sequence.current)
        onError("The photograph could not be read. Please try another file.");
    } finally {
      if (token === sequence.current) setValidating(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div>
      <div
        className={`upload-zone ${dragging ? "dragging" : ""} ${error ? "has-error" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length > 1) {
            onError("Choose one road photograph at a time.");
            return;
          }
          void select(e.dataTransfer.files[0]);
        }}
      >
        {preview && file ? (
          <div className="upload-preview">
            <img src={preview} alt="Your selected road photograph" />
            <div className="upload-preview-caption">
              <span>
                <ImagePlus size={14} />
                {file.name}
                <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label="Remove photograph"
                onClick={() => {
                  sequence.current++;
                  onChange(null);
                  setValidating(false);
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ) : (
          <label className="upload-target" htmlFor="road-image">
            <span className="upload-icon">
              {validating ? (
                <LoaderCircle size={26} className="spin" />
              ) : (
                <UploadCloud size={27} />
              )}
            </span>
            <strong>
              {validating
                ? "Checking your photograph…"
                : "Drop your road photograph here"}
            </strong>
            <span>
              or <span className="upload-browse">browse files</span> on your
              device
            </span>
            <small>JPEG, PNG or WebP · Maximum 10 MB</small>
          </label>
        )}
        <input
          ref={input}
          className="sr-only"
          id="road-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-describedby="image-guidance image-error"
          aria-invalid={!!error}
          aria-label="Upload road photograph"
          disabled={validating}
          onChange={(e) => void select(e.target.files?.[0])}
        />
      </div>
      <p className="field-hint" id="image-guidance">
        Stay safe. Capture the road clearly without stepping into traffic. Avoid
        faces and vehicle registration plates.
      </p>
      <p
        className="field-error"
        id="image-error"
        role={error ? "alert" : undefined}
      >
        {error}
      </p>
    </div>
  );
}
