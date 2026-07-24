"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type DateFilterProps = {
  businessId: string;
  initialStartDate: string;
  initialEndDate: string;
};

export default function DateFilter({
  businessId,
  initialStartDate,
  initialEndDate,
}: DateFilterProps) {
  const router = useRouter();

  const [startDate, setStartDate] = useState(
    initialStartDate,
  );

  const [endDate, setEndDate] = useState(
    initialEndDate,
  );

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const parameters = new URLSearchParams();

    if (startDate) {
      parameters.set("start", startDate);
    }

    if (endDate) {
      parameters.set("end", endDate);
    }

    parameters.set("business", businessId);
    router.push(`/riwayat?${parameters.toString()}`);
  }

  function handleReset() {
    setStartDate("");
    setEndDate("");
    router.push(`/riwayat?business=${businessId}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-7 rounded-3xl border border-slate-200 bg-white p-6"
    >
      <div className="mb-4">
        <h2 className="text-lg font-bold tracking-tight text-slate-950">
          Filter Periode
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Pilih rentang tanggal transaksi yang ingin
          ditampilkan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="start-date"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Tanggal mulai
          </label>

          <input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(event) =>
              setStartDate(event.target.value)
            }
            max={endDate || undefined}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
          />
        </div>

        <div>
          <label
            htmlFor="end-date"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Tanggal akhir
          </label>

          <input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(event) =>
              setEndDate(event.target.value)
            }
            min={startDate || undefined}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700"
        >
          Terapkan Filter
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50"
        >
          Reset Filter
        </button>
      </div>
    </form>
  );
}
