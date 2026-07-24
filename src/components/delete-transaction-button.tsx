"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "../lib/supabase/client";

type DeleteTransactionButtonProps = {
  id: string;
  table: "sales" | "expenses";
  businessId: string;
};

export default function DeleteTransactionButton({
  id,
  table,
  businessId,
}: DeleteTransactionButtonProps) {
  const router = useRouter();
  const supabase = createClient();

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const transactionName =
    table === "sales" ? "penjualan" : "pengeluaran";

  useEffect(() => {
    if (!showModal) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        setShowModal(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [showModal, loading]);

  function openModal() {
    setErrorMessage("");
    setShowModal(true);
  }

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
      .from(table)
      .delete()
      .eq("id", id)
      .eq("business_id", businessId);

    if (error) {
      setErrorMessage(`Gagal menghapus: ${error.message}`);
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
        onClick={openModal}
        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:border-red-300 hover:bg-red-100"
      >
        Hapus
      </button>

      {showModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-2xl">
                🗑️
              </div>

              <div>
                <h2
                  id="delete-title"
                  className="text-xl font-bold text-slate-950"
                >
                  Hapus transaksi?
                </h2>

                <p
                  id="delete-description"
                  className="mt-2 text-sm leading-6 text-slate-500"
                >
                  Transaksi {transactionName} ini akan dihapus secara
                  permanen. Data yang telah dihapus tidak dapat
                  dikembalikan.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
              <p className="text-sm text-red-700">
                Penghapusan transaksi akan memengaruhi saldo, profit,
                margin, dan total riwayat.
              </p>
            </div>

            {errorMessage ? (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                <p className="text-sm text-red-700">
                  {errorMessage}
                </p>
              </div>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
