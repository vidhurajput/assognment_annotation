"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectPageCount } from "@/store/selectors";
import { setPage } from "@/store/uiSlice";

// Client-side pagination over the currently filtered/sorted set. (Server pages are
// loaded separately via "Load more" in the table header.)
export function Pagination() {
  const dispatch = useAppDispatch();
  const page = useAppSelector((s) => s.ui.page);
  const pageCount = useAppSelector(selectPageCount);
  const current = Math.min(page, pageCount);

  return (
    <div className="flex items-center justify-between text-sm">
      <button
        type="button"
        disabled={current <= 1}
        onClick={() => dispatch(setPage(current - 1))}
        className="rounded border border-gray-300 px-2 py-1 disabled:opacity-40"
      >
        Previous
      </button>
      <span className="text-gray-500">
        Page {current} of {pageCount}
      </span>
      <button
        type="button"
        disabled={current >= pageCount}
        onClick={() => dispatch(setPage(current + 1))}
        className="rounded border border-gray-300 px-2 py-1 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}
