import { useTranslation } from "react-i18next";
import { Card } from "./Card";
import { Text } from "./Text";
import { Button } from "./Button";
import { friendlyError } from "@/lib/errors";
export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <Text accessibilityRole="alert" medium>
        {t("errorTitle")}
      </Text>
      <Text tone="body">{friendlyError(error)}</Text>
      {onRetry && <Button title={t("retry")} onPress={onRetry} />}
    </Card>
  );
}
