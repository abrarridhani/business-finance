"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "../lib/supabase/client";

type DeleteBusinessButtonProps = {
  businessId: string;
  businessName: string;
};

export default function DeleteBusinessButton({
  businessId,
  businessName,
}: DeleteBusinessButtonProps) {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function closeModal() {
    if (loading) {
      return;
    }

    setShowModal(false);
    setErrorMessage("");
  }

  async function handleDelete() {
    setLoading(true);
    setErrorMessage("");

    const { error } = await supabase
      .from("businesses")
      .delete()
      .eq("id", businessId);

    if (error) {
      const hasRelatedData =
        error.code === "23503" ||
        error.message.toLowerCase().includes("foreign key");

      setErrorMessage(
        hasRelatedData
          ? "Bisnis masih memiliki transaksi. Data bisnis tidak dihapus untuk melindungi catatan keuangan Anda."
          : `Gagal menghapus bisnis: ${error.message}`,
      );
      setLoading(false);
      return;
    }

    setShowModal(false);
    setLoading(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:border-red-300 hover:bg-red-100"
      >
        Hapus
      </button>

      {showModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-business-title"
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-xl">
              🗑️
            </div>

            <h2
              id="delete-business-title"
              className="mt-5 text-xl font-bold text-slate-950"
            >
              Hapus bisnis?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Anda akan menghapus{" "}
              <strong className="text-slate-800">
                {businessName}
              </strong>
              . Bisnis hanya dapat dihapus jika belum memiliki
              transaksi.
            </p>

            {errorMessage ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">
                {errorMessage}
              </div>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "Menghapus..." : "Ya, Hapus Bisnis"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
