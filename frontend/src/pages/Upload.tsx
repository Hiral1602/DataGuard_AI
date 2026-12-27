
import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

function Upload() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [datasetName, setDatasetName] = useState("");
  const [delimiter, setDelimiter] = useState("auto");
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const MAX_FILE_SIZE = 25 * 1024 * 1024;

  // Validate the selected file
  function handleFile(selectedFile: File) {
    setError("");
    setFile(null);
    setDatasetName("");
    setDelimiter("auto");

    const extension = selectedFile.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (extension !== "csv" && extension !== "xlsx") {
      setError("Only CSV and XLSX files are supported.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 25 MB.");
      return;
    }

    setFile(selectedFile);

    setDatasetName(
      selectedFile.name.replace(/\.[^.]+$/, "")
    );
  }

  // Handle Browse files
  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }

    event.target.value = "";
  }

  // Handle drag and drop
  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
    setIsDragging(false);

    if (event.dataTransfer.files.length !== 1) {
      setError("Please select one file at a time.");
      return;
    }

    const selectedFile = event.dataTransfer.files[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }
  }

  const inputStyle =
    "w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm";

  const isExcel = file?.name.toLowerCase().endsWith(".xlsx");

  return (
    <div className="w-full">

      <h2 className="mb-4 text-xl font-bold">
        Dataset upload and management
      </h2>

      {/* File upload area */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center justify-between gap-4 rounded-sm border p-4 ${
          isDragging
            ? "border-[#2d4d63] bg-[#e2eaf2]"
            : "border-[#cbd5e1] bg-[#f4f8fb]"
        }`}
      >
        <p className="text-sm font-semibold">
          Drop CSV / XLSX here (max 25 MB)
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-sm bg-[#2d4d63] px-6 py-2 text-sm font-semibold text-white"
        >
          Browse files
        </button>
      </div>

      {/* Error message */}
      {error && (
        <p
          role="alert"
          className="mt-2 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {/* Selected file information */}
      {file && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">

          <span>
            Selected file: {file.name}
          </span>

          <span>
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </span>

        </div>
      )}

      {/* Dataset details */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">

        <div>
          <label
            htmlFor="datasetName"
            className="mb-1 block text-xs font-semibold"
          >
            Dataset name
          </label>

          <input
            id="datasetName"
            type="text"
            value={datasetName}
            onChange={(event) =>
              setDatasetName(event.target.value)
            }
            placeholder="Enter dataset name"
            className={inputStyle}
          />
        </div>

        <div>
          <label
            htmlFor="delimiter"
            className="mb-1 block text-xs font-semibold"
          >
            Worksheet / delimiter
          </label>

          <select
            id="delimiter"
            value={delimiter}
            disabled={!file || isExcel}
            onChange={(event) =>
              setDelimiter(event.target.value)
            }
            className={inputStyle}
          >
            <option value="auto">Auto</option>
            <option value=",">Comma (,)</option>
            <option value="|">Pipe (|)</option>
            <option value="tab">Tab</option>
            <option value=";">Semicolon (;)</option>
          </select>
        </div>

      </div>

      {/* Dataset preview */}
      <div className="mt-4 overflow-x-auto rounded-sm border border-[#cbd5e1]">

        <table className="w-full text-left text-sm">

          <thead className="bg-[#e2eaf2]">
            <tr>
              <th className="px-3 py-2">
                Dataset preview
              </th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td className="px-3 py-4 text-xs text-slate-500">
                {file
                  ? "File selected. Dataset parsing is pending."
                  : "Select a CSV or XLSX file to preview your dataset."}
              </td>
            </tr>
          </tbody>

        </table>

      </div>

    </div>
  );
}

export default Upload;

