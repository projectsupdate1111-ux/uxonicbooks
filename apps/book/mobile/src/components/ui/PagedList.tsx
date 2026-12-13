import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { FlashList } from "@shopify/flash-list";
import { View } from "react-native";
import { Button, EmptyState, ErrorState, Skeleton, Text } from "./index";
import { PAGE_SIZE } from "@/lib/data";
export function PagedList<T>({
  query,
  page,
  setPage,
  render,
  keyFor,
  header,
}: {
  query: UseQueryResult<{ rows: T[]; total: number }, Error>;
  page: number;
  setPage: (page: number) => void;
  render: (item: T) => ReactNode;
  keyFor: (item: T) => string;
  header?: ReactNode;
}) {
  return (
    <FlashList
      style={{ flex: 1 }}
      data={query.isError ? [] : (query.data?.rows ?? [])}
      renderItem={({ item }) => (
        <View style={{ marginBottom: 8 }}>{render(item)}</View>
      )}
      keyExtractor={keyFor}
      refreshing={query.isRefetching}
      onRefresh={() => {
        void query.refetch();
      }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 16 }}>
          {header}
          {query.isPending && (
            <>
              <Skeleton />
              <Skeleton />
            </>
          )}
          {query.isError && (
            <ErrorState
              error={query.error}
              onRetry={() => {
                void query.refetch();
              }}
            />
          )}
        </View>
      }
      ListEmptyComponent={
        !query.isPending && !query.isError ? (
          <EmptyState
            title="No records found"
            description="Try a different search or filter."
          />
        ) : null
      }
      ListFooterComponent={
        query.data && !query.isError && (page > 0 || query.data.total > PAGE_SIZE) ? (
          <View style={{ gap: 8, paddingVertical: 16 }}>
            <Text size="small">
              Page {page + 1} · {query.data.total} records
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Previous"
                  variant="secondary"
                  disabled={page === 0 || query.isFetching}
                  onPress={() => setPage(page - 1)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Next"
                  variant="secondary"
                  disabled={
                    (page + 1) * PAGE_SIZE >= query.data.total ||
                    query.isFetching
                  }
                  onPress={() => setPage(page + 1)}
                />
              </View>
            </View>
          </View>
        ) : null
      }
    />
  );
}
