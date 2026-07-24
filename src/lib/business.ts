export const BUSINESS_QUERY_KEY = "business";

export function businessHref(
  pathname: string,
  businessId: string,
  parameters?: Record<string, string>,
): string {
  const search = new URLSearchParams({
    [BUSINESS_QUERY_KEY]: businessId,
    ...parameters,
  });

  return `${pathname}?${search.toString()}`;
}
