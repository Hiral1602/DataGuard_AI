
const API_URL = "http://localhost:8000";

export type DatasetMetadata = {
  id: number;
  name: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  delimiter: string | null;
  worksheet: string | null;
  row_count: number;
  column_count: number;
  created_at: string;
};

export type UploadResult = {
  message: string;
  dataset: DatasetMetadata;
  columns: string[];
  preview: string[][];
  worksheets: string[];
};

// Upload dataset with real progress tracking

export function uploadDataset(
  file: File,
  datasetName: string,
  delimiter: string,
  onProgress: (progress: number) => void
): Promise<UploadResult> {

  return new Promise((resolve, reject) => {

    const formData = new FormData();

    formData.append("file", file);
    formData.append("dataset_name", datasetName);
    formData.append("delimiter", delimiter);

    const xhr = new XMLHttpRequest();

    xhr.open(
      "POST",
      `${API_URL}/datasets/upload`
    );

    // Send authenticated session cookie

    xhr.withCredentials = true;

    // Track actual upload progress

    xhr.upload.onprogress = (event) => {

      if (event.lengthComputable) {

        const progress = Math.round(
          (event.loaded / event.total) * 100
        );

        onProgress(progress);
      }
    };

    // Handle backend response

    xhr.onload = () => {

      try {

        const result = JSON.parse(xhr.responseText);

        if (xhr.status >= 200 && xhr.status < 300) {

          onProgress(100);
          resolve(result);

        } else {

          reject(
            new Error(
              typeof result.detail === "string"
                ? result.detail
                : "Dataset upload failed."
            )
          );
        }

      } catch {

        reject(
          new Error("Invalid server response.")
        );
      }
    };

    xhr.onerror = () => {

      reject(
        new Error(
          "Unable to connect to the backend."
        )
      );
    };

    xhr.onabort = () => {

      reject(
        new Error("Dataset upload cancelled.")
      );
    };

    xhr.send(formData);
  });
}


// Retrieve datasets belonging to the current user

export async function getDatasets() {

  const response = await fetch(
    `${API_URL}/datasets`,
    {
      credentials: "include",
    }
  );

  if (!response.ok) {

    throw new Error(
      "Unable to retrieve datasets."
    );
  }

  return response.json() as Promise<{
    datasets: DatasetMetadata[];
  }>;
}


export type DatasetPage = {
  columns: string[];
  preview: string[][];
  offset: number;
  limit: number;
  total_rows: number;
  total_columns: number;
};

export async function getDatasetPreview(
  datasetId: number,
  offset: number,
  limit: number
): Promise<DatasetPage> {

  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/preview?offset=${offset}&limit=${limit}`,
    {
      credentials: "include",
    }
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.detail || "Unable to retrieve dataset rows."
    );
  }

  return response.json();
}

