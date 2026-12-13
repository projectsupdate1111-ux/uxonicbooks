import { useState } from "react";
import { Alert, View } from "react-native";
import { useOrg } from "@/lib/org";
import { friendlyError } from "@/lib/errors";
import { Screen } from "@/modules/core/components/Screen";
import { Button, Card, ErrorState, Input, Skeleton, Text, useToast } from "@/components/ui";
import { Choice } from "@/components/ui/Choice";
import { Toggle } from "@/components/ui/FormFields";
import type { PipelineRow, StageRow } from "@/lib/database.types";
import { useDeleteStage, useLeadSources, usePipelines, useSaveLeadSource, useSavePipeline, useSaveStage, useStages } from "../api";

function StageEditor({ stage, pipelineId, editable, custom }: { stage: StageRow; pipelineId: string; editable: boolean; custom: boolean }) {
  const { org } = useOrg();
  const save = useSaveStage(org.id);
  const remove = useDeleteStage(org.id);
  const toast = useToast();
  const [name, setName] = useState(stage.name);
  const [probability, setProbability] = useState(String(stage.probability));
  const run = async (values: { name?: string; probability?: number; kind?: StageRow["kind"]; position?: number }) => {
    try { await save.mutateAsync({ id: stage.id, pipelineId, values }); toast("Stage saved"); }
    catch (error) { toast(friendlyError(error)); }
  };
  return <Card>
    <Text medium>{stage.name}</Text>
    <Input accessibilityLabel="Stage name" value={name} onChangeText={setName} maxLength={40} editable={editable} />
    <Choice label="Stage type" value={stage.kind} disabled={!editable || !custom} options={[{ value: "open", label: "Open" }, { value: "won", label: "Won" }, { value: "lost", label: "Lost" }]} onChange={(kind) => void run({ kind: kind as StageRow["kind"] })} />
    <Input accessibilityLabel="Win probability" value={probability} onChangeText={setProbability} keyboardType="number-pad" editable={editable} />
    {editable && <View style={{ gap: 8 }}>
      <Button title="Save stage" variant="secondary" loading={save.isPending} onPress={() => {
        const p = Number(probability);
        if (!name.trim() || !Number.isInteger(p) || p < 0 || p > 100) { toast("Enter a stage name and probability from 0 to 100."); return; }
        void run({ name: name.trim(), probability: p });
      }} />
      {custom && <Button title="Delete stage" variant="danger" loading={remove.isPending} onPress={() => Alert.alert("Delete stage?", "Stages used by deals cannot be deleted.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => { void remove.mutateAsync(stage.id).catch((error) => toast(friendlyError(error))); } },
      ])} />}
    </View>}
  </Card>;
}

function PipelineEditor({ pipeline, stages, writable, custom }: { pipeline: PipelineRow; stages: StageRow[]; writable: boolean; custom: boolean }) {
  const { org } = useOrg();
  const toast = useToast();
  const savePipe = useSavePipeline(org.id);
  const saveStage = useSaveStage(org.id);
  const [name, setName] = useState(pipeline.name);
  const [newStage, setNewStage] = useState("");
  return <Card>
    <Text size="title" medium>{pipeline.name}{pipeline.is_default ? " · Default" : ""}</Text>
    <Text size="caption" tone="muted">Manage stages and win probabilities.</Text>
    <Input accessibilityLabel="Pipeline name" value={name} maxLength={60} onChangeText={setName} editable={writable} />
    <Button title="Save pipeline name" variant="secondary" disabled={!writable || !name.trim() || name.trim() === pipeline.name} loading={savePipe.isPending} onPress={() => { void savePipe.mutateAsync({ id: pipeline.id, name }).then(() => toast("Pipeline saved")).catch((error) => toast(friendlyError(error))); }} />
    {stages.map((stage, index) => <View key={stage.id} style={{ gap: 8 }}>
      <StageEditor stage={stage} pipelineId={pipeline.id} editable={writable} custom={custom} />
      {writable && custom && <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><Button title="Move up" variant="secondary" disabled={index === 0} onPress={() => {
          const other = stages[index - 1]; if (!other) return;
          void saveStage.mutateAsync({ id: stage.id, pipelineId: pipeline.id, values: { position: other.position } }).then(() => saveStage.mutateAsync({ id: other.id, pipelineId: pipeline.id, values: { position: stage.position } })).catch((error) => toast(friendlyError(error)));
        }} /></View>
        <View style={{ flex: 1 }}><Button title="Move down" variant="secondary" disabled={index === stages.length - 1} onPress={() => {
          const other = stages[index + 1]; if (!other) return;
          void saveStage.mutateAsync({ id: stage.id, pipelineId: pipeline.id, values: { position: other.position } }).then(() => saveStage.mutateAsync({ id: other.id, pipelineId: pipeline.id, values: { position: stage.position } })).catch((error) => toast(friendlyError(error)));
        }} /></View>
      </View>}
    </View>)}
    {writable && custom && <>
      <Input accessibilityLabel="New stage" placeholder="New stage" value={newStage} onChangeText={setNewStage} maxLength={40} />
      <Button title="Add stage" disabled={!newStage.trim()} loading={saveStage.isPending} onPress={() => {
        const closing = stages.filter((stage) => stage.kind !== "open");
        const position = closing.length ? Math.min(...closing.map((stage) => stage.position)) : Math.max(0, ...stages.map((stage) => stage.position)) + 1;
        void (async () => {
          try {
            for (const stage of closing.sort((a, b) => b.position - a.position)) await saveStage.mutateAsync({ id: stage.id, pipelineId: pipeline.id, values: { position: stage.position + 1 } });
            await saveStage.mutateAsync({ pipelineId: pipeline.id, values: { name: newStage.trim(), position, kind: "open", probability: 50 } });
            setNewStage("");
          } catch (error) { toast(friendlyError(error)); }
        })();
      }} />
    </>}
  </Card>;
}

export function CrmSettingsScreen() {
  const { org, can, canWrite, hasFeature } = useOrg();
  const toast = useToast();
  const pipelines = usePipelines(org.id);
  const stages = useStages(org.id);
  const sources = useLeadSources(org.id);
  const savePipe = useSavePipeline(org.id);
  const saveSource = useSaveLeadSource(org.id);
  const [newPipeline, setNewPipeline] = useState("");
  const [newSource, setNewSource] = useState("");
  const allowed = can("crm.pipeline.manage");
  const writable = canWrite("crm.pipeline.manage");
  return <Screen title="CRM settings" back>
    {!allowed ? <Text tone="muted">You do not have permission to manage CRM settings.</Text> : <>
      <Text tone="body">Pipeline stages and lead sources for this workspace.</Text>
      {pipelines.isPending || stages.isPending ? <Skeleton /> : pipelines.isError ? <ErrorState error={pipelines.error} onRetry={() => void pipelines.refetch()} /> : stages.isError ? <ErrorState error={stages.error} onRetry={() => void stages.refetch()} /> : pipelines.data?.map((pipeline) => <PipelineEditor key={pipeline.id} pipeline={pipeline} stages={(stages.data ?? []).filter((stage) => stage.pipeline_id === pipeline.id)} writable={writable} custom={hasFeature("multi_pipeline")} />)}
      {writable && hasFeature("multi_pipeline") && <Card>
        <Input accessibilityLabel="New pipeline" placeholder="New pipeline" value={newPipeline} onChangeText={setNewPipeline} maxLength={60} />
        <Button title="Add pipeline" disabled={!newPipeline.trim()} loading={savePipe.isPending} onPress={() => { void savePipe.mutateAsync({ name: newPipeline }).then(() => { setNewPipeline(""); toast("Pipeline added"); }).catch((error) => toast(friendlyError(error))); }} />
      </Card>}
      <Card>
        <Text size="title" medium>Lead sources</Text>
        <Text size="caption" tone="muted">Choose which sources can be selected for new leads.</Text>
        {sources.isPending ? <Skeleton /> : sources.isError ? <ErrorState error={sources.error} onRetry={() => void sources.refetch()} /> : sources.data?.map((source) => <Toggle key={source.id} label={source.name} value={source.is_active} disabled={!writable} onChange={(active) => { void saveSource.mutateAsync({ id: source.id, active }).catch((error) => toast(friendlyError(error))); }} />)}
        {writable && <>
          <Input accessibilityLabel="New lead source" placeholder="New lead source" value={newSource} onChangeText={setNewSource} maxLength={60} />
          <Button title="Add source" disabled={!newSource.trim()} loading={saveSource.isPending} onPress={() => { void saveSource.mutateAsync({ name: newSource }).then(() => { setNewSource(""); toast("Source added"); }).catch((error) => toast(friendlyError(error))); }} />
        </>}
      </Card>
    </>}
  </Screen>;
}
