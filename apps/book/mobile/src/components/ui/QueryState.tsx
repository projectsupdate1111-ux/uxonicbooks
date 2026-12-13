import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Skeleton, ErrorState, EmptyState } from "./index";
export function QueryState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T, Error>;
  children: (data: NonNullable<T>) => ReactNode;
}) {
  if (query.isPending)
    return (
      <>
        <Skeleton />
        <Skeleton />
      </>
    );
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  if (query.data == null)
    return (
      <EmptyState
        title="Not found"
        description="This record may have been removed or is unavailable to your role."
      />
    );
  return children(query.data);
}
