import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useDualExponent } from "../hooks/useDualExponent";
import { ComponentCard } from "../components/ComponentCard";
import { BridgeCard } from "../components/BridgeCard";
import { PlacementBar } from "../components/PlacementBar";

export default function StorageScreen() {
  const {
    internal,
    external,
    bridge,
    store,
    busy,
    lastRef,
    analysisDisplay,
    referenceDisplay,
  } = useDualExponent(4);

  const [text, setText] = useState("Hello dual exponent!");
  const [metadata, setMetadata] = useState({
    access_frequency: "medium",
    retention: "medium",
    access_pattern: "sequential",
    volatility: "medium",
  });

  const onStore = () => store(text, metadata);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.h1}>Dual Exponent</Text>
        <Text style={styles.lead}>
          Internal ∆³ · External ∆^(1/3) · Bridge ∆^(8/3)
        </Text>

        <ComponentCard component={internal} />
        <BridgeCard bridge={bridge} />
        <ComponentCard component={external} />

        <Text style={styles.label}>Data</Text>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          multiline
        />

        <Text style={styles.label}>Metadata</Text>
        {Object.entries(metadata).map(([k, v]) => (
          <View key={k} style={styles.metaRow}>
            <Text style={styles.metaLabel}>{k}</Text>
            <View style={styles.pillRow}>
              {["high", "medium", "low"].map((opt) => (
                <Pressable
                  key={opt}
                  onPress={() => setMetadata({ ...metadata, [k]: opt })}
                  style={[styles.pill, v === opt && styles.pillActive]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      v === opt && styles.pillTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        <Pressable
          onPress={onStore}
          disabled={busy}
          style={({ pressed }) => [
            styles.btn,
            pressed && { opacity: 0.75 },
            busy && { opacity: 0.5 },
          ]}
        >
          <Text style={styles.btnText}>{busy ? "Storing…" : "Store"}</Text>
        </Pressable>

        {busy && <ActivityIndicator color="#22D3EE" style={{ marginTop: 12 }} />}

        {lastRef && analysisDisplay && (
          <>
            <PlacementBar analysis={lastRef.analysis} />
            <View style={styles.refCard}>
              <Text style={styles.refTitle}>{referenceDisplay.title}</Text>
              <Text style={styles.refSubtitle}>{referenceDisplay.subtitle}</Text>
              {referenceDisplay.lines.map((l) => (
                <View key={l.label} style={styles.row}>
                  <Text style={styles.label2}>{l.label}</Text>
                  <Text style={styles.value2}>{l.value}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 16, paddingBottom: 40 },
  h1: { color: "#F8FAFC", fontSize: 24, fontWeight: "800" },
  lead: { color: "#94A3B8", fontSize: 13, marginTop: 4, marginBottom: 20 },
  label: { color: "#94A3B8", fontSize: 12, fontWeight: "600", marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: "#1E293B",
    color: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    minHeight: 90,
  },
  metaRow: { marginBottom: 8 },
  metaLabel: { color: "#94A3B8", fontSize: 12, marginBottom: 6 },
  pillRow: { flexDirection: "row", gap: 8 },
  pill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "#1E293B" },
  pillActive: { backgroundColor: "#22D3EE" },
  pillText: { color: "#94A3B8", fontSize: 12, fontWeight: "600" },
  pillTextActive: { color: "#0F172A" },
  btn: {
    backgroundColor: "#22D3EE",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },
  btnText: { color: "#0F172A", fontWeight: "800", fontSize: 16 },
  refCard: { backgroundColor: "#1E293B", borderRadius: 14, padding: 16, marginTop: 16 },
  refTitle: { color: "#22D3EE", fontSize: 15, fontWeight: "700" },
  refSubtitle: { color: "#94A3B8", fontSize: 12, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  label2: { color: "#94A3B8", fontSize: 13 },
  value2: { color: "#F8FAFC", fontSize: 13 },
});import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useStorage } from "../hooks/useStorage";

export default function StorageScreen({ backend }) {
  const { store, capacity, busy, lastRef } = useStorage(backend);
  const [text, setText] = useState("Hello Delta Storage!");

  const cap8 = capacity(8);
  const cap2 = capacity(2);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.h1}>Delta Storage</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Internal (∆=8)</Text>
          <Text style={styles.cardText}>{cap8.formula}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>External (∆=2)</Text>
          <Text style={styles.cardText}>{cap2.formula}</Text>
        </View>

        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          multiline
        />

        <Pressable
          onPress={() => store(text, { data_type: "temp" })}
          style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.btnText}>{busy ? "Storing…" : "Store"}</Text>
        </Pressable>

        {busy && <ActivityIndicator color="#22D3EE" />}

        {lastRef && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Reference</Text>
            <Text style={styles.cardText}>ID: {lastRef.data_id}</Text>
            <Text style={styles.cardText}>Type: {lastRef.storage_type}</Text>
            <Text style={styles.cardText}>∆: {lastRef.delta_applied}</Text>
            <Text style={styles.cardText}>
              Size: {lastRef.data_size_kb.toFixed(2)} KB
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 16 },
  h1: { color: "#F8FAFC", fontSize: 24, fontWeight: "700", marginBottom: 16 },
  card: {
    backgroundColor: "#1E293B",
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  cardTitle: { color: "#22D3EE", fontWeight: "700" },
  cardText: { color: "#94A3B8", marginTop: 4, fontSize: 13 },
  input: {
    backgroundColor: "#1E293B",
    color: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    minHeight: 100,
    marginTop: 16,
  },
  btn: {
    backgroundColor: "#22D3EE",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },
  btnText: { color: "#0F172A", fontWeight: "700", fontSize: 16 },
});
