import React, { useState } from "react";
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
