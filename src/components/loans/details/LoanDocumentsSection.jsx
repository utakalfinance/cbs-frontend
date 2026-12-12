import { useEffect, useRef, useState } from "react";
import { Eye, Plus, ShieldCheck, Upload, X } from "lucide-react";
import api from "../../../lib/api";

export default function LoanDocumentsSection({
  loanId,
  documents = [],
  canUploadDoc,
  canVerifyDoc,
  processing,
  onAction,
  onUpdated,
  onError,
}) {
  const [showDocUpload, setShowDocUpload] = useState(false);
  const [docForm, setDocForm] = useState({
    documentType: "PAN / Income Proof",
    documentNumber: "",
    fileName: "",
    mimeType: "",
    contentBase64: "",
  });
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docLoadingId, setDocLoadingId] = useState(null);
  const previewUrlRef = useRef("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  const handleFilePick = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onError?.("Uploaded document must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocForm((p) => ({
        ...p,
        fileName: file.name,
        mimeType: file.type,
        contentBase64: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    await onAction(async () => {
      const { data } = await api.post(`/loans/${loanId}/documents`, docForm);
      setDocForm({
        documentType: "PAN / Income Proof",
        documentNumber: "",
        fileName: "",
        mimeType: "",
        contentBase64: "",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      setShowDocUpload(false);
      onUpdated?.(data.data);
    });
  };

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewDoc(null);
  };

  const handlePreviewDoc = async (doc) => {
    try {
      onError?.("");
      setDocLoadingId(doc._id);
      const res = await api.get(`/loans/${loanId}/documents/${doc._id}`, {
        responseType: "blob",
      });
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const mimeType =
        doc.mimeType || res.data?.type || "application/octet-stream";
      const blob = new Blob([res.data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewDoc({ doc, url, mimeType });
    } catch (err) {
      onError?.(err.response?.data?.message || "Unable to preview document.");
    } finally {
      setDocLoadingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Submitted Documents ({documents.length})
        </p>
        {canUploadDoc && (
          <button
            type="button"
            onClick={() => setShowDocUpload((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
          >
            <Plus size={13} />
            {showDocUpload ? "Cancel Upload" : "Upload Document"}
          </button>
        )}
      </div>

      {showDocUpload && (
        <form
          onSubmit={handleUploadDoc}
          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={docForm.documentType}
              onChange={(e) =>
                setDocForm((p) => ({ ...p, documentType: e.target.value }))
              }
              placeholder="Document type *"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              required
              value={docForm.documentNumber}
              onChange={(e) =>
                setDocForm((p) => ({ ...p, documentNumber: e.target.value }))
              }
              placeholder="Reference / Document number *"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50 cursor-pointer">
              <Upload size={13} className="text-blue-900" />
              <span>
                {docForm.fileName
                  ? docForm.fileName
                  : "Choose PDF / Image (≤ 2 MB)"}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
                className="sr-only"
              />
            </label>

            <button
              type="submit"
              disabled={processing || !docForm.contentBase64}
              className="rounded-lg bg-blue-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {processing ? "Uploading..." : "Encrypt & Upload"}
            </button>
          </div>
        </form>
      )}

      {documents.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {documents.map((doc, idx) => (
            <div
              key={doc._id || idx}
              className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 text-xs sm:text-sm"
            >
              <div>
                <span>
                  <strong className="text-gray-900">{doc.documentType}:</strong>{" "}
                  <span className="font-mono text-slate-700">
                    {doc.documentNumber}
                  </span>
                </span>
                {doc.fileName && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    File: {doc.fileName}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {doc.fileName && doc._id && (
                  <button
                    type="button"
                    disabled={docLoadingId === doc._id}
                    onClick={() => handlePreviewDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye size={13} />
                    {docLoadingId === doc._id ? "Loading..." : "View File"}
                  </button>
                )}

                {doc.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700 font-medium">
                    <ShieldCheck size={13} /> Verified
                  </span>
                ) : canVerifyDoc ? (
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() =>
                      onAction(async () => {
                        const { data } = await api.patch(
                          `/loans/${loanId}/verify-document`,
                          doc._id ? { docId: doc._id } : { index: idx }
                        );
                        onUpdated?.(data.data);
                      })
                    }
                    className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
                  >
                    Mark Verified
                  </button>
                ) : (
                  <span className="text-xs text-amber-700">
                    Pending verification
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          No supporting documents attached yet.
        </p>
      )}

      {previewDoc && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-900">
              Preview: {previewDoc.doc.fileName}
            </span>
            <button
              type="button"
              onClick={closePreview}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-200"
              aria-label="Close preview"
            >
              <X size={15} />
            </button>
          </div>
          {previewDoc.mimeType === "application/pdf" ? (
            <iframe
              src={previewDoc.url}
              title={previewDoc.doc.fileName}
              className="h-80 w-full rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={previewDoc.url}
              alt={previewDoc.doc.fileName}
              className="max-h-80 rounded-lg border border-slate-200 object-contain mx-auto bg-white"
            />
          )}
        </div>
      )}
    </div>
  );
}
