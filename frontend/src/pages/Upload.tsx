
import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  uploadDataset,
  getDatasetPreview,
} from "../services/datasets";

import type { UploadResult } from "../services/datasets";

function Upload() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload states

  const [file, setFile] = useState<File | null>(null);
  const [datasetName, setDatasetName] = useState("");
  const [delimiter, setDelimiter] = useState("auto");
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResult | null>(null);

  // Pagination states

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [rowOption, setRowOption] = useState("10");
  const [customRows, setCustomRows] = useState("100");
  const [pageInput, setPageInput] = useState("1");
  const [loadingRows, setLoadingRows] = useState(false);

  const busy = uploading || loadingRows;

  const totalRows = result?.dataset.row_count ?? 0;

  const totalPages = Math.max(
    1,
    Math.ceil(totalRows / rowsPerPage)
  );

  const firstRow =
    result && result.preview.length > 0
      ? (page - 1) * rowsPerPage + 1
      : 0;

  const lastRow =
    result && result.preview.length > 0
      ? Math.min(
          (page - 1) * rowsPerPage + result.preview.length,
          totalRows
        )
      : 0;

  // 1. Reset pagination

  function resetPagination() {
    setPage(1);
    setRowsPerPage(10);
    setRowOption("10");
    setCustomRows("100");
    setPageInput("1");
  }

  // 2. Validate selected file

  function handleFile(selectedFile: File) {
    if (busy) return;

    setError("");
    setFile(null);
    setDatasetName("");
    setDelimiter("auto");
    setResult(null);
    setProgress(0);

    resetPagination();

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

    // No fixed file-size restriction

    setFile(selectedFile);

    setDatasetName(
      selectedFile.name.replace(/\.[^.]+$/, "")
    );
  }

  // 3. Browse files

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }

    event.target.value = "";
  }

  // 4. Drag and drop

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
    setIsDragging(false);

    if (busy) return;

    if (event.dataTransfer.files.length !== 1) {
      setError("Please select one file at a time.");
      return;
    }

    const selectedFile = event.dataTransfer.files[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }
  }

  // 5. Upload dataset

  async function handleUpload() {
    if (busy || result) return;

    setError("");

    if (!file) {
      setError("Please select a dataset.");
      return;
    }

    if (!datasetName.trim()) {
      setError("Dataset name is required.");
      return;
    }

    setUploading(true);
    setProgress(0);
    setResult(null);

    resetPagination();

    try {
      const response = await uploadDataset(
        file,
        datasetName.trim(),
        delimiter,
        setProgress
      );

      setResult(response);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Dataset upload failed."
      );

    } finally {
      setUploading(false);
    }
  }

  // 6. Retrieve requested dataset rows

  async function loadPage(
    requestedPage: number,
    requestedSize: number = rowsPerPage
  ) {
    if (!result || busy) return;

    if (
      !Number.isInteger(requestedSize) ||
      requestedSize < 1 ||
      requestedSize > 10000
    ) {
      setError("Enter between 1 and 10,000 rows per page.");
      return;
    }

    if (!Number.isInteger(requestedPage)) {
      setError("Enter a valid page number.");
      return;
    }

    const numberOfPages = Math.max(
      1,
      Math.ceil(
        result.dataset.row_count / requestedSize
      )
    );

    const nextPage = Math.max(
      1,
      Math.min(numberOfPages, requestedPage)
    );

    const offset =
      (nextPage - 1) * requestedSize;

    setLoadingRows(true);
    setError("");

    try {
      const data = await getDatasetPreview(
        result.dataset.id,
        offset,
        requestedSize
      );

      setResult({
        ...result,
        columns: data.columns,
        preview: data.preview,
      });

      setPage(nextPage);
      setPageInput(String(nextPage));
      setRowsPerPage(requestedSize);

      const predefinedSizes = [
        10, 25, 50, 100, 500, 1000, 10000,
      ];

      setRowOption(
        predefinedSizes.includes(requestedSize)
          ? String(requestedSize)
          : "custom"
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve dataset rows."
      );

    } finally {
      setLoadingRows(false);
    }
  }

  // 7. Change rows per page

  function handleRowOption(value: string) {
    if (value === "custom") {
      setRowOption("custom");
      return;
    }

    void loadPage(1, Number(value));
  }

  // 8. Apply custom row count

  function applyCustomRows() {
    const value = Number(customRows);

    if (
      !Number.isInteger(value) ||
      value < 1 ||
      value > 10000
    ) {
      setError(
        "Enter a whole number between 1 and 10,000."
      );
      return;
    }

    void loadPage(1, value);
  }

  // 9. Navigate directly to a page

  function goToPage() {
    const value = Number(pageInput);

    if (
      !Number.isInteger(value) ||
      value < 1 ||
      value > totalPages
    ) {
      setError(
        `Enter a page number between 1 and ${totalPages}.`
      );
      return;
    }

    void loadPage(value);
  }

  // Shared styles

  const inputStyle =
    "w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm disabled:opacity-60";

  const buttonStyle =
    "rounded-sm bg-[#2d4d63] px-6 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

  const paginationButtonStyle =
    "rounded-sm border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40";

  const smallButtonStyle =
    "rounded-sm bg-[#2d4d63] px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

  const isExcel = file?.name
    .toLowerCase()
    .endsWith(".xlsx");

  return (
    <div className="w-full">

      <h2 className="mb-4 text-xl font-bold">
        Dataset upload and management
      </h2>

      {/* File upload area */}

      <div
        onDragOver={(event) => {
          event.preventDefault();

          if (!busy) {
            setIsDragging(true);
          }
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
          Drop CSV / XLSX here
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx"
          disabled={busy}
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className={buttonStyle}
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
            {(file.size / 1024 / 1024).toFixed(2)} MiB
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
            disabled={busy || result !== null}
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

          {isExcel ? (
            <input
              id="delimiter"
              value={
                result?.dataset.worksheet ||
                "First worksheet"
              }
              readOnly
              className={inputStyle}
            />
          ) : (
            <select
              id="delimiter"
              value={delimiter}
              disabled={
                !file || busy || result !== null
              }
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
          )}
        </div>

      </div>

      {/* Upload button */}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={handleUpload}
          disabled={
            !file || busy || result !== null
          }
          className={buttonStyle}
        >
          {uploading
            ? "Uploading..."
            : result
              ? "Uploaded"
              : "Upload dataset"}
        </button>
      </div>

      {/* Upload progress */}

      {uploading && (
        <div className="mt-4">

          <div className="mb-1 flex justify-between text-xs text-slate-600">
            <span>
              {progress === 100
                ? "Processing dataset..."
                : "Uploading dataset..."}
            </span>

            <span>{progress}%</span>
          </div>

          <div
            role="progressbar"
            aria-label="File upload progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full bg-[#2d4d63] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

        </div>
      )}

      {/* Successful upload */}

      {result && (
        <p
          role="status"
          className="mt-4 text-sm font-medium text-green-700"
        >
          {result.message}
        </p>
      )}

      {/* Dataset summary */}

      {result && (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">

          {[
            {
              label: "Total rows",
              value:
                result.dataset.row_count.toLocaleString(),
            },
            {
              label: "Total columns",
              value:
                result.dataset.column_count.toLocaleString(),
            },
            {
              label: "File size",
              value:
                (
                  result.dataset.file_size /
                  1024 /
                  1024
                ).toFixed(2) + " MiB",
            },
            {
              label: "File type",
              value:
                result.dataset.file_type.toUpperCase(),
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-sm border border-[#cbd5e1] p-3"
            >
              <p className="text-xs text-slate-500">
                {item.label}
              </p>

              <p className="mt-1 text-xl font-bold">
                {item.value}
              </p>
            </div>
          ))}

        </div>
      )}

      {/* Dataset preview */}

      <div className="mt-4 overflow-hidden rounded-sm border border-[#cbd5e1]">

        {/* Preview heading and row selection */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#cbd5e1] bg-[#e2eaf2] px-3 py-2">

          <span className="text-sm font-semibold">
            Dataset preview
          </span>

          {result && (
            <div className="flex flex-wrap items-center gap-2">

              <label
                htmlFor="rowsPerPage"
                className="text-xs font-semibold"
              >
                Rows per page
              </label>

              <select
                id="rowsPerPage"
                value={rowOption}
                disabled={busy}
                onChange={(event) =>
                  handleRowOption(event.target.value)
                }
                className="rounded-sm border border-[#cbd5e1] bg-white px-2 py-1.5 text-xs"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
                <option value="500">500</option>
                <option value="1000">1,000</option>
                <option value="10000">10,000</option>
                <option value="custom">Custom</option>
              </select>

              {rowOption === "custom" && (
                <>
                  <input
                    type="number"
                    aria-label="Custom rows per page"
                    min={1}
                    max={10000}
                    value={customRows}
                    disabled={busy}
                    onChange={(event) =>
                      setCustomRows(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        applyCustomRows();
                      }
                    }}
                    className="w-24 rounded-sm border border-[#cbd5e1] bg-white px-2 py-1.5 text-xs"
                  />

                  <button
                    type="button"
                    disabled={busy}
                    onClick={applyCustomRows}
                    className={smallButtonStyle}
                  >
                    Apply
                  </button>
                </>
              )}

            </div>
          )}

        </div>

        {/* Loading indicator */}

        {loadingRows && (
          <div
            role="status"
            className="border-b border-[#cbd5e1] bg-[#f4f8fb] px-3 py-2 text-xs text-[#2d4d63]"
          >
            Loading dataset rows...
          </div>
        )}

        {/* Actual dataset table */}

        {result ? (
          <div
           className="max-h-150 overflow-auto"
            aria-busy={loadingRows}
          >
            <table className="w-full text-left text-sm">

              <thead className="sticky top-0 z-10 bg-[#f4f8fb]">
                <tr>
                  {result.columns.map(
                    (column, columnIndex) => (
                      <th
                        key={columnIndex}
                        className="whitespace-nowrap border-b border-[#cbd5e1] px-3 py-2"
                      >
                        {column}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>

                {result.preview.map(
                  (row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                    >
                      {row.map(
                        (value, columnIndex) => (
                          <td
                            key={columnIndex}
                            className="whitespace-nowrap px-3 py-2 text-xs"
                          >
                            {value === "" ||
                            value === null ? (
                              <span className="italic text-slate-400">
                                Empty
                              </span>
                            ) : (
                              value
                            )}
                          </td>
                        )
                      )}
                    </tr>
                  )
                )}

                {result.preview.length === 0 && (
                  <tr>
                    <td
                      colSpan={result.columns.length}
                      className="px-3 py-4 text-xs text-slate-500"
                    >
                      No rows available.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>
          </div>
        ) : (
          <p className="px-3 py-4 text-xs text-slate-500">
            {file
              ? "Upload the selected file to preview your dataset."
              : "Select a CSV or XLSX file to preview your dataset."}
          </p>
        )}

        {/* Pagination controls */}

        {result && (
          <div className="space-y-3 border-t border-[#cbd5e1] bg-white px-3 py-3">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <p className="text-xs text-slate-600">
                Showing{" "}
                {firstRow.toLocaleString()}
                {" – "}
                {lastRow.toLocaleString()}
                {" of "}
                {totalRows.toLocaleString()}
                {" rows"}
              </p>

              <div className="flex flex-wrap items-center gap-2">

                <button
                  type="button"
                  disabled={busy || page === 1}
                  onClick={() => loadPage(1)}
                  className={paginationButtonStyle}
                >
                  First
                </button>

                <button
                  type="button"
                  disabled={busy || page === 1}
                  onClick={() => loadPage(page - 1)}
                  className={paginationButtonStyle}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    busy || page >= totalPages
                  }
                  onClick={() => loadPage(page + 1)}
                  className={paginationButtonStyle}
                >
                  Next
                </button>

                <button
                  type="button"
                  disabled={
                    busy || page >= totalPages
                  }
                  onClick={() => loadPage(totalPages)}
                  className={paginationButtonStyle}
                >
                  Last
                </button>

              </div>

            </div>

            {/* Direct page navigation */}

            <div className="flex flex-wrap items-center justify-between gap-3">

              <span className="text-xs text-slate-600">
                Page {page.toLocaleString()} of{" "}
                {totalPages.toLocaleString()}
              </span>

              <div className="flex items-center gap-2">

                <label
                  htmlFor="pageInput"
                  className="text-xs font-semibold"
                >
                  Go to page
                </label>

                <input
                  id="pageInput"
                  type="number"
                  min={1}
                  max={totalPages}
                  value={pageInput}
                  disabled={busy}
                  onChange={(event) =>
                    setPageInput(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      goToPage();
                    }
                  }}
                  className="w-24 rounded-sm border border-[#cbd5e1] px-2 py-1.5 text-xs"
                />

                <button
                  type="button"
                  disabled={busy}
                  onClick={goToPage}
                  className={smallButtonStyle}
                >
                  Go
                </button>

              </div>

            </div>

          </div>
        )}

      </div>

    </div>
  );
}

export default Upload;
