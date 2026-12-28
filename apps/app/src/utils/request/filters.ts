import { parseSortOrder, type SortOrder } from "@/types/sort";
import { parseArrayParam } from "@/utils/request";
import { getSingleSearchParam, type SearchParamValue } from "@/utils/search/params";

type RequestFilterKey = "status" | "board" | "tag" | "author" | "order" | "search";
type SearchParamsLike = { get: (key: RequestFilterKey) => string | null };

export type RequestFilterQueryShape = {
  status?: SearchParamValue;
  board?: SearchParamValue;
  tag?: SearchParamValue;
  author?: SearchParamValue;
  order?: SearchParamValue;
  search?: SearchParamValue;
};

export type ParsedRequestFilters = {
  status: string[];
  board: string[];
  tag: string[];
  /** Team member user ids. */
  author: string[];
  order: SortOrder;
  search: string;
};

/** Normalize query keys into arrays, a sort, and a search string. */
function parseRequestFilters(params: SearchParamsLike): ParsedRequestFilters {
  return {
    status: parseArrayParam(params.get("status")).map((s) =>
      String(s).toLowerCase()
    ),
    board: parseArrayParam(params.get("board")),
    tag: parseArrayParam(params.get("tag")),
    author: parseArrayParam(params.get("author")),
    order: parseSortOrder(params.get("order")),
    search: params.get("search") || "",
  };
}

/** Parse filters from a URLSearchParams-like getter. */
export function parseRequestFiltersFromSearchParams(
  params: SearchParamsLike
): ParsedRequestFilters {
  return parseRequestFilters(params);
}

/** Parse filters from Next.js searchParams records (string or string[]). */
export function parseRequestFiltersFromRecord(
  params: RequestFilterQueryShape
): ParsedRequestFilters {
  return parseRequestFilters({
    get: (key: RequestFilterKey) => getSingleSearchParam(params[key]),
  });
}
