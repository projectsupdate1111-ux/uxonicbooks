import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ChevronRight, LifeBuoy, Mail, MessageCircle } from "lucide-react-native";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/theme/ThemeProvider";
import {
  Button,
  Card,
  Input,
  Text,
  useToast,
} from "@/components/ui";
import { QueryState } from "@/components/ui/QueryState";
import { TextField } from "@/components/ui/FormFields";
import { PagedList } from "@/components/ui/PagedList";
import { friendlyError } from "@/lib/errors";
import { PAGE_SIZE } from "@/lib/data";
import { formatLabel } from "@/lib/format";
import { Screen } from "../components/Screen";
import {
  useTickets,
  useTicket,
  useTicketMessages,
  useCreateTicket,
  useReplyToTicket,
} from "../commerce/api";
export function SupportScreen() {
  const router = useRouter();
  const { colors, mode } = useTheme();
  const toast = useToast();
  const page = mode === "dark" ? colors.bg : "#F5FAF8";
  const ink = mode === "dark" ? colors.text : "#14211B";
  const muted = mode === "dark" ? colors.muted : "#55645A";
  const openContact = (url: string) => {
    void Linking.openURL(url).catch(() => toast("Unable to open contact link"));
  };
  return (
    <Screen title="Help & Support" hideHeader backgroundColor={page} compact>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5, minHeight: 48 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={{ width: 38, height: 38, justifyContent: "center" }}>
          <ArrowLeft size={24} color={ink} strokeWidth={2} />
        </Pressable>
        <Text accessibilityRole="header" medium style={{ fontSize: 22, lineHeight: 29, color: ink }}>Help & Support</Text>
      </View>
      <Text medium numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 20, lineHeight: 28, color: ink, marginTop: 27 }}>Need help with UXONIC Books?</Text>
      <View style={{ gap: 0 }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Email UXONIC support" onPress={() => openContact("mailto:info@uxonicdigital.com")} style={{ flexDirection: "row", alignItems: "center", minHeight: 78, gap: 11, paddingHorizontal: 12 }}>
          <Mail color={ink} size={25} strokeWidth={1.9} />
          <View style={{ flex: 1, gap: 1 }}><Text medium style={{ color: ink, fontSize: 17 }}>Email Support</Text><Text style={{ color: muted, fontSize: 14 }}>info@uxonicdigital.com</Text></View>
        </Pressable>
        <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: 5 }} />
        <Pressable accessibilityRole="link" accessibilityLabel="WhatsApp UXONIC support" onPress={() => openContact("https://wa.me/919843021717")} style={{ flexDirection: "row", alignItems: "center", minHeight: 78, gap: 11, paddingHorizontal: 12 }}>
          <MessageCircle color={ink} size={25} strokeWidth={1.9} />
          <View style={{ flex: 1, gap: 1 }}><Text medium style={{ color: ink, fontSize: 17 }}>WhatsApp Us</Text><Text style={{ color: muted, fontSize: 14 }}>+91 98430 21717</Text></View>
        </Pressable>
      </View>
    </Screen>
  );
}

export function SupportRequestsScreen() {
  const { org } = useOrg();
  const router = useRouter();
  const { colors } = useTheme();
  const [page, setPage] = useState(0);
  const tickets = useTickets(org.id, page, "");
  return (
    <Screen title="Your support requests" back>
      <Button title="New support request" onPress={() => router.push("/(app)/support-new")} />
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <QueryState query={tickets}>
          {(data) => data.rows.length === 0 ? (
            <View style={{ alignItems: "center", justifyContent: "center", minHeight: 180, gap: 12, padding: 20 }}>
              <LifeBuoy color={colors.text} size={28} />
              <Text medium>No requests yet</Text>
            </View>
          ) : (
            <View>
              {data.rows.map((ticket, index) => (
                <Pressable key={ticket.id} accessibilityRole="button" accessibilityLabel={ticket.subject} onPress={() => router.push({ pathname: "/(app)/support-ticket", params: { id: ticket.id } })} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", padding: 16, gap: 10, borderBottomWidth: index === data.rows.length - 1 ? 0 : 1, borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flex: 1, gap: 3 }}><Text medium numberOfLines={1}>{ticket.subject}</Text><Text size="caption" tone="muted">{formatLabel(ticket.status)} · {ticket.last_message_at.slice(0, 10)}</Text></View>
                  <ChevronRight color={colors.muted} size={18} />
                </Pressable>
              ))}
              {(page > 0 || (page + 1) * PAGE_SIZE < data.total) && <View style={{ flexDirection: "row", gap: 8, padding: 16 }}>
                {page > 0 && <View style={{ flex: 1 }}><Button title="Previous" variant="secondary" onPress={() => setPage(page - 1)} /></View>}
                {(page + 1) * PAGE_SIZE < data.total && <View style={{ flex: 1 }}><Button title="More requests" variant="secondary" onPress={() => setPage(page + 1)} /></View>}
              </View>}
            </View>
          )}
        </QueryState>
      </Card>
    </Screen>
  );
}

export function NewSupportScreen() {
  const { org, writable } = useOrg();
  const router = useRouter();
  const toast = useToast();
  const create = useCreateTicket(org.id);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  return (
    <Screen title="New support ticket" back>
      <TextField label="Subject" value={subject} onChange={setSubject} />
      <TextField
        label="How can we help?"
        value={body}
        onChange={setBody}
        multiline
      />
      <Button
        title="Send ticket"
        loading={create.isPending}
        disabled={
          !writable ||
          subject.trim().length < 3 ||
          body.trim().length < 5 ||
          subject.length > 160 ||
          body.length > 5000
        }
        onPress={() => {
          void create
            .mutateAsync({ subject, body })
            .then((ticket) =>
              router.replace({
                pathname: "/(app)/support-ticket",
                params: { id: ticket.id },
              }),
            )
            .catch((error) => toast(friendlyError(error)));
        }}
      />
    </Screen>
  );
}
export function TicketConversationScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const { org, writable } = useOrg();
  const { session } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();
  const ticket = useTicket(org.id, id);
  const [page, setPage] = useState(0);
  const messages = useTicketMessages(org.id, id, page);
  const reply = useReplyToTicket(org.id, id);
  const [body, setBody] = useState("");
  return (
    <Screen
      title={ticket.data?.subject || "Support conversation"}
      back
      scroll={false}
    >
      <PagedList
        query={messages}
        page={page}
        setPage={setPage}
        keyFor={(message) => message.id}
        header={
          <>
            <QueryState query={ticket}>
              {(data) => (
                <Card>
                  <Text medium>{formatLabel(data.status)}</Text>
                  <Text>{data.body}</Text>
                  <Text size="caption" tone="muted">
                    {data.created_at.slice(0, 10)}
                  </Text>
                </Card>
              )}
            </QueryState>
            <Input
              accessibilityLabel="Your reply"
              placeholder="Your reply..."
              multiline
              value={body}
              onChangeText={setBody}
            />
            <Button
              title="Send reply"
              loading={reply.isPending}
              disabled={
                !writable ||
                !ticket.data ||
                ticket.data.status === "closed" ||
                !body.trim() ||
                body.length > 5000
              }
              onPress={() => {
                void reply
                  .mutateAsync(body)
                  .then(() => {
                    setBody("");
                    setPage(0);
                  })
                  .catch((error) => toast(friendlyError(error)));
              }}
            />
            <Text size="small" tone="muted">
              Newest messages first
            </Text>
          </>
        }
        render={(message) => (
          <Card
            style={{
              backgroundColor:
                message.author_kind === "uxonic"
                  ? colors.surface2
                  : colors.surface,
            }}
          >
            <Text size="caption" medium>
              {message.author_kind === "uxonic"
                ? "UXONIC Support"
                : message.author_id === session?.user.id
                  ? "You"
                  : "Workspace member"}
            </Text>
            <Text>{message.body}</Text>
            <Text size="caption" tone="muted">
              {new Date(message.created_at).toLocaleString("en-IN")}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}
